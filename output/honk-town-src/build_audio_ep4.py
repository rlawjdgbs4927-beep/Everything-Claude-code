"""Build the EP4 narration timeline, SFX and music mix.

Reuses the synth helpers from the earlier episodes.
Outputs: public/timeline_ep4.json and audio/ep4/mix.wav
"""
import json
import wave

import numpy as np

from build_audio90 import (SR, ROOT, START, read_wav, whoosh, siren, ding, music, place,
                           fanfare, snore, pop)
from build_audio_ep2 import squeak, sad_trombone, sting
from build_audio_ep3 import giant_snore

AUD = ROOT / "audio" / "ep4"
TOTAL = 140.0
N_LINES = 47
TAIL = 2.4
BASE_GAP = 0.7
# lines whose TTS word is replaced by a synth sound effect
SFX_LINES = {9: "squeak", 26: "squeak", 36: "snore"}
# pause after each line, before scaling to fit TOTAL
GAPS = {1: 0.8, 3: 1.2, 5: 0.9, 6: 1.1, 7: 0.2, 8: 0.3, 9: 1.2, 10: 0.5, 11: 0.5, 12: 1.2,
        13: 1.2, 14: 0.5, 15: 1.0, 16: 0.6, 17: 0.6, 18: 1.0, 19: 1.0, 20: 1.0, 21: 0.5, 22: 0.7,
        23: 0.5, 24: 0.7, 25: 0.5, 26: 0.6, 27: 0.9, 28: 0.9, 29: 1.1, 30: 0.3, 31: 0.3, 32: 1.2,
        33: 0.9, 34: 0.9, 35: 0.5, 36: 1.4, 37: 0.4, 38: 0.6, 39: 1.0, 40: 1.5, 41: 0.6, 42: 0.6,
        43: 0.9, 44: 1.5, 45: 0.9, 46: 1.5}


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
        if i not in SFX_LINES:
            place(voice, clips[i - 1], at)
        aw = [{"w": x["w"], "t": round(at + x["t"], 3), "e": round(at + x["t"] + x["d"], 3)} for x in w]
        lines.append({"start": round(t, 3), "end": aw[-1]["e"], "words": aw})
        t = aw[-1]["e"] + gaps[i - 1]

    L = lambda i: lines[i - 1]
    Wt = lambda i, j: lines[i - 1]["words"][j]["t"]
    for i, kind in SFX_LINES.items():
        clip = squeak(0.9, 1700.0, 700.0) if kind == "squeak" else giant_snore()
        place(sfx, clip, L(i)["start"] - 0.02, 1.6 if kind == "squeak" else 1.5)
    place(sfx, snore(), L(2)["start"] + 0.2, 0.3)
    place(sfx, sad_trombone(), L(3)["start"] + 0.2, 0.6)
    place(sfx, ding(), L(5)["end"], 0.8)
    place(sfx, pop(), L(6)["words"][-1]["t"], 0.9)
    place(sfx, whoosh(0.9), L(12)["words"][-2]["t"], 0.8)
    place(sfx, pop(), L(12)["end"] + 0.1, 1.0)
    place(sfx, fanfare(), L(13)["start"] + 0.2, 0.8)
    place(sfx, sting(), L(14)["end"], 0.7)
    place(sfx, siren(L(19)["start"] - L(16)["start"]), L(16)["start"], 1.0)
    place(sfx, whoosh(0.7), L(19)["start"] + 0.5, 0.7)
    for n in (21, 23, 25):
        place(sfx, whoosh(0.4), L(n)["end"], 0.5)
    place(sfx, pop(), L(22)["start"], 0.6)
    place(sfx, pop(), L(24)["start"], 0.6)
    place(sfx, sad_trombone(), L(28)["start"] + 0.3, 0.7)
    place(sfx, whoosh(0.7), L(29)["start"] + 0.2, 0.6)
    place(sfx, pop(), L(31)["end"], 0.8)
    place(sfx, snore(), L(34)["end"] + 0.1, 0.5)
    place(sfx, pop(), Wt(37, 1), 1.0)
    place(sfx, ding(), L(39)["end"] - 0.2, 1.0)
    place(sfx, fanfare(), L(40)["start"] + 0.2, 0.7)
    place(sfx, sting(), L(41)["end"], 0.7)
    place(sfx, pop(), L(43)["end"], 0.9)
    place(sfx, sad_trombone(), L(45)["start"] + 0.2, 0.8)
    place(sfx, fanfare(), L(47)["start"] + 0.2, 1.0)

    mix = voice + sfx + music(TOTAL)
    fade = int(0.8 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = np.clip(mix / max(1.0, np.abs(mix).max() / 0.95), -1, 1)
    with wave.open(str(AUD / "mix.wav"), "wb") as wv:
        wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((mix * 32767).astype(np.int16).tobytes())
    (ROOT / "public" / "timeline_ep4.json").write_text(json.dumps({"total": TOTAL, "lines": lines}, indent=1))


if __name__ == "__main__":
    main()
