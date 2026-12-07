#!/usr/bin/env python3
"""The BOOST sheen's exact copies at 57 by 116 and 58 by 118 device px, lossless (art lane, queue 573 items 41c and 44).

On a window 1280 to 1400 px wide and 761 to 800 px tall the sheen's CSS box is 40.6881 by 82.8547 px (the same on the SPIN and BOOST sheens, measured at 1280 by 761,
768 and 800, 1366 by 768 and 1400 by 761 and 800 on slots and slotsboost), so its device box is round(40.6881 d) by round(82.8547 d). The BOOST sheen's 48 copy was
drawn at 57 by 115 to 117 (1.3887 to 1.4131x) and 58 by 117 to 119 (1.4132 to 1.4377x) and read 40.6 and 40.7 dB against its master (the probe's method, with the
sheen's CSS blur on both). Each copy is cut to the middle height of its width step, so it is drawn at its own width and at most 1 px off its height, 60 dB or better.
The other BOOST bands of the item reuse existing copies: spin-sheen-boost-4694, -50, -53, -5614, -6022 and -6123.

The names are the width, then the last two digits of the height (5716 is 57 by 116), as the probe reads a copy from its trailing digits.

The source is the BOOST sheen's master, spin-sheen-boost.webp (it has no PNG), the reference the probe measures against. The recipe is the house one: premultiplied
Lanczos resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-sheen-boost-5716-5818-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [  # (copy name, box in device px)
    ("spin-sheen-boost-5716.webp", (57, 116)),
    ("spin-sheen-boost-5818.webp", (58, 118)),
]


def main():
    src = Image.open(os.path.join(MACHINE, "spin-sheen-boost.webp")).convert("RGBa")
    for name, size in JOBS:
        dst = os.path.join(MACHINE, name)
        if os.path.exists(dst):
            print("kept (existing)", os.path.normpath(dst))
            continue
        out = src.resize(size, Image.LANCZOS).convert("RGBA")
        out.save(dst, "WEBP", lossless=True, method=6)
        print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")


if __name__ == "__main__":
    main()
