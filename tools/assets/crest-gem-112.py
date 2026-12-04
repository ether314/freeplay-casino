#!/usr/bin/env python3
"""The lobby crest's 1x copy for a wide tile, crest-gem-112.webp and crest-gem-boost-112.webp (art lane, queue 407 item 6 follow-up).

The lobby tile's crest is `.art-machine:has(> img[src*="tile-gem-rush"])::before` in css/scene.css, 24% of the tile's width. Above a
417 px container it used the 112 copy at 1x. On a 480 by 800 phone (a tile about 440 px wide) the crest draws 106 by 106 device px, and the
lossy 112 copy (3.4 KB) read 37.0 dB there, under the 39 dB bar. The 96 copy covers containers up to 416 px, so the 112 copy is the one a
wider tile at 1x draws.

This writes both 112 px copies from the crest masters (crest-gem.png and crest-gem-boost.png), premultiplied Lanczos, then WebP lossless
(method 6). The lossless copy reads at or above 41 dB at 106 by 106 device px, and the same copies read 49.4 dB at 84 px in the 96 test. They
replace the lossy copies in place: crest-gem-112 and crest-gem-boost-112 are referenced only by css/scene.css (the lobby's 1x base) and
the crest checks, which match names.

Written only when each copy reads 41 dB or more at 106 by 106 and weighs no more than 8 KB.

Usage: python3 tools/assets/crest-gem-112.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
JOBS = [
    ("crest-gem.png", "crest-gem-112.webp"),
    ("crest-gem-boost.png", "crest-gem-boost-112.webp"),
]
SIZE = (112, 112)
BOX = (106, 106)  # the crest's box at a 480 px phone's 1x tile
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
