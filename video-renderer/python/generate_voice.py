"""
Safe Edge TTS generator invoked from Node.js without shell interpolation.
Outputs MP3 narration audio and JSON word-boundary subtitle metadata.

Usage:
  python generate_voice.py --text "..." --voice en-IN-NeerjaNeural --output path/to/scene_1.mp3 --rate "+0%"
"""

import argparse
import asyncio
import json
import os
import sys

try:
    import edge_tts
except ImportError:
    sys.stderr.write("ERROR: edge-tts is not installed. Run: python -m pip install edge-tts\n")
    sys.exit(2)


async def synthesize(text: str, voice: str, output_path: str, rate: str, sub_output: str | None):
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)

    communicate = edge_tts.Communicate(
        text=text,
        voice=voice,
        rate=rate,
        boundary="WordBoundary",
    )
    word_timings = []

    with open(output_path, "wb") as audio_file:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_file.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                word_timings.append({
                    "offset_ms": round(chunk["offset"] / 10000, 1),
                    "duration_ms": round(chunk["duration"] / 10000, 1),
                    "text": chunk["text"],
                })

    if sub_output:
        os.makedirs(os.path.dirname(os.path.abspath(sub_output)), exist_ok=True)
        with open(sub_output, "w", encoding="utf-8") as f:
            json.dump(word_timings, f, ensure_ascii=False, indent=2)

    print(json.dumps({
        "ok": True,
        "output": output_path,
        "bytes": os.path.getsize(output_path),
        "word_count": len(word_timings),
    }))


def main():
    parser = argparse.ArgumentParser(description="Generate MP3 voiceover via Edge TTS")
    parser.add_argument("--text", required=True, help="Full narration text")
    parser.add_argument("--voice", default="en-IN-NeerjaNeural", help="Edge TTS voice ID")
    parser.add_argument("--rate", default="+0%", help="Speech rate adjustment, e.g. +0%%, -5%%, +10%%")
    parser.add_argument("--output", required=True, help="Output MP3 file path")
    parser.add_argument("--subtitles", default="", help="Optional output JSON word timings path")
    args = parser.parse_args()

    text = args.text.strip()
    if not text:
        sys.stderr.write("ERROR: Narration text is empty.\n")
        sys.exit(1)

    asyncio.run(synthesize(text, args.voice, args.output, args.rate, args.subtitles or None))


if __name__ == "__main__":
    main()
