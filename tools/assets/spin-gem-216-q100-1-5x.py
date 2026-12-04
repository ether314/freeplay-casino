#!/usr/bin/env python3
"""The normal SPIN pill's 216 copy at quality 100, for the 1.5x screens 741 to 900 px high (art lane, queue 422 item 1).

At 1.5 scaling the pill is 96.8 CSS px wide on 1280 by 800 and 1366 by 768, 145 by 78 device px, and 110.6 CSS px on 1440 by 900,
166 by 89 device px (the master, spin-gem.png, is 560 by 300, so the box is not square). The 2x rules gave those windows the 288 and 320
copies, which drew the pill at 1.93 to 1.98 times. The 192 copy reads 39.6 dB at 145 px and 38.5 at 166, under the bar. Lossy copies
between 208 and 224 px, measured at both boxes against the master (the probe's method):

  quality 95:  208 reads 40.2 and 39.4 dB, 216 reads 40.4 and 39.7, 224 reads 40.7 and 40.0 (1.54 times at 145 px, over the ratio)
  quality 100: 216 reads 40.8 and 40.0 dB at 1.49 and 1.30 times, 10.8 KB
  lossless:    216 reads 52.8 and 51.2 dB, but weighs 23.9 KB, more than the 288 copy it sits beside (11.8 KB)

This writes spin-gem-216-q100.webp at 216 by 116 px (quality 100) and measures it at both boxes. It is written only when it reads
39 dB or more at both (the bar; 41 is the target and 40.8 at 145 px is recorded under it), draws at 1.5 times or less and weighs less
than the 288 copy it sits beside.

Usage: python3 tools/assets/spin-gem-216-q100-1-5x.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "spin-gem.png"  # 560 by 300
OUT = "spin-gem-216-q100.webp"
BESIDE = "spin-gem-288-q95.webp"
SIZE = (216, 116)  # 216 wide keeps the master's 560 to 300 ratio (115.7 tall)
BOXES = [(145, 78), (166, 89)]  # the 1.5x pill boxes: 1280 by 800 and 1366 by 768, and 1440 by 900
GROUND = (30, 20, 40, 255)
BAR = 39.0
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
    old = os.path.getsize(os.path.join(MACHINE, BESIDE))
    failed = False
    for box in BOXES:
        value = psnr(over_ground(resample(master, box)), over_ground(resample(copy, box)))
        ratio = copy.width / box[0]
        print(f"{OUT}: at {box[0]} by {box[1]} device px, {value:.2f} dB, {ratio:.2f} times")
        failed = failed or value < BAR or ratio > MAX_RATIO
    print(f"{len(data)} bytes (the {BESIDE} beside it: {old})")
    failed = failed or len(data) >= old
    if failed:
        print("not written: a box misses the bar, the ratio or the byte budget")
        return 1
    with open(os.path.join(MACHINE, OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
