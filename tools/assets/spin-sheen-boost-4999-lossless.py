#!/usr/bin/env python3
"""spin-sheen-boost-4999.webp, lossless, from the BOOST sheen's master (art lane, queue 573 item 19).

The BOOST sheen is a CSS background stretched to its box (100% 100%). On 1280 by 720 at 1.285 to 1.295x the box is 49 by 99 device px, and the 48 copy
(spin-sheen-boost-48.webp) is resampled to it: 40.6 dB at 1.285x and 40.4 dB at 1.29x, under the 41 target (HEAD, probe run of queue 573 item 19). The copy is
cut to its own box, so it draws at 1 times there. It is drawn only in that density band on that window (css/scene.css, after the item 17 rules: min 1.285x,
max 1.2949x, so 1.295x keeps the SPIN and BOOST 49 by 100 copies). The name is numeric (4999 is 49 by 99): the playtest probe reads a copy only from a numeric name.

The source is the BOOST sheen's master, spin-sheen-boost.webp. The recipe is the house one: premultiplied Lanczos resample, then WebP lossless (method 6).
The copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-sheen-boost-4999-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [  # 4999 is 49 by 99 (item 19); 50 is 50 by 102 (item 22, the BOOST box on 1280 by 720 at 1.32 to 1.33x, 39.0 dB with the 48 copy)
    ("spin-sheen-boost-4999.webp", (49, 99)),
    ("spin-sheen-boost-50.webp", (50, 102)),
]


def main():
    src = Image.open(os.path.join(MACHINE, "spin-sheen-boost.webp")).convert("RGBa")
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
