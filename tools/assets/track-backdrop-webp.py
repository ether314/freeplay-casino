#!/usr/bin/env python3
"""WebP copies of the track backdrop (art lane, manager decision 2026-12-09), from the Blender renders of tools/assets/track-backdrop.py:
  assets/bg-track-1400.webp  from assets/track/bg-track-1400.png  (1400 by 800, the 1x felt)
  assets/bg-track-2800.webp  from assets/track/bg-track-2800.png  (2800 by 1600, the 2x felt)
Quality 90 (method 6). Run from the repo root: python3 tools/assets/track-backdrop-webp.py   (needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

PAIRS = [
    (os.path.join("assets", "track", "bg-track-1400.png"), os.path.join("assets", "bg-track-1400.webp")),
    (os.path.join("assets", "track", "bg-track-2800.png"), os.path.join("assets", "bg-track-2800.webp")),
]
QUALITY = 90


def main():
    for src, out in PAIRS:
        im = Image.open(src).convert("RGB")
        im.save(out, "WEBP", quality=QUALITY, method=6)
        print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes ({im.size[0]} by {im.size[1]})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
