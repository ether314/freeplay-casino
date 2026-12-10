#!/usr/bin/env python3
"""WebP copies of the marbles backdrop (art lane, manager decision 2026-12-09), from the Blender renders of tools/assets/marbles-backdrop.py:
  assets/bg-marbles-720.webp  from assets/marbles/bg-marbles-720.png  (720 by 1080, the 1x felt)
  assets/bg-marbles-1440.webp  from assets/marbles/bg-marbles-1440.png  (1440 by 2160, the 2x felt)
Quality 90 (method 6). Run from the repo root: python3 tools/assets/marbles-backdrop-webp.py   (needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

PAIRS = [
    (os.path.join("assets", "marbles", "bg-marbles-720.png"), os.path.join("assets", "bg-marbles-720.webp")),
    (os.path.join("assets", "marbles", "bg-marbles-1440.png"), os.path.join("assets", "bg-marbles-1440.webp")),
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
