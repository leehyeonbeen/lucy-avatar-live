"""Reads English, Japanese or Korean aloud.

Quick test (after install.sh --voice): "$HOME/Library/Application Support/LucyAvatarLive/voice/speak" "The next bus leaves at one."
"""
import os
import re
import subprocess
import sys
from itertools import chain

import numpy as np

# One recording (Qwen3-TTS VoiceDesign). temperature and seed were chosen by ear. How it ends is copied too: it must end on a whole syllable.
TEXT = "오늘도 늦게까지 앉아 있네. 내 뒤에 서지 마. 정말 이럴 거야? 왜 이리 조용해? 밖은 아직 어두워. 위쪽 화면을 봐. 아래쪽 로그도 같이 확인해. 의미 없는 말은 하지 마. 짧게 말해. 야근은 싫어. 하지만 오늘은 어쩔 수 없지. 닭은 안 먹어? 값은 비싸고 맛은 없어. 앉아서 읽다 보면 금방 끝나. 삶이 복잡할수록 작은 것부터 정리해. 여덟 개 중에 넓은 쪽을 골라. 꺾인 부분을 빠르게 고쳐. 따로 짜지 말고. 있잖아, 이건 내가 볼게. 쉬어 가면서 해. 핥아 먹고, 읊조리듯 말해. 계속 얘기해 줘. 예전처럼."
JA_TEXT = (
    "ここの人たちは不思議ね……少し話しただけでチューマになるし、戦いで背中を預けてくる。ナイトシティだったら、どんな惨めな目に遭うか想像もつかないわ。 "
    "あまり眠れないことね。目を閉じると、恐ろしい光景が目の前に現れる。月へ逃げても、あの日の出来事が悪夢のように付きまとってくる……でも、今回の経験のおかげで、立ち向かう勇気が出たわ。ありがとう。 "
    "見たことない貨幣ね…… ナイトシティは牢獄よ。でも、身を隠すにはうってつけの街でもあった。そして、やっと生活に慣れたかと思いきや、再び地獄に突き落とされた。 "
    "コホン……あんたをハックしようとしたことについて謝らないとね。ちなみに、何もデータは得られなかったから安心して。あんたの過去に好奇心がそそられたのは事実。でも、もうやらないわ……あんたのことはもう充分信頼できるもの。 "
    "まるでイージーモードね。 サイバーウェアの性能が上がった？いったい、どんな理屈で……？ 借りを作る気はない。代わりに、必要なサポートを提供するわ。要するに……あんたの背中は私が守るってこと。 "
    "レベッカは私をチームの一員として、そして友人として見てくれてた。なのに私は、彼女に一度も心を開いたことがなかった。この世からレベッカが去るまで気づけなかったわ……伝え損ねた言葉が、こんなにもあることに。 "
    "なかなか面白い子ね。一緒にいると、リラックスできるわ。でも、不思議ね……彼女のルーンはどうなってるの？見た感じからして、独特なロジックで作用してるみたいだけど……未解明のアセンブリ言語？いったい、どうやって情報を担ってるのか…… "
    "アップグレードの原理は理解できてきた。あんたたちの世界って、本当に面白いのね。 ありがとう……少しずつ慣れてきたわ。 ただ働きする気はないわ。 悪くないわ、まだ鈍ってないみたいね。 "
    "驚いた……こんなハイスコア、初めて見たわ。"
)
EN_TEXT = (
    "Hm, can't say there's anything I won't eat. 'Ganic foods in Night City are crazy overpriced, so by "
    "comparison this place has it beat in both taste and cost. No complaints here. When my Resonance "
    "Ability awakened, I hacked Lynae. Not on purpose, but I did see the memories she'd locked away. Hard "
    "to reconcile the weight of her past with that big, bright smile. Can't say we're all that different, "
    "her and I. I'm just glad she's finally free. Startin' to understand what's behind these upgrades. "
    "Your world sure has its perks. Cyberware benchmarks keep climbin'... What kinda architecture's "
    "driving this? Don't really understand the peeps here. One friendly convo makes someone a choom? One "
    "fight, and you trust 'em to watch your back? Can't imagine any of you survivin' a day in Night City. "
    "Not in the biz of owin' favors, so consider my arsenal of tech wizardry at your disposal. In other "
    "words... I got your back. \"The David Martinez\"—it's a cocktail found at a bar in Night City called "
    "The Afterlife. Vodka, ice and a splash of NiCola. It's funny... David never liked fizzy drinks... "
    "For most, that drink honors a merc legend. For me... a man my heart will never forget. Night City's "
    "a cage, yes... But as I fled my past, it kept me hidden, kept me safe. And just when I started "
    "gettin' comfortable, it was all ripped away... Right back to square one. I fell into the edgerunner "
    "life by chance, but got the gist of crew dynamics pretty quick. Us havin' two netrunners proved a "
    "real advantage. When things got messy, I could hand off hacking duties and flank the enemy with my "
    "monowire... Adaptive and effective. Used to dream of going to the Moon. Escape there, I thought, and "
    "I could leave everything behind. That dream came true... just not in any way I would've ever wanted. "
    "Another contract? Eyes on the prize. Not bad. It's good to shake off the rust. I don't work for "
    "free. Yeah, could use a little unwind. You want it, it's yours. Not your normal eddies... When I "
    "hacked into the Second Coming of Solaris's database, I found a sealed file with your birth date. "
    "Sooo... surprise, happy birthday. Rebecca's been on my case for weeks 'bout a party. Whenever you're "
    "ready, I'll take you there. Like hacking on easy mode. 'Preciate the assist... I'm startin' to get "
    "used to this."
)
MODEL = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-bf16"  # as in install.sh
VOICES = {
    "English": {"file": "voice-en.wav", "text": EN_TEXT, "temperature": 0.6, "seed": 0, "speed": 1.0},
    "English (Japanese tone)": {"file": "voice-ja.wav", "text": JA_TEXT, "temperature": 0.6, "seed": 0, "speed": 1.2},
    "Japanese": {"file": "voice-ja.wav", "text": JA_TEXT, "temperature": 0.6, "seed": 0, "speed": 1.0},
    "Korean": {"file": "voice-ko.wav", "text": TEXT, "temperature": 0.6, "seed": 0, "speed": 1.2},
}
MODES = {
    "english": ["English"],
    "english-ja": ["English (Japanese tone)"],
    "japanese": ["Japanese"],
    "korean": ["Korean"],
    "adaptive": ["English", "Korean"],
    "adaptive-ja": ["English (Japanese tone)", "Korean"],
}
VOICE_MODES = {which: mode for mode, voices in MODES.items() if len(voices) == 1 for which in voices}
LANG = {"English": "English", "English (Japanese tone)": "English", "Japanese": "Japanese", "Korean": "Korean"}
MODE = "adaptive"
RATE = 24000
SPEED = 1.0  # 0.8 to 1.2, by the user; 1 is the speed of each voice in VOICES
STRETCH, SEEK = 960, 240  # 40 ms, 10 ms
LOUDNESS = 0.08  # about -22 dB
VOLUME = 2.8  # she is made at -25 LUFS with peaks at -9 to -12 dB, and was lost under a video: played at -16 LUFS, as other media are, her peaks just reach full scale
TURNED = 1.0  # 0 to 1.6, by the user
GAP = 0.3  # seconds
PAUSE = 0.25  # seconds
QUIET = 0.012
REST = 0.15  # seconds of quiet between phrases; within a word it is under 0.1
SENTENCE, COMMA = 0.6, 0.25  # seconds she rests after them, at every speed
BEFORE, AFTER = 0.03, 0.06  # seconds of them that are her own sound: how a phrase begins and dies away
COMMAS = ",、"
LONG = 3.6  # seconds a bubble stays at most; shorter ones change too often to read
USUAL = 2.0  # seconds of speech after which her pace counts as much as the usual one: one short word tells little
NEAR = 0.6  # seconds; so near the beginning of a part, a bubble comes with it
BRIEF = 1.3  # seconds; a translation shown for less is gone before it is read
HURRIED = 0.75  # of its usual time; with less, a translated sentence does not belong to the one that is said
AHEAD = 1.6  # seconds, as heard; with 1.2 she stopped in words when the GPU was busy
REMEMBER = 600  # seconds
SHORT = 0.15  # seconds
OFF = 1.2  # semitones
RING = 0.12  # seconds
SILENT = 0.0005
PIECE = 0.5  # seconds


