#!/usr/bin/env python3
"""WebP copies of the Keno backdrop (art lane, manager decision 2026-12-09), from the Blender renders of tools/assets/keno-backdrop.py:
  assets/bg-keno-1000.webp  from assets/keno/bg-keno-1000.png  (1000 by 800, the 1x board)
  assets/bg-keno-2000.webp  from assets/keno/bg-keno-2000.png  (2000 by 1600, the 2x board)
Quality 90 at 1x, 84 at 2x (method 6). Run from the repo root: python3 tools/assets/keno-backdrop-webp.py   (needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

# (source, output, quality). The 2x board is quality 84: 56 KB against 131 KB at 90, PSNR 42.3 dB against 43.4 (the
# budget is no 2x backdrop above 90 KB and PSNR 40 dB or more, measured 2026-12-10 in the lane notes).
PAIRS = [
    (os.path.join("assets", "keno", "bg-keno-1000.png"), os.path.join("assets", "bg-keno-1000.webp"), 90),
    (os.path.join("assets", "keno", "bg-keno-2000.png"), os.path.join("assets", "bg-keno-2000.webp"), 84),
]


def main():
    for src, out, quality in PAIRS:
        im = Image.open(src).convert("RGB")
        im.save(out, "WEBP", quality=quality, method=6)
        print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes ({im.size[0]} by {im.size[1]})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
