"""Reads Korean or English aloud.

Quick test (after install.sh --voice): local/voice/speak "The next bus leaves at one."
speak.py --lines character.json...   makes what she says at a click, beforehand
"""
import difflib
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from itertools import chain

import numpy as np

# One recording (Qwen3-TTS VoiceDesign). temperature and seed were chosen by ear. How it ends is copied too: it must end on a whole syllable.
TEXT = "오늘은 급한 거 없어. 다음 버스는 한 시에 와. 천천히 준비하면 돼."
VOICES = {
    # In Japanese, so her English has a Japanese accent and not a Korean one.
    "English": {"model": "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit", "file": "voice.wav", "text": "来たね。今日は急ぎのものはないよ。次のバスは一時に来る。ゆっくり準備すればいい。終わったら私が言うから。", "temperature": 0.6, "seed": 0},
    "Korean": {"model": "mlx-community/Qwen3-TTS-12Hz-0.6B-Base-bf16", "file": "voice-ko.wav", "text": TEXT, "temperature": 0.6, "seed": 0},
}
if not os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), VOICES["Korean"]["file"])):
    VOICES["Korean"] = VOICES["English"]
RATE = 24000
SPEED = 1.1  # 0.8 to 1.2
STRETCH, SEEK = 960, 240  # 40 ms, 10 ms
LOUDNESS = 0.08  # about -22 dB
VOLUME = 1.63  # about -21 LUFS
TURNED = 1.0  # 0.5 to 1.6, by the user
GAP = 0.3  # seconds
PAUSE = 0.25  # seconds
LIVELY = (1.5, 2.3)  # semitones
GOOD = 96.5
CHOOSE = 1.5  # seconds for the first sentence, then the best so far is said
BEGINS_WELL = 95.0
BEGINS_OFF = 1.0  # semitones
CHOOSE_BUSY = 10.0  # seconds, while another program uses the GPU
BUSY = 0.7  # seconds
REMEMBER = 600  # seconds
TAKES = 20
FREER = {"Korean": 0.9}  # temperature of the lines for clicks, chosen by ear
SHORT = 0.15  # seconds
WEAK = 95.0
OFF = 1.2  # semitones
STIFF = 1.5
CUT = 4.0
RING = 0.12  # seconds
SILENT = 0.0005
PIECE = 0.5  # seconds


# For sentences the first model stays silent at.
SPARE = {}
LOADED = {}


def load(english=True, korean=False):
    """Returns the model of each language, by its name in VOICES."""
    models = {}
    use(models, english, korean)
    return models


def use(models, english, korean):
    """Loads the models of the languages wanted and drops the others."""
    import gc
    import mlx.core as mx
    from mlx_audio.tts.utils import load_model

    names = {VOICES[which]["model"] for which, on in (("English", english), ("Korean", korean)) if on} or {VOICES["English"]["model"]}
    dropped, fresh = [name for name in LOADED if name not in names], [name for name in names if name not in LOADED]
    for name in dropped:
        del LOADED[name]
    for name in fresh:
        LOADED[name] = load_model(name)
    for which, voice in VOICES.items():
        models[which] = LOADED.get(voice["model"]) or next(iter(LOADED.values()))
    SPARE.clear()
    for model in LOADED.values():
        SPARE[id(model)] = next((other for other in LOADED.values() if other is not model), None)
    if dropped:
        gc.collect()
        (getattr(mx, "clear_cache", None) or mx.metal.clear_cache)()
    if fresh:
        for text in ("네.", "Yes."):
            for _ in pieces(models, text):
                pass
        slow["last"] = 0.0


def language(text):
    return "Korean" if re.search("[가-힣]", text) else "English"


def sentences(text):
    """Splits a reply at sentence ends and commas. Cut finer, each piece audibly starts over."""
    size = lambda part: len(re.sub(r"\W", "", part))
    cut = []
    for part in re.split(r"(?<=[.!?…])\s+", text.strip()):
        cut += re.split(r"(?<=,)\s+", part) if size(part) > 24 else [part]
    out = []
    for part in cut:
        if out and size(out[-1]) < 8:
            out[-1] += " " + part
        else:
            out.append(part)
    if len(out) > 1 and size(out[-1]) < 5:
        out[-2:] = [" ".join(out[-2:])]
    return out