def load():
    """Returns the model that speaks all voices."""
    from mlx_audio.tts.utils import load_model

    model = load_model(MODEL)
    for _ in pieces(model, "Yes."):
        pass
    return model


def use(mode):
    """Takes one of MODES."""
    global MODE
    MODE = mode if mode in MODES else "adaptive"


def language(text):
    if MODE in MODES and len(MODES[MODE]) == 1:
        return MODES[MODE][0]
    return "Korean" if re.search("[가-힣]", text) else MODES.get(MODE, MODES["adaptive"])[0]


def tempo(text):
    """Returns how many times as fast as the model made it this text is said."""
    return SPEED * VOICES[language(text)]["speed"]


def sentences(text):
    """Splits a reply at sentence ends and commas. Cut finer, each piece audibly starts over."""
    size = lambda part: len(re.sub(r"\W", "", part))
    cut = []
    for part in [part.strip() for part in re.split(r"(?<=[.!?…])\s+|(?<=。)", text.strip()) if part.strip()]:
        cut += re.split(r"(?<=,)\s+|(?<=、)", part) if size(part) > 24 else [part]
    out = []
    for part in cut:
        if out and size(out[-1]) < 8:
            out[-1] += " " + part
        else:
            out.append(part)
    if len(out) > 1 and size(out[-1]) < 5:
        out[-2:] = [" ".join(out[-2:])]
    return out


