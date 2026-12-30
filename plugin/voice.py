"""The voice behind Read and Talk. JSON commands, one per line, by "do":

read (text, note)     a note is left out if another text comes before it is heard
remark (text)         said at once or not at all
stop, talk, quiet, done
deaf                  Talk ends, but what she says goes on
drop                  the sentence that is being said was sent already
turns (on)            in Talk, whether she hears nothing from the end of a sentence to the end of the answer
speed (value)         0.8 to 1.2
models (english, korean)

It writes status, begun, caption, hearing, said, lip and error.
"""
import collections
import json
import os
import queue
import re
import subprocess
import sys
import tempfile
import threading
import time
import wave

import numpy as np

import speak


HEX = os.environ.get("HEX_APPLICATION_SUPPORT_DIR") or os.path.expanduser("~/Library/Application Support/hex")
SPOKEN, KEEP = os.path.join(os.environ["VOICE_HOME"], "spoken"), 10

RATE, FRAME = 16000, 512  # 32 ms, as Silero VAD takes
VAD = "mlx-community/silero-vad"
START_FRAMES = 3  # 0.1 s
END_FRAMES = 94  # 3 s
KEEP_FRAMES = 16  # 0.5 s
LIVE_FRAMES = 25  # 0.8 s
TAIL_FRAMES = 12  # 0.4 s
SURE_FRAMES = 8  # 0.25 s of speech before it is shown
DOUBT_FRAMES = 30  # 1 s of silence, then a sound without words is over

lines = queue.Queue()  # (generation, text, note or "remark", number); None ends a reply
made = queue.Queue()  # (generation, text, samples, note, number); None ends a reply
talking = threading.Event()
one_talk = threading.Lock()  # off and on again must not open two microphones
state = {"status": "", "generation": 0, "player": None, "making": False, "hush": 0.0, "newest": 0, "asked": 0.0, "remark": False, "live": "", "turns": False, "owed": 0.0, "turn": False, "passed": 0, "heard": 0}  # hush: until when the room rings with her voice; heard: grows with each sentence and with drop
LATE = 1.5  # seconds
HUSH = 0.4  # seconds
OWED = 130  # seconds, longer than an answer may take


def muted():
    """Whether the microphone may hear her own voice, or it is her turn."""
    player, now = state["player"], time.monotonic()
    if player is not None and not (isinstance(player, SyncedPlayer) and now > player.rings()):
        return True
    return now < max(state["hush"], state["owed"])


