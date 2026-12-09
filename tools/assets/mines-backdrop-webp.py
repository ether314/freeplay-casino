#!/usr/bin/env python3
"""WebP copies of the Mines backdrop (art lane, manager decision 2026-12-09), from the Blender renders of tools/assets/mines-backdrop.py:
  assets/bg-mines-800.webp   from assets/mines/bg-mines-800.png   (800 by 800, the 1x grid)
  assets/bg-mines-1600.webp  from assets/mines/bg-mines-1600.png  (1600 by 1600, the 2x grid)
Quality 90 (method 6). Run from the repo root: python3 tools/assets/mines-backdrop-webp.py   (needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

PAIRS = [
    (os.path.join("assets", "mines", "bg-mines-800.png"), os.path.join("assets", "bg-mines-800.webp")),
    (os.path.join("assets", "mines", "bg-mines-1600.png"), os.path.join("assets", "bg-mines-1600.webp")),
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
