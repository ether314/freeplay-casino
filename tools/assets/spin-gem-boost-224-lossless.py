#!/usr/bin/env python3
"""The Boost SPIN pill's 224 px face, lossless (art lane, queue 428 item 6).

css/scene.css draws the Boost pill from the 192 face (line 387: 1.5 to 2.49 density on windows wider than 900 px). On a 2x window 1440 by
900 the pill draws at 221 device px, and the 192 is upscaled to it: 38.4 dB. A lossy 224 is no better (37.5 dB at 221 px, because the
lossy artefacts show at near-native size), so this face is lossless: resampled from the 560 px master (spin-gem-boost.png) with
premultiplied Lanczos, the way the other pill faces are, and written lossless at method 6. It is written only if it reads at least 41 dB
at 221 by 118 device px, the probe's method (both resampled to the box, composited over (30, 20, 40)). The rule that uses it is
1.9 to 2.49 density on windows 901 px wide and 741 to 900 px high (css/scene.css, queue 428 item 6).

Usage: python3 tools/assets/spin-gem-boost-224-lossless.py     (from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = os.path.join(MACHINE, "spin-gem-boost.png")
OUT = os.path.join(MACHINE, "spin-gem-boost-224.webp")
GROUND = (30, 20, 40, 255)
TARGET = 41.0
WIDTH = 224
BOX = (221, 118)  # device px: the Boost pill at 2x on 1440 by 900 (the 741 to 900 px band)


def prem(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    master = Image.open(MASTER).convert("RGBA")
    height = round(WIDTH * master.height / master.width)
    small = prem(master, (WIDTH, height))
    buf = io.BytesIO()
    small.save(buf, "WEBP", lossless=True, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    value = psnr(over_ground(prem(master, BOX)), over_ground(prem(copy, BOX)))
    print(f"lossless {copy.width} by {copy.height}, {len(data)} bytes: {value:.2f} dB at {BOX[0]} by {BOX[1]} device px "
          f"({copy.width / BOX[0]:.2f} times)")
    if value < TARGET:
        print(f"under {TARGET} dB at the box: not written")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print(f"written: {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
