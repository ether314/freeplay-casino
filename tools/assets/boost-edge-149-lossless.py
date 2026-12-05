#!/usr/bin/env python3
"""The BOOST gem and BOOST sheen at the 1.475 to 1.49x edge on 1280 by 800, lossless (art lane, queue 573 item 26).

On 1280 by 800 both boxes step with the density: the BOOST gem is 143 by 76 device px at 1.475x, 143 by 77 at 1.48x, and 144 by 77 at 1.485x and
1.49x; the BOOST sheen is 60 by 122 at 1.475x, 60 by 123 at 1.48x and 1.485x, and 61 by 123 at 1.49x. HEAD readings (machine-draws, slotsboost): the 128
gem copy read 39.8 dB at 143 by 76, 38.9 at 143 by 77 and 38.9 at 144 by 77; the 48 sheen copy read 40.3 at 60 by 122, 40.5 at 60 by 123, 40.4 at 60 by 123
(1.485x) and 39.0 at 61 by 123. Each copy is cut to its own box, so it draws at 1 times there. Each is drawn only in its density band on 1280 by 761 to
800 px tall (css/scene.css, after the item 23 and item 25 rules). The names are width then height (14377 is 143 by 77): the playtest probe reads a copy
only from a numeric name.

The sources are the BOOST masters the probe measures against: spin-gem-boost.png for the gem and spin-sheen-boost.webp for the sheen. The recipe is the
house one: premultiplied Lanczos resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/boost-edge-149-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [  # (source master, copy name, box in device px)
    ("spin-gem-boost.png", "spin-gem-boost-14376.webp", (143, 76)),
    ("spin-gem-boost.png", "spin-gem-boost-14377.webp", (143, 77)),
    ("spin-gem-boost.png", "spin-gem-boost-14477.webp", (144, 77)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-6022.webp", (60, 122)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-6023.webp", (60, 123)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-6123.webp", (61, 123)),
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
