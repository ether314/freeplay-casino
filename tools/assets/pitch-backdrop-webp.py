#!/usr/bin/env python3
"""WebP copies of the pitch backdrop (art lane, manager decision 2026-12-09), from the Blender renders of tools/assets/pitch-backdrop.py:
  assets/bg-pitch-400.webp  from assets/pitch/bg-pitch-400.png  (400 by 135, the 1x felt at the stage's box, 395 by 133)
  assets/bg-pitch-720.webp  from assets/pitch/bg-pitch-720.png  (720 by 252, the 2x felt at the phone box, 358 by 125 css)
Quality 90 (method 6). Run from the repo root: python3 tools/assets/pitch-backdrop-webp.py   (needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

PAIRS = [
    (os.path.join("assets", "pitch", "bg-pitch-400.png"), os.path.join("assets", "bg-pitch-400.webp")),
    (os.path.join("assets", "pitch", "bg-pitch-720.png"), os.path.join("assets", "bg-pitch-720.webp")),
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
