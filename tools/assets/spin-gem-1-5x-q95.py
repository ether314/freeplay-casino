#!/usr/bin/env python3
"""The SPIN pill's 1.5x copies for the screens 481 to 900 px wide (art lane, queue 421 item 6).

At 1.5 scaling on a 768 by 1024 tablet the pill is 207 by 111 device px (138 CSS px wide; the master is 560 by 300, so the box is not
square). The 384 copies the 2x band gives every 1.5 to 2.49 density drew it at 1.86 times (43.1 dB normal). This writes two copies that
stay within 1.5 times the box, from the masters (premultiplied Lanczos, WebP at quality 95), and measures each at 207 by 111 device px
against its master cut to the same box, composited over (30, 20, 40), the probe's method:

  spin-gem-304-q95.webp       from spin-gem.png       at 304 by 163 px, reads 41.4 dB at 1.47 times (13 KB). Written at 41 dB or more.
  spin-gem-boost-308-q95.webp from spin-gem-boost.png at 308 by 165 px, reads 40.9 dB at 1.49 times (13 KB). No Boost copy within 1.5
                              times reaches 41 dB at this box (288 at quality 100 reads 40.9, 304 at quality 95 40.9, 296 at quality 95
                              40.5), so it is written at the bar, 39 dB, and the shortfall to the 41 target is recorded in the lane notes.

Each copy is written only when it clears its bar, draws at 1.5 times or less and weighs less than the 384 copy it sits beside.

Usage: python3 tools/assets/spin-gem-1-5x-q95.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
BOX = (207, 111)  # the 1.5x pill's box on a 768 wide window: 138 CSS px at 1.5 (the master's 560 to 300 ratio: 111 tall)
GROUND = (30, 20, 40, 255)
MAX_RATIO = 1.5
QUALITY = 95
# (master, copy, width, target bar, the 384 copy it sits beside)
JOBS = [
    ("spin-gem.png", "spin-gem-304-q95.webp", 304, 41.0, "spin-gem-384-q95.webp"),
    ("spin-gem-boost.png", "spin-gem-boost-308-q95.webp", 308, 39.0, "spin-gem-boost-408-q95.webp"),
]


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
    failed = False
    for src, out, width, bar, beside in JOBS:
        master = Image.open(os.path.join(MACHINE, src)).convert("RGBA")
        size = (width, round(width * master.height / master.width))
        buf = io.BytesIO()
        resample(master, size).save(buf, "WEBP", quality=QUALITY, method=6)
        data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        value = psnr(over_ground(resample(master, BOX)), over_ground(resample(copy, BOX)))
        ratio = copy.width / BOX[0]
        old = os.path.getsize(os.path.join(MACHINE, beside))
        print(f"{out}: {len(data)} bytes (the {beside} beside it: {old}), {value:.2f} dB at {BOX[0]} by {BOX[1]} device px, {ratio:.2f} times")
        results.append((out, data))
        failed = failed or value < bar or ratio > MAX_RATIO or len(data) >= old
    if failed:
        print("not written: a copy misses its bar, the ratio or the byte budget")
        return 1
    for out, data in results:
        with open(os.path.join(MACHINE, out), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
