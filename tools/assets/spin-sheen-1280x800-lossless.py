#!/usr/bin/env python3
"""The sheen copies for the 1280 by 800 window: SPIN 50 by 102 and BOOST 49 by 100 and 50 by 102, lossless (art lane, queue 573 item 41a).

At HEAD, on 1280 by 800 (the only height measured), the SPIN sheen's 48 copy draws 49 by 101 px at 1.2155 to 1.2165 (39.8 dB) and 50 by 102 px
at 1.2251 to 1.2371 (36.5 to 36.7 dB), and the BOOST sheen's 48 copy draws 49 by 100 px at 1.2050 (40.6 dB), 50 by 102 px at 1.2251 (39.0 dB)
and 50 by 103 px at 1.2372 (38.7 dB), all under the bar. Each copy is cut to its own box, so it draws at 1 times there:

- spin-sheen-5002.webp (50 by 102, SPIN master spin-sheen.png), drawn at 1.2251 to 1.2371;
- spin-sheen-boost-4900.webp (49 by 100, BOOST master spin-sheen-boost.webp), drawn at 1.2050 to 1.2165, where the box is 49 by 100
  and then 49 by 101 (stretched by about 1 percent for the upper part of that window, which reads above the target);
- spin-sheen-boost-5002.webp (50 by 102, BOOST master), drawn at 1.2251 to 1.2371.

The other copies of the window already exist: spin-sheen-4901 (SPIN 49 by 101), spin-sheen-5001 and spin-sheen-5003 (SPIN), and
spin-sheen-boost-5001 and spin-sheen-boost-5003 (BOOST). The names are the width and the last two digits of the height, as the newer copies are.
The rules are in css/scene.css after the SPIN 4900 rule, with the selectors `.machine-gem-rush .btn-spin::after` (SPIN) and
`.stage.machine-gem-rush.boost .btn-spin::after` (BOOST).

The recipe is the house one: premultiplied Lanczos resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-sheen-1280x800-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [  # (source master, copy name, box in device px)
    ("spin-sheen.png", "spin-sheen-5002.webp", (50, 102)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-4900.webp", (49, 100)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-5002.webp", (50, 102)),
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
