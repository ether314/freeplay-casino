#!/usr/bin/env python3
"""The Boost SPIN pill's 304 copy at quality 100, for the 1.5x screens 481 to 900 px wide (art lane, queue 422 item 4).

At 1.5 scaling on a 768 by 1024 tablet the Boost pill is 207 by 111 device px (the master, spin-gem-boost.png, is 560 by 300). The 308
copy at quality 95 that queue 421 item 6 wrote reads 40.9 dB there, under the 41 target. Within 1.5 times of the box, these read:

  quality 95:  308 reads 40.89 dB (13.2 KB), the copy in use until now
  quality 100: 300 reads 41.13 dB at 1.45 times (18.6 KB), 304 reads 41.20 at 1.47 times (19.0 KB), 308 reads 41.26 at 1.49 times (19.3 KB)
  sharpened:   304 and 308 at quality 95 read 36.9 dB, so an unsharp pass is not used
  lossless:    308 reads 52.9 dB, but weighs 47.8 KB

This writes spin-gem-boost-304-q100.webp (304 by 163 px, quality 100) and measures it at 207 by 111 device px against the master cut to
the same box (composited over (30, 20, 40), the probe's method). It is written only when it reads 41 dB or more and draws at 1.5 times or
less. It is larger than the 308 copy at quality 95 it replaces (+6 KB): the target is the reason, and the byte budget of the other copies
does not apply to this one.

Usage: python3 tools/assets/spin-gem-boost-304-q100-1-5x.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "spin-gem-boost.png"  # 560 by 300
OUT = "spin-gem-boost-304-q100.webp"
SIZE = (304, 163)  # 304 wide keeps the master's 560 to 300 ratio (162.9 tall)
BOX = (207, 111)  # the 1.5x Boost pill's box on a 768 wide window
GROUND = (30, 20, 40, 255)
TARGET = 41.0
MAX_RATIO = 1.5
QUALITY = 100


def resample(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    master = Image.open(os.path.join(MACHINE, MASTER)).convert("RGBA")
    buf = io.BytesIO()
    resample(master, SIZE).save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    value = psnr(over_ground(resample(master, BOX)), over_ground(resample(copy, BOX)))
    ratio = copy.width / BOX[0]
    print(f"{OUT}: {len(data)} bytes, {value:.2f} dB at {BOX[0]} by {BOX[1]} device px, {ratio:.2f} times")
    if value < TARGET or ratio > MAX_RATIO:
        print("not written: the copy misses the target or the ratio")
        return 1
    with open(os.path.join(MACHINE, OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
