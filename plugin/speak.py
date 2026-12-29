"""Read Korean or English text aloud, playing it while it is still being made.

Quick test (after install.sh --voice): local/voice/speak "The next bus leaves at one. Go five minutes early."
Write numbers and English the way they are said: "오 분", "뱅크 오브 아메리카".

speak.py --lines character.json... makes what she says at a click, beforehand; see line().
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

# Everything is spoken in the voice of these samples, one recording made with Qwen3-TTS VoiceDesign.
# Its manner is copied too: with questions in the sample, plain statements sounded like questions.
# Speaking a new sample with this one changes the voice, so cut or replace the original recording.
#
# model: the Qwen3-TTS Base version that copies the sample. Five were measured on the same sentences (1.7B in 16, 8 and 4 bits,
# 0.6B in 16 and 8), and each language has the one that sounded most like its sample and was faster than 1.7B in 16 bits.
# temperature, seed: chosen by ear and by measuring ten replies; others garbled or dropped words.
TEXT = "오늘은 급한 거 없어. 다음 버스는 한 시에 와. 천천히 준비하면 돼. 끝나면 내가 말해 줄게."
VOICES = {
    # voice.wav is the voice for everything but Korean. It says the same in Japanese, so that her English has a Japanese accent and
    # not a Korean one: it was said once by this model from the Korean recording (with "왔네. " before it), as Japanese, with these
    # numbers. Heard beside the Korean recording it is the same voice (97.5 by likeness()).
    # 1.7B in 8 bits: a quarter faster than in 16 and scored the same. The small one is less alike here (10 of 12 takes began well).
    "English": {"model": "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit", "file": "voice.wav", "text": "来たね。今日は急ぎのものはないよ。次のバスは一時に来る。ゆっくり準備すればいい。終わったら私が言うから。", "temperature": 0.6, "seed": 0},
    # Korean has the original recording. Without that file it is spoken from voice.wav. Others made from a description were tried
    # (VoiceDesign, "cool, soft, delicate, even"): none was more even from sentence to sentence, and by ear this one is better.
    # The small one: 30 % faster than 1.7B and steadier in Korean. All 24 takes began like the sample; of 1.7B's, 18 did.
    # It stops before the last syllable of most short sentences is over (다, 마, 야: 31 of 32 takes of four lines; 1.7B 6 of 32), which
    # finish() mends. 1.7B was tried for that and sounded worse; what was heard as cut off was the player, see SyncedPlayer.finish().
    "Korean": {"model": "mlx-community/Qwen3-TTS-12Hz-0.6B-Base-bf16", "file": "voice-ko.wav", "text": TEXT, "temperature": 0.6, "seed": 0},
}
if not os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), VOICES["Korean"]["file"])):
    VOICES["Korean"] = VOICES["English"]
RATE = 24000
SPEED = 1.1  # how fast she speaks against how the voice speaks by itself; the avatar's menu sets it, 0.8 to 1.2
STRETCH, SEEK = 960, 240  # 40 ms windows when she speaks faster or slower; each may move up to 10 ms to fit the one before
LOUDNESS = 0.08  # level of the speech, about -22 dB
VOLUME = 2.3  # how much louder it is played: about -18 LUFS; most apps play speech at -16 to -14, and hers was at -25
GAP = 0.3  # seconds between sentences
PAUSE = 0.25  # longest silence left inside a sentence; the voice stops up to a second at numbers and names
LIVELY = (1.5, 2.3)  # semitones the pitch should move around its middle; less sounds flat, more overacted
GOOD = 96.5  # score of a take that sounds like the sample; those heard as another voice had 91 to 94
CHOOSE = 5.0  # seconds the first sentence may take until one is found that begins like the sample
START = 2.0  # seconds of a take that tell how alike the sample all of it will be, see begin()
BEGINS_WELL = 93.5  # score of such a beginning: takes that ended under 92 began under 92.6, those that ended over 94 began over 94.6
CHOOSE_BUSY = 10.0  # the same for a whole reply while another program uses the GPU
BUSY = 0.7  # seconds until the first piece; it takes 0.3 when the GPU is free
REMEMBER = 600  # seconds for which a slow reply makes the next ones wait until they are complete
TAKES = 20  # of a line that is made beforehand
SHORT = 0.15  # seconds: a take of a line that dies away faster than this at an open end counts as cut off, see tail()
WEAK = 95.0  # score under which such a line had better be put into other words
OFF = 1.2  # semitones from the sample, the same
STIFF = 1.5  # read_out(), the same
CUT = 4.0  # what a take loses that stopped too soon: finish() mends it, but that is heard; one that needs no mending is far better
RING = 0.12  # seconds in which a voice dies away after an open sound. The model stops too soon in about one of four short lines
SILENT = 0.0005  # sound under this is not heard; the end of a word dies away far below the level of speech
PIECE = 0.5  # seconds of speech made before the first is played; it is made 4 times faster than heard


# For each model the other one, which says a sentence the first has no sound for. The small one stays silent at many short Korean
# sentences (21 of 36 takes of twelve; 1.7B at 4, all of them at one or two words), and such a sentence was then left out.
SPARE = {}
LOADED = {}  # the models in memory, by their name in VOICES


def load(english=True, korean=False):
    """Returns the model of each language, by its name in VOICES, with the models of the languages wanted in memory; see use()."""
    models = {}
    use(models, english, korean)
    return models


def use(models, english, korean):
    """Loads the models of the languages wanted and drops the others. A language without its own model is spoken by the other one.

    Args:
        models: The model of each language, as load() returned it; changed in place.
        english: Whether the English model is wanted.
        korean: Whether the Korean one is; with neither, it is English.
    """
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
    if dropped:  # what it held goes back to the system
        gc.collect()
        (getattr(mx, "clear_cache", None) or mx.metal.clear_cache)()
    if fresh:
        for text in ("네.", "Yes."):  # the first run compiles
            for _ in pieces(models, text):
                pass
        slow["last"] = 0.0  # compiling is slow whatever the GPU does


def language(text):
    return "Korean" if re.search("[가-힣]", text) else "English"


def sentences(text):
    """Splits a reply into takes: at sentence ends, and at commas in long sentences.

    A very short piece stays with the next one, or with the one before if it is the last. Cutting any
    finer was tried: each piece then audibly starts over.
    """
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
    """Yields a reply as samples, piece by piece, and before the sound of each sentence its text, for a caption.

    While another program uses the GPU, speech can stall for many seconds at any point, so the whole
    reply is then made before any of it is yielded.

    Args:
        models: What load() returned.
        text: The reply, in one language.
    """
    model = models[language(text)]
    own = time.time() - slow["made"] < OWN  # the GPU still counts as busy with what was made here a moment ago
    if time.time() - slow["last"] > REMEMBER and (own or not gpu_busy()):
        yield from takes(model, text)
        return
    made = list(takes(model, text, hurry=True))
    # Slow is a take that needs twice the usual time for its length. Trying a sentence again is not: counted as that, a reply
    # was always late, and speech never came back from waiting for whole replies.
    slow["last"] = time.time() if slow["pace"] > 0.1 else 0.0
    yield from made


def open_end(text):
    """Tells whether the last sound of a text dies away: a vowel, or m, n, ng, l. After p, t, k the voice stops at once, and rightly."""
    letters = re.findall(r"[a-z가-힣]", text.lower())
    if not letters:
        return False
    if letters[-1] >= "가":
        return (ord(letters[-1]) - ord("가")) % 28 in (0, 4, 8, 16, 21)  # none, ㄴ, ㄹ, ㅁ, ㅇ
    return not re.search(r"[bcdgkpt]e?$|[fhsx]e?$", "".join(letters[-2:]))


def levels(audio):
    """Returns how loud each 5 ms are, in dB against her voice."""
    step = RATE // 200
    return 20 * np.log10(np.maximum(1e-6, np.sqrt(np.mean(audio[:len(audio) // step * step].reshape(-1, step) ** 2, axis=1))) / LOUDNESS)


def sudden(level, text):
    """Tells whether a sound that should die away falls from well heard to nothing within 15 ms. A voice takes longer, and leaves some breath.

    Args:
        level: What levels() returned.
        text: What is said.
    """
    heard = np.flatnonzero(level > -30)
    if not len(heard) or not open_end(text):
        return False
    after = level[heard[-1] + 1:heard[-1] + 4]
    return len(after) < 3 or bool(after.min() < -50)


def tail(audio):
    """Returns the seconds from the last well heard sound of a take, within 15 dB of its loudest, to its end. A voice that ends on a vowel takes
    a quarter of a second to die away; of the lines heard as cut off or broken at their end, it took under a tenth.

    Args:
        audio: The take.
    """
    level = levels(audio)
    if not len(level):
        return 0.0
    loud = np.flatnonzero(level > np.percentile(level, 95) - 15)
    return (len(level) - 1 - loud[-1]) * 0.005 if len(loud) else 0.0


def finish(before, last, text):
    """Returns the last piece of a sentence with a clean end, and notes in slow["cut"] whether the model had ended too soon.

    Now and then the model makes a tick a while after the last word: it is left out. Or it stops in the middle of the last sound:
    that goes on for RING seconds and dies away, as a voice does.

    Args:
        before: What was given of the sentence already; only its last moment counts.
        last: The last piece, at the loudness it is played with.
        text: The sentence.
    """
    step = RATE // 200  # 5 ms
    before = before[-int(0.4 * RATE):]
    whole = np.concatenate([before, last])
    level = levels(whole)
    slow["cut"] = False
    sounds = np.flatnonzero(level > -30)
    if not len(sounds):
        return last
    # The last sound, and the gap before it.
    end = start = sounds[-1]
    for frame in sounds[::-1]:
        if start - frame > 4:  # a tick may have two parts, 20 ms apart
            break
        start = frame
    earlier = sounds[sounds < start]
    gap = start - earlier[-1] - 1 if len(earlier) else 0
    if end - start < 14 and gap >= 40:  # 0.2 s: a last syllable, whispered after a stop as in 않았고, comes up to 0.13 s later
        end = earlier[-1]
        whole = whole[:max(len(before), (end + 8) * step)]
        level = level[:len(whole) // step]
    slow["cut"], soft = sudden(level, text), 0.02
    stop = (np.flatnonzero(level > -30)[-1] + 1) * step if slow["cut"] else 0
    if slow["cut"] and stop >= len(before):  # else it was given already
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
            soft = 0.07  # only breath is left: there is no wave to go on with
    whole = whole[len(before):].copy()
    fade = min(len(whole), int(soft * RATE))
    if fade:
        whole[len(whole) - fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
    return whole.astype(np.float32)


def understood(audio, text):
    """Tells whether Hex hears the words in a take; without Hex, nobody is asked."""
    import soundfile as sf

    if not shutil.which("hex"):
        return True
    plain = lambda words: re.sub(r"[^0-9a-z가-힣]", "", words.lower().replace("'re", " are").replace("i'm", "i am"))
    with tempfile.NamedTemporaryFile(suffix=".wav") as file:
        sf.write(file.name, audio, RATE)
        heard = subprocess.run(["hex", "transcribe", file.name], capture_output=True, text=True).stdout
    return difflib.SequenceMatcher(None, plain(text), plain(heard)).ratio() > 0.85


def best_take(models, text):
    """Returns the best of many takes of one line, as nobody waits for it: like the sample, at its pitch, said and not read out, not cut off, and understood.

    The model of the language says it; another one that is loaded only if that has no sound for it.

    Args:
        models: What load() returned.
        text: The line.

    Returns:
        Its samples, or None if no model has a sound for it, how many takes were made, and what is wrong with it, or "".
    """
    found, tries, own = [], 0, models[language(text)]
    first = int(os.environ.get("TAKES_FROM") or 0)  # other takes than last time, to make a line anew: TAKES_FROM=20 ./install.sh
    for model in [own] + [other for other in models.values() if other is not own]:
        for attempt in range(TAKES):
            audio = list(take(model, text, attempt + first))
            tries += 1
            if not audio:
                continue
            audio = np.concatenate(audio)
            cut = slow["cut"] or open_end(text) and tail(audio) < SHORT
            alike, off, stiff = likeness(model, audio, language(text)), off_pitch(audio, text), read_out(audio, text)
            why = "ends short" if cut else "sounds a little off" if alike < WEAK or off > OFF else "sounds read out" if stiff > STIFF else ""
            # In a short line another pitch is heard as another mood, so it counts more than in a reply.
            found.append((alike - CUT * cut - 2 * max(0, off - 0.8) - 1.5 * stiff + 6 * min(tail(audio), 0.25), audio, why))  # of takes that end short, the one that got furthest
            if found[-1][0] > GOOD + 0.5 and not cut and understood(audio, text):
                return audio, tries, why
        if found:
            break
    found.sort(key=lambda one: -one[0])
    for _, audio, why in found[:5]:
        if understood(audio, text):
            return audio, tries, why
    return (found[0][1], tries, "not understood") if found else (None, tries, "no sound")


def read_out(audio, text):
    """Returns how much a take sounds read out word by word and not said: 1 is a syllable a second slower than she talks, or a stop of 0.1 s
    where the text has none. The line that was heard as dictation had 3; the middle of all is under 0.5."""
    level = levels(audio)
    heard = np.flatnonzero(level > -30)
    stops = sorted((np.diff(heard) - 1) * 5, reverse=True)  # ms
    marks = len(re.findall(r"[,.?!] ", text))
    korean = re.findall(r"[가-힣]", text)
    count = len(korean) or len(re.findall(r"[aeiouy]+", re.sub(r"e\b", "", text.lower())))
    pace = count / ((heard[-1] - heard[0] + 1) * 0.005 - sum(stops[:marks]) / 1000) / (6.6 if korean else 3.9)
    return 6.6 * max(0, 1 - pace) + max(0, stops[marks] - 60) / 40


def off_pitch(audio, text):
    """Returns how many semitones a take is above or below the sample."""
    return abs(12 * np.log2(pitch(audio) / pitch(sample(language(text)))))


def line(models, text):
    """Returns one of her lines for a click as samples. They are chosen like the sentences of a reply, but beforehand (keep_lines), as nobody waits
    for that at a click; one that was not made yet is its first take.

    Args:
        models: What load() returned.
        text: The line.
    """
    import soundfile as sf

    audio = []
    if os.path.exists(kept(text)):
        try:
            audio = [sf.read(kept(text), dtype="float32")[0]]
        except Exception:  # a file that was not written to its end, as after an install that was broken off
            audio = []
    if not audio:
        audio = next((a for a in (list(take(models[language(text)], text, n)) for n in range(3)) if a), [])
        slow["made"] = time.time()
    return np.concatenate([np.zeros(0, dtype=np.float32), *paced(audio, SPEED)])


def kept(text):
    """Returns the file of a line. Another voice has other files."""
    voice = VOICES[language(text)]
    name = hashlib.sha1(json.dumps([voice, text], sort_keys=True).encode()).hexdigest()[:16]
    return os.path.join(os.environ["VOICE_HOME"], "lines", name + ".wav")


def keep_lines(files):
    """Makes the lines of the characters that are not there yet and removes those they no longer have.

    Args:
        files: Their character.json, with the lines under "says".
    """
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
            sf.write(kept(text) + ".part.wav", audio, RATE)  # under another name first: broken off, a half written file would be taken for the line
            os.replace(kept(text) + ".part.wav", kept(text))
        if why:
            weak.append(f"{text} ({why})")
        print(f"{time.strftime('%H:%M:%S')} line {number} of {len(missing)}: {tries} takes  {text}" + (f"  <- {why}" if why else ""), flush=True)
    if weak:
        print(f"{time.strftime('%H:%M:%S')} {len(weak)} came out less well. Put them into other words, under \"says\" in character.json, and run ./install.sh again: " + ", ".join(weak), flush=True)


# last: when speech was last made too slowly. made: when any was last made. pace: the slowest take of the last reply, in seconds
# for each character. cut: whether the last take ended too soon, see finish(). notes: how each of its sentences came about, for the record of what was said.
slow = {"last": 0.0, "made": 0.0, "pace": 0.05, "notes": [], "cut": False}
OWN = 3.0  # seconds for which the GPU shows the work of the speech that was just made


def gpu_busy():
    """Tells whether the GPU is working now. Ask before making speech, which uses it too."""
    try:
        found = subprocess.run(["/usr/sbin/ioreg", "-r", "-d", "1", "-c", "IOAccelerator", "-w0"], capture_output=True, text=True, timeout=1).stdout
    except (OSError, subprocess.TimeoutExpired):
        return False
    return any(int(use) > 50 for use in re.findall(r'"Device Utilization %"=(\d+)', found))


def takes(model, text, hurry=False):
    """Yields a reply sentence by sentence, each as its text and then its sound; in a hurry none of it is heard before all is made.

    The model continues from the sound it just made, so within one take the voice drifts away from the
    sample: by the third sentence it is another person. Every sentence therefore starts from the sample
    again, and is made again until it sounds like the sample or the time is up; the most alike is kept.
    """
    speed = SPEED
    asked, started, given, pause = time.time(), None, 0.0, 0.0
    pace = 0.05  # seconds a take needs for each character, on the safe side
    busy = hurry  # whether another program has been slowing this reply down
    slow["pace"], slow["notes"] = 0.05, ["whole reply first" if hurry else "heard while made"]
    for sentence in sentences(text):
        begun, best, tries = time.time(), None, 0
        waits = hurry or not started  # nothing is being heard, so the first try is always made
        first = begin(model, sentence) if waits and not hurry else None  # people are waiting for it: it is heard while it is made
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
    """Yields the sound of one sentence `speed` times as fast at the same pitch, piece by piece as it comes (WSOLA).

    Windows are cut from the sound `speed` times further apart than they are laid down. Each is moved by up to SEEK to where it
    best fits how the window before it went on, so that they join without beats. Before the first window and after the middle of
    the last one the sound is played as it is, so nothing of its beginning or end is lost.

    Args:
        pieces: The sound of one sentence, piece by piece.
        speed: How much faster it is heard; 1 gives the pieces as they are.
    """
    if speed == 1:
        yield from pieces
        return
    size, hop = STRETCH, STRETCH // 2
    window = np.hanning(size + 1)[:-1].astype(np.float32)  # two of them half a window apart add up to one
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
        ready = frame * hop  # what no later window adds to
        if end:
            out = np.concatenate([out[:ready], sound[last + hop:] if last is not None else sound])
            ready = len(out)
        if ready > given:
            yield out[given:ready].copy()
            given = ready


def begin(model, sentence):
    """Finds a take of the first sentence that begins like the sample, and gives it while the rest of it is still being made.

    The first START seconds of a take tell how the whole will score (0.88 between the two over 24 takes; its first 1.2 s do not,
    0.29). So a take that begins as another voice is dropped there and another is made, which costs a second and not the whole
    sentence. When none begins well in CHOOSE seconds, the one that began best is made again and given.

    Returns:
        Its sound piece by piece, the seconds its beginning took to make, and how it came about, for the record.
    """
    which, asked, best = language(sentence), time.time(), None
    for attempt in range(6):
        if best and time.time() - asked > CHOOSE:
            break
        tried, stream, head = time.time(), take(model, sentence, attempt), []
        for audio in stream:
            head.append(audio)
            if sum(map(len, head)) >= START * RATE:
                break
        if not head:
            continue
        score, took = likeness(model, np.concatenate(head)[:int(START * RATE)], which), time.time() - tried
        if best is None or score > best[0]:
            best = (score, attempt)
        if score > BEGINS_WELL:
            # Made slower than it is heard, as when another program keeps the GPU busy, it would break up: then all of it is made first.
            rest = list(stream) if took > BUSY + sum(map(len, head)) / RATE / 2 else stream
            return chain([np.concatenate(head)], rest), took, "%d beginnings, %.1f" % (attempt + 1, score)
        stream.close()
    if best is None:
        return iter(()), 0.0, "silent"
    return take(model, sentence, best[1]), 0.0, "none began well, best %.1f" % best[0]


def opening(model, sentence, busy):
    """Yields the first take while it is being made, so it cannot be compared with others.

    Judging it by its first sounds was tried: they do not tell the pitch of the rest.
    """
    for attempt in range(4):  # a very short text now and then comes out silent
        begun, stream = time.time(), take(model, sentence, attempt)
        audio = next(stream, None)
        if audio is None:
            continue
        # When another program keeps the GPU busy, speech is made slower than it is heard and breaks
        # up. The first piece then comes late, so the whole sentence is made before any is played.
        if busy or time.time() - begun > BUSY:
            stream = list(stream)
        yield audio
        yield from stream
        return


def likeness(model, audio, which):
    """Scores a take by its worst half: the same speaker and pitch as the sample, neither flat nor overacted.

    Pitch alone picked the flattest take every time, which sounded like a machine.
    """
    import mlx.core as mx

    def speaker(samples):
        found = np.asarray(model.extract_speaker_embedding(mx.array(samples.astype(np.float32)))).reshape(-1)
        return found / np.linalg.norm(found)

    if (which, id(model)) not in SAMPLES:  # each model hears the voice with its own ears
        SAMPLES[which, id(model)] = speaker(sample(which))
    middle = len(audio) // 2
    halves = [audio[:middle], audio[middle:]] if len(audio) > 3 * RATE else [audio]
    target = pitch(sample(which))
    # 0.01 of likeness weighs as much as one semitone.
    alike = min(100 * float(speaker(half) @ SAMPLES[which, id(model)]) - abs(12 * np.log2(pitch(half) / target)) for half in halves)
    found = pitches(audio)
    moves = np.std(12 * np.log2(found / np.median(found)))
    return alike - 3 * max(0, LIVELY[0] - moves, moves - LIVELY[1])


SAMPLES = {}


def pitch(samples):
    """Returns the median pitch in Hz."""
    return float(np.median(pitches(samples)))


def pitches(samples):
    """Returns the pitch in Hz along the samples."""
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


def take(model, text, attempt):
    """Yields one try at a sentence, piece by piece, with its long silences cut short."""
    step, quiet, rest = RATE // 100, 0, np.zeros(0, dtype=np.float32)
    for audio in spoken(model, text, attempt):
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


# Names the model does not read right by itself, and how each is written for it: "VLA" came out as one word, and "V L A" or "V.L.A." did not help.
SPELLED = {
    "English": [(r"\bV[-. ]?L[-. ]?A(?=s?\b)", "vee ell ay"), (r"\bV[-. ]?L[-. ]?M(?=s?\b)", "vee ell em"), (r"\bW[-. ]?A[-. ]?M(?=s?\b)", "wam")],
    "Korean": [(r"\bWAM", "왬"), (r"더블유\s?에이\s?엠", "왬"), (r"\bVLA", "브이엘에이"), (r"(\bpi|π|피아이)\s?(0|제로|영)", "파이 제로")],
}


def spelled(text):
    """Returns a sentence with the names in SPELLED written as they are said."""
    for name, said in SPELLED[language(text)]:
        text = re.sub(name, said, text)
    return text


def spoken(model, text, attempt, spare=False):
    """Yields one try at a sentence, piece by piece, at one loudness and without the silence around it.

    Args:
        model: The model of the language of the text.
        text: The sentence.
        attempt: Which try it is, from 0; each sounds different, and the same number gives the same sound again.
        spare: Whether this is the other model already, asked because the first had no sound for it.
    """
    import mlx.core as mx

    voice = VOICES[language(text)]
    mx.random.seed(voice["seed"] + attempt)
    parts = model.generate(text=spelled(text), ref_audio=path(language(text)), ref_text=voice["text"], lang_code=language(text),
                           stream=True, streaming_interval=PIECE, temperature=voice["temperature"],
                           max_tokens=40 + 4 * len(text))  # far more than needed, in case it never ends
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
            # Leaves room for a soft first consonant, and fades in so that the cut does not click.
            held = audio[max(0, loud[0] - int(0.08 * RATE)):].copy()
            fade = min(len(held), int(0.02 * RATE))
            held[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
            continue
        # One piece is held back: the next one helps judge the level, and the last one is trimmed.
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
        yield from spoken(SPARE[id(model)], text, attempt, spare=True)


class Player:
    def __init__(self):
        self.process = subprocess.Popen(
            ["ffplay", "-loglevel", "quiet", "-nodisp", "-autoexit", "-probesize", "32", "-analyzeduration", "0",
             "-f", "f32le", "-ar", str(RATE), "-ch_layout", "mono", "-i", "-"], stdin=subprocess.PIPE)

    def play(self, audio):
        self.process.stdin.write(np.clip(audio * VOLUME, -1, 1).astype(np.float32).tobytes())
        self.process.stdin.flush()

    def finish(self):
        # ffplay exits before its last buffer is heard, so end on silence.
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
