#!/usr/bin/env python3
"""spin-gem-14477, -14578 and -14678 .webp, lossless, from the SPIN gem's PNG master (art lane, queue 573 item 23).

The SPIN button's gem is a CSS background stretched to its box (100% 100%), and on 1280 by 800 its box steps with the density across 1.49x to 1.51x:
144 by 77 device px at 1.49x, 145 by 78 at 1.5x and 146 by 78 at 1.51x. HEAD readings (machine-draws, slots): the 128 copy at 144 by 77 read 39.3 dB,
the 216 q100 copy at 145 by 78 read 40.8 dB and at 146 by 78 read 40.7 dB. Each copy is cut to its own box, so it draws at 1 times there. The names are
width then height (14477 is 144 by 77): the playtest probe reads a copy only from a numeric name. css/scene.css draws each in its own density band on
1280 by 761 to 800 px tall, after the 1.5x rule of queue 422 item 1.

The source is the SPIN gem's master, spin-gem.png, the reference the probe measures against. The recipe is the house one: premultiplied Lanczos resample,
then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-gem-14477-14578-14678-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [
    ("spin-gem-14477.webp", (144, 77)),
    ("spin-gem-14578.webp", (145, 78)),
    ("spin-gem-14678.webp", (146, 78)),
]


def main():
    src = Image.open(os.path.join(MACHINE, "spin-gem.png")).convert("RGBa")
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
