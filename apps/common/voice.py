"""The voice behind Read and Talk. JSON commands, one per line, by "do":

read (text, caption, note, alarm, firm)   alarm: it tells of something wrong: its caption says so, and no newer one pushes it away, only a stop; else left out if a newer one comes before it is heard; one that is heard ends with its sentence
                      firm: where she is now. It does not wait for its turn: what she says goes on until its first sound is made, then that is cut off
                      and it is heard at once, and all that waited before it is left out. What comes after it is said after it. Only a stop, a pass or a newer one of these leaves it out
                      A note waits for its turn; once it is made, no other note pushes it away
due                   a reply is being written: a note that is not heard yet is left out
pass                  what she had to say before is left out in the same way
remark (text, caption, alarm)  said at once or not at all
stop, talk, quiet, done
deaf                  Talk ends, but what she says goes on
drop                  the sentence that is being said was sent already
turns (on)            in Talk, whether she hears nothing from the end of a sentence to the end of the answer
speed (value)         0.8 to 1.2
pause (value)         seconds of silence that end a sentence
volume (value)        0 to 1.6
ears (played)         whether what this Mac plays is taken out of the microphone; else it is a plain one
models (mode)

It writes status, begun, caption, hearing, said, lip, error, yields: whether the user may break in now, and broke: the user did, and she stopped.
"""
import collections
import contextlib
import difflib
import json
import os
import queue
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import wave

import numpy as np

import speak
from speaker import BLOCK, RING, Speaker, output


HEX = os.environ.get("HEX_APPLICATION_SUPPORT_DIR") or os.path.expanduser("~/Library/Application Support/hex")
SPOKEN, KEEP = os.path.join(os.environ["VOICE_HOME"], "spoken"), 10

RATE, FRAME = 16000, 512  # 32 ms, as Silero VAD takes
TEN = 160  # 10 ms, as WebRTC's echo canceller takes
VAD = "mlx-community/silero-vad"
START_FRAMES = 3  # 0.1 s
ENDS = 3.0  # seconds of silence that end a sentence, unless "pause" tells another
KEEP_FRAMES = 16  # 0.5 s
LIVE_FRAMES = 25  # 0.8 s
TAIL_FRAMES = 12  # 0.4 s
SURE_FRAMES = 8  # 0.25 s of speech before it is shown
HEX_TAKES = 120  # s; a model that is loaded for the first time may need most of it
DOUBT_FRAMES = 30  # 1 s of silence, then a sound without words is over
BREAK_FRAMES = 10  # 0.3 s of speech stop her
COUGH_FRAMES = 12  # 0.4 s of silence, then it was no speech that stops her
SETTLES = 2.0  # seconds she is heard until her voice is taken out of what the microphone hears
STALLS = 3.0  # seconds without a sound from the ears, which write without a pause: then they are opened again
STARTS = 1.0  # seconds: ears that work give their first sound 0.1 s after they are started
AGAIN = 5.0, 60.0  # seconds: how long after they went silent the ears are tried again, twice as long each time, and at most

lines = queue.Queue()  # (generation, text, caption, note or "remark", number); None ends a reply
made = queue.Queue()  # (generation, text, samples, note, number); None ends a reply
talking = threading.Event()
one_talk = threading.Lock()  # off and on again must not open two microphones
one_line = threading.Lock()  # two threads that write at once would share a line, and it would be thrown away
PLAIN = float("-inf")
state = {"status": "", "loading": False, "generation": 0, "player": None, "making": "", "hush": 0.0, "newest": 0, "asked": 0.0, "remark": False, "live": "", "wrong": "", "turns": False, "played": True, "owed": 0.0, "turn": False, "passed": 0, "answer": 0, "playing": (False, 0), "next": 0, "due": 0, "done": 0, "heard": 0, "ears": PLAIN, "saying": "", "broke": "", "yields": False, "cuts": 0, "moved": (-1, 0, 0)}  # making: the status while sound is made, or ""; answer: number of the newest text that is no note; playing: (note, number); next: of the note that is made; due: of the reply that comes or came last; done: of the last text that is over; hush: until when the room rings with her voice; heard: grows with each sentence and with drop; ears: seconds of her voice they have heard, PLAIN for a microphone that hears her too; saying: her text; broke: the one the user broke into; cuts: number of the newest firm text, older ones are left out; moved: (generation before the cut, its number, generation after it)
LATE = 1.5  # seconds
HUSH = 0.4  # seconds
OWED = 130  # seconds, longer than an answer may take


def invites():
    """Whether the user may break in on what she says, which may not be heard yet."""
    return state["ears"] >= SETTLES and isinstance(state["player"], SyncedPlayer) and state["playing"][0] != "remark"


def yields():
    player = state["player"]  # it may be gone a moment later
    return invites() and getattr(player, "began", False)


def tell_yields(over=False):
    """over: Talk ends. While she is silent nothing is told: her sign would change once more before it goes."""
    now = invites()
    if now != state["yields"] and (now or over or state["player"] is not None):
        state["yields"] = now
        write({"yields": now})


def muted():
    """Whether the microphone may hear her own voice, or it is her turn."""
    player, now = state["player"], time.monotonic()
    if state["ears"] > PLAIN and state["turn"] or yields():
        return False
    if player is not None and not (isinstance(player, SyncedPlayer) and now > player.rings()):
        return True
    return now < max(state["hush"], state["owed"])


recordings = set()  # files of what the user says, while Hex listens to them


def leave():
    """Ends the program at once, but leaves no sound of the user behind."""
    for file in list(recordings):
        try:
            os.remove(file)
        except OSError:
            pass
    os._exit(0)


