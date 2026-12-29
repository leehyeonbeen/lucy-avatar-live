"""The voice behind the Read and Talk buttons. Audio only: init.js talks to OpenCode.

Quick test of the voice alone (after install.sh --voice): local/voice/speak "Hello there. 안녕하세요."

Reads one JSON command per line from stdin and exits when stdin closes:
  {"do": "read", "text": ...}   read a text, after any being read; with "note": true it is not the
                                reply yet, so Talk keeps waiting, and it is left out if another text
                                comes before it is heard
  {"do": "remark", "text": ...} say a few words at once, or not at all if they would come late
  {"do": "stop"}                stop reading
  {"do": "talk"} / {"do": "quiet"}   start / end listening
  {"do": "done"}                there is nothing to read, so listen again
  {"do": "speed", "value": N}   how fast she speaks from the next sentence on, 0.8 to 1.2
  {"do": "models", "english": B, "korean": B}   which voice models are in memory; at the start only English
Writes {"status": ...}, {"begun": true} as a text is first heard or left out, {"caption": sentence} as each sentence is, {"hearing": text so far},
{"said": whole turn}, {"lip": level, "wide": ..., "round": ...} while she speaks and {"error": text} lines to stdout.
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


# The last things said, newest last, to find out afterwards why one sounded wrong.
SPOKEN, KEEP = os.path.join(os.environ["VOICE_HOME"], "spoken"), 10

RATE, FRAME = 16000, 512  # the 32 ms frames Silero VAD takes
VAD = "mlx-community/silero-vad"
START_FRAMES = 3  # 0.1 s of voice starts a turn
END_FRAMES = 94  # 3 s without voice ends it
KEEP_FRAMES = 16  # 0.5 s from before the start, so the first word is whole
LIVE_FRAMES = 25  # how often the text so far is written, 0.8 s

lines = queue.Queue()  # (generation, text, whether it is a note, or "remark", its number); None as the text ends a reply
made = queue.Queue()  # the same as sound: (generation, text, samples, note, number); None as the samples ends a reply
talking = threading.Event()
one_talk = threading.Lock()  # off and on again quickly must not open two microphones
state = {"status": "", "generation": 0, "player": None, "making": False, "hush": 0.0, "newest": 0, "asked": 0.0, "remark": False}  # asked: when the last remark was; remark: one is being made or heard; newest: the number of the last text to read; making: a reply is being made into sound; hush: until when the room still rings with her voice
LATE = 1.5  # seconds after which a remark no longer fits what it was about
HUSH = 0.4  # seconds after her last sound in which the microphone is not listened to


def muted():
    """Whether her own voice is in the air: what the microphone picks up then is not theirs."""
    return state["player"] is not None or time.monotonic() < state["hush"]


def write(message):
    print(json.dumps(message, ensure_ascii=False), flush=True)


class LipStream:
    """Turns TTS PCM pieces into mouth levels paced at the rate they are played."""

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
    """How close a block of speech is to "ee" (lips wide) and to "oo" (lips round), each 0 to 1.

    The limits come from 아 이 우 에 오 spoken by the Mac voice Yuna.
    """
    power = np.abs(np.fft.rfft(block * np.hanning(len(block)))) ** 2
    hz = np.fft.rfftfreq(len(block), 1 / speak.RATE)
    low, mid, high = (power[(hz >= a) & (hz < b)].sum() + 1e-9 for a, b in ((150, 650), (700, 1500), (1900, 3600)))
    front, opened = np.log10(high / mid), np.log10(mid / low)
    wide = np.clip((front + 0.6) / 1.6, 0, 1)
    rounded = np.clip((-1.5 - front) / 1.2, 0, 1) * np.clip((-0.6 - opened) / 0.5, 0, 1)
    return round(float(wide), 2), round(float(rounded), 2)


def emit_lip(level, force=False, shape=(0.0, 0.0)):
    """Writes a lip level and the shape of the lips, dropping exact repeats unless forced."""
    global _LIP_LAST
    level = round(float(level), 2)
    with _LIP_LOCK:
        if not force and level == _LIP_LAST:
            return
        _LIP_LAST = level
    write({"lip": level, "wide": shape[0], "round": shape[1]})


LIP = LipStream()


def trace(word):
    """Notes in spoken/player.log how a text ended, to look up when its end was not heard.

    Args:
        word: What happened.
    """
    try:  # a note that cannot be written must not stop her voice
        os.makedirs(SPOKEN, exist_ok=True)
        name = os.path.join(SPOKEN, "player.log")
        if os.path.exists(name) and os.path.getsize(name) > 64000:  # its newer half is enough
            with open(name, encoding="utf8") as file:
                kept = file.readlines()
            with open(name, "w", encoding="utf8") as file:
                file.writelines(kept[len(kept) // 2:])
        with open(name, "a", encoding="utf8") as file:
            file.write(time.strftime("%m%d-%H%M%S ") + word + "\n")
    except Exception:
        pass


class SyncedPlayer:
    """Plays TTS PCM through sounddevice and emits lip levels from the actual output blocks."""

    BLOCK = int(0.05 * speak.RATE)

    def __init__(self):
        self.q = queue.Queue()
        self.current = None
        self.lock = threading.Lock()
        self.stream = None
        self.closed = False
        self.queued = 0
        self.trouble = 0  # times the device asked for sound and was late or had none

    def _ensure(self):
        if self.stream is None:
            import sounddevice as sd
            if one_talk.acquire(blocking=False):  # not while Talk listens: it would lose its microphone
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
        """caption: the sentence that begins with this sound; it is written when the sound is reached."""
        if self.closed:  # stopped meanwhile: a stream opened now would never be closed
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
        outdata[:, 0] = np.clip(data * speak.VOLUME, -1, 1)  # her lips go by the sound as it was made
        rms = float(np.sqrt(np.mean(data ** 2)))
        level = min(1.0, max(0.0, (rms - 0.008) / 0.085)) ** 0.6
        emit_lip(level, shape=vowel(data) if level > 0 else (0.0, 0.0))

    def finish(self):
        # What was handed over is not heard yet: the device plays it later, wireless earphones a good while later. Closed
        # too soon, the end of the last word was cut off. So silence follows it, for as long as the device is behind and more.
        late = float(getattr(self.stream, "latency", 0) or 0)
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
    """Turns queued texts into sound for as long as the program runs, ahead of what is being heard."""
    while True:
        item = lines.get()
        if item[0] == "models":  # loaded or dropped here, where all model work is done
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
        state["making"] = not note  # a reply; notes are said while the work goes on
        if not note and state["status"] in ("ready", "listening"):
            status("voicing")
        said = []
        for audio in speak.pieces(models, text):
            if generation != state["generation"]:
                break
            if not isinstance(audio, str):  # a sentence's text comes before its sound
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
                skip = outdated(note, number)  # never mid-sentence
                write({"begun": True})
            if skip:
                continue
            if player is None:
                player = state["player"] = SyncedPlayer()
            status("remark" if note == "remark" else "speaking")  # with a remark she goes on with what she does
            try:
                if isinstance(player, SyncedPlayer):
                    player.play(audio, words)  # the caption changes as the sentence is heard, not as it is made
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
        state["player"] = None
        state["hush"] = time.monotonic() + HUSH
        if note and talking.is_set():
            if player:
                status("working")
            continue
        if not talking.is_set() and made.empty():  # the next one follows at once
            status("voicing" if state["making"] else "ready")  # a note has been said and the reply is still being made


def keep(text, said):
    import soundfile as sf

    if not said:
        return
    os.makedirs(SPOKEN, exist_ok=True)
    name = os.path.join(SPOKEN, time.strftime("%m%d-%H%M%S"))
    sf.write(name + ".wav", np.concatenate(said), speak.RATE)
    with open(name + ".txt", "w", encoding="utf8") as file:
        file.write(text + "\n" + "; ".join(speak.slow["notes"]) + "\n")  # and how it was made, to look up when it sounds wrong
    for old in sorted(name for name in os.listdir(SPOKEN) if name != "player.log")[:-2 * KEEP]:
        os.remove(os.path.join(SPOKEN, old))


def listen(frames, vad):
    """Waits for one spoken turn and returns its samples, or None when the chat ends.

    She listens all the time, also while the session works: what is said then is sent after what was said before. Only her own
    voice is kept out, in talk().
    """
    before = collections.deque(maxlen=KEEP_FRAMES)
    turn, memory, loud, quiet, live = None, None, 0, 0, None
    while talking.is_set():
        try:
            frame = frames.get(timeout=0.1)
        except queue.Empty:
            continue
        chance, memory = vad.feed(frame, memory)
        chance = float(np.asarray(chance).reshape(-1)[0])
        status("hearing" if turn is not None else "voicing" if state["making"] else "listening")  # again after she has spoken
        if turn is None:
            before.append(frame)
            loud = loud + 1 if chance > 0.5 else 0
            if loud >= START_FRAMES:
                turn = list(before)
                status("hearing")
            continue
        turn.append(frame)
        quiet = 0 if chance > 0.35 else quiet + 1
        if quiet >= END_FRAMES or len(turn) * FRAME > 60 * RATE:
            if live:
                live.join()  # a late partial text must not follow the whole one
            return np.concatenate(turn)
        if len(turn) % LIVE_FRAMES == 0 and quiet < LIVE_FRAMES and not (live and live.is_alive()):
            live = threading.Thread(target=write_live, args=(np.concatenate(turn),), daemon=True)
            live.start()
    return None


def write_live(samples):
    text = transcribe(samples)
    if text and talking.is_set():
        write({"hearing": text})


def transcribe(samples):
    with tempfile.NamedTemporaryFile(suffix=".wav") as file:
        with wave.open(file.name, "wb") as out:
            out.setnchannels(1)
            out.setsampwidth(2)
            out.setframerate(RATE)
            out.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
        done = subprocess.run(["hex", "transcribe", file.name], capture_output=True, text=True, timeout=30)
    return done.stdout.strip() if done.returncode == 0 else ""


def read_devices():
    """Reads the sound devices again, to notice headphones connected later. Closes open streams."""
    import sounddevice as sd

    sd._terminate()
    sd._initialize()


def microphone():
    """Returns the number of the microphone to listen with, or None for the one chosen in macOS.

    That one is followed unless it is a Bluetooth headset: macOS puts a headset in call mode while its
    microphone is open, with worse sound and another volume. The Mac's own is used then.
    """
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

    vad = load_model(VAD)  # used only on this thread
    frames = queue.Queue()

    def heard(data, *_):
        if not muted():
            frames.put(data[:, 0].copy())

    with sd.InputStream(device=microphone(), samplerate=RATE, channels=1, dtype="float32", blocksize=FRAME, callback=heard):
        while talking.is_set():
            samples = listen(frames, vad)
            if samples is None:
                break
            status("transcribing")
            said = transcribe(samples)
            if not re.search(r"[0-9A-Za-z가-힣]", said):
                write({"hearing": ""})
                continue
            write({"said": said})
    status("ready")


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
    # Model work stays on the thread that loaded it, so the others get their own.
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
        if todo in ("stop", "quiet"):
            stop_reading()
            state["player"] = None
            state["hush"] = time.monotonic() + HUSH
        note = "remark" if todo == "remark" else bool(command.get("note"))
        if todo == "remark":
            if state["remark"]:  # many clicks make one remark, not a row of them
                continue
            state.update(remark=True, asked=time.monotonic())
        if todo in ("read", "remark"):
            if text := speakable(command["text"]):
                state["newest"] += todo == "read"  # a remark takes no other text's place
                lines.put((state["generation"], text, note, state["newest"]))
        elif todo == "talk":
            talking.set()
            threading.Thread(target=run_talk, daemon=True).start()
        elif todo == "quiet":
            talking.clear()
        elif todo == "speed":
            speak.SPEED = min(1.2, max(0.8, float(command["value"])))
        elif todo == "models":
            lines.put(("models", bool(command.get("english")), bool(command.get("korean"))))
        if todo in ("speed", "models") and state["status"] == "loading":  # settings come first, and do not say when she is ready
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
