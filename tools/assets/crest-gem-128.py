#!/usr/bin/env python3
"""The lobby crest's 1x copy for a wide tile, crest-gem-128.webp and crest-gem-boost-128.webp (art lane, queue 407 item 6 follow-up).

The lobby tile's crest is `.art-machine:has(> img[src*="tile-gem-rush"])::before` in css/scene.css, 24% of the tile's width. The 1x base
copy serves every tile wider than 400 px (the 96 copy takes the 334 to 400 px band, and the 80 copy takes 333 px and under).

Three copies were tried for that base, each measured at the crest box it draws on a wide 1x tile:
- the lossy 112 (3.4 KB) read 37.0 dB at 106 px on a 480 by 800 phone, under the 39 dB bar;
- the lossless 112 (5.5 KB) read 42.5 at 106 px and 38.1 at 120 px on a 540 by 960 phone, under the bar again;
- the lossless 128 (6.7 KB) reads 49.1 at 100 px, 47.2 at 106, 45.6 at 110, 42.7 at 120, and 38.8 at 136 px, so it holds up to a 128 px box.

This writes both 128 px copies from the crest masters (crest-gem.png and crest-gem-boost.png), premultiplied Lanczos, then WebP lossless
(method 6). They replace crest-gem-112 and crest-gem-boost-112, which are removed with this file: the only references were the lobby's 1x
base in css/scene.css and the crest checks, which match names.

Written only when each copy reads 41 dB or more at 120 by 120 device px (the widest box the 1x tiles were measured at) and weighs no more
than 8 KB.

Usage: python3 tools/assets/crest-gem-128.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
JOBS = [
    ("crest-gem.png", "crest-gem-128.webp"),
    ("crest-gem-boost.png", "crest-gem-boost-128.webp"),
]
SIZE = (128, 128)
BOX = (120, 120)  # the crest's box at a 540 px phone's 1x tile, the widest measured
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