def write(message):
    print(json.dumps(message, ensure_ascii=False), flush=True)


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

    BLOCK = int(0.05 * speak.RATE)

    def __init__(self):
        self.q = queue.Queue()
        self.current = None
        self.lock = threading.Lock()
        self.stream = None
        self.ending, self.silent, self.late = False, None, 0.0  # silent: since when nothing is heard
        self.closed = False
        self.queued = 0
        self.trouble = 0

    def _ensure(self):
        if self.stream is None:
            import sounddevice as sd
            if one_talk.acquire(blocking=False):  # Talk would lose its microphone
                try:
                    read_devices()
                finally:
                    one_talk.release()
            self.stream = sd.OutputStream(
                samplerate=speak.RATE, channels=1, dtype="float32",
                blocksize=self.BLOCK, callback=self._callback,
            )
            self.stream.start()

    def play(self, audio, caption=None):
        """caption: the sentence that begins with this sound."""
        if self.closed:  # stopped meanwhile: the stream would never be closed
            return
        a = np.asarray(audio, dtype=np.float32).reshape(-1).copy()
        with self.lock:
            self.queued += len(a)
        self.q.put((a, caption))
        self._ensure()

    def _callback(self, outdata, frames, time_info, status):
        need, chunks, words = frames, [], None
        self.trouble += bool(status)
        with self.lock:
            while need > 0:
                if self.current is None or len(self.current) == 0:
                    try:
                        self.current, caption = self.q.get_nowait()
                    except queue.Empty:
                        self.current = None
                        break
                    words = caption or words
                take = min(need, len(self.current))
                chunks.append(self.current[:take])
                self.current = self.current[take:]
                need -= take
            self.queued = max(0, self.queued - (frames - need))
        if words:
            write({"caption": words})
        data = np.concatenate(chunks) if chunks else np.zeros(0, dtype=np.float32)
        if len(data) < frames:
            data = np.concatenate([data, np.zeros(frames - len(data), dtype=np.float32)])
        self.silent = None if np.any(data) else self.silent or time.monotonic()
        outdata[:, 0] = np.clip(data * speak.VOLUME * speak.TURNED, -1, 1)
        rms = float(np.sqrt(np.mean(data ** 2)))
        level = min(1.0, max(0.0, (rms - 0.008) / 0.085)) ** 0.6
        emit_lip(level, shape=vowel(data) if level > 0 else (0.0, 0.0))

    def rings(self):
        """Until when the room rings with her voice: HUSH after its last sound, though closing takes longer."""
        if not self.ending or self.silent is None:
            return float("inf")
        return self.silent + self.late + HUSH

    def finish(self):
        # Wireless earphones play late: closed too soon, the last word is cut off.
        late = self.late = float(getattr(self.stream, "latency", 0) or 0)
        self.ending = True
        silence = np.zeros(int((0.3 + min(1.0, late)) * speak.RATE), dtype=np.float32)
        with self.lock:
            self.queued += len(silence)
        self.q.put((silence, None))
        started = time.monotonic()
        while time.monotonic() - started < 12.0:
            with self.lock:
                empty = self.queued <= 0 and (self.current is None or len(self.current) == 0)
            if empty:
                break
            time.sleep(0.02)
        time.sleep(min(1.0, late))
        self.close()
        try:
            import sounddevice as sd
            device = sd.query_devices(kind="output")["name"]
        except Exception:
            device = "?"
        trace(f"finished: {device}, {late:.2f} s behind, waited {time.monotonic() - started:.2f} s, trouble {self.trouble}")

    def close(self):
        if self.closed:
            return
        self.closed = True
        st, self.stream = self.stream, None
        if st is not None:
            try:
                st.stop()
                st.close()
            except Exception:
                pass
        emit_lip(0.0, True)

    def cancel(self):
        with self.lock:
            while True:
                try:
                    self.q.get_nowait()
                except queue.Empty:
                    break
            self.current = None
            left, self.queued = self.queued, 0
        self.close()
        trace(f"stopped with {left / speak.RATE:.2f} s unheard")

def status(word):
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
    return text if re.search(r"[0-9A-Za-z가-힣]", text) else ""


def stop_reading():
    state["generation"] += 1
    state["remark"] = False
    LIP.clear()
    player = state["player"]
    if player:
        if hasattr(player, "cancel"):
            player.cancel()
        elif getattr(player, "process", None):
            player.process.kill()


def outdated(note, number):
    return note and number < state["newest"]


def make(models):
    """Turns queued texts into sound, ahead of what is heard."""
    while True:
        item = lines.get()
        if item[0] == "models":
            speak.use(models, item[1], item[2])
            continue
        generation, text, note, number = item
        if generation != state["generation"]:
            continue
        if text is None:
            made.put((generation, None, None, note, number))
            continue
        if outdated(note, number):
            write({"begun": True})
            continue
        if note == "remark":
            audio = speak.line(models, text) if time.monotonic() - state["asked"] < LATE else ""
            if len(audio) and time.monotonic() - state["asked"] < LATE:
                made.put((generation, text, text, note, number))
                made.put((generation, text, audio, note, number))
            continue
        state["making"] = not note
        if not note and state["status"] in ("ready", "listening", "working"):
            status("voicing")
        said = []
        for audio in speak.pieces(models, text):
            if generation != state["generation"]:
                break
            if not isinstance(audio, str):
                said.append(audio)
            made.put((generation, text, audio, note, number))
        state["making"] = False
        keep(text, said)


def play():
    """Plays what was made, one text after the other."""
    last = words = None
    skip = False
    while True:
        generation, text, audio, note, number = made.get()
        if generation != state["generation"]:
            continue
        player = state["player"]
        if isinstance(audio, str):
            words = audio
            continue
        if audio is not None:
            if note == "remark":
                skip = outdated(note, number)
            elif number != last:
                last = number
                skip = outdated(note, number) or number <= state["passed"]
                write({"begun": True})
            if skip:
                continue
            if player is None:
                if note == "remark" and state["turn"]:
                    continue
                while state["turn"] and generation == state["generation"]:
                    time.sleep(0.05)
                skip = note != "remark" and number <= state["passed"]
                if skip or generation != state["generation"]:
                    continue
                player = state["player"] = SyncedPlayer()
            status("remark" if note == "remark" else "speaking")
            try:
                if isinstance(player, SyncedPlayer):
                    player.play(audio, words)
                else:
                    if words:
                        write({"caption": words})
                    player.play(audio)
                    LIP.push(audio)
                words = None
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
            status("voicing" if state["making"] else "ready")


