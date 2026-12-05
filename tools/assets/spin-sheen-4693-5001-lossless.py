#!/usr/bin/env python3
"""The SPIN sheen's exact copies at 46 by 93 to 95 and 50 by 101 and 103 device px, lossless (art lane, queue 573 item 31).

On 1280 by 720 the SPIN sheen's box is 46 by 93 at 1.21x, 46 by 94 at 1.22x and 46 by 95 at 1.23x, where the 48 copy reads 39.8, 38.8 and 39.1 dB at HEAD.
On 1280 by 744 it is 49 by 99 at 1.2x (the existing spin-sheen-4999), 49 by 100 at 1.21x (spin-sheen-4900), 50 by 101 at 1.22x (the 48 copy reads 36.4 dB
there), 50 by 102 at 1.23x (spin-sheen-50, existing) and 50 by 103 at 1.24x (the 48 copy reads 36.1 dB). Each copy is cut to its own box, so it draws at
1 times there. Each is drawn only in its own window and density band (css/scene.css, after the SPIN 4900 rule on 1280 by 720; item 31).

The names are the width, then the last two digits of the height (4693 is 46 by 93, 5001 is 50 by 101), as the probe reads a copy from its trailing digits.

The source is spin-sheen.png, the SPIN sheen's master, the reference the probe measures against. The recipe is the house one: premultiplied Lanczos
resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-sheen-4693-5001-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [  # (source master, copy name, box in device px)
    ("spin-sheen.png", "spin-sheen-4693.webp", (46, 93)),
    ("spin-sheen.png", "spin-sheen-4694.webp", (46, 94)),
    ("spin-sheen.png", "spin-sheen-4695.webp", (46, 95)),
    ("spin-sheen.png", "spin-sheen-5001.webp", (50, 101)),
    ("spin-sheen.png", "spin-sheen-5003.webp", (50, 103)),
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
