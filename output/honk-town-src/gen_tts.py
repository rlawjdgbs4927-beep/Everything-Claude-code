"""Synthesize every narration line in audio/v90/script.json with edge-tts.

Writes audio/v90/l{i}.mp3, l{i}.json (word timings) and l{i}.wav.
"N" lines use the narrator voice, "G" lines use Grandma's voice.
"""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).parent
AUD = ROOT / "audio" / (sys.argv[1] if len(sys.argv) > 1 else "v90")
VOICES = {"N": ("en-US-GuyNeural", "-2%", "+0Hz"), "G": ("en-US-JennyNeural", "+4%", "-18Hz")}


def synth(item):
    i, (who, text) = item
    voice, rate, pitch = VOICES[who]
    out = AUD / f"l{i}"
    subprocess.run([sys.executable, str(ROOT / "tts.py"), text, voice, str(out), rate, pitch], check=True, timeout=120)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{out}.mp3", "-ar", "44100", "-ac", "1", f"{out}.wav"], check=True)
    return i


def main():
    lines = json.loads((AUD / "script.json").read_text())
    with ThreadPoolExecutor(max_workers=6) as pool:
        for i in pool.map(synth, enumerate(lines, 1)):
            print("line", i, "ok")


if __name__ == "__main__":
    main()