def keep(text, said):
    import soundfile as sf

    if not said:
        return
    os.makedirs(SPOKEN, exist_ok=True)
    name = os.path.join(SPOKEN, time.strftime("%m%d-%H%M%S"))
    sf.write(name + ".wav", np.concatenate(said), speak.RATE)
    with open(name + ".txt", "w", encoding="utf8") as file:
        file.write(text + "\n" + "; ".join(speak.slow["notes"]) + "\n")
    for old in sorted(name for name in os.listdir(SPOKEN) if name != "player.log")[:-2 * KEEP]:
        os.remove(os.path.join(SPOKEN, old))


def listen(frames, vad):
    """Returns one spoken turn as samples, or None when the chat ends."""
    before = collections.deque(maxlen=KEEP_FRAMES)
    turn, memory, loud, quiet, live, number, spoken = None, None, 0, 0, None, 0, 0
    while talking.is_set():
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
        status("hearing" if turn is not None and spoken >= SURE_FRAMES else "voicing" if state["making"] else "listening")
        if turn is None:
            before.append(frame)
            loud = loud + 1 if chance > 0.5 else 0
            if loud >= START_FRAMES:
                turn = list(before)
                state["live"], state["turn"], quiet = "", True, 0
                state["heard"] += 1
                number, spoken = state["heard"], loud
            continue
        turn.append(frame)
        quiet = 0 if chance > 0.35 else quiet + 1
        spoken += chance > 0.5
        if quiet == DOUBT_FRAMES:
            if live:
                live.join()
            if not state["live"] and transcribe(np.concatenate(turn[:len(turn) - quiet + TAIL_FRAMES]), 2.0) == "":
                trace(f"a sound without words, {spoken * FRAME / RATE:.1f} s")
                turn, loud, state["turn"] = None, 0, False
                before.clear()
                continue
        if quiet >= END_FRAMES or len(turn) * FRAME > 60 * RATE:
            if live:
                live.join()  # a late partial text must not follow the whole one
            return np.concatenate(turn[:len(turn) - max(0, quiet - TAIL_FRAMES)])
        if len(turn) % LIVE_FRAMES == 0 and quiet < LIVE_FRAMES and not (live and live.is_alive()):
            live = threading.Thread(target=write_live, args=(np.concatenate(turn), number), daemon=True)
            live.start()
    return None


def write_live(samples, number):
    text = transcribe(samples)
    if text and talking.is_set() and number == state["heard"]:
        state["live"] = text
        write({"hearing": text})


def transcribe(samples, patience=0.0):
    """Returns the words, "" if there are none, or None if Hex did not listen. patience: seconds to wait while Hex is at another recording."""
    # Hex takes soft speech for silence.
    samples = samples * min(60.0, 0.5 / max(1e-6, float(np.quantile(np.abs(samples), 0.999))))
    until = time.monotonic() + patience
    with tempfile.NamedTemporaryFile(suffix=".wav") as file:
        with wave.open(file.name, "wb") as out:
            out.setnchannels(1)
            out.setsampwidth(2)
            out.setframerate(RATE)
            out.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
        while True:
            done = subprocess.run(["hex", "transcribe", file.name], capture_output=True, text=True, timeout=30)
            if "busy" not in done.stderr or time.monotonic() > until:
                break
            time.sleep(0.2)
    return done.stdout.strip() if done.returncode == 0 else None if "busy" in done.stderr else ""


def remember(text, seconds):
    """Adds what Talk heard to the history of Hex, whose own file transcription leaves none."""
    # Hex reads the file again when another program changed it: sync_from_disk() in its src/history.rs.
    path = os.path.join(HEX, "history.json")
    try:
        with open(os.path.join(HEX, "settings.json"), encoding="utf8") as file:
            if json.load(file).get("history_retention") == "off":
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
    """The microphone, None for the one of macOS. A Bluetooth headset's would put it in call mode."""
    import sounddevice as sd

    read_devices()
    report = subprocess.run(["system_profiler", "SPAudioDataType", "-json"], capture_output=True, text=True).stdout
    chosen, own = {}, {}
    for group in json.loads(report or '{"SPAudioDataType": []}')["SPAudioDataType"]:
        for device in group["_items"]:
            if device.get("coreaudio_default_audio_input_device"):
                chosen = device
            if device.get("coreaudio_device_input") and device.get("coreaudio_device_transport", "").endswith("builtin"):
                own = device
    if not chosen.get("coreaudio_device_transport", "").endswith("bluetooth"):
        return None
    for number, device in enumerate(sd.query_devices()):
        if device["max_input_channels"] and device["name"] == own.get("_name"):
            return number
    return None


