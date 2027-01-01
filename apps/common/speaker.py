"""Plays what it is given, in a program of its own: the model holds up the Python it runs in, and that tore the sound.

Quick test: python speaker.py --beep
"""
import collections
import ctypes
import struct
import subprocess
import sys
import threading
import time

import numpy as np

RATE, BLOCK = 24000, 1200
READY = 0.08  # seconds asked for
RING = 0.17  # what the system then keeps ready
FADE = 120  # samples


def output():
    """The number macOS has for the chosen speaker, 0 if it does not tell."""
    try:
        audio = ctypes.CDLL("/System/Library/Frameworks/CoreAudio.framework/CoreAudio")
        what = (ctypes.c_uint32 * 3)(*(int.from_bytes(word, "big") for word in (b"dOut", b"glob")), 0)
        device, size = ctypes.c_uint32(0), ctypes.c_uint32(4)
        audio.AudioObjectGetPropertyData(1, what, 0, None, ctypes.byref(size), ctypes.byref(device))
        return device.value
    except (OSError, AttributeError):
        return 0


def stay_loud():
    """While a microphone takes out echoes, macOS turns down all programs but those that asked for this themselves.

    Not documented: https://github.com/ronitsingh10/FineTune/pull/482
    """
    try:
        duck = ctypes.CDLL("/System/Library/Frameworks/CoreAudio.framework/CoreAudio").AudioDeviceDuck
    except (OSError, AttributeError):
        return None
    duck.argtypes = [ctypes.c_uint32, ctypes.c_float, ctypes.c_void_p, ctypes.c_float]
    return duck(output(), 0.999, None, 0.0)


class Speaker:
    """The side of the caller. Give it blocks of BLOCK samples."""

    spare = None  # one that has started already, so that a sound begins at once

    @classmethod
    def prepare(cls):
        if cls.spare is None or cls.spare.poll() is not None:
            cls.spare = subprocess.Popen([sys.executable, "-B", __file__], stdin=subprocess.PIPE, stdout=subprocess.PIPE)

    def __init__(self):
        self.prepare()
        self.process, Speaker.spare = Speaker.spare, None
        self.lock = threading.Lock()
        self._tell(b"o")
        answer = self.process.stdout.readline().decode()
        if not answer:
            raise OSError("no speaker")
        self.latency = float(answer)
        self.prepare()

    def _tell(self, what, number=0, data=b""):
        with self.lock:
            self.process.stdin.write(what + struct.pack("<i", number) + data)
            self.process.stdin.flush()

    def write(self, block):
        self._tell(b"w", 0, np.asarray(block, dtype=np.float32).tobytes())

    def leave(self, number):
        """Leaves out the blocks from this one on, and all that come later."""
        self._tell(b"l", number)

    def stop(self):
        """Waits for the end of the sound. Returns how often it was torn, and the name of the speaker."""
        self._tell(b"e")
        try:
            out, _ = self.process.communicate(timeout=5)
        except subprocess.TimeoutExpired:
            self.abort()
            out = b""
        return out.decode().strip() or "?"

    def abort(self):
        self.process.kill()
        self.process.wait()


def main():
    ask = sys.stdin.buffer.read
    if ask(5)[:1] != b"o":
        return
    import sounddevice as sd

    stream = sd.OutputStream(samplerate=RATE, channels=1, dtype="float32", latency=READY)
    stream.start()
    stay_loud()
    print(stream.latency, flush=True)
    blocks, lock = collections.deque(), threading.Lock()
    state = {"end": False, "left": False, "given": 0}

    def receive():
        while head := ask(5):
            what, number = head[:1], struct.unpack("<i", head[1:])[0]
            if what == b"w":
                sound = np.frombuffer(ask(BLOCK * 4), dtype=np.float32).copy()
                with lock:
                    if not state["left"]:
                        blocks.append((state["given"], sound))
                    state["given"] += 1
            elif what == b"l":
                with lock:
                    state["left"] = True
                    while blocks and blocks[-1][0] >= number:
                        blocks.pop()
            else:
                state["end"] = True
                return
        with lock:  # nobody is there any more
            state["end"] = state["left"] = True
            blocks.clear()

    threading.Thread(target=receive, daemon=True).start()
    last, torn, moved = 0.0, 0, time.monotonic()
    while True:
        end = state["end"]  # read first: what comes before it is in blocks then
        with lock:
            sound = blocks[0][1] if blocks else None
        room = stream.write_available
        if sound is not None and room >= BLOCK:
            with lock:
                if not blocks:
                    continue
                sound = blocks.popleft()[1]
            if last == 0.0:
                sound[:FADE] *= np.linspace(0, 1, FADE, dtype=np.float32)
            torn += bool(stream.write(sound[:, None])) and last != 0.0
            last, moved = float(sound[-1]), time.monotonic()
        elif sound is None and last and room >= BLOCK and (end or state["left"] or room > (RING - 0.07) * RATE):
            out = np.zeros(BLOCK, dtype=np.float32)  # the next one is late: silence, but no crack
            out[:FADE] = last * np.linspace(1, 0, FADE, dtype=np.float32)
            stream.write(out[:, None])
            last = 0.0
        elif sound is None and end and not last:
            break
        elif sound is not None and time.monotonic() - moved > 1:
            return  # the speaker is gone
        else:
            moved = time.monotonic() if sound is None else moved
            time.sleep(0.004)
    name = sd.query_devices(kind="output")["name"]
    stream.stop()
    stream.close()
    print(f"torn {torn}, {name}", flush=True)


if __name__ == "__main__":
    if "--beep" in sys.argv:
        speaker, wave = Speaker(), 0.05 * np.sin(np.arange(RATE) * 2 * np.pi * 440 / RATE)
        for i in range(0, RATE, BLOCK):
            speaker.write(wave[i:i + BLOCK])
        print(speaker.stop())
        Speaker.spare.kill()
    else:
        main()
