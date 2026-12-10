#!/usr/bin/env python3
"""WebP copies of the Keno backdrop (art lane, manager decision 2026-12-09), from the Blender renders of tools/assets/keno-backdrop.py:
  assets/bg-keno-1000.webp  from assets/keno/bg-keno-1000.png  (1000 by 800, the 1x board)
  assets/bg-keno-2000.webp  from assets/keno/bg-keno-2000.png  (2000 by 1600, the 2x board)
Quality 90 (method 6). Run from the repo root: python3 tools/assets/keno-backdrop-webp.py   (needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

PAIRS = [
    (os.path.join("assets", "keno", "bg-keno-1000.png"), os.path.join("assets", "bg-keno-1000.webp")),
    (os.path.join("assets", "keno", "bg-keno-2000.png"), os.path.join("assets", "bg-keno-2000.webp")),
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