def talk():
    import sounddevice as sd
    from mlx_audio.vad.utils import load_model

    vad = load_model(VAD)
    frames = queue.Queue()
    while state["player"] is not None and talking.is_set():  # opening the microphone would cut her off
        time.sleep(0.05)

    def heard(data, *_):
        if not muted():
            frames.put(data[:, 0].copy())

    with sd.InputStream(device=microphone(), samplerate=RATE, channels=1, dtype="float32", blocksize=FRAME, callback=heard):
        while talking.is_set():
            state["turn"] = False
            samples = listen(frames, vad)
            if samples is None:
                break
            status("transcribing")
            number = state["heard"]
            said = transcribe(samples, 10.0) or state["live"]
            if number != state["heard"]:
                continue
            trace(f"heard {len(samples) / RATE:.1f} s, {len(said)} letters")
            if not re.search(r"[0-9A-Za-z가-힣]", said):
                write({"hearing": ""})
                continue
            if state["turns"]:
                state["owed"] = time.monotonic() + OWED
                status("working")
                while not frames.empty():
                    frames.get()
            state["passed"] = state["newest"]  # what she had to say before is not said any more
            write({"said": said})
            remember(said, len(samples) / RATE)
    state["turn"] = False
    if state["player"] is None:
        status("voicing" if state["making"] else "ready")


def main():
    status("loading")
    commands = queue.Queue()

    def receive():
        for line in sys.stdin:
            commands.put(json.loads(line))
        commands.put(None)

    threading.Thread(target=receive, daemon=True).start()
    models = speak.load()
    if commands.empty():
        status("ready")
    # Models stay on the thread that loaded them.
    threading.Thread(target=obey, args=(commands,), daemon=True).start()
    threading.Thread(target=play, daemon=True).start()
    make(models)


def obey(commands):
    while True:
        command = commands.get()
        if command is None:
            stop_reading()
            os._exit(0)
        todo = command["do"]
        if todo in ("stop", "quiet", "talk", "turns"):
            state["owed"] = 0.0
        if todo in ("stop", "quiet"):
            stop_reading()
            state["player"] = None
            state["hush"] = time.monotonic() + HUSH
        note = "remark" if todo == "remark" else bool(command.get("note"))
        if todo == "remark":
            if state["remark"]:
                continue
            state.update(remark=True, asked=time.monotonic())
        if todo in ("read", "remark"):
            if text := speakable(command["text"]):
                state["newest"] += todo == "read"
                lines.put((state["generation"], text, note, state["newest"]))
            elif todo == "read":
                write({"begun": True})  # nothing in it can be said
        elif todo == "drop":
            state["heard"] += 1
            if state["turn"] and state["live"]:
                remember(state["live"], 0)
        elif todo == "turns":
            state["turns"] = bool(command["on"])
        elif todo == "talk":
            talking.set()
            threading.Thread(target=run_talk, daemon=True).start()
        elif todo in ("quiet", "deaf"):
            talking.clear()
        elif todo == "speed":
            speak.SPEED = min(1.2, max(0.8, float(command["value"])))
        elif todo == "volume":
            speak.TURNED = min(1.6, max(0.5, float(command["value"])))
        elif todo == "leave":
            os._exit(0)
        elif todo == "models":
            lines.put(("models", bool(command.get("english")), bool(command.get("korean"))))
        if todo in ("speed", "models") and state["status"] == "loading":
            status("ready")
        if todo in ("read", "done", "remark"):
            lines.put((state["generation"], None, note, state["newest"]))
        if todo == "stop" and not talking.is_set():
            status("ready")


def run_talk():
    try:
        with one_talk:
            talk()
    except Exception as error:
        talking.clear()
        write({"error": f"{type(error).__name__}: {error}"[:200]})
        status("ready")


if __name__ == "__main__":
    main()
