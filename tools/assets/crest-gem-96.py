#!/usr/bin/env python3
"""The lobby's Gem Rush crest at 1x for phones and narrow tiles, crest-gem-96.webp and crest-gem-boost-96.webp (art lane, queue 407 item 6).

The lobby tile's crest is `.art-machine:has(> img[src*="tile-gem-rush"])::before` in css/scene.css. It is 24% of the tile's width, so at a
390 px phone (a tile about 350 px wide) it draws 84 by 84 device px at 1x. Its 1x copy was the 112 px one (crest-gem-112.webp, 3.4 KB, read
39.1 dB at 84 px, 1.33 times), which is also the copy a wider tile at 1x draws. The 80 px copy covers containers up to 333 px, and the 96 px
copy here covers containers from 334 to 400 px (the css rule's @container), where the box is 80 to 96 px. At 100 px the 96 copy reads 39.5 dB, so a wider container takes the 128 copy.

This writes the 96 px copies from the crest masters (crest-gem.png and crest-gem-boost.png), premultiplied Lanczos, then WebP lossless
(method 6). The lossy 96 reads 37.6 dB at 84 px and was rejected; the lossless 96 reads 43.8 dB (4.4 KB, 1.14 times).

Written only when each copy reads 41 dB or more at 84 by 84 and weighs no more than 8 KB.

Usage: python3 tools/assets/crest-gem-96.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
JOBS = [
    ("crest-gem.png", "crest-gem-96.webp"),
    ("crest-gem-boost.png", "crest-gem-boost-96.webp"),
]
SIZE = (96, 96)
BOX = (84, 84)  # the crest's box at a 390 px phone's 1x tile
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_BYTES = 8 * 1024


def resample(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    results = []
    for master_name, out in JOBS:
        master = Image.open(os.path.join(MACHINE, master_name)).convert("RGBA")
        buf = io.BytesIO()
        resample(master, SIZE).save(buf, "WEBP", lossless=True, method=6)
        data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        value = psnr(over_ground(resample(master, BOX)), over_ground(resample(copy, BOX)))
        ok = value >= BAR and len(data) <= MAX_BYTES
        results.append((out, data))
        print(f"{out}: {len(data)} bytes, {value:.2f} dB at {BOX[0]} by {BOX[1]} device px, "
              f"{SIZE[0] / BOX[0]:.2f} times {'ok' if ok else 'NOT OK'}")
        if not ok:
            print("not written: under 41 dB or over 8 KB")
            return 1
    for out, data in results:
        with open(os.path.join(MACHINE, out), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
