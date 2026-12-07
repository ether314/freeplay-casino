#!/usr/bin/env python3
"""The SPIN sheen's exact copies for 1366 by 768 from 1.2658 to 1.4869x, lossless (art lane, queue 573 item 41b).

On 1366 by 768 the sheen's CSS box is 40.6881 by 82.8547 px at every density (the stage zoom does not depend on it), so its device box is
round(40.6881 * d) by round(82.8547 * d): one width step every 0.0245 in d and one height step every 0.0121. At HEAD the 48 copy was drawn at
52 by 105 to 60 by 123 and read 36.0 to 40.3 dB (the probe, with the sheen's 1.7 px CSS blur at 1.217x, on both copy and reference).

A copy is cut to the middle height of each width step, so it is drawn at its own width and at most 1 px off its height (62 dB or better in every
box of its band, measured with the probe's own method; an exact copy per box would have been 20 more files and rules). Bands (css/scene.css):
    1.2658 to 1.2899  52 by 105 to 107   spin-sheen-5206   (new)
    1.3149 to 1.3394  54 by 109 to 111   spin-sheen-5410   (new)
    1.3887 to 1.4131  57 by 115 to 117   spin-sheen-5716   (new)
    1.4132 to 1.4377  58 by 117 to 119   spin-sheen-5818   (new)
    1.4378 to 1.4623  59 by 119 to 121   spin-sheen-5920   (new)
    1.4624 to 1.4869  60 by 121 to 123   spin-sheen-6022   (new)
The other bands of the item reuse existing copies: spin-sheen-4901 (49 by 101, 1.2150 to 1.2165), spin-sheen-50 (50 by 102, 1.2166 to 1.2411),
spin-sheen-53 (53 by 108, 1.3101 to 1.3148), spin-sheen-56 (56 by 114, 1.3641 to 1.3886) and spin-sheen-6123 (61 by 123, 1.4870 to 1.4900).

The names are the width, then the last two digits of the height (5206 is 52 by 106), as the probe reads a copy from its trailing digits.

The source is spin-sheen.png, the SPIN sheen's master, the reference the probe measures against. The recipe is the house one: premultiplied Lanczos
resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/spin-sheen-5206-6022-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
JOBS = [  # (source master, copy name, box in device px)
    ("spin-sheen.png", "spin-sheen-5206.webp", (52, 106)),
    ("spin-sheen.png", "spin-sheen-5410.webp", (54, 110)),
    ("spin-sheen.png", "spin-sheen-5716.webp", (57, 116)),
    ("spin-sheen.png", "spin-sheen-5818.webp", (58, 118)),
    ("spin-sheen.png", "spin-sheen-5920.webp", (59, 120)),
    ("spin-sheen.png", "spin-sheen-6022.webp", (60, 122)),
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
