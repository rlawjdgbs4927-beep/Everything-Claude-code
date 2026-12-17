"""Build the EP3 narration timeline, SFX and music mix.

Reuses the synth helpers from build_audio90.py and build_audio_ep2.py.
Outputs: public/timeline_ep3.json and audio/ep3/mix.wav
"""
import json
import wave

import numpy as np

from build_audio90 import (SR, ROOT, START, read_wav, horn, whoosh, ding, music, place,
                           fanfare, snore, pop)
from build_audio_ep2 import chirp_birds, sad_trombone, sting

AUD = ROOT / "audio" / "ep3"
TOTAL = 150.0
N_LINES = 47
TAIL = 2.4
BASE_GAP = 0.7
SNORE_LINE = 17  # the TTS word is replaced by a giant synth snore
# pause after each line, before scaling to fit TOTAL
GAPS = {1: 0.9, 3: 1.2, 4: 1.0, 6: 1.0, 7: 0.5, 8: 0.6, 9: 1.6, 10: 1.0, 11: 1.0, 12: 0.9,
        13: 1.1, 14: 0.2, 15: 0.9, 16: 0.6, 17: 1.6, 18: 0.6, 19: 1.0, 20: 0.8, 21: 1.0, 22: 0.4,
        23: 1.1, 24: 1.6, 25: 1.0, 26: 0.3, 27: 1.0, 28: 0.6, 29: 1.2, 30: 1.1, 31: 0.4, 32: 1.2,
        33: 0.6, 34: 1.2, 35: 0.8, 36: 0.4, 37: 1.1, 38: 1.6, 39: 0.6, 40: 1.0, 41: 0.3, 42: 1.1,
        43: 1.2, 44: 1.4, 45: 0.4, 46: 1.6}


def giant_snore(dur=1.6):
    t = np.arange(int(dur * SR)) / SR
    rng = np.random.default_rng(11)
    noise = np.convolve(rng.standard_normal(len(t)), np.ones(30) / 30, mode="same")
    f = 55 + 25 * np.sin(np.pi * t / dur)
    buzz = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.6
    shape = np.sin(np.linspace(0, np.pi, len(t))) ** 0.8
    return ((noise * 3 + buzz) * shape * 0.4).astype(np.float32)


def whisper(dur=1.2):
    n = int(dur * SR)
    rng = np.random.default_rng(5)
    hiss = np.diff(rng.standard_normal(n + 1))
    t = np.arange(n) / SR
    shape = (0.5 + 0.5 * np.sin(2 * np.pi * 6 * t)) * np.sin(np.linspace(0, np.pi, n))
    return (hiss * shape * 0.05).astype(np.float32)


def main():
    clips, words = [], []
    for i in range(1, N_LINES + 1):
        words.append(json.loads((AUD / f"l{i}.json").read_text()))
        clips.append(read_wav(AUD / f"l{i}.wav"))
    speech = sum(w[-1]["t"] + w[-1]["d"] - w[0]["t"] for w in words)
    gaps = [GAPS.get(i, BASE_GAP) for i in range(1, N_LINES + 1)]
    gaps[-1] = 0
    k = (TOTAL - TAIL - START - speech) / sum(gaps)
    gaps = [g * k for g in gaps]
    print("speech", round(speech, 2), "gap scale", round(k, 3))

    voice = np.zeros(int(TOTAL * SR), dtype=np.float32)
    sfx = np.zeros_like(voice)
    lines = []
    t = START
    for i in range(1, N_LINES + 1):
        w = words[i - 1]
        at = t - w[0]["t"]
        if i != SNORE_LINE:
            place(voice, clips[i - 1], at)
        aw = [{"w": x["w"], "t": round(at + x["t"], 3), "e": round(at + x["t"] + x["d"], 3)} for x in w]
        lines.append({"start": round(t, 3), "end": aw[-1]["e"], "words": aw})
        t = aw[-1]["e"] + gaps[i - 1]

    L = lambda i: lines[i - 1]
    Wt = lambda i, j: lines[i - 1]["words"][j]["t"]
    place(sfx, fanfare(), L(1)["start"] + 0.3, 0.7)
    place(sfx, pop(), L(3)["start"], 0.9)
    for j in range(2):
        place(sfx, snore(), L(4)["end"] + 0.1 + j * 1.0, 0.8)
    place(sfx, pop(), L(6)["start"] + 0.3, 0.7)
    place(sfx, sting(), L(9)["end"] + 0.2, 0.6)
    place(sfx, chirp_birds(), L(14)["start"], 0.6)
    place(sfx, giant_snore(), L(SNORE_LINE)["start"] - 0.05, 1.5)
    place(sfx, giant_snore(1.3), L(18)["start"] + 0.2, 0.7)
    place(sfx, whoosh(0.8), Wt(19, 2), 0.6)
    place(sfx, chirp_birds(1.2), Wt(19, 3), 0.8)
    place(sfx, pop(), L(21)["end"], 0.8)
    place(sfx, ding(), L(22)["end"] - 0.1, 0.9)
    place(sfx, sad_trombone(), L(24)["start"] + 0.4, 0.8)
    place(sfx, ding(), L(25)["end"] - 0.2, 1.0)
    place(sfx, pop(), Wt(27, 3), 0.8)
    place(sfx, whisper(), L(29)["start"] + 0.6, 1.0)
    place(sfx, ding(), L(30)["start"] + 0.3, 0.8)
    for wd in L(32)["words"]:
        place(sfx, horn(0.8, (330.0, 415.0)), wd["t"] - 0.02, 1.2)
    place(sfx, whoosh(0.9), L(33)["start"] - 0.05, 0.7)
    place(sfx, pop(), Wt(34, 3), 1.0)
    place(sfx, ding(), L(37)["end"] - 0.1, 0.9)
    place(sfx, fanfare(), L(38)["start"] + 0.3, 0.6)
    place(sfx, pop(), L(41)["end"] - 0.1, 0.9)
    place(sfx, whoosh(0.7), L(42)["start"] + 0.3, 0.6)
    place(sfx, horn(0.6), L(44)["end"] + 0.1, 0.7)
    place(sfx, sad_trombone(), L(46)["start"] + 0.2, 0.6)
    place(sfx, fanfare(), L(47)["start"] + 0.2, 1.0)

    mix = voice + sfx + music(TOTAL)
    fade = int(0.8 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = np.clip(mix / max(1.0, np.abs(mix).max() / 0.95), -1, 1)
    with wave.open(str(AUD / "mix.wav"), "wb") as wv:
        wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((mix * 32767).astype(np.int16).tobytes())
    (ROOT / "public" / "timeline_ep3.json").write_text(json.dumps({"total": TOTAL, "lines": lines}, indent=1))
    for n, ln in enumerate(lines, 1):
        print(n, ln["start"], ln["end"], " ".join(x["w"] for x in ln["words"]))


if __name__ == "__main__":
    main()
