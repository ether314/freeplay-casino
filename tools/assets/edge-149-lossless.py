#!/usr/bin/env python3
"""The 1.48 to 1.49x edge on 1280 by 800: the TOTAL BET coin and the SPIN sheen, lossless (art lane, queue 573 item 25).

On 1280 by 800 the stage zoom at 1.48x to 1.49x draws the TOTAL BET coin stack at 31 device px, and the SPIN sheen at 60 by 123 (1.48x) and 61 by 123
(1.49x). HEAD readings (machine-draws, slots): the 24 coin copy at 31 px read 32.3 dB, and the 48 SPIN sheen at 60 by 123 read 36.8 dB and at 61 by 123
read 37.8 dB. The 1.5x rules (coin 48 at 51.7 dB, sheen 96 at 54.0 dB) are not touched. Each copy is cut to its own box, so it draws at 1 times there. Each
is drawn only in its density band on 1280 by 761 to 800 px tall (css/scene.css, after the coin 24 rule and the item 24 sheen rules). The names are width
then height for the sheens (6023 is 60 by 123): the playtest probe reads a copy only from a numeric name.

The sources are the masters the probe measures against: coin-stack-3.webp for the coin, and spin-sheen.png for the sheen. The recipe is the house one:
premultiplied Lanczos resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/edge-149-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [  # (source master, copy name, box in device px)
    ("coin-stack-3.webp", "coin-stack-3-31.webp", (31, 31)),
    ("spin-sheen.png", "spin-sheen-6023.webp", (60, 123)),
    ("spin-sheen.png", "spin-sheen-6123.webp", (61, 123)),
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
