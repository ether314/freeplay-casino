#!/usr/bin/env python3
"""The BOOST sheen's exact copies at 46 by 93 to 95, 50 by 101 and 50 by 103 device px, lossless (art lane, queue 573 item 33).

At HEAD the BOOST sheen's 48 copy draws 46 by 93, 46 by 94 and 46 by 95 px on 1280 by 720 at 1.21x, 1.22x and 1.23x (40.6, 40.3 and 40.7 dB), and 50 by 101
and 50 by 103 px on 1280 by 744 at 1.22x and 1.24x (38.8 and 38.8 dB, under the bar). Each copy is cut to its own box, so it draws at 1 times there. Each is
drawn only in its own window and density step (css/scene.css, after the SPIN rules of item 31, selector `.stage.machine-gem-rush.boost .btn-spin::after`).
The 49 by 99 box on 1280 by 744 at 1.2x uses the existing spin-sheen-boost-4999 (item 19), and the 50 by 102 box at 1.23x the existing spin-sheen-boost-50
(item 22). The names are the width and the last two digits of the height, as the newer copies are (4693 is 46 by 93, 5001 is 50 by 101).

The source is spin-sheen-boost.webp, the BOOST sheen's master, the reference the probe measures against. The recipe is the house one: premultiplied Lanczos
resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-sheen-boost-4693-5001-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [  # (source master, copy name, box in device px)
    ("spin-sheen-boost.webp", "spin-sheen-boost-4693.webp", (46, 93)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-4694.webp", (46, 94)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-4695.webp", (46, 95)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-5001.webp", (50, 101)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-5003.webp", (50, 103)),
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
