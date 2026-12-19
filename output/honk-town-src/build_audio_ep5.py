"""Build the EP5 narration timeline, SFX and music mix.

The town honks "Happy Birthday" (a public-domain melody) on synth horns.
Outputs: public/timeline_ep5.json (with the song's note times) and audio/ep5/mix.wav
"""
import json
import wave

import numpy as np

from build_audio90 import (SR, ROOT, START, read_wav, horn, whoosh, ding, music, place,
                           fanfare, pop)
from build_audio_ep2 import squeak, sad_trombone, sting, chirp_birds

AUD = ROOT / "audio" / "ep5"
TOTAL = 140.0
N_LINES = 47
TAIL = 2.6
BASE_GAP = 0.7
SFX_LINES = {23: "squeak", 24: "song", 34: "squeak"}
SONG_LINE = 24
BEAT = 0.36
G4, A4, B4, C5, D5, E5, F5, G5 = 392.0, 440.0, 493.9, 523.3, 587.3, 659.3, 698.5, 784.0
# (pitch, beats) for the four phrases of "Happy Birthday"
SONG = [(G4, .75), (G4, .25), (A4, 1), (G4, 1), (C5, 1), (B4, 2),
        (G4, .75), (G4, .25), (A4, 1), (G4, 1), (D5, 1), (C5, 2),
        (G4, .75), (G4, .25), (G5, 1), (E5, 1), (C5, 1), (B4, 1), (A4, 2),
        (F5, .75), (F5, .25), (E5, 1), (C5, 1), (D5, 1), (C5, 3)]
SONG_LEN = sum(b for _, b in SONG) * BEAT
# pause after each line, before scaling to fit TOTAL
GAPS = {1: 0.7, 2: 0.8, 3: 1.1, 5: 1.2, 6: 1.0, 7: 0.4, 8: 0.4, 9: 1.2, 10: 1.2, 11: 0.8, 12: 0.3,
        13: 0.9, 14: 0.9, 15: 0.6, 16: 1.2, 17: 0.8, 18: 0.6, 19: 1.0, 20: 0.4, 21: 1.0, 22: 0.4,
        23: 0.6, 25: 0.3, 26: 1.0, 27: 0.4, 28: 0.6, 29: 1.2, 30: 0.4, 31: 0.6, 32: 1.4, 33: 0.3,
        34: 1.0, 35: 0.5, 36: 1.3, 37: 0.5, 38: 0.6, 39: 1.3, 40: 0.4, 41: 0.4, 42: 1.2, 43: 0.6,
        44: 0.6, 45: 1.3, 46: 0.9}
# the song gets its own fixed room: its first two phrases play before line 25
SONG_GAP = SONG_LEN * 0.5


def main():
    clips, words = [], []
    for i in range(1, N_LINES + 1):
        words.append(json.loads((AUD / f"l{i}.json").read_text()))
        clips.append(read_wav(AUD / f"l{i}.wav"))
    speech = sum(w[-1]["t"] + w[-1]["d"] - w[0]["t"] for w in words if w is not words[SONG_LINE - 1])
    gaps = [GAPS.get(i, BASE_GAP) for i in range(1, N_LINES + 1)]
    gaps[-1] = 0
    gaps[SONG_LINE - 1] = 0
    k = (TOTAL - TAIL - START - speech - SONG_GAP) / sum(gaps)
    gaps = [g * k for g in gaps]
    gaps[SONG_LINE - 1] = SONG_GAP
    print("speech", round(speech, 2), "gap scale", round(k, 3))

    voice = np.zeros(int(TOTAL * SR), dtype=np.float32)
    sfx = np.zeros_like(voice)
    lines = []
    t = START
    song = []
    for i in range(1, N_LINES + 1):
        w = words[i - 1]
        if i == SONG_LINE:
            # replace the spoken "HONK HONK HONK" with the melody; words become its first three notes
            at, beats = t, 0.0
            for f, b in SONG:
                song.append({"t": round(at + beats * BEAT, 3), "f": f})
                beats += b
            aw = [{"w": "HONK", "t": song[j]["t"], "e": song[j]["t"] + 0.3} for j in range(3)]
            lines.append({"start": round(t, 3), "end": aw[-1]["e"], "words": aw})
            t = aw[-1]["e"] + gaps[i - 1]
            continue
        at = t - w[0]["t"]
        if i not in SFX_LINES:
            place(voice, clips[i - 1], at)
        aw = [{"w": x["w"], "t": round(at + x["t"], 3), "e": round(at + x["t"] + x["d"], 3)} for x in w]
        lines.append({"start": round(t, 3), "end": aw[-1]["e"], "words": aw})
        t = aw[-1]["e"] + gaps[i - 1]

    for n, (note, (_, b)) in enumerate(zip(song, SONG)):
        # louder while nobody talks, softer once the narration comes back in
        gain = 0.6 if note["t"] < lines[SONG_LINE]["start"] - 0.1 else 0.35
        place(sfx, horn(max(0.2, b * BEAT * 0.95), (note["f"], note["f"] * 1.26)), note["t"], gain)

    L = lambda i: lines[i - 1]
    for i, kind in SFX_LINES.items():
        if kind == "squeak":
            place(sfx, squeak(0.9, 1700.0, 700.0), L(i)["start"] - 0.02, 1.6)
    place(sfx, sad_trombone(), L(6)["start"] + 0.2, 0.6)
    for i in (7, 8, 9):
        place(sfx, pop(), L(i)["start"], 0.5)
    place(sfx, ding(), L(10)["end"] - 0.2, 1.0)
    place(sfx, ding(), L(11)["end"] - 0.1, 0.8)
    place(sfx, whoosh(0.7), L(13)["start"] + 0.3, 0.6)
    for j in range(4):
        place(sfx, pop(), L(14)["start"] + 0.6 + j * 0.35, 0.6)
    place(sfx, chirp_birds(), L(17)["start"], 0.6)
    place(sfx, sting(), L(19)["end"], 0.6)
    place(sfx, pop(), L(21)["start"] + 0.2, 0.8)
    place(sfx, ding(), L(29)["start"] + 0.3, 0.8)
    place(sfx, fanfare(), L(36)["start"] + 0.3, 0.7)
    place(sfx, pop(), L(37)["end"], 0.9)
    place(sfx, sad_trombone(), L(39)["start"] + 0.3, 0.6)
    place(sfx, whoosh(0.6), L(43)["start"] + 0.2, 0.5)
    place(sfx, ding(), L(45)["end"] - 0.2, 0.9)
    place(sfx, fanfare(), L(46)["start"] + 0.2, 1.0)
    place(sfx, fanfare(), L(47)["end"] + 0.2, 0.8)

    mix = voice + sfx + music(TOTAL)
    fade = int(0.8 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = np.clip(mix / max(1.0, np.abs(mix).max() / 0.95), -1, 1)
    with wave.open(str(AUD / "mix.wav"), "wb") as wv:
        wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((mix * 32767).astype(np.int16).tobytes())
    (ROOT / "public" / "timeline_ep5.json").write_text(json.dumps({"total": TOTAL, "lines": lines, "song": song}, indent=1))
    print("song", song[0]["t"], "->", round(song[-1]["t"] + 3 * BEAT, 2), "line25", L(25)["start"], "end", L(47)["end"])


if __name__ == "__main__":
    main()