def write(message):
    try:
        with one_line:
            sys.stdout.write(json.dumps(message, ensure_ascii=False) + "\n")
            sys.stdout.flush()
    except BrokenPipeError:
        leave()  # her window is gone


class LipStream:
    """Turns sound into mouth levels, at the pace it is played."""

    STEP = 0.05

    def __init__(self):
        self.lock = threading.Lock()
        self.queue = []
        self.end = 0.0
        self.last = -1.0
        threading.Thread(target=self.run, daemon=True).start()

    def push(self, audio):
        step = max(1, int(self.STEP * speak.RATE))
        with self.lock:
            start = max(time.monotonic(), self.end)
            count = len(audio) // step
            for i in range(count):
                seg = audio[i * step:(i + 1) * step]
                rms = float(np.sqrt(np.mean(seg ** 2)))
                level = min(1.0, max(0.0, (rms - 0.008) / 0.085)) ** 0.6
                self.queue.append((start + i * step / speak.RATE, level))
            self.end = start + len(audio) / speak.RATE

    def clear(self):
        with self.lock:
            self.queue.clear()
            self.end = 0.0
        self.emit(0.0, force=True)

    def run(self):
        while True:
            now = time.monotonic()
            item = None
            with self.lock:
                if self.queue and self.queue[0][0] <= now:
                    item = self.queue.pop(0)
            if item is None:
                time.sleep(0.008)
                continue
            self.emit(item[1])

    def emit(self, level, force=False):
        level = round(level, 2)
        if not force and abs(level - self.last) < 0.03 and level > 0.0:
            return
        if level == self.last and not force:
            return
        self.last = level
        emit_lip(level, force)


_LIP_LOCK = threading.Lock()
_LIP_LAST = 0.0


def vowel(block):
    """How close a sound is to "ee" and to "oo", 0 to 1."""
    power = np.abs(np.fft.rfft(block * np.hanning(len(block)))) ** 2
    hz = np.fft.rfftfreq(len(block), 1 / speak.RATE)
    low, mid, high = (power[(hz >= a) & (hz < b)].sum() + 1e-9 for a, b in ((150, 650), (700, 1500), (1900, 3600)))
    front, opened = np.log10(high / mid), np.log10(mid / low)
    wide = np.clip((front + 0.6) / 1.6, 0, 1)
    rounded = np.clip((-1.5 - front) / 1.2, 0, 1) * np.clip((-0.6 - opened) / 0.5, 0, 1)
    return round(float(wide), 2), round(float(rounded), 2)


def emit_lip(level, force=False, shape=(0.0, 0.0)):
    """Writes a lip level, repeats only if forced."""
    global _LIP_LAST
    level = round(float(level), 2)
    with _LIP_LOCK:
        if not force and level == _LIP_LAST:
            return
        _LIP_LAST = level
    write({"lip": level, "wide": shape[0], "round": shape[1]})


LIP = LipStream()


alarms = set()  # (note, number) of what tells of something wrong
firm = set()  # (note, number) of what cuts in, see read


def put_caption(words):
    """Writes the caption of what she says now."""
    write({"caption": words, **({"alarm": True} if state["playing"] in alarms else {})})