def pieces(model, text, unwanted=lambda whole: False, caption=""):
    """Yields the words of each phrase, then its sound.

    unwanted(whole): whether to stop; whole is True at the end of a sentence.
    """
    if unwanted(True):
        return
    text, speed = text.strip(), tempo(text)
    yield from paced(worded(phrases(opening(model, text), speed, unwanted), text, caption), speed)


def open_end(text):
    """Whether the last sound dies away: a vowel, or m, n, ng, l."""
    letters = re.findall(r"[a-z가-힣ぁ-んァ-ヶー一-龯]", text.lower())
    if not letters:
        return False
    if letters[-1] >= "가":
        return (ord(letters[-1]) - ord("가")) % 28 in (0, 4, 8, 16, 21)  # none, ㄴ, ㄹ, ㅁ, ㅇ
    if letters[-1] > "z":
        return letters[-1] not in "っッ"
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
    if end - start < 14 and gap >= 40:  # a whispered last syllable comes up to 0.13 s later
        end = earlier[-1]
        whole = whole[:max(len(before), (end + 8) * step)]
        level = level[:len(whole) // step]
    broken, soft = sudden(level, text), 0.02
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


def read_out(audio, text):
    """How much a take sounds read out and not said: under 0.5 is usual, 3 is dictation."""
    level = levels(audio)
    heard = np.flatnonzero(level > -30)
    stops = sorted((np.diff(heard) - 1) * 5, reverse=True)  # ms
    lang = LANG[language(text)]
    korean, japanese = lang == "Korean", lang == "Japanese"
    marks = len(re.findall(r"[、。?!]", text)) if japanese else len(re.findall(r"[,.?!] ", text))
    korean_chars = re.findall(r"[가-힣]", text) if korean else []
    japanese_chars = re.findall(r"[ぁ-んァ-ヶー一-龯]", text) if japanese else []
    count = len(korean_chars) or len(japanese_chars) or len(re.findall(r"[aeiouy]+", re.sub(r"e\b", "", text.lower())))
    pace = count / ((heard[-1] - heard[0] + 1) * 0.005 - sum(stops[:marks]) / 1000) / (6.6 if korean or japanese else 3.9)
    return 6.6 * max(0, 1 - pace) + max(0, stops[marks] - 60) / 40


def off_pitch(audio, text):
    """Semitones above or below the sample."""
    return abs(12 * np.log2(pitch(audio) / pitch(sample(language(text)))))


def line(model, text):
    """Returns one of her lines for a click as samples."""
    sound = np.zeros(0, dtype=np.float32)
    for attempt in range(3):
        sound = np.concatenate([sound[:0], *paced(take(model, text, attempt), tempo(text))])
        if len(sound) and not sudden(levels(sound), text):
            break
    return sound


def paced(pieces, speed):
    """Yields the sound `speed` times as fast at the same pitch (WSOLA). A number is a rest in seconds, as long at every speed."""
    if speed == 1:
        for audio in pieces:
            yield np.zeros(int(audio * RATE), dtype=np.float32) if isinstance(audio, float) else audio
        return
    size, hop = STRETCH, STRETCH // 2
    window = np.hanning(size + 1)[:-1].astype(np.float32)
    sound, out = np.zeros(0, np.float32), np.zeros(0, np.float32)
    frame, last, given = 0, None, 0
    for audio in chain(pieces, [0.0]):
        if isinstance(audio, tuple):
            yield audio
            continue
        end = isinstance(audio, float)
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
        if end:
            if audio:
                yield np.zeros(int(audio * RATE), dtype=np.float32)
            sound, out = np.zeros(0, np.float32), np.zeros(0, np.float32)
            frame, last, given = 0, None, 0


def opening(model, sentence):
    """Yields the first take while it is being made."""
    for attempt in range(4):  # a very short text now and then comes out silent
        stream = take(model, sentence, attempt)
        audio = next(stream, None)
        if audio is None:
            continue
        yield audio
        yield from stream
        return


def phrases(pieces, speed, unwanted):
    """Yields the sound as it is made, but goes on after a rest only with the next phrase, or AHEAD of it, there.

    When the next is late she rests longer, and no word is cut in two. With each sound comes whether it ends at a "rest", at the "end" or in a phrase ("").
    """
    step, held, seen, quiet, going = RATE // 100, np.zeros(0, dtype=np.float32), 0, 0, False
    for audio in pieces:
        if unwanted(False):
            return
        held, end = np.concatenate([held, audio]), 0
        for i in range(seen, len(held) // step):
            quiet = quiet + 1 if np.abs(held[i * step:(i + 1) * step]).max() < QUIET else 0
            if quiet >= REST * 100:
                end = (i + 1) * step
        if end:
            yield held[:end], "rest"
            held, going = held[end:], False
        seen = len(held) // step
        if seen and (going or len(held) >= AHEAD * speed * RATE):
            yield held[:seen * step], ""
            held, seen, going = held[seen * step:], 0, True
    yield held, "end"


def parted(text):
    """Splits a text after its commas and sentences, as she may rest there."""
    return re.split(r"(?<=[.!?…,])\s+|(?<=[。、！？])(?=.)", text.strip())


def length(text):
    """About how many seconds it takes to say."""
    count = lambda kind: len(re.findall(kind, text))
    return 0.01 + 0.058 * count(r"[a-z]") + 0.17 * count(r"[A-Z](?=[A-Z])|(?<=[A-Z])[A-Z]") + 0.058 * count(r"(?<![A-Z])[A-Z](?![A-Z])") + 0.3 * count(r"\d") + 0.15 * count(r"[가-힣]") + 0.11 * count(r"[ぁ-んァ-ヶー]") - 0.11 * count(r"[ゃゅょャュョァィゥェォ]") + 0.2 * count(r"[一-龯]")


def bubbles(parts):
    """Returns the parts of a sentence as they are shown: together as long as they fit, what is too long in two."""
    out = []
    for part in parts:
        if out and length(out[-1]) + length(part) <= LONG:
            out[-1] += ("" if out[-1][-1] == "、" else " ") + part
        else:
            out.append(part)
    return [half for part in out for half in halved(part)]


def halved(part):
    cuts = [found.end() for found in re.finditer(r"\s+|(?<=[ぁ-ん])(?=[ァ-ヶ一-龯])", part)]
    if length(part) <= LONG or not cuts:
        return [part]
    cut = min(cuts, key=lambda cut: abs(length(part[:cut]) - length(part) / 2))
    return [part[:cut].strip(), part[cut:]]


def sentenced(parts):
    """Returns the numbers of the parts that make up each sentence."""
    out = []
    for k in range(len(parts)):
        if k and parts[k - 1][-1] in COMMAS:
            out[-1].append(k)
        else:
            out.append([k])
    return out


def matched(parts, others, ours, theirs):
    """Joins sentences with the next until each caption has the time to be read: a translation may put into the second sentence what was said in the first."""
    seconds = lambda which, numbers: sum(length(which[k]) for k in numbers)
    usual, pairs = seconds(parts, sum(ours, [])) / seconds(others, sum(theirs, [])), []
    fits = lambda mine, its: seconds(parts, mine) >= max(BRIEF, HURRIED * usual * seconds(others, its))
    for mine, its in zip(ours, theirs):
        if pairs and not (fits(*pairs[-1]) and fits(mine, its)):
            pairs[-1] = (pairs[-1][0] + mine, pairs[-1][1] + its)
        else:
            pairs.append((mine, its))
    return zip(*pairs)


def unhurried(words, scale):
    """Joins bubbles that would be gone before they are read. scale: seconds she speaks for each second of length()."""
    while len(words) > 1:
        k = min(range(len(words)), key=lambda n: length(words[n]))
        beside = min((n for n in (k - 1, k + 1) if 0 <= n < len(words)), key=lambda n: length(words[n]))
        first, second = words[min(k, beside)], words[max(k, beside)]
        if length(words[k]) * scale >= BRIEF or length(first) + length(second) > 1.4 * LONG:
            break
        words[min(k, beside):max(k, beside) + 1] = [first + ("" if first[-1] == "、" else " ") + second]
    return words


def cued(text, caption=""):
    """Returns for each part of the text what is shown in it: after which share of it, the words, and whether a sentence begins.

    caption: in another language; its sentences go with those of the text, and what is within one by its length.
    """
    parts, others = parted(text), parted(caption or text)
    ours, theirs = sentenced(parts), sentenced(others)
    if len(ours) != len(theirs):
        ours, theirs = [sum(ours, [])], [sum(theirs, [])]
    if caption:
        ours, theirs = matched(parts, others, ours, theirs)
    cues = [[] for _ in parts]
    for mine, its in zip(ours, theirs):
        words = bubbles([others[k] for k in its])
        begins = np.cumsum([0.0] + [length(parts[k]) for k in mine])
        scale, before, last = begins[-1] / sum(map(length, words)), 0.0, -1.0
        words = unhurried(words, scale) if caption else words
        for one in words:
            when = before * scale
            near = begins[int(np.argmin(np.abs(begins[:-1] - when)))]
            when = near if abs(near - when) < NEAR and near > last else when
            k = int(np.searchsorted(begins[:-1], when, "right")) - 1
            cues[mine[k]].append(((when - begins[k]) / length(parts[mine[k]]), one, False))
            before, last = before + length(one), when
    for first in (sentence[0] for sentence in sentenced(parts)):
        share, words = cues[first][0][:2] if cues[first] else (1, "")
        cues[first][:1 if share == 0 else 0] = [(0, words if share == 0 else "", True)]
    return cues


def sounding(audio):
    """Returns for each 10 ms whether she is speaking; a short quiet is part of a word."""
    loud, quiet = np.abs(audio[:len(audio) // 240 * 240].reshape(-1, 240)).max(1) >= QUIET, 0
    out = np.ones(len(loud), dtype=bool)
    for i, one in enumerate([*loud, True]):
        if one and quiet >= 8:
            out[i - quiet:i] = False
        quiet = 0 if one else quiet + 1
    return out


def worded(pieces, text, caption="", pace=1.0):
    """Yields what is shown and whether a sentence begins with it, then its sound, and after a phrase, as a number, the seconds she rests.

    The model does not tell where in the text it is: a rest is taken for the comma or the end of a sentence that is due about then.
    """
    parts, cues = parted(text), cued(text, caption)
    last, at, gone = len(parts) - 1, 0, 0.0  # gone: seconds of this part that were said; pace: how slow she is against length()
    usual, since, spoken, said, counted = pace, 0, 0.0, 0.0, 0.0  # spoken: seconds after it; since: the first part after the last rest; said: seconds up to that rest, for counted seconds by length()
    kept, rested, early = np.zeros(0, dtype=np.float32), False, 0  # kept: the quiet at the end, that may become a rest; early: 1 if this part was begun by the clock, so that the rest before it may still come
    due = lambda to: sum(length(part) for part in parts[at:to + 1])
    yield cues[0][0][1:]
    coming = cues[0][1:]  # in this part
    for audio, stop in pieces:
        audio = np.concatenate([kept, audio])
        loud = np.flatnonzero(np.abs(audio) >= QUIET)
        if rested:
            if not len(loud) and stop != "end":
                continue
            audio = audio[max(0, loud[0] - int(BEFORE * RATE)):].copy() if len(loud) else audio[:0]
            audio[:120] *= np.linspace(0, 1, 120, dtype=np.float32)[:len(audio)]
            loud, rested = np.flatnonzero(np.abs(audio) >= QUIET), False
        dies = min(len(audio), loud[-1] + int(AFTER * RATE)) if len(loud) else 0
        kept = audio[dies:] if not stop else audio[:0]
        audio = audio[:len(audio) - len(kept)]
        clock = gone + np.cumsum(sounding(audio)) * 0.01
        now, to = clock[-1] if len(clock) else gone, None
        if stop == "end":
            to = last
        elif stop and at - early < last:
            to = min(range(at - early, last), key=lambda to: abs(due(to) * pace - now))
            if abs(due(to) * pace - now) > 0.3 + 0.35 * now:
                to = None
        if to is None:
            ends = []
            for k in range(at, last):
                end = due(k) * pace
                if now <= (end if parts[k][-1] in COMMAS else end * 1.3 + 0.5):  # she rests after nearly every sentence: wait for that
                    break
                ends.append(end)
        else:
            ends = [now * due(k) / due(to) for k in range(at, to)]
        late = to is not None and to < at
        marks, begins = [], 0.0
        for k, end in enumerate([*ends, None], at):
            over = end is not None or to is not None and not late
            lasts = (now if end is None else end) - begins if over else length(parts[k]) * pace
            here, coming = coming if k == at else cues[k], []
            for cue in here:
                when = begins + cue[0] * lasts
                if over or when < now and not late:
                    marks.append((when, cue[1:]))
                else:
                    coming.append(cue)
            begins = begins if end is None else end
        spoken += now - gone
        begun, early, at = 0, 1 if to is None and (ends or early) else 0, at + len(ends)
        for when, cue in marks:
            cut = min(len(audio), int(np.searchsorted(clock, when)) * 240)
            if cut > begun:
                yield audio[begun:cut]
            begun = max(begun, cut)
            yield cue
        gone = now - begins
        rests = to is not None and to < last
        if rests:
            said, counted = said + spoken, counted + sum(map(length, parts[since:to + 1]))
            pace, since, spoken, gone = (USUAL * usual + said) / (USUAL + counted), to + 1, 0.0, 0.0
            audio = audio[:max(begun, dies)].copy()
            audio[-240:] *= np.linspace(1, 0, 240, dtype=np.float32)[-len(audio):] if len(audio) else 1
        if len(audio) > begun:
            yield audio[begun:]
        if rests:
            yield (COMMA if parts[to][-1] in COMMAS else SENTENCE) - BEFORE - AFTER
            rested = True
            if not late:
                at, coming = to + 1, []
                for cue in cues[at]:
                    if cue[0] == 0:
                        yield cue[1:]
                    else:
                        coming.append(cue)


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


def take(model, text, attempt):
    """Yields one try at a sentence, its long silences cut short."""
    step, quiet, rest = RATE // 100, 0, np.zeros(0, dtype=np.float32)
    for audio in spoken(model, text, attempt):
        audio = np.concatenate([rest, audio])
        whole = len(audio) // step * step
        frames, rest = audio[:whole].reshape(-1, step), audio[whole:]
        kept = []
        for frame in frames:
            quiet = quiet + 1 if np.abs(frame).max() < QUIET else 0
            if quiet <= PAUSE * 100:
                kept.append(frame)
        if kept:
            yield np.concatenate(kept)
    if len(rest):
        yield rest


# Names the model reads wrong.
SPELLED = {
    "English": [(r"\bV[-. ]?L[-. ]?A(?=s?\b)", "vee ell ay"), (r"\bV[-. ]?L[-. ]?M(?=s?\b)", "vee ell em"), (r"\bW[-. ]?A[-. ]?M(?=s?\b)", "wam")],
    "English (Japanese tone)": [(r"\bV[-. ]?L[-. ]?A(?=s?\b)", "vee ell ay"), (r"\bV[-. ]?L[-. ]?M(?=s?\b)", "vee ell em"), (r"\bW[-. ]?A[-. ]?M(?=s?\b)", "wam")],
    "Japanese": [],
    "Korean": [(r"\bWAM", "왬"), (r"더블유\s?에이\s?엠", "왬"), (r"\bVLA", "브이엘에이"), (r"(\bpi|π|피아이)\s?(0|제로|영)", "파이 제로")],
}


def spelled(text):
    for name, said in SPELLED[language(text)]:
        text = re.sub(name, said, text)
    return text


def spoken(model, text, attempt):
    """Yields one try at a sentence, at one loudness. The same attempt gives the same sound."""
    import mlx.core as mx

    which = language(text)
    voice = VOICES[which]
    mx.random.seed(voice["seed"] + attempt)
    parts = model.generate(text=spelled(text), ref_audio=path(which), ref_text=voice["text"], lang_code=LANG[which],
                           stream=True, streaming_interval=PIECE, temperature=voice["temperature"],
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


class Player:
    def __init__(self):
        self.process = subprocess.Popen(
            [sys.executable, "-c", "import sys, sounddevice\n"
             f"with sounddevice.RawOutputStream(samplerate={RATE}, channels=1, dtype='float32') as out:\n"
             "    while data := sys.stdin.buffer.read(2048): out.write(data)"], stdin=subprocess.PIPE)

    def play(self, audio):
        self.process.stdin.write(np.clip(audio * VOLUME, -1, 1).astype(np.float32).tobytes())
        self.process.stdin.flush()

    def finish(self):
        # It may end before its last buffer is heard.
        self.process.stdin.write(bytes(4 * int(0.8 * RATE)))
        self.process.stdin.close()


if __name__ == "__main__":
    text = " ".join(sys.argv[1:]).strip()
    model, player = load(), Player()
    for audio in pieces(model, text):
        if not isinstance(audio, tuple):
            player.play(audio)
    player.finish()
    player.process.wait()
