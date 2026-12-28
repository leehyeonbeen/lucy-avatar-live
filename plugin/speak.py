"""Read Korean or English text aloud, playing it while it is still being made.

Quick test (after install.sh --voice): local/voice/speak "The next bus leaves at one. Go five minutes early."
Write numbers and English the way they are said: "오 분", "뱅크 오브 아메리카".
"""
import os
import re
import subprocess
import sys
import time
from itertools import chain

import numpy as np

# Everything is spoken in the voice of these samples, one recording made with Qwen3-TTS VoiceDesign.
# Its manner is copied too: with questions in the sample, plain statements sounded like questions.
# Speaking a new sample with this one changes the voice, so cut or replace the original recording.
#
# model: the Qwen3-TTS Base version that copies the sample. Five were measured on the same sentences (1.7B in 16, 8 and 4 bits,
# 0.6B in 16 and 8), and each language has the one that sounded most like its sample and was faster than 1.7B in 16 bits.
# tempo: speed against how the voice speaks by itself.
# temperature, seed: chosen by ear and by measuring ten replies; others garbled or dropped words.
TEXT = "오늘은 급한 거 없어. 다음 버스는 한 시에 와. 천천히 준비하면 돼. 끝나면 내가 말해 줄게."
VOICES = {
    # voice.wav is the voice for everything but Korean. It says the same in Japanese, so that her English has a Japanese accent and
    # not a Korean one: it was said once by this model from the Korean recording (with "왔네. " before it), as Japanese, with these
    # numbers. Heard beside the Korean recording it is the same voice (97.5 by likeness()).
    # 1.7B in 8 bits: a quarter faster than in 16 and scored the same. The small one is less alike here (10 of 12 takes began well).
    "English": {"model": "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit", "file": "voice.wav", "text": "来たね。今日は急ぎのものはないよ。次のバスは一時に来る。ゆっくり準備すればいい。終わったら私が言うから。", "tempo": 1.0, "temperature": 0.6, "seed": 0},
    # Korean has the original recording. Without that file it is spoken from voice.wav. Others made from a description were tried
    # (VoiceDesign, "cool, soft, delicate, even"): none was more even from sentence to sentence, and by ear this one is better.
    # The small one: 30 % faster than 1.7B and steadier in Korean. All 24 takes began like the sample; of 1.7B's, 18 did.
    "Korean": {"model": "mlx-community/Qwen3-TTS-12Hz-0.6B-Base-bf16", "file": "voice-ko.wav", "text": TEXT, "tempo": 1.05, "temperature": 0.6, "seed": 0},
}
if not os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), VOICES["Korean"]["file"])):
    VOICES["Korean"] = VOICES["English"]
RATE = 24000
LOUDNESS = 0.08  # level of the speech, about -22 dB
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
PIECE = 0.5  # seconds of speech made before the first is played; it is made 4 times faster than heard


# For each model the other one, which says a sentence the first has no sound for. The small one stays silent at many short Korean
# sentences (21 of 36 takes of twelve; 1.7B at 4, all of them at one or two words), and such a sentence was then left out.
SPARE = {}


def load():
    """Returns the model of each language, by its name in VOICES."""
    from mlx_audio.tts.utils import load_model

    loaded = {}
    for voice in VOICES.values():
        if voice["model"] not in loaded:
            loaded[voice["model"]] = load_model(voice["model"])
    models = {which: loaded[voice["model"]] for which, voice in VOICES.items()}
    for model in loaded.values():
        SPARE[id(model)] = next((other for other in loaded.values() if other is not model), None)
    for text in ("네.", "Yes."):  # the first run compiles
        for _ in pieces(models, text):
            pass
    slow["last"] = 0.0  # compiling is slow whatever the GPU does
    return models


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


# last: when speech was last made too slowly. made: when any was last made. pace: the slowest take of the last reply, in seconds
# for each character. notes: how each of its sentences came about, for the record of what was said.
slow = {"last": 0.0, "made": 0.0, "pace": 0.05, "notes": []}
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
    tempo = VOICES[language(text)]["tempo"]
    asked, started, given, pause = time.time(), None, 0.0, 0.0
    pace = 0.05  # seconds a take needs for each character, on the safe side
    busy = hurry  # whether another program has been slowing this reply down
    slow["pace"], slow["notes"] = 0.05, ["whole reply first" if hurry else "heard while made"]
    for sentence in sentences(text):
        begun, best, tries = time.time(), None, 0
        waits = hurry or not started  # nothing is being heard, so the first try is always made
        first = begin(model, sentence) if waits and not hurry else None  # people are waiting for it: it is heard while it is made
        spare = CHOOSE_BUSY - (begun - asked) if hurry else given / tempo - (begun - (started or begun))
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
                score = likeness(model, audio, language(text))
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
        for audio in [best[1]] if best else first[0] if first else opening(model, sentence, busy):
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

    if which not in SAMPLES:
        SAMPLES[which] = speaker(sample(which))
    middle = len(audio) // 2
    halves = [audio[:middle], audio[middle:]] if len(audio) > 3 * RATE else [audio]
    target = pitch(sample(which))
    # 0.01 of likeness weighs as much as one semitone.
    alike = min(100 * float(speaker(half) @ SAMPLES[which]) - abs(12 * np.log2(pitch(half) / target)) for half in halves)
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
    parts = model.generate(text=text, ref_audio=path(language(text)), ref_text=voice["text"], lang_code=language(text),
                           stream=True, streaming_interval=PIECE, temperature=voice["temperature"],
                           max_tokens=40 + 4 * len(text))  # far more than needed, in case it never ends
    held, energy, samples, gain = None, 0.0, 0, None
    for part in parts:
        audio = np.asarray(part.audio, dtype=np.float32).reshape(-1)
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
        yield np.clip(held * np.linspace(gain or target, target, len(held), dtype=np.float32), -1, 1)
        held, gain = audio, target
    if held is not None:
        target = LOUDNESS / np.sqrt(energy / samples)
        loud = np.flatnonzero(np.abs(held) > 0.02)
        held = held[:loud[-1] + int(0.04 * RATE)] if len(loud) else held[:0]
        if len(held) or gain:
            yield np.clip(held * np.linspace(gain or target, target, len(held), dtype=np.float32), -1, 1)
    elif SPARE.get(id(model)) is not None and not spare:
        yield from spoken(SPARE[id(model)], text, attempt, spare=True)


class Player:
    def __init__(self, language):
        tempo = ["-af", f"atempo={VOICES[language]['tempo']}"]
        self.process = subprocess.Popen(
            ["ffplay", "-loglevel", "quiet", "-nodisp", "-autoexit", "-probesize", "32", "-analyzeduration", "0",
             "-f", "f32le", "-ar", str(RATE), "-ch_layout", "mono", "-i", "-", *tempo], stdin=subprocess.PIPE)

    def play(self, audio):
        self.process.stdin.write(audio.tobytes())
        self.process.stdin.flush()

    def finish(self):
        # ffplay exits before its last buffer is heard, so end on silence.
        self.process.stdin.write(bytes(4 * int(0.8 * RATE)))
        self.process.stdin.close()


if __name__ == "__main__":
    text = " ".join(sys.argv[1:]).strip()
    model, player = load(), Player(language(text))
    for audio in pieces(model, text):
        if not isinstance(audio, str):
            player.play(audio)
    player.finish()
    player.process.wait()