def trace(word):
    """Notes in spoken/player.log how a text ended."""
    try:
        os.makedirs(SPOKEN, exist_ok=True)
        name = os.path.join(SPOKEN, "player.log")
        if os.path.exists(name) and os.path.getsize(name) > 64000:
            with open(name, encoding="utf8") as file:
                kept = file.readlines()
            with open(name, "w", encoding="utf8") as file:
                file.writelines(kept[len(kept) // 2:])
        with open(name, "a", encoding="utf8") as file:
            file.write(time.strftime("%m%d-%H%M%S ") + word + "\n")
    except Exception:
        pass


class SyncedPlayer:
    """Plays samples and writes the lip levels of what is really heard."""

    BLOCK = BLOCK
    AHEAD = 0.8  # seconds given to the speaker before they are heard: the model may hold up this program that long
    FADE = int(0.005 * speak.RATE)
    LEAD = 0.1  # seconds; words that come after their sound look late, and the way to her window takes some of it

    def __init__(self):
        self.q = queue.Queue()
        self.feeder, self.shows, self.words = None, collections.deque(), collections.deque()  # (when it is heard, level, shape); (when, words)
        self.end = self.until = 0.0  # the last sample given, and when it is heard
        self.empty, self.gone, self.began = True, False, False  # empty: the last block ended with nothing to say; gone: the speaker is
        self.current = None
        self.given, self.begins, self.starts = 0, False, collections.deque()  # blocks; whether a sentence begins in the last one; (when, block) of those
        self.lock = threading.Lock()
        self.stream = None
        self.ending, self.silent, self.late = False, None, 0.0  # silent: since when nothing is heard
        self.closed = False
        self.queued = 0
        self.dry = 0.0  # seconds in which the next phrase was not there yet
        self.leaving = self.left = False
        self.gain = 1.0  # of limited()

    def open(self):
        """Opened while the first words are made, they are heard at once."""
        if self.stream is None:
            self.stream = Speaker()
            self.until = time.monotonic() + RING
            self.feeder = threading.Thread(target=self._feed, daemon=True)
            self.feeder.start()

    def _feed(self):
        block, closed = np.zeros((self.BLOCK, 1), dtype=np.float32), False
        while not closed:
            now = time.monotonic()
            while self.shows and self.shows[0][0] <= now:
                _, level, shape = self.shows.popleft()
                emit_lip(level, shape=shape)
            while self.words and self.words[0][0] - self.LEAD <= now:
                put_caption(self.words.popleft()[1])
            # Filled up with silence before it must be, a word would be torn.
            waits = self.queued < self.BLOCK and self.until - now > 0.1 and not self.ending
            if not self.closed and (waits or self.until - now > self.AHEAD):
                time.sleep(0.005)
                continue
            closed = self.closed
            show = self._fill(block)
            if not show:
                time.sleep(0.005)
                continue
            try:
                self.stream.write(block)
            except OSError:  # the speaker is gone
                self.gone = True
                self._empty()
                return
            if self.began and not self.ending:
                self.dry += max(0.0, now - self.until)
            self.began, heard = True, max(now, self.until)
            self.until = heard + self.BLOCK / speak.RATE
            words, *look = show
            self.shows.append((heard, *look))
            if self.begins:
                self.starts.append((heard, self.given))
            self.given += 1
            if words:
                self.words.append((heard, words))
            if self.empty:
                self.shows.append((self.until, 0.0, (0.0, 0.0)))

    def _empty(self):
        """Returns how many samples are not heard any more."""
        with self.lock:
            while not self.q.empty():
                self.q.get_nowait()
            self.current = None
            left, self.queued = self.queued, 0
        return left

    def play(self, audio, caption=("", False)):
        """caption: what is shown from this sound on, or "", and whether a sentence begins with it."""
        if self.closed or self.gone:  # stopped meanwhile: the stream would never be closed
            return
        a = np.asarray(audio, dtype=np.float32).reshape(-1).copy()
        with self.lock:
            self.left = self.left or self.leaving and caption[1]
            if self.left:
                return
            self.queued += len(a)
            self.q.put((a, caption))
        self.open()

    def leave_rest(self):
        """Leaves out what comes after the sentence that is heard."""
        with self.lock:
            soon = time.monotonic() + 0.25  # what the speaker has taken already cannot be left out
            start = next((start for start in list(self.starts) if start[0] > soon), None)
            if start and not self.left and self.stream:  # a stop closes it meanwhile
                self.stream.leave(start[1])
                self.until, self.left = start[0], True
                self.queued -= 0 if self.current is None else len(self.current)
                self.current = None
                for due in (self.shows, self.words):
                    while due and due[-1][0] >= start[0]:
                        due.pop()
            self.leaving, parts = True, []
            while not self.q.empty():
                parts.append(self.q.get_nowait())
            for sound, caption in parts:
                self.left = self.left or caption is not False and caption[1]
                if self.left and caption is not False:
                    self.queued -= len(sound)
                else:
                    self.q.put((sound, caption))

    def _fill(self, outdata):
        """Returns the words that begin, the lip level and its shape, or None if there is nothing to say."""
        frames = len(outdata)
        need, chunks, words, self.begins = frames, [], None, False
        with self.lock:
            while need > 0:
                if self.current is None or len(self.current) == 0:
                    try:
                        self.current, caption = self.q.get_nowait()
                    except queue.Empty:
                        self.current = None
                        break
                    words = caption and caption[0] or words
                    self.begins = self.begins or bool(caption and caption[1])
                take = min(need, len(self.current))
                chunks.append(self.current[:take])
                self.current = self.current[take:]
                need -= take
            self.queued = max(0, self.queued - (frames - need))
        if not chunks and self.end == 0:
            return None
        data = np.concatenate(chunks) if chunks else np.zeros(0, dtype=np.float32)
        if self.empty and len(data):
            data[:self.FADE] *= np.linspace(0, 1, self.FADE, dtype=np.float32)[:len(data)]
        self.empty = len(data) < frames
        if self.empty:
            gone = np.zeros(frames - len(data), dtype=np.float32)
            gone[:self.FADE] = (data[-1] if len(data) else self.end) * np.linspace(1, 0, self.FADE, dtype=np.float32)[:len(gone)]
            data = np.concatenate([data, gone])
        self.end = data[-1]
        self.silent = None if np.any(data) else self.silent or max(time.monotonic(), self.until)
        outdata[:, 0] = self.limited(data * speak.VOLUME * speak.TURNED)
        rms = float(np.sqrt(np.mean(data ** 2)))
        level = min(1.0, max(0.0, (rms - 0.008) / 0.085)) ** 0.6
        return words, level, vowel(data) if level > 0 else (0.0, 0.0)

    def limited(self, samples):
        """Turns a block down as far as its loudest sample asks, and slowly up again: only bent (rounded()), a loud syllable sounded torn."""
        peak = float(np.abs(samples).max())
        need = min(1.0, CEILING / peak) if peak else 1.0
        if need < self.gain:
            curve = np.full(len(samples), need, dtype=np.float32)
            curve[:ATTACK] = np.linspace(self.gain, need, ATTACK, dtype=np.float32)[:len(curve)]
        else:
            curve = np.linspace(self.gain, min(need, self.gain * RELEASE), len(samples), dtype=np.float32)
        self.gain = float(curve[-1])
        return rounded(samples * curve)

    def rings(self):
        """Until when the room rings with her voice: HUSH after its last sound, though closing takes longer."""
        if not self.ending or self.silent is None:
            return float("inf")
        return self.silent + self.late + HUSH

    def finish(self):
        # Wireless earphones play late: closed too soon, the last word is cut off.
        late = self.late = float(getattr(self.stream, "latency", 0) or 0)
        self.ending = True
        silence = np.zeros(int(max(0.3, 0.1 + min(1.0, late)) * speak.RATE), dtype=np.float32)
        with self.lock:
            self.queued += len(silence)
            self.q.put((silence, False))
        started = time.monotonic()
        while time.monotonic() - started < 12.0:
            with self.lock:
                empty = self.queued <= 0 and (self.current is None or len(self.current) == 0)
            if self.gone or empty and self.until - time.monotonic() < RING:
                break
            time.sleep(0.02)
        told = self.close()
        trace(f"finished: {told}, {late:.2f} s behind, waited {time.monotonic() - started:.2f} s, between phrases {self.dry:.2f} s")

    def close(self):
        if self.closed:
            return
        self.closed = True
        if self.feeder:
            self.feeder.join(1.0)
        st, self.stream, told = self.stream, None, None
        if st is not None:
            try:
                told = (st.abort if self.gone else st.stop)()  # stop: what it has ready is still heard
            except Exception:
                pass
        emit_lip(0.0, True)
        return told

    def cancel(self):
        left, stream = self._empty(), self.stream
        if stream:
            try:
                stream.leave(0)
            except OSError:
                self.gone = True
        for due in (self.shows, self.words):
            due.clear()
        self.close()
        trace(f"stopped with {left / speak.RATE:.2f} s unheard")

def status(word):
    if state["loading"] and word in ("ready", "listening", "voicing"):
        word = "loading"
    if state["status"] != word:
        state["status"] = word
        write({"status": word})


def speakable(text):
    text = re.sub(r"```.*?(```|$)", " ", text, flags=re.S)
    text = "\n".join(l for l in text.split("\n") if not l.lstrip().startswith("|"))
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"https?://\S+", " ", text)
    text = re.sub(r"[*_`#>~]|[\U0001F000-\U0001FAFF☀-➿]", "", text)
    text = re.sub(r"\s+", " ", text).strip(" -")
    return text if re.search(r"[0-9A-Za-z가-힣ぁ-んァ-ヶー一-龯]", text) else ""


def stop_reading():
    state["generation"] += 1
    state["remark"] = False
    alarms.clear()
    firm.clear()
    state["cuts"] = 0
    LIP.clear()
    player = state["player"]
    if player:
        if hasattr(player, "cancel"):
            player.cancel()
        elif getattr(player, "process", None):
            player.process.kill()
    made.put((None, "", None, "remark", 0))  # play() closes what it opened


def hush():
    stop_reading()
    state["player"] = None
    state["owed"], state["hush"] = 0.0, time.monotonic() + HUSH


def cut_in(key):
    """The first sound of a firm line is made: what she says ends here. Returns the generation it and all after it go on in."""
    alarm, old = key in alarms, state["generation"]
    hush()
    firm.add(key)
    if alarm:
        alarms.add(key)
    state["moved"] = old, key[1], state["generation"]
    write({"cut": True})
    return state["generation"]


def outdated(note, number):
    """Whether something newer is to be said. A note is no reason to leave out a reply."""
    if (note, number) in alarms:
        return False
    if note == "remark":
        return number < state["newest"]
    if number <= state["passed"]:
        return True
    if (note, number) in firm:
        return False
    if note:
        return number < state["due"] or number < state["newest"] and number != state["next"]
    return number < state["answer"]


def leave_rest():
    player, playing = state["player"], state["playing"]
    if isinstance(player, SyncedPlayer) and playing[0] != "remark" and outdated(*playing):
        player.leave_rest()


def loaded():
    state["loading"] = False
    if state["status"] == "loading":
        status("listening" if talking.is_set() else "ready")


def make(model):
    """Turns queued texts into sound, ahead of what is heard."""
    given = 0  # the last text that went to play() to its end
    while True:
        item = lines.get()
        if item[0] == "models":
            speak.use(item[1])
            loaded()
            continue
        generation, text, caption, note, number = item
        if generation == state["moved"][0] and number >= state["moved"][1]:
            generation = state["moved"][2]  # it came after the line that cut in
        if generation != state["generation"]:
            continue
        cuts = text is not None and (note, number) in firm
        if cuts and state["cuts"] == number:
            state["cuts"] = 0
        if text is None:
            if note != "remark":
                given = number
            made.put((generation, text, None, note, number))
            continue
        # Made at once, each note would be pushed away by the next before it is heard.
        while note is True and not cuts and state["done"] < given and generation == state["generation"] and not outdated(note, number):
            time.sleep(0.05)
        if generation != state["generation"] or outdated(note, number):
            continue
        if note is True:
            state["next"] = number
        if note == "remark":
            if time.monotonic() - state["asked"] < LATE:
                state["making"] = "making"
                if state["status"] in ("ready", "listening"):
                    status("making")
                made.put((generation, text, ("", True), note, number))
                audio = speak.line(model, text)
                state["making"] = ""
                parts = [audio[i:i + speak.RATE // 2] for i in range(0, len(audio), speak.RATE // 2)]  # phrases() finds one rest in each
                for piece in speak.paced(speak.worded(speak.phrases(parts, 1, lambda whole: False), text, caption, 1 / speak.tempo(text)), 1) if len(audio) else []:
                    made.put((generation, text, piece, note, number))
            else:
                alarms.discard((note, number))
            continue
        state["making"] = "" if note else "voicing"
        if not note and state["status"] in ("ready", "listening", "working"):
            status("voicing")
        said = []

        def unwanted(whole):  # whole: at the end of a sentence
            return generation != state["generation"] or state["cuts"] > number or outdated(note, number) and (whole or state["playing"][1] != number)

        waits = []  # of a line that cuts in, until its first sound is made
        for audio in speak.pieces(model, text, unwanted, caption):
            if unwanted(isinstance(audio, tuple) and audio[1]):
                break
            if not isinstance(audio, tuple):
                said.append(audio)
            if cuts:
                waits.append(audio)
                if isinstance(audio, tuple):
                    continue
                generation, cuts = cut_in((note, number)), False
                for one in waits:
                    made.put((generation, text, one, note, number))
                continue
            made.put((generation, text, audio, note, number))
        state["making"] = ""
        keep(text, caption, said)


def play():
    """Plays what was made, one text after the other."""
    last = opened = None
    words = "", False  # for the next sound, see SyncedPlayer.play()
    skip = False
    while True:
        generation, text, audio, note, number = made.get()
        if opened and (audio is None or generation != state["generation"]):
            opened.close()
            opened = None
        if generation != state["generation"]:
            if audio is None and note != "remark":
                state["done"] = number
            continue
        player = state["player"]
        if isinstance(audio, tuple):
            words = audio[0] or words[0], audio[1] or words[1]
            if player is None and opened is None:
                opened, since = SyncedPlayer(), time.monotonic()
                try:
                    opened.open()
                except Exception:
                    opened = None
                if time.monotonic() - since > 1:
                    trace(f"the speaker took {time.monotonic() - since:.1f} s to open")
            continue
        if audio is not None:
            if note == "remark":
                skip = outdated(note, number)
            elif number != last:
                last = number
                skip = outdated(note, number)
                write({"begun": True})
            if skip:
                continue
            if player is None:
                if note == "remark" and state["turn"]:
                    continue
                since = time.monotonic()
                while state["turn"] and generation == state["generation"]:
                    time.sleep(0.05)
                if time.monotonic() - since > 1:
                    trace(f"a line waited {time.monotonic() - since:.1f} s for the end of what the user said")
                skip = note != "remark" and outdated(note, number)
                if skip or generation != state["generation"]:
                    continue
                state["playing"], state["saying"] = (note, number), text
                player, opened = opened or SyncedPlayer(), None
                state["player"] = player
            tell_yields()  # first, or the sign would change twice
            status("remark" if note == "remark" else "speaking")
            try:
                if isinstance(player, SyncedPlayer):
                    player.play(audio, words)
                else:
                    if words[0]:
                        put_caption(words[0])
                    player.play(audio)
                    LIP.push(audio)
                words = "", False
            except BrokenPipeError:
                pass
            except Exception:
                try:
                    player.close()
                except Exception:
                    pass
                player = state["player"] = speak.Player()
                try:
                    player.play(audio)
                    LIP.push(audio)
                except BrokenPipeError:
                    pass
            continue
        synced = isinstance(player, SyncedPlayer)
        if note == "remark":
            state["remark"] = False
        elif number != last:  # no sound came of it
            last = number
            write({"begun": True})
        if player:
            try:
                player.finish()
            except BrokenPipeError:
                pass
            if getattr(player, "process", None):
                player.process.wait()
        if not synced:
            LIP.clear()
        alarms.discard((note, number))
        firm.discard((note, number))
        if note != "remark":
            state["done"] = number
        if generation != state["generation"]:
            continue
        if player:
            state["hush"] = min(player.rings() if synced else float("inf"), time.monotonic() + HUSH)
        state["player"] = None
        if not note:
            state["owed"] = 0.0
        if note and talking.is_set():
            if player:
                status("listening")
            continue
        if not talking.is_set() and made.empty():
            status(state["making"] or "ready")


def keep(text, caption, said):
    import soundfile as sf

    if not said:
        return
    os.makedirs(SPOKEN, exist_ok=True)
    name = os.path.join(SPOKEN, time.strftime("%m%d-%H%M%S"))
    sf.write(name + ".wav", np.concatenate(said), speak.RATE)
    with open(name + ".txt", "w", encoding="utf8") as file:
        file.write(text + "\n" + (caption + "\n" if caption else ""))
    # By age: the names begin anew with the year, and every line of January was removed at once.
    for old in sorted((name for name in os.listdir(SPOKEN) if name != "player.log"), key=lambda name: os.path.getmtime(os.path.join(SPOKEN, name)))[:-2 * KEEP]:
        os.remove(os.path.join(SPOKEN, old))


CEILING = 0.9  # of full scale: what her voice is kept under
ATTACK = 48  # samples, 2 ms: in which a block is turned down
RELEASE = 1.12  # a block, 50 ms: 1 dB up again


def rounded(samples, knee=CEILING):
    """Samples that never pass full scale: above the knee they bend towards it, where cutting them off would crackle."""
    over = np.abs(samples) - knee
    return np.where(over > 0, np.sign(samples) * (knee + (1 - knee) * np.tanh(np.maximum(over, 0) / (1 - knee))), samples).astype(np.float32)


def listen(frames, vad, is_open):
    """Returns one spoken turn as samples, or None when the chat ends or the microphone closes."""
    before = collections.deque(maxlen=KEEP_FRAMES)
    turn, memory, loud, quiet, live, number, spoken = None, None, 0, 0, None, 0, 0
    over = False  # she is still speaking, and this may be no more than a cough
    due = False  # what was said so far is to be shown
    while talking.is_set() and is_open():
        try:
            frame = frames.get(timeout=0.1)
        except queue.Empty:
            if turn is not None and muted():  # half a sentence is no message
                turn, loud, state["turn"] = None, 0, False
                before.clear()
                write({"hearing": ""})
            continue
        if turn is not None and number != state["heard"]:
            turn, loud, state["turn"] = None, 0, False
            before.clear()
        chance, memory = vad.feed(frame, memory)
        chance = float(np.asarray(chance).reshape(-1)[0])
        if turn is not None and spoken >= SURE_FRAMES and not over:
            status("hearing")
        elif state["player"] is None:
            status(state["making"] or "listening")
        if turn is None:
            before.append(frame)
            loud = loud + 1 if chance > 0.5 else 0
            if loud >= START_FRAMES:
                turn = list(before)
                over = yields()
                state["live"], state["turn"], state["broke"], quiet = "", True, "", 0
                state["heard"] += 1
                number, spoken, due = state["heard"], loud, False
            continue
        turn.append(frame)
        quiet = 0 if chance > 0.35 else quiet + 1
        spoken += chance > 0.5
        if over and spoken >= BREAK_FRAMES:
            over, state["broke"] = False, state["saying"]
            hush()
            write({"broke": True})
            status("hearing")
            due = True
        elif over and quiet >= COUGH_FRAMES:
            turn, loud, over, state["turn"] = None, 0, False, False
            before.clear()
            continue
        if quiet == DOUBT_FRAMES:
            if live:
                live.join()
            if not state["live"] and transcribe(np.concatenate(turn[:len(turn) - quiet + TAIL_FRAMES]), 2.0) == "":
                trace(f"a sound without words, {spoken * FRAME / RATE:.1f} s")
                turn, loud, state["turn"] = None, 0, False
                before.clear()
                continue
        if quiet * FRAME >= state.get("ends", ENDS) * RATE or len(turn) * FRAME > 60 * RATE:
            if live:
                live.join()  # a late partial text must not follow the whole one
            return np.concatenate(turn[:len(turn) - max(0, quiet - TAIL_FRAMES)])
        due = due or len(turn) % LIVE_FRAMES == 0
        if due and not over and spoken >= SURE_FRAMES and quiet < LIVE_FRAMES and not (live and live.is_alive()):
            due = False
            live = threading.Thread(target=write_live, args=(np.concatenate(turn), number), daemon=True)
            live.start()
    return None


def write_live(samples, number):
    text = transcribe(samples)
    if text and talking.is_set() and number == state["heard"]:
        state["live"] = text
        write({"hearing": text})


def transcribe(samples, patience=0.0):
    """Returns the words, "" if there are none, or None if Hex did not listen; why is in state["wrong"]. patience: seconds to wait while Hex is at another recording."""
    # Hex takes soft speech for silence.
    samples = samples * min(60.0, 0.5 / max(1e-6, float(np.quantile(np.abs(samples), 0.999))))
    until, last, in_talk = time.monotonic() + patience, time.monotonic() + HEX_TAKES, talking.is_set()
    with tempfile.NamedTemporaryFile(suffix=".wav") as file:
        recordings.add(file.name)
        with wave.open(file.name, "wb") as out:
            out.setnchannels(1)
            out.setsampwidth(2)
            out.setframerate(RATE)
            out.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
        while True:
            program = subprocess.Popen(["hex", "transcribe", file.name], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            while True:
                try:
                    words, wrong = program.communicate(timeout=0.5)
                    break
                except subprocess.TimeoutExpired:
                    if time.monotonic() > last or (in_talk and not talking.is_set()):
                        program.kill()
                        program.wait()
                        words = wrong = ""
                        break
            if "busy" not in wrong or time.monotonic() > until:
                break
            time.sleep(0.2)
    recordings.discard(file.name)
    if program.returncode == 0:
        return words.strip()
    if program.returncode == 4 or "no speech" in wrong:
        return ""
    state["wrong"] = "Hex: " + (wrong.strip().split("\n")[-1].removeprefix("hex: ") or f"no answer in {HEX_TAKES} s")
    return None


def of_hex(setting):
    try:
        with open(os.path.join(HEX, "settings.json"), encoding="utf8") as file:
            return json.load(file).get(setting)
    except (OSError, ValueError, AttributeError):
        return None


def remember(text, seconds):
    """Adds what Talk heard to the history of Hex, whose own file transcription leaves none."""
    # Hex reads the file again when another program changed it: sync_from_disk() in its src/history.rs.
    path = os.path.join(HEX, "history.json")
    try:
        if of_hex("history_retention") == "off":
            return
        for _ in range(5):
            before = os.stat(path)
            with open(path, encoding="utf8") as file:
                history = json.load(file)
            if history["version"] != 1:
                return trace("the history of Hex has another form now")
            number = max([history["next_id"], *(entry["id"] + 1 for entry in history["entries"])])
            history["entries"].append({"id": number, "timestamp_ms": int(time.time() * 1000), "kind": "printed", "raw_text": text, "final_text": text,
                                       "application": "Lucy Talk", "audio_ms": int(seconds * 1000), "inference_ms": 0, "total_ms": 0})
            history["next_id"] = number + 1
            part = path + ".lucy"
            with os.fdopen(os.open(part, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf8") as file:
                json.dump(history, file, ensure_ascii=False, separators=(",", ":"))
                file.flush()
                os.fsync(file.fileno())
            now = os.stat(path)
            if (now.st_mtime_ns, now.st_size) == (before.st_mtime_ns, before.st_size):
                os.replace(part, path)
                return
        os.remove(part)
    except Exception as error:
        trace(f"not in the history of Hex: {type(error).__name__}")


def read_devices():
    """Reads the sound devices again, to notice new headphones. Closes open streams."""
    import sounddevice as sd

    sd._terminate()
    sd._initialize()


def microphone():
    """Returns the microphone chosen in Hex, None if it is the one of macOS, and where she is heard: "room", "bluetooth" or "earphones" (Bluetooth ones).

    A Bluetooth headset's own microphone would put it in call mode.
    """
    import sounddevice as sd

    read_devices()
    try:
        report = json.loads(subprocess.run(["system_profiler", "SPAudioDataType", "SPBluetoothDataType", "-json"], capture_output=True, text=True, timeout=10).stdout or "{}")
    except (subprocess.TimeoutExpired, ValueError, OSError):
        report = {}  # the microphone of macOS, in the room
    wanted, usual, chosen, own, speaker = of_hex("microphone"), {}, {}, {}, {}
    for group in report.get("SPAudioDataType", []):
        for device in group.get("_items", []):
            if device.get("coreaudio_default_audio_input_device"):
                usual = device
            if device.get("coreaudio_device_input") and device.get("_name") == wanted:
                chosen = device
            if device.get("coreaudio_default_audio_output_device"):
                speaker = device
            if device.get("coreaudio_device_input") and device.get("coreaudio_device_transport", "").endswith("builtin"):
                own = device
    where = "room"
    if speaker.get("coreaudio_device_transport", "").endswith("bluetooth"):
        paired = {name: about for group in report.get("SPBluetoothDataType", []) for one in group.get("device_connected", []) for name, about in one.items()}
        where = "earphones" if paired.get(speaker["_name"], {}).get("device_minorType", "").startswith("Head") else "bluetooth"
    chosen = chosen or usual
    if chosen.get("coreaudio_device_transport", "").endswith("bluetooth"):
        chosen = own
    if chosen.get("_name") == usual.get("_name"):
        return None, where
    for number, device in enumerate(sd.query_devices()):
        if device["max_input_channels"] and device["name"] == chosen.get("_name"):
            return number, where
    return None, where


def cleaner():
    """Gives what takes the played half out of the microphone half of 10 ms of both, or None without WebRTC's echo canceller."""
    try:
        from livekit import rtc

        echo = rtc.AudioProcessingModule(echo_cancellation=True, noise_suppression=True, high_pass_filter=True)  # loads its library
    except Exception:
        return None
    frame = lambda samples: rtc.AudioFrame((np.clip(samples, -1, 1) * 32767).astype(np.int16).tobytes(), RATE, 1, TEN)

    def clean(data):
        both = np.frombuffer(data, dtype=np.float32).reshape(-1, 2)
        echo.process_reverse_stream(frame(both[:, 1]))
        mine = frame(both[:, 0])
        echo.process_stream(mine)
        return np.frombuffer(mine.data, dtype=np.int16).astype(np.float32) / 32767

    return clean


def ears_are_back(after, back, over):
    """Tries the ears every `after` seconds beside the plain microphone, and sets back when they give a sound."""
    while not over.wait(after):
        program = subprocess.Popen([os.environ["LUCY_EARS"]], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        found = []
        reader = threading.Thread(target=lambda: found.append(program.stdout.read(TEN * 8)), daemon=True)
        reader.start()
        reader.join(STARTS)
        program.stdin.close()
        try:
            program.wait(1)
        except subprocess.TimeoutExpired:
            program.kill()
            program.wait()
        reader.join(1)
        if found and found[0]:
            trace("the ears give a sound again")
            return back.set()


@contextlib.contextmanager
def ears(frames, again):
    """Opens the microphone into frames, and gives what tells whether it is still open, and whether it went silent.

    again: 0 for the ears; else they went silent, and it is the plain microphone until they give a sound again, tried every so many seconds.
    """
    import sounddevice as sd

    def heard(frame):
        player = state["player"]
        if isinstance(player, SyncedPlayer) and player.began and player.silent is None:
            state["ears"] += FRAME / RATE
        tell_yields()
        if not muted():
            frames.put(frame)

    (own, where), at, wanted = microphone(), output(), state["played"]
    clean = wanted and own is None and where == "room" and os.access(os.environ.get("LUCY_EARS", ""), os.X_OK) and cleaner()
    if again or not clean:
        state["ears"] = SETTLES if where == "earphones" else PLAIN
        trace(f"Talk listens with a plain microphone, she is heard in {where}")
        back, over = threading.Event(), threading.Event()
        if clean:
            threading.Thread(target=ears_are_back, args=(again, back, over), daemon=True).start()
        try:
            with sd.InputStream(device=own, samplerate=RATE, channels=1, dtype="float32", blocksize=FRAME, callback=lambda data, *_: heard(data[:, 0].copy())):
                # Not in the middle of a sentence: half of it would be lost.
                yield (lambda: output() == at and state["played"] == wanted and not (back.is_set() and not state["turn"])), (lambda: False)
        finally:
            over.set()
        return

    program = subprocess.Popen([os.environ["LUCY_EARS"]], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    began = time.monotonic()
    last = [began]  # when they wrote
    early = []  # they ended by themselves before they had run STALLS long
    size = TEN * 8

    def read():
        rest = np.zeros(0, np.float32)
        while len(data := program.stdout.read(size)) == size:
            last[0] = time.monotonic()
            rest = np.concatenate([rest, clean(data)])
            while len(rest) >= FRAME:
                heard(rest[:FRAME])
                rest = rest[FRAME:]

    def silent():
        return bool(early) or time.monotonic() - last[0] > (STARTS if last[0] == began else STALLS)

    state["ears"] = 0.0
    trace("Talk listens with the ears")
    reader = threading.Thread(target=read, daemon=True)
    reader.start()
    try:
        yield (lambda: reader.is_alive() and not silent() and state["played"] == wanted), silent
    finally:
        if not reader.is_alive() and last[0] - began < STALLS:
            early.append(True)
        program.stdin.close()  # they end with their input, and take their device away
        try:
            program.wait(1)
        except subprocess.TimeoutExpired:
            program.kill()
            program.wait()
        reader.join(1)


def is_hers(said, text):
    """Whether the microphone heard her after all."""
    said, text = ("".join(letter for letter in one.lower() if letter.isalnum()) for one in (said, text))
    long = 2 if any(letter > "\u02ff" for letter in said) else 5  # three syllables in a row, or six letters: shorter ones are in any long text
    same = sum(block.size for block in difflib.SequenceMatcher(None, text, said, False).get_matching_blocks() if block.size > long)
    return len(said) > 5 and same > 0.6 * len(said)


def talk():
    from mlx_audio.vad.utils import load_model

    vad = load_model(VAD)
    frames = queue.Queue()
    again = last = 0.0  # again: seconds between tries of the ears while they are silent, 0 while they are used; last: what it was
    while talking.is_set():
        with ears(frames, again) as (is_open, silent):
            take_turns(frames, vad, is_open)
        if state["turn"]:  # half a sentence is no message
            state["turn"] = False
            write({"hearing": ""})
        state["ears"] = PLAIN
        tell_yields()
        if talking.is_set():
            trace(f"the microphone {'went silent' if silent() else 'closed'}: it is opened again")
            if silent():
                again = last = min(AGAIN[1], last * 2 or AGAIN[0])
            else:
                again, last = 0.0, last if again else 0.0  # ears that were used and did not go silent work
    trace("Talk is over")
    if state["player"] is None:
        status(state["making"] or "ready")


def take_turns(frames, vad, is_open):
    """Hears and tells one sentence after the other, until Talk ends or the microphone closes."""
    while talking.is_set():
        state["turn"] = False
        samples = listen(frames, vad, is_open)
        if samples is None:
            break
        status("transcribing")
        number = state["heard"]
        heard_well = transcribe(samples, 10.0)
        said = heard_well or state["live"]
        if number != state["heard"]:
            continue
        trace(f"heard {len(samples) / RATE:.1f} s, {len(said)} letters, after {state.get('ends', ENDS):g} s of silence{', broke in' if state['broke'] else ''}")
        if state["broke"] and is_hers(said, state["broke"]):
            trace("it was her own voice: from now on she is not interrupted")
            state["ears"] = PLAIN
            write({"hearing": ""})
            continue
        if not any(letter.isalnum() for letter in said):
            write({"hearing": ""})
            if heard_well is None and talking.is_set():
                write({"warning": state["wrong"][:200]})
            continue
        if state["turns"]:
            state["owed"] = time.monotonic() + OWED
            status("working")
            while not frames.empty():
                frames.get()
        state["passed"] = state["newest"]  # what she had to say before is not said any more
        write({"said": said})
        remember(said, len(samples) / RATE)


def main():
    state["loading"] = True
    status("loading")
    commands = queue.Queue()

    def receive():
        for line in sys.stdin:
            commands.put(json.loads(line))
        commands.put(None)

    threading.Thread(target=receive, daemon=True).start()
    model = speak.load()
    if not any(command and command["do"] == "models" for command in list(commands.queue)):  # else it loads on
        loaded()
    # Models stay on the thread that loaded them.
    threading.Thread(target=obey, args=(commands,), daemon=True).start()
    threading.Thread(target=play, daemon=True).start()
    Speaker.prepare()
    make(model)


def obey(commands):
    while True:
        command = commands.get()
        try:
            follow(command)
        except Exception as error:  # the end of the input is a command too: this must go on
            trace(f"{command} failed: {type(error).__name__}: {error}"[:200])


def follow(command):
    if command is None:
        try:
            stop_reading()
        finally:
            leave()
    todo = command["do"]
    if todo == "turns" and (state["turns"] != bool(command["on"]) or state["turn"] or state["owed"] > time.monotonic()):
        trace(f"turns {command['on']}: a sentence is {'open' if state['turn'] else 'not open'}, the microphone was shut for {max(0.0, state['owed'] - time.monotonic()):.0f} s more, {state['status']}, {'a line is played' if state['player'] else 'nothing is played'}")
    if todo in ("talk", "turns"):
        state["owed"] = 0.0
    if todo in ("stop", "quiet"):
        hush()
    note = "remark" if todo == "remark" else bool(command.get("note"))
    if todo == "remark":
        if state["remark"]:
            return
        state.update(remark=True, asked=time.monotonic())
    if todo in ("read", "remark"):
        if text := speakable(command["text"]):
            caption = speakable(command.get("caption") or "")
            state["newest"] += todo == "read"
            if command.get("alarm"):
                alarms.add((note, state["newest"]))
            if command.get("firm"):
                firm.add((note, state["newest"]))
                state["cuts"] = state["newest"]
            if not note:
                state["answer"] = state["due"] = state["newest"]
            lines.put((state["generation"], text, caption, note, state["newest"]))
            leave_rest()
        elif todo == "read":
            write({"begun": True})  # nothing in it can be said
    elif todo == "due":
        state["due"] = state["newest"] + 1
    elif todo == "pass":
        state["passed"] = state["newest"]
        leave_rest()
    elif todo == "trace":
        trace(str(command.get("word"))[:200])
    elif todo == "drop":
        state["heard"] += 1
        if state["turn"] and state["live"]:
            remember(state["live"], 0)
    elif todo == "turns":
        state["turns"] = bool(command["on"])
    elif todo == "ears":
        state["played"] = bool(command["played"])
    elif todo == "talk":
        talking.set()
        threading.Thread(target=run_talk, daemon=True).start()
    elif todo in ("quiet", "deaf"):
        talking.clear()
    elif todo == "pause":
        state["ends"] = min(30.0, max(1.0, float(command["value"])))
    elif todo == "speed":
        speak.SPEED = min(1.2, max(0.8, float(command["value"])))
    elif todo == "volume":
        speak.TURNED = min(1.6, max(0.0, float(command["value"])))
    elif todo == "leave":
        leave()
    elif todo == "models":
        lines.put(("models", command["mode"]))
    if todo in ("read", "done", "remark"):
        lines.put((state["generation"], None, None, note, state["newest"]))
    if todo == "stop" and not talking.is_set():
        status("ready")


def run_talk():
    if not shutil.which("hex"):
        talking.clear()
        write({"error": "Talk needs the app Hex: see Status in LucyAvatarLive"})
        return status("ready")
    try:
        with one_talk:
            talk()
    except Exception as error:
        talking.clear()
        trace(f"Talk failed: {type(error).__name__}: {error}"[:200])
        write({"error": f"{type(error).__name__}: {error}"[:200]})
        status("ready")
    finally:  # or she would wait for the end of a sentence for ever
        state["turn"], state["ears"] = False, PLAIN
        tell_yields(True)


if __name__ == "__main__":
    main()
