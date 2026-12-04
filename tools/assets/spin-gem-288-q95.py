#!/usr/bin/env python3
"""The Gem Rush SPIN pill's 2x copy for 1280 by 800 and 1366 by 768: spin-gem-288-q95.webp (art lane, queue 420 item 5).

On a 2x screen 901 px wide and 741 to 820 px high the pill is drawn 96.8 CSS px wide, which is 194 device px (1280 by 800 and 1366 by 768).
The 320 copy it took (spin-gem-320.webp, 14.4 KB) drew 1.65 times that box and reads 41.8 dB. A lossless 256 reads 51.3 dB but weighs 32.6 KB,
and a lossy 256 at quality 95 reads 40.2 dB, under the target. The 288 copy at quality 95 reads 41.4 dB at the box (1.48 times) for 11.8 KB.

The copy is written from the pill's master (spin-gem.png, 560 by 300) at 288 by 154 px, lossy WebP at quality 95, method 6. It is measured at
the 194 by 104 device box against the master cut to the same box, in the probe's method (premultiplied Lanczos, composited over (30, 20, 40)).
It is written only when it reads 41 dB or more at that box, draws at 1.5 times or less, and weighs less than the 320 it replaces.

Usage: python3 tools/assets/spin-gem-288-q95.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "spin-gem.png"  # 560 by 300
OUT = "spin-gem-288-q95.webp"
REPLACES = "spin-gem-320.webp"
SIZE = (288, 154)  # 288 by 300 * 288 / 560, rounded
BOX = (194, 104)  # 96.8 by 51.8 CSS px at 2x: the pill on 1280 by 800 and 1366 by 768
GROUND = (30, 20, 40, 255)
BAR = 41.0
QUALITY = 95
MAX_RATIO = 1.5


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
    old = os.path.getsize(os.path.join(MACHINE, REPLACES))
    print(f"{OUT}: {len(data)} bytes (the {REPLACES} it replaces: {old}), {value:.2f} dB at {BOX[0]} by {BOX[1]} device px, {ratio:.2f} times")
    if value < BAR or ratio > MAX_RATIO or len(data) >= old:
        print("not written: the copy misses the bar, the ratio or the byte budget")
        return 1
    with open(os.path.join(MACHINE, OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
