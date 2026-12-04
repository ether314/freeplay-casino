#!/usr/bin/env python3
"""The Boost SPIN pill's 408 copy at quality 95, for the 2x screens 481 to 900 px wide (art lane, queue 421 item 2).

On a 2x tablet 768 by 1024 the pill's box is 138 CSS px, 276 by 148 device px (the pill master is 560 by 300, so it is not square).
The 560 copy the rule drew there reads 2.03 times that box (43.3 dB). The Boost 384 copy reads 40.4 dB lossless-as-shipped and 40.9 at
quality 95, and 41.3 at quality 100 (29.9 KB), both under the 41 target. The 408 copy at quality 95 reads 41.3 dB at 1.48 times and
weighs 22.4 KB, against the 560's 32.8 KB. This writes spin-gem-boost-408-q95.webp from spin-gem-boost.png at 408 by 219 px (premultiplied
Lanczos, WebP at quality 95). It measures the copy at 276 by 148 device px against the master cut to the same box, composited over
(30, 20, 40), the probe's method. It is written only when it reads 41 dB or more, draws at 1.5 times or less and weighs less than the
560 it replaces. The normal pill uses spin-gem-384-q95.webp (41.2 dB at 1.39 times), which is already in assets/machine.

Usage: python3 tools/assets/spin-gem-boost-408-q95-2x.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "spin-gem-boost.png"  # 560 by 300
REPLACES = "spin-gem-boost-560.webp"
OUT = "spin-gem-boost-408-q95.webp"
SIZE = (408, 219)  # 408 wide keeps the master's 560 to 300 ratio (218.6 tall)
BOX = (276, 148)  # the 2x pill's box on a 768 wide window (138 CSS px wide)
QUALITY = 95
GROUND = (30, 20, 40, 255)
BAR = 41.0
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
