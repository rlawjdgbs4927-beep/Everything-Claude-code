"""Build narration timeline, SFX, and music mix for the 30s short.

Outputs: public/timeline.json (line starts + absolute word times), audio/mix.wav
"""
import json
import wave
from pathlib import Path

import numpy as np

SR = 44100
TOTAL = 30.0
ROOT = Path(__file__).parent
AUD = ROOT / "audio"

# pause after each line (seconds); tuned so the story lands at ~30s
GAPS = [0.45, 0.40, 0.55, 0.50, 0.05, 0.65, 0.45, 0.40, 0.65, 0.90, 1.40, 0.0]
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


def horn(dur=0.7):
    t = np.arange(int(dur * SR)) / SR
    vib = 1 + 0.004 * np.sin(2 * np.pi * 6 * t)
    sig = np.zeros_like(t)
    for f in (370.0, 466.0):  # a cheap brass-ish dyad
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


def main():
    voice = np.zeros(int(TOTAL * SR), dtype=np.float32)
    sfx = np.zeros_like(voice)
    lines = []
    t = START
    for i in range(1, 13):
        words = json.loads((AUD / f"l{i}.json").read_text())
        clip = read_wav(AUD / f"l{i}.wav")
        lead = words[0]["t"]
        at = t - lead  # align first word onset to t
        place(voice, clip, at)
        abs_words = [{"w": w["w"], "t": round(at + w["t"], 3),
                      "e": round(at + w["t"] + w["d"], 3)} for w in words]
        end = abs_words[-1]["e"]
        lines.append({"start": round(t, 3), "end": end, "words": abs_words})
        if i == HONK_LINE:
            place(sfx, horn(0.8), t - 0.02, 1.0)
        t = end + GAPS[i - 1]

    # extra beats beyond narration
    final_honk = lines[10]["end"] + 0.35
    place(sfx, horn(0.9), final_honk, 1.0)
    place(sfx, whoosh(0.7), lines[6]["start"] - 0.05, 0.7)       # grandma flies
    place(sfx, siren(lines[8]["start"] - lines[7]["start"] + 0.3), lines[7]["start"], 1.0)
    place(sfx, ding(), lines[10]["start"] + 0.55, 1.0)            # mailman reveal
    place(sfx, horn(0.35), lines[3]["words"][4]["t"], 0.5)          # 'horn' tease

    mus = music(TOTAL)
    # duck music under silence-breaking moments
    mix = voice * 1.0 + sfx + mus
    fade = int(0.6 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = np.clip(mix / max(1.0, np.abs(mix).max() / 0.95), -1, 1)
    with wave.open(str(AUD / "mix.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())

    timeline = {"total": TOTAL, "finalHonk": round(final_honk, 3), "end": round(lines[-1]["end"], 3), "lines": lines}
    (ROOT / "public").mkdir(exist_ok=True)
    (ROOT / "public" / "timeline.json").write_text(json.dumps(timeline, indent=1))
    print("narration ends", lines[-1]["end"], "final honk", final_honk)
    for k, ln in enumerate(lines, 1):
        print(k, ln["start"], ln["end"], " ".join(w["w"] for w in ln["words"]))


if __name__ == "__main__":
    main()
