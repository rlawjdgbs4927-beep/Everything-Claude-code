"""Build narration timeline, SFX, and music mix for the 30s short.

Outputs: public/timeline.json (line starts + absolute word times), audio/mix.wav
"""
import json
import wave
from pathlib import Path

import numpy as np

SR = 44100
TOTAL = 150.0
ROOT = Path(__file__).parent
AUD = ROOT / "audio" / "v90"

# pause after each line (seconds); tuned so the story lands at ~30s

START = 0.25
HONK_LINE = 6  # 1-based line index that is the "HONK!"


def read_wav(path):
    with wave.open(str(path)) as w:
        data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)
    return data.astype(np.float32) / 32768.0


def env(n, a=0.005, r=0.05):
    e = np.ones(n, dtype=np.float32)
    na, nr = int(a * SR), int(r * SR)
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def horn(dur=0.7, freqs=(370.0, 466.0)):
    t = np.arange(int(dur * SR)) / SR
    vib = 1 + 0.004 * np.sin(2 * np.pi * 6 * t)
    sig = np.zeros_like(t)
    for f in freqs:  # a cheap brass-ish dyad
        ph = 2 * np.pi * f * vib * t
        sig += np.sign(np.sin(ph)) * 0.5 + np.sin(2 * ph) * 0.3
    sig = np.convolve(sig, np.ones(6) / 6, mode="same")  # soften
    return (sig * env(len(t), 0.01, 0.12) * 0.32).astype(np.float32)


def whoosh(dur=0.6):
    n = int(dur * SR)
    noise = np.random.default_rng(1).standard_normal(n)
    k = np.linspace(2, 40, n).astype(int)
    out = np.array([noise[max(0, i - k[i]):i + 1].mean() for i in range(n)])
    shape = np.sin(np.linspace(0, np.pi, n)) ** 2
    return (out * shape * 0.9).astype(np.float32)


def siren(dur=3.0):
    t = np.arange(int(dur * SR)) / SR
    f = 700 + 250 * np.sin(2 * np.pi * 1.6 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * 0.10 * env(len(t), 0.2, 0.4)).astype(np.float32)


def ding():
    t = np.arange(int(0.9 * SR)) / SR
    s = np.sin(2 * np.pi * 1320 * t) + 0.5 * np.sin(2 * np.pi * 1980 * t)
    return (s * np.exp(-t * 5) * 0.22).astype(np.float32)


def pluck(f, dur=0.25, vol=0.12):
    t = np.arange(int(dur * SR)) / SR
    s = np.sign(np.sin(2 * np.pi * f * t)) * 0.4 + np.sin(2 * np.pi * f * t)
    return (s * np.exp(-t * 14) * vol).astype(np.float32)


def music(total):
    """Light bouncy ukulele-ish loop, 120 bpm."""
    out = np.zeros(int(total * SR), dtype=np.float32)
    beat = 0.5
    prog = [(261.6, 329.6, 392.0), (220.0, 261.6, 329.6),
            (174.6, 220.0, 261.6), (196.0, 246.9, 293.7)]
    bass = [130.8, 110.0, 87.3, 98.0]
    i = 0
    t = 0.0
    while t < total:
        bar = (i // 8) % 4
        start = int(t * SR)
        notes = [bass[bar]] if i % 2 == 0 else list(prog[bar])
        for f in notes:
            p = pluck(f, 0.3, 0.05 if i % 2 == 0 else 0.03)
            end = min(len(out), start + len(p))
            out[start:end] += p[: end - start]
        i += 1
        t += beat / 2
    return out


def place(buf, clip, at, gain=1.0):
    s = int(at * SR)
    e = min(len(buf), s + len(clip))
    if s < len(buf):
        buf[s:e] += clip[: e - s] * gain



N_LINES = 48
HONKS = (6, 18, 30)
BIG_HONKS = {38: (300.0, 380.0), 40: (220.0, 277.0)}
# pause after each line, before scaling to fit TOTAL
GAPS = {5: 0.05, 6: 1.2, 7: 1.0, 8: 1.3, 11: 0.35, 12: 0.9, 15: 1.8, 16: 0.9, 17: 0.05,
        18: 1.2, 19: 1.2, 21: 0.9, 22: 1.0, 23: 1.5, 25: 0.8, 26: 0.9, 27: 1.4, 28: 1.0,
        29: 0.05, 30: 1.0, 31: 1.2, 32: 1.8, 33: 0.9, 34: 1.0, 36: 0.8, 37: 0.05,
        38: 1.0, 39: 0.05, 40: 1.3, 41: 1.2, 42: 0.6, 43: 1.4, 44: 1.0, 45: 1.2, 46: 3.2, 47: 1.2}
BASE_GAP = 0.7
TAIL = 2.4


def fanfare():
    out = np.zeros(int(1.6 * SR), dtype=np.float32)
    for k, f in enumerate((523.3, 659.3, 784.0, 1046.5)):
        p = pluck(f, 0.6, 0.16)
        place(out, p, k * 0.14)
    return out


def snore():
    t = np.arange(int(0.95 * SR)) / SR
    rng = np.random.default_rng(3)
    noise = np.convolve(rng.standard_normal(len(t)), np.ones(40) / 40, mode="same")
    buzz = np.sign(np.sin(2 * np.pi * 70 * t)) * 0.5
    shape = np.sin(np.linspace(0, np.pi, len(t))) ** 1.5
    return ((noise * 2.5 + buzz) * shape * 0.25).astype(np.float32)


def pop():
    t = np.arange(int(0.18 * SR)) / SR
    f = 900 - 3000 * t
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 25) * 0.4).astype(np.float32)


