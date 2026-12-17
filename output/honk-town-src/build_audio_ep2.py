"""Build the EP2 narration timeline, SFX and music mix.

Reuses the synth helpers from build_audio90.py.
Outputs: public/timeline_ep2.json and audio/ep2/mix.wav
"""
import json
import wave

import numpy as np

from build_audio90 import (SR, ROOT, START, read_wav, env, horn, whoosh, siren, ding,
                           pluck, music, place, fanfare, snore, pop)

AUD = ROOT / "audio" / "ep2"
TOTAL = 150.0
N_LINES = 47
TAIL = 2.4
BASE_GAP = 0.7
# pause after each line, before scaling to fit TOTAL
GAPS = {3: 0.4, 4: 1.2, 6: 0.9, 7: 1.2, 9: 1.1, 10: 1.3, 11: 0.9, 12: 1.4, 14: 0.15, 15: 0.3,
        16: 1.2, 17: 1.1, 19: 0.8, 20: 1.4, 21: 1.0, 22: 0.9, 23: 1.2, 24: 0.9, 25: 1.4, 26: 1.2,
        27: 0.3, 28: 1.2, 29: 1.0, 30: 1.4, 32: 0.6, 33: 1.3, 34: 1.0, 35: 0.9, 36: 0.9, 37: 1.0,
        38: 0.9, 39: 0.9, 40: 0.9, 41: 1.2, 42: 1.0, 43: 1.4, 44: 0.6, 45: 1.3, 46: 2.6}


def squeak(dur=0.55, f0=1500.0, f1=900.0):
    """Rubber-duck squeak: a fast falling square-ish chirp."""
    t = np.arange(int(dur * SR)) / SR
    f = f0 + (f1 - f0) * (t / dur) ** 0.6 + 120 * np.sin(2 * np.pi * 28 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    sig = np.tanh(3 * np.sin(ph)) * 0.6 + 0.3 * np.sin(2 * ph)
    return (sig * env(len(t), 0.01, 0.15) * 0.35).astype(np.float32)


def chirp_birds(dur=2.4):
    out = np.zeros(int(dur * SR), dtype=np.float32)
    rng = np.random.default_rng(7)
    for k in range(7):
        n = int(0.12 * SR)
        t = np.arange(n) / SR
        f = rng.uniform(2800, 4200) + 1800 * np.sin(np.pi * t / 0.12)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.12) * 0.12
        place(out, s.astype(np.float32), k * 0.3 + rng.uniform(0, 0.1))
    return out


def sad_trombone():
    out = np.zeros(int(2.6 * SR), dtype=np.float32)
    for k, f in enumerate((233.1, 220.0, 207.7)):
        place(out, horn(0.45, (f, f * 1.5)) * 0.5, k * 0.5)
    t = np.arange(int(1.1 * SR)) / SR
    f = 196.0 * (1 + 0.03 * np.sin(2 * np.pi * 5 * t))
    tail = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 * env(len(t), 0.02, 0.4) * 0.16
    place(out, np.convolve(tail, np.ones(6) / 6, mode="same").astype(np.float32), 1.5)
    return out


def sting():
    """Low "dun dun DUN" reveal."""
    out = np.zeros(int(2.0 * SR), dtype=np.float32)
    for k, (f, d) in enumerate(((110.0, 0.25), (103.8, 0.25), (98.0, 1.1))):
        t = np.arange(int(d * SR)) / SR
        s = (np.sign(np.sin(2 * np.pi * f * t)) * 0.4 + np.sin(2 * np.pi * 2 * f * t) * 0.3) * env(len(t), 0.01, 0.2)
        place(out, (s * 0.35).astype(np.float32), k * 0.32)
    return out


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
        place(voice, clips[i - 1], at)
        aw = [{"w": x["w"], "t": round(at + x["t"], 3), "e": round(at + x["t"] + x["d"], 3)} for x in w]
        lines.append({"start": round(t, 3), "end": aw[-1]["e"], "words": aw})
        t = aw[-1]["e"] + gaps[i - 1]

    L = lambda i: lines[i - 1]
    Wt = lambda i, j: lines[i - 1]["words"][j]["t"]
    for k in range(2):
        place(sfx, snore(), L(4)["start"] + 0.1 + k * 1.1, 0.9)
    place(sfx, pop(), Wt(6, 2), 0.9)
    for j in (0, 2, 4):
        place(sfx, pop(), Wt(7, j), 0.6)
    place(sfx, chirp_birds(), L(9)["start"], 1.0)
    place(sfx, snore(), L(10)["end"] + 0.1, 0.5)
    place(sfx, sad_trombone(), L(12)["start"] + 0.1, 1.0)
    place(sfx, ding(), L(13)["end"] - 0.2, 1.0)
    place(sfx, squeak(0.35), Wt(15, 2), 0.5)
    place(sfx, squeak(0.9, 1700.0, 700.0), L(16)["start"] - 0.02, 1.6)
    place(sfx, whoosh(0.8), L(17)["start"] - 0.05, 0.7)
    place(sfx, siren(L(21)["start"] - L(19)["start"] + 0.3), L(19)["start"], 1.0)
    place(sfx, sting(), L(20)["end"] + 0.1, 0.8)
    place(sfx, squeak(0.4), Wt(23, 4), 0.7)
    place(sfx, snore(), L(25)["start"] + 0.3, 0.9)
    place(sfx, pop(), L(26)["end"] + 0.1, 0.8)
    place(sfx, horn(1.1, (311.0, 392.0)), L(28)["start"] - 0.02, 1.3)
    place(sfx, sting(), L(30)["start"] + 0.2, 1.0)
    for wd in L(33)["words"]:
        place(sfx, horn(0.7, (330.0, 415.0)), wd["t"] - 0.02, 1.1)
    place(sfx, ding(), L(37)["words"][-1]["t"], 1.0)
    place(sfx, whoosh(0.6), L(40)["start"], 0.6)
    place(sfx, pop(), L(41)["words"][1]["t"], 1.0)
    place(sfx, fanfare(), L(43)["words"][-1]["t"], 0.8)
    place(sfx, pop(), L(45)["start"], 0.8)
    place(sfx, fanfare(), L(47)["start"] + 0.2, 1.0)

    mix = voice + sfx + music(TOTAL)
    fade = int(0.8 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = np.clip(mix / max(1.0, np.abs(mix).max() / 0.95), -1, 1)
    with wave.open(str(AUD / "mix.wav"), "wb") as wv:
        wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((mix * 32767).astype(np.int16).tobytes())
    (ROOT / "public" / "timeline_ep2.json").write_text(json.dumps({"total": TOTAL, "lines": lines}, indent=1))
    for n, ln in enumerate(lines, 1):
        print(n, ln["start"], ln["end"], " ".join(x["w"] for x in ln["words"]))


if __name__ == "__main__":
    main()
