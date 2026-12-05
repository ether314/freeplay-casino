#!/usr/bin/env python3
"""The SPIN sheen at the boxes 1280 by 720 draws at density 1.24 to 1.31 (art lane, queue 573 item 17).

The sheen is a CSS background stretched to its box (100% 100%), and the box steps with the density on a 1280 by 720 window. Measured at HEAD with the
48 copy: 1.24x draws 47 by 95 device px (39.3 dB), 1.25x 47 by 96 (39.4), 1.29x 49 by 99 (38.5, under the 39 bar), 1.30x 49 by 100 (39.3) and 1.31x
49 by 101 (39.8). Each copy is cut to its own box, so it draws at 1 times there. Each is drawn only in its density band on that window (css/scene.css,
after the SPIN 56 rule): 47 by 95 at 1.235 to 1.245x, 47 by 96 at 1.245 to 1.255x, 49 by 99 at 1.285 to 1.295x, 49 by 100 at 1.295 to 1.305x and 49 by
101 at 1.305 to 1.315x. The 1.26x to 1.28x steps keep the 48 copy (66.1 and 99.0 dB), and 1.32x is the 50 by 102 copy of queue 573 item 9.

The source is the SPIN sheen's PNG master, spin-sheen.png (512 by 160). The recipe is the house one: premultiplied Lanczos resample, then WebP
lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-sheen-47x95-49x101-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [  # named by width then height (4795 is 47 by 95): the playtest probe reads a copy only from a numeric name
    ("spin-sheen-4795.webp", (47, 95)),
    ("spin-sheen-4796.webp", (47, 96)),
    ("spin-sheen-4999.webp", (49, 99)),
    ("spin-sheen-4900.webp", (49, 100)),
    ("spin-sheen-4901.webp", (49, 101)),
]


def main():
    src = Image.open(os.path.join(MACHINE, "spin-sheen.png")).convert("RGBa")
    for dst_name, size in JOBS:
        dst = os.path.join(MACHINE, dst_name)
        if os.path.exists(dst):
            print("kept (existing)", os.path.normpath(dst))
            continue
        out = src.resize(size, Image.LANCZOS).convert("RGBA")
        out.save(dst, "WEBP", lossless=True, method=6)
        print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")


if __name__ == "__main__":
    main()