def pieces(models, text):
    """Yields each sentence's text, then its sound. With the GPU busy all of it is made first, or it stalls."""
    model = models[language(text)]
    own = time.time() - slow["made"] < OWN
    if time.time() - slow["last"] > REMEMBER and (own or not gpu_busy()):
        yield from takes(model, text)
        return
    made = list(takes(model, text, hurry=True))
    # Does not count as slow, or speech never comes back from waiting for whole replies.
    slow["last"] = time.time() if slow["pace"] > 0.1 else 0.0
    yield from made


def open_end(text):
    """Whether the last sound dies away: a vowel, or m, n, ng, l."""
    letters = re.findall(r"[a-z가-힣]", text.lower())
    if not letters:
        return False
    if letters[-1] >= "가":
        return (ord(letters[-1]) - ord("가")) % 28 in (0, 4, 8, 16, 21)  # none, ㄴ, ㄹ, ㅁ, ㅇ
    return not re.search(r"[bcdgkpt]e?$|[fhsx]e?$", "".join(letters[-2:]))


def levels(audio):
    """Loudness of each 5 ms, in dB against her voice."""
    step = RATE // 200
    return 20 * np.log10(np.maximum(1e-6, np.sqrt(np.mean(audio[:len(audio) // step * step].reshape(-1, step) ** 2, axis=1))) / LOUDNESS)


def sudden(level, text):
    """Whether a sound that should die away stops within 15 ms."""
    heard = np.flatnonzero(level > -30)
    if not len(heard) or not open_end(text):
        return False
    after = level[heard[-1] + 1:heard[-1] + 4]
    return len(after) < 3 or bool(after.min() < -50)


def tail(audio):
    """Seconds from the last well heard sound of a take to its end."""
    level = levels(audio)
    if not len(level):
        return 0.0
    loud = np.flatnonzero(level > np.percentile(level, 95) - 15)
    return (len(level) - 1 - loud[-1]) * 0.005 if len(loud) else 0.0


def finish(before, last, text):
    """Returns the last piece with a clean end: a late tick is cut, a broken off sound dies away."""
    step = RATE // 200
    before = before[-int(0.4 * RATE):]
    whole = np.concatenate([before, last])
    level = levels(whole)
    slow["cut"] = False
    sounds = np.flatnonzero(level > -30)
    if not len(sounds):
        return last
    end = start = sounds[-1]
    for frame in sounds[::-1]:
        if start - frame > 4:
            break
        start = frame
    earlier = sounds[sounds < start]
    gap = start - earlier[-1] - 1 if len(earlier) else 0
    stub = open_end(text) and end - start < 12 and 10 <= gap < 40  # only the k of a last "게"
    if end - start < 14 and gap >= 40:  # a whispered last syllable comes up to 0.13 s later
        end = earlier[-1]
        whole = whole[:max(len(before), (end + 8) * step)]
        level = level[:len(whole) // step]
    broken, soft = sudden(level, text), 0.02
    slow["cut"] = broken or stub
    stop = (np.flatnonzero(level > -30)[-1] + 1) * step if broken else 0
    if broken and stop >= len(before):
        last_sound = whole[max(0, stop - int(0.04 * RATE)):stop]
        alike = np.correlate(last_sound, last_sound, "full")[len(last_sound) - 1:]
        low, high = RATE // 420, min(RATE // 90, len(alike) - 1)
        wave = low + int(np.argmax(alike[low:high])) if high > low else 0
        whole = whole[:stop]
        if wave and alike[wave] > 0.4 * alike[0]:
            count = int(RING * RATE)
            ring = np.tile(last_sound[-wave:], count // wave + 1)[:count] * np.exp(-np.arange(count) / (0.028 * RATE)).astype(np.float32)
            whole = np.concatenate([whole, ring])
        else:
            soft = 0.07
    whole = whole[len(before):].copy()
    fade = min(len(whole), int(soft * RATE))
    if fade:
        whole[len(whole) - fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
    return whole.astype(np.float32)


def understood(audio, text):
    """Whether Hex hears the words in a take."""
    import soundfile as sf

    if not shutil.which("hex"):
        return True
    plain = lambda words: re.sub(r"[^0-9a-z가-힣]", "", words.lower().replace("'re", " are").replace("i'm", "i am"))
    with tempfile.NamedTemporaryFile(suffix=".wav") as file:
        sf.write(file.name, audio, RATE)
        heard = subprocess.run(["hex", "transcribe", file.name], capture_output=True, text=True).stdout
    return difflib.SequenceMatcher(None, plain(text), plain(heard)).ratio() > 0.85


def best_take(models, text, free=True):
    """Returns the best of many takes of a line, how many were made, and what is wrong with it or ""."""
    found, tries, own = [], 0, models[language(text)]
    warm = FREER.get(language(text)) if free else None
    first = int(os.environ.get("TAKES_FROM") or (100 if warm else 0))  # TAKES_FROM=20 ./install.sh makes other takes
    for model in [own] + [other for other in models.values() if other is not own]:
        for attempt in range(TAKES):
            audio = list(take(model, text, attempt + first, warm))
            tries += 1
            if not audio:
                continue
            audio = np.concatenate(audio)
            cut = slow["cut"] or open_end(text) and tail(audio) < SHORT
            alike, off, stiff = likeness(model, audio, language(text)), off_pitch(audio, text), read_out(audio, text)
            why = "ends short" if cut else "sounds a little off" if alike < WEAK or off > OFF else "sounds read out" if stiff > STIFF else ""
            score = alike - CUT * cut - 2 * max(0, off - 0.8) - 1.5 * stiff + 6 * min(tail(audio), 0.25)
            if warm:
                score = (alike >= 93.5 and not slow["cut"]) * 100 + 0.25 * alike + lively(audio, text)
                why = "cut off" if slow["cut"] else "sounds a little off" if alike < 93.5 else ""
            found.append((score, audio, why))
            if not warm and score > GOOD + 0.5 and not cut and understood(audio, text):
                return audio, tries, why
        if found:
            break
    found.sort(key=lambda one: -one[0])
    best = next(((audio, tries, why) for _, audio, why in found[:5] if understood(audio, text)), None)
    best = best or ((found[0][1], tries, "not understood") if found else (None, tries, "no sound"))
    if warm and best[2]:
        audio, more, why = best_take(models, text, free=False)
        if not why or best[0] is None:
            return audio, tries + more, why
    return best


def read_out(audio, text):
    """How much a take sounds read out and not said: under 0.5 is usual, 3 is dictation."""
    level = levels(audio)
    heard = np.flatnonzero(level > -30)
    stops = sorted((np.diff(heard) - 1) * 5, reverse=True)  # ms
    marks = len(re.findall(r"[,.?!] ", text))
    korean = re.findall(r"[가-힣]", text)
    count = len(korean) or len(re.findall(r"[aeiouy]+", re.sub(r"e\b", "", text.lower())))
    pace = count / ((heard[-1] - heard[0] + 1) * 0.005 - sum(stops[:marks]) / 1000) / (6.6 if korean else 3.9)
    return 6.6 * max(0, 1 - pace) + max(0, stops[marks] - 60) / 40


def lively(audio, text):
    """How much a Korean take is said and not dictated: quick, with a melody that moves and falls."""
    level = np.flatnonzero(np.convolve(levels(audio), np.ones(5) / 5, "same") > -30)
    pace = len(re.findall(r"[가-힣]", text)) / ((level[-1] - level[0] + 1) * 0.005)
    found = pitches(audio)
    tune, third = 12 * np.log2(found / np.median(found)), max(1, len(found) // 3)
    return 1.2 * min(pace, 7.6) + 1.5 * min(np.std(tune), 2.3) + 0.25 * min(np.median(tune[:third]) - np.median(tune[-third:]), 5)


def off_pitch(audio, text):
    """Semitones above or below the sample."""
    return abs(12 * np.log2(pitch(audio) / pitch(sample(language(text)))))


def line(models, text):
    """Returns one of her lines for a click as samples."""
    import soundfile as sf

    audio = []
    if os.path.exists(kept(text)):
        try:
            audio = [sf.read(kept(text), dtype="float32")[0]]
        except Exception:
            audio = []
    if not audio:
        audio = next((a for a in (list(take(models[language(text)], text, n)) for n in range(3)) if a), [])
        slow["made"] = time.time()
    return np.concatenate([np.zeros(0, dtype=np.float32), *paced(audio, SPEED)])


def kept(text):
    """The file of a line; another voice has other files."""
    voice = VOICES[language(text)]
    name = hashlib.sha1(json.dumps([voice, text], sort_keys=True).encode()).hexdigest()[:16]
    return os.path.join(os.environ["VOICE_HOME"], "lines", name + ".wav")


def keep_lines(files):
    """Makes the lines that are missing and removes those no character has."""
    import soundfile as sf

    texts = [text for file in files for lines in json.load(open(file, encoding="utf8")).get("says", {}).values() for pair in lines for text in pair]
    missing, folder = [text for text in texts if not os.path.exists(kept(text))], os.path.dirname(kept(""))
    os.makedirs(folder, exist_ok=True)
    for name in set(os.listdir(folder)) - {os.path.basename(kept(text)) for text in texts}:
        os.remove(os.path.join(folder, name))
    models, weak = load(True, True) if missing else {}, []
    for number, text in enumerate(missing, 1):
        audio, tries, why = best_take(models, text)
        if audio is not None:
            sf.write(kept(text) + ".part.wav", audio, RATE)  # half written, it would be taken for the line
            os.replace(kept(text) + ".part.wav", kept(text))
        if why:
            weak.append(f"{text} ({why})")
        print(f"{time.strftime('%H:%M:%S')} line {number} of {len(missing)}: {tries} takes  {text}" + (f"  <- {why}" if why else ""), flush=True)
    if weak:
        print(f"{time.strftime('%H:%M:%S')} {len(weak)} came out less well. Put them into other words, under \"says\" in character.json, and run ./install.sh again: " + ", ".join(weak), flush=True)


# pace: seconds per character. cut: the last take ended too soon.
slow = {"last": 0.0, "made": 0.0, "pace": 0.05, "notes": [], "cut": False}
OWN = 3.0


def gpu_busy():
    """Whether the GPU is working now. Ask before making speech, which uses it too."""
    try:
        found = subprocess.run(["/usr/sbin/ioreg", "-r", "-d", "1", "-c", "IOAccelerator", "-w0"], capture_output=True, text=True, timeout=1).stdout
    except (OSError, subprocess.TimeoutExpired):
        return False
    return any(int(use) > 50 for use in re.findall(r'"Device Utilization %"=(\d+)', found))


def takes(model, text, hurry=False):
    """Yields each sentence's text and sound. Each starts from the sample again, or the voice drifts away."""
    speed = SPEED
    asked, started, given, pause = time.time(), None, 0.0, 0.0
    pace = 0.05
    busy = hurry
    slow["pace"], slow["notes"] = 0.05, ["whole reply first" if hurry else "heard while made"]
    for sentence in sentences(text):
        begun, best, tries = time.time(), None, 0
        waits = hurry or not started
        first = begin(model, sentence) if waits and not hurry else None
        spare = CHOOSE_BUSY - (begun - asked) if hurry else given - (begun - (started or begun))
        for attempt in range(0 if first else 6):
            tried = time.time()
            if spare - (tried - begun) < pace * len(sentence) and (best or not waits):
                break
            audio = list(take(model, sentence, attempt))
            tries += 1
            pace = max(0.05, 1.2 * (time.time() - tried) / len(sentence))
            slow["pace"] = max(slow["pace"], pace)
            if audio:
                audio = np.concatenate(audio)
                score = likeness(model, audio, language(text)) - CUT * slow["cut"]
                if best is None or score > best[0]:
                    best = (score, audio)
                if score > GOOD:
                    break
        if started:
            given += pause
            yield np.zeros(int(pause * RATE), dtype=np.float32)
        yield sentence
        slow["notes"].append("%d takes, best %.1f" % (tries, best[0]) if best else first[2] if first else "not chosen")
        spoken, making = [], 0.0
        busy = busy or pace > 0.1
        waited = time.time() - first[1] if first else time.time()
        for audio in paced([best[1]] if best else first[0] if first else opening(model, sentence, busy), speed):
            making += time.time() - waited
            busy = busy or not spoken and making > BUSY + (len(audio) / RATE / 2 if first else 0)
            started = started or time.time()
            given += len(audio) / RATE
            spoken.append(audio)
            yield audio
            waited = time.time()
        busy = busy or making > BUSY + sum(map(len, spoken)) / RATE / 2
        if busy:
            slow["last"] = time.time()
        slow["made"] = time.time()
        pause = GAP / 2 if sentence.endswith(",") else GAP


def paced(pieces, speed):
    """Yields the sound `speed` times as fast at the same pitch (WSOLA)."""
    if speed == 1:
        yield from pieces
        return
    size, hop = STRETCH, STRETCH // 2
    window = np.hanning(size + 1)[:-1].astype(np.float32)
    sound, out = np.zeros(0, np.float32), np.zeros(0, np.float32)
    frame, last, given = 0, None, 0
    for audio in chain(pieces, [None]):
        end = audio is None
        if not end:
            sound = np.concatenate([sound, audio])
        while True:
            start = round(frame * hop * speed)
            if start + SEEK + size > len(sound) or last is not None and last + hop + size > len(sound):
                break
            best = start
            if last is not None:
                low = max(0, start - SEEK)
                part, like = sound[low:start + SEEK + size], sound[last + hop:last + hop + size]
                fit = np.correlate(part, like, "valid") / np.sqrt(np.convolve(part ** 2, np.ones(size), "valid") + 1e-9)
                best = low + int(np.argmax(fit))
            if len(out) < frame * hop + size:
                out = np.concatenate([out, np.zeros(frame * hop + size - len(out), np.float32)])
            out[frame * hop:frame * hop + size] += window * sound[best:best + size]
            if last is None:
                out[:hop] = sound[:hop]
            last, frame = best, frame + 1
        ready = frame * hop
        if end:
            out = np.concatenate([out[:ready], sound[last + hop:] if last is not None else sound])
            ready = len(out)
        if ready > given:
            yield out[given:ready].copy()
            given = ready


def begin(model, sentence):
    """Returns a first sentence that sounds like the sample: its sound, the seconds that took, and a note.

    All of it is heard before she says it. Judged by its first two seconds, a long one went astray after them.
    """
    which, asked, best = language(sentence), time.time(), None
    target = pitch(sample(which))
    for attempt in range(6):
        if best and time.time() - asked > CHOOSE:
            break
        tried, made = time.time(), list(take(model, sentence, attempt))
        if not made:
            continue
        audio, took = np.concatenate(made), time.time() - tried
        score, off = likeness(model, audio, which) - CUT * slow["cut"], abs(12 * np.log2(pitch(audio) / target))
        if best is None or score - off > best[0]:
            best = (score - off, audio, took, "%d beginnings, %.1f" % (attempt + 1, score))
        if score > BEGINS_WELL and off < BEGINS_OFF:
            break
    if best is None:
        return iter(()), 0.0, "silent"
    return iter([best[1]]), best[2], best[3]


def opening(model, sentence, busy):
    """Yields the first take while it is being made."""
    for attempt in range(4):  # a very short text now and then comes out silent
        begun, stream = time.time(), take(model, sentence, attempt)
        audio = next(stream, None)
        if audio is None:
            continue
        if busy or time.time() - begun > BUSY:
            stream = list(stream)
        yield audio
        yield from stream
        return


def likeness(model, audio, which):
    """Scores a take by its worst half. Pitch alone picked the flattest take every time."""
    import mlx.core as mx

    def speaker(samples):
        found = np.asarray(model.extract_speaker_embedding(mx.array(samples.astype(np.float32)))).reshape(-1)
        return found / np.linalg.norm(found)

    if (which, id(model)) not in SAMPLES:
        SAMPLES[which, id(model)] = speaker(sample(which))
    middle = len(audio) // 2
    halves = [audio[:middle], audio[middle:]] if len(audio) > 3 * RATE else [audio]
    target = pitch(sample(which))
    alike = min(100 * float(speaker(half) @ SAMPLES[which, id(model)]) - abs(12 * np.log2(pitch(half) / target)) for half in halves)
    found = pitches(audio)
    moves = np.std(12 * np.log2(found / np.median(found)))
    return alike - 3 * max(0, LIVELY[0] - moves, moves - LIVELY[1])


SAMPLES = {}


def pitch(samples):
    """Median pitch in Hz."""
    return float(np.median(pitches(samples)))


def pitches(samples):
    """Pitch in Hz along the samples."""
    found, width = [], int(0.04 * RATE)
    low, high = RATE // 420, RATE // 90
    for i in range(0, len(samples) - width, width):
        s = samples[i:i + width]
        if np.sqrt(np.mean(s ** 2)) < 0.01:
            continue
        s = s - s.mean()
        a = np.correlate(s, s, "full")[width - 1:]
        k = low + int(np.argmax(a[low:high]))
        if a[k] > 0.5 * a[0]:
            found.append(RATE / k)
    return np.array(found or [1.0])


def sample(which):
    import soundfile as sf

    return sf.read(path(which), dtype="float32")[0]


def path(which):
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), VOICES[which]["file"])


def take(model, text, attempt, temperature=None):
    """Yields one try at a sentence, its long silences cut short."""
    step, quiet, rest = RATE // 100, 0, np.zeros(0, dtype=np.float32)
    for audio in spoken(model, text, attempt, temperature=temperature):
        audio = np.concatenate([rest, audio])
        whole = len(audio) // step * step
        frames, rest = audio[:whole].reshape(-1, step), audio[whole:]
        kept = []
        for frame in frames:
            quiet = quiet + 1 if np.abs(frame).max() < 0.012 else 0
            if quiet <= PAUSE * 100:
                kept.append(frame)
        if kept:
            yield np.concatenate(kept)
    if len(rest):
        yield rest


# Names the model reads wrong.
SPELLED = {
    "English": [(r"\bV[-. ]?L[-. ]?A(?=s?\b)", "vee ell ay"), (r"\bV[-. ]?L[-. ]?M(?=s?\b)", "vee ell em"), (r"\bW[-. ]?A[-. ]?M(?=s?\b)", "wam")],
    "Korean": [(r"\bWAM", "왬"), (r"더블유\s?에이\s?엠", "왬"), (r"\bVLA", "브이엘에이"), (r"(\bpi|π|피아이)\s?(0|제로|영)", "파이 제로")],
}


def spelled(text):
    for name, said in SPELLED[language(text)]:
        text = re.sub(name, said, text)
    return text


def spoken(model, text, attempt, spare=False, temperature=None):
    """Yields one try at a sentence, at one loudness. The same attempt gives the same sound."""
    import mlx.core as mx

    voice = VOICES[language(text)]
    mx.random.seed(voice["seed"] + attempt)
    parts = model.generate(text=spelled(text), ref_audio=path(language(text)), ref_text=voice["text"], lang_code=language(text),
                           stream=True, streaming_interval=PIECE, temperature=temperature or voice["temperature"],
                           max_tokens=40 + 4 * len(text))
    held, energy, samples, gain, given = None, 0.0, 0, None, np.zeros(0, dtype=np.float32)
    for part in parts:
        audio = np.asarray(part.audio, dtype=np.float32).reshape(-1)
        if not len(audio):
            continue
        speech = audio[np.abs(audio) > 0.01]
        energy, samples = energy + float(np.sum(speech ** 2)), samples + len(speech)
        if held is None:
            loud = np.flatnonzero(np.abs(audio) > 0.02)
            if len(loud) == 0:
                continue
            held = audio[max(0, loud[0] - int(0.08 * RATE)):].copy()
            fade = min(len(held), int(0.02 * RATE))
            held[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
            continue
        target = LOUDNESS / np.sqrt(energy / samples)
        given = np.clip(held * np.linspace(gain or target, target, len(held), dtype=np.float32), -1, 1)
        yield given
        held, gain = audio, target
    if held is not None:
        target = LOUDNESS / np.sqrt(energy / samples)
        heard = np.flatnonzero(np.abs(held) > SILENT)
        held = held[:heard[-1] + int(0.04 * RATE)] if len(heard) else held[:0]
        if len(held) or gain:
            last = np.clip(held * np.linspace(gain or target, target, len(held), dtype=np.float32), -1, 1)
            yield finish(given, last, text)
    elif SPARE.get(id(model)) is not None and not spare:
        yield from spoken(SPARE[id(model)], text, attempt, True, temperature)


class Player:
    def __init__(self):
        self.process = subprocess.Popen(
            ["ffplay", "-loglevel", "quiet", "-nodisp", "-autoexit", "-probesize", "32", "-analyzeduration", "0",
             "-f", "f32le", "-ar", str(RATE), "-ch_layout", "mono", "-i", "-"], stdin=subprocess.PIPE)

    def play(self, audio):
        self.process.stdin.write(np.clip(audio * VOLUME, -1, 1).astype(np.float32).tobytes())
        self.process.stdin.flush()

    def finish(self):
        # ffplay exits before its last buffer is heard.
        self.process.stdin.write(bytes(4 * int(0.8 * RATE)))
        self.process.stdin.close()


if __name__ == "__main__":
    if sys.argv[1:2] == ["--lines"]:
        keep_lines(sys.argv[2:])
        sys.exit()
    text = " ".join(sys.argv[1:]).strip()
    model, player = load(), Player()
    for audio in pieces(model, text):
        if not isinstance(audio, str):
            player.play(audio)
    player.finish()
    player.process.wait()
