#!/usr/bin/env python3
"""The SPIN sheen's exact copies for the 1366 by 768 window, lossless (art lane, queue 573 item 41b).

At HEAD, on 1366 by 768 (the measured height) at 1.2x to 1.46x, the SPIN sheen's 48 copy is under the 41 dB target at the boxes listed
below (gem3d, the grid of item 41b; the readings are the first view of each box). Each new copy is cut to its own box, so it draws at 1 times
there, and each is drawn only in its own density window (css/scene.css, selector `.machine-gem-rush .btn-spin::after`):

- spin-sheen-5205.webp (52 by 105), at 1.27x: the 48 copy reads 40.6 dB.

Copies that already exist and are used for the other windows of 41b, with no new file: spin-sheen-4901 (49 by 101), spin-sheen-5001 (50 by 101),
spin-sheen-50 (50 by 102, pixel-equal to the removed 5002 cut of item 41a) and spin-sheen-5003 (50 by 103). The 53 by 109 box is drawn by the
existing spin-sheen-53 (53 by 108, stretched by about 1 percent, 64.5 dB at 1.31x), so it needs no copy.

The names are the width and the last two digits of the height, as the newer copies are. The recipe is the house one: premultiplied Lanczos
resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-sheen-1366x768-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [  # (source master, copy name, box in device px)
    ("spin-sheen.png", "spin-sheen-5205.webp", (52, 105)),
]


def main():
    for src_name, dst_name, size in JOBS:
        dst = os.path.join(MACHINE, dst_name)
        if os.path.exists(dst):
            print("kept (existing)", os.path.normpath(dst))
            continue
        src = Image.open(os.path.join(MACHINE, src_name)).convert("RGBa")
        out = src.resize(size, Image.LANCZOS).convert("RGBA")
        out.save(dst, "WEBP", lossless=True, method=6)
        print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")


if __name__ == "__main__":
    main()
