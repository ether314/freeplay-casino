#!/usr/bin/env python3
"""The Gem Rush stage's 800 copy, for sideways windows 601 to 720 px wide at 1.25 to 1.49 density (art lane, queue 422 item 5).

At 1.25x on a 667 by 375 window the stage picture stage-gem.webp (1280 by 800) draws at 781 by 488 device px, 1.64 times. The
reference for every copy here is the shipped stage-gem.webp itself, not stage-gem.png: the webp carries the contact-shadow pass
(tools/assets/gemrush-contact.py), so the two differ by 35 dB at full size. Against the webp, resampled to each box (premultiplied
Lanczos, the probe's method), the copies read:

  800 by 500, quality 90 (19 KB, written):  43.2 dB at 781 by 488 (1.02 times)
  896 by 560, quality 90 (22 KB, not written):  44.0 dB (1.15 times)
  960 by 600, quality 90 (25 KB, not written):  44.6 dB (1.23 times)
  stage-gem-tablet-1x.webp (768 by 480, the tablet render): 40.0 dB, under the bar

The 800 is the smallest candidate that clears 41 dB with margin at 1.5 times or less. It is gated here at the two ends of the rule's window
range as well (601 px wide, drawn 704 by 440, and 720 px wide, drawn 843 by 527), where it must still read 41 dB or more. The 1280 webp
weighs more than 19 KB, so the byte budget holds.

Usage: python3 tools/assets/stage-gem-800-1-25x.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "stage-gem.webp"  # the shipped 1280 by 800 picture, with its contact shadows
OUT = "stage-gem-800.webp"
SIZE = (800, 500)  # the master's 1.6 ratio
BOXES = [(704, 440), (781, 488), (843, 527)]  # 601, 667 and 720 px wide windows at 1.25x
TARGET = 41.0
MAX_RATIO = 1.5
QUALITY = 90


def resample(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def rgb(im):
    return np.asarray(im.convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    master = Image.open(os.path.join(MACHINE, MASTER)).convert("RGBA")
    buf = io.BytesIO()
    resample(master, SIZE).convert("RGB").save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    failed = False
    for box in BOXES:
        value = psnr(rgb(resample(master, box)), rgb(resample(copy, box)))
        ratio = copy.width / box[0]
        print(f"{OUT}: at {box[0]} by {box[1]} device px, {value:.2f} dB, {ratio:.2f} times")
        failed = failed or value < TARGET or ratio > MAX_RATIO
    old = os.path.getsize(os.path.join(MACHINE, MASTER))
    print(f"{len(data)} bytes (the {MASTER} it sits beside: {old})")
    failed = failed or len(data) >= old
    if failed:
        print("not written: a box misses the target, the ratio or the byte budget")
        return 1
    with open(os.path.join(MACHINE, OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
