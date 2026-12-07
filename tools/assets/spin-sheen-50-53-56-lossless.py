#!/usr/bin/env python3
"""The SPIN and BOOST sheens at the boxes four windows draw (art lane, queue 573 items 9 and 10).

The sheen is a CSS background stretched to its box (100% 100%). At HEAD: 1280 by 720 at 1.33x draws the SPIN sheen at 50 by 102 device px (the 48 copy
reads 36.5 dB); 1280 by 720 at 1.4x, and 1280 by 768 and 1280 by 800 at 1.3x, draw both sheens at 53 by 108 (SPIN 36.0 and 35.9, BOOST 38.9 and 38.8);
1366 by 768 at 1.375x draws the SPIN sheen at 56 by 114 (36.5). Each copy is cut to its box, so it draws at 1 times there. Each is drawn only in its own
window and density band (css/scene.css, after the SPIN 48 rule): spin-sheen-50 at 1.33 to 1.34x on 1280 by 720, spin-sheen-53 and spin-sheen-boost-53
at 1.39 to 1.4x on 1280 by 720 and at 1.29 to 1.31x on 1280 by 768 to 800, spin-sheen-56 at 1.37 to 1.38x on 1366 by 768. Queue 573 item 14 adds spin-sheen-boost-5614 (56 by 114, the BOOST sheen's box at that window and density, 39.9 dB from its 48 copy at HEAD), named by its width and the last two digits of its height (the convention of the newer copies), so the probe reads it from the BOOST master.

The sources are the sheen masters: spin-sheen.png for the SPIN copies and spin-sheen-boost.webp for the BOOST copy. The recipe is the house one:
premultiplied Lanczos resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-sheen-50-53-56-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [
    ("spin-sheen.png", "spin-sheen-50.webp", (50, 102)),
    ("spin-sheen.png", "spin-sheen-53.webp", (53, 108)),
    ("spin-sheen.png", "spin-sheen-56.webp", (56, 114)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-53.webp", (53, 108)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-5614.webp", (56, 114)),  # queue 573 item 14: the BOOST 56 by 114 box on 1366 by 768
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
