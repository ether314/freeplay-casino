#!/usr/bin/env python3
"""The reel light bar's copy for phones at 1.25 to 1.34 density, lightbar-448.webp (art lane, queue 425 item 3).

On a phone 600 px wide or less at 1.25x (the 125 percent scale) the light bar draws 356 by 11 device px, and at the 1.34 end (the 133
percent scale, 379 by 12) it draws 379 by 12. The 384 copy (lightbar-384.webp) reads 41.8 dB at 356 px (1.08 times) but 40.6 dB at 379
px: under the 41 target, over the 39 bar. This writes the 448 copy from the master (lightbar.png, 1024 by 48) at 448 by 21 px,
premultiplied Lanczos, WebP lossless (method 6), the house recipe for a small picture, and measures it at both boxes against the master
cut to the same box (the probe's method: both resampled, composited over (30, 20, 40)).

The file is written only when both boxes read 41 dB or more, the copy draws at 1.5 times or less, and it weighs 12 KB or less.

Usage: python3 tools/assets/lightbar-448.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
PNG = os.path.join(MACHINE, "lightbar.png")
OUT = os.path.join(MACHINE, "lightbar-448.webp")
SIZE = (448, 21)  # the master is 1024 by 48; 448 by 21 keeps that ratio (21.0 tall)
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_RATIO = 1.5
BOXES = [(356, 11), (379, 12)]  # the phone band's two ends: 1.25x on a 390 px phone, and 1.34x
MAX_BYTES = 12 * 1024


def resample(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    master = Image.open(PNG).convert("RGBA")
    buf = io.BytesIO()
    resample(master, SIZE).save(buf, "WEBP", lossless=True, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")

    worst = 99.0
    failed = False
    for w, h in BOXES:
        value = psnr(over_ground(resample(master, (w, h))), over_ground(resample(copy, (w, h))))
        ratio = copy.width / w
        worst = min(worst, value)
        failed = failed or ratio > MAX_RATIO
        print(f"{os.path.basename(OUT)}: {len(data)} bytes, {value:.2f} dB at {w} by {h} device px, {ratio:.2f} times")
    if worst < BAR or failed or len(data) > MAX_BYTES:
        print(f"not written: under {BAR} dB, over {MAX_RATIO} times, or over {MAX_BYTES} bytes")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print("written", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