def main():
    clips, words = [], []
    for i in range(1, N_LINES + 1):
        w = json.loads((AUD / f"l{i}.json").read_text())
        clips.append(read_wav(AUD / f"l{i}.wav"))
        words.append(w)
    speech = sum(w[-1]["t"] + w[-1]["d"] - w[0]["t"] for w in words)
    gaps = [GAPS.get(i, BASE_GAP) for i in range(1, N_LINES + 1)]
    gaps[-1] = 0
    room = TOTAL - TAIL - START - speech
    k = room / sum(gaps)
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
        if i in HONKS:
            place(sfx, horn(0.8), t - 0.02, 1.0)
        if i in BIG_HONKS:
            place(sfx, horn(1.3, BIG_HONKS[i]), t - 0.02, 1.4)
        t = aw[-1]["e"] + gaps[i - 1]

    L = lambda i: lines[i - 1]
    place(sfx, horn(0.35), L(4)["words"][4]["t"], 0.5)
    place(sfx, whoosh(0.7), L(7)["start"] - 0.05, 0.7)
    for wd in L(8)["words"]:
        place(sfx, whoosh(0.45), wd["t"] - 0.05, 0.6)
    place(sfx, pop(), L(17)["words"][2]["t"], 1.0)
    place(sfx, whoosh(0.9), L(19)["start"], 0.6)
    place(sfx, siren(L(21)["start"] - L(20)["start"] + 0.3), L(20)["start"], 1.0)
    place(sfx, ding(), L(23)["start"] + 0.55, 1.0)
    place(sfx, pop(), L(26)["start"], 0.8)
    place(sfx, whoosh(0.8), L(31)["start"] - 0.05, 0.7)
    place(sfx, ding(), L(32)["start"] + 0.2, 1.0)
    place(sfx, whoosh(0.6), L(42)["start"], 0.5)
    place(sfx, pop(), L(43)["words"][-1]["t"], 1.0)
    for k in range(3):
        place(sfx, snore(), L(46)["end"] + 0.3 + k * 1.1, 1.0)
    place(sfx, fanfare(), L(48)["start"] + 0.2, 1.0)

    mix = voice + sfx + music(TOTAL)
    fade = int(0.8 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = np.clip(mix / max(1.0, np.abs(mix).max() / 0.95), -1, 1)
    with wave.open(str(AUD / "mix.wav"), "wb") as wv:
        wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((mix * 32767).astype(np.int16).tobytes())
    (ROOT / "public" / "timeline.json").write_text(json.dumps({"total": TOTAL, "lines": lines}, indent=1))
    for n, ln in enumerate(lines, 1):
        print(n, ln["start"], ln["end"], " ".join(x["w"] for x in ln["words"]))


if __name__ == "__main__":
    main()
