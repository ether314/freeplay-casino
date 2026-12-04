#!/usr/bin/env python3
"""The win glow ring's 192 copy for 1.25x and 1.5x screens (art lane, queue 421 item 5).

The glow ring draws behind a winning cell. At 1.25 scaling its box is 145 by 72 device px on 1280 by 720, 156 by 78 on 1366 by 768 and
179 by 90 on 1440 by 900 and 1536 by 864. The image-set in css/scene.css took the 288 copy there (1.61 to 1.99 times). This writes
glow-ring-192.webp (WebP at quality 95, from glow-ring.png, 512 by 256) at 192 by 96 px. The lossless copy reads the same but weighs
13 KB, more than the 7.2 KB 288 it sits beside, so it is not used. and measures it at those three boxes against the master
cut to the same box (composited over (30, 20, 40), the probe's method). It is written only when every box reads 41 dB or more, the
copy draws at 1.5 times or less and it weighs less than the 288 copy it sits beside.

Usage: python3 tools/assets/glow-ring-192.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "glow-ring.png"  # 512 by 256
OUT = "glow-ring-192.webp"
BESIDE = "glow-ring-288.webp"
SIZE = (192, 96)
BOXES = [(145, 72), (156, 78), (179, 90)]  # the 1.25x boxes: 1280 by 720, 1366 by 768, 1440 by 900 and 1536 by 864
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
    resample(master, SIZE).save(buf, "WEBP", quality=95, method=6)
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
