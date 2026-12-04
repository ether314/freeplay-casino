#!/usr/bin/env python3
"""The Blackjack tile's card picture at 1.5 device pixels, assets/machine/blackjack-card-192.webp (art lane, queue 411 item 1).

The card's `image-set` (css/scene.css, `.art.art-bj .mini-card.mini-3d::before`) offers 136 at 1x, 256 at 2x and the 3x picture. A phone at
1.25 or 1.5 device pixels takes the 2x copy, and on the 844 by 390 phone at 1.5 the card draws 165 device px, so the 256 is 1.55 times its
box (picture-sizes.cjs lobby, flagged). The 256 copy weighs 20.4 KB and reads 50.6 dB at 165 px.

A 192 copy, quantised at WebP quality 95 (method 6), weighs 11.4 KB and reads 47.6 dB at 165 px, 47.8 at 170 (the 1.25 box), 50.4 at 180 and
47.8 at 204 (the 1.5 portrait box, a 0.94 times upscale). A lossless 192 is 22.6 KB and reads 48.6 at 165, so it is not used: it is larger
than the 256 it would replace. The card is the 440 by 584 master, resampled premultiplied Lanczos, so the aspect ratio holds (192 by 255).

Written only when the copy reads 41 dB or more at each measured box and weighs no more than 16 KB.

Usage: python3 tools/assets/blackjack-card-192.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "blackjack-card.png"
OUT = "blackjack-card-192.webp"
WIDTH = 192
QUALITY = 95
BOXES = (165, 170, 180, 204)  # widths in device px: the 1.5 landscape card, the 1.25 card, a 1.5 portrait card, and a wider 1.5 card
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_BYTES = 16 * 1024


def resample(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def dims(master, width):
    return (width, round(width * master.size[1] / master.size[0]))


def main():
    master = Image.open(os.path.join(MACHINE, MASTER)).convert("RGBA")
    buf = io.BytesIO()
    resample(master, dims(master, WIDTH)).save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    ok = len(data) <= MAX_BYTES
    readings = []
    for box in BOXES:
        value = psnr(over_ground(resample(master, dims(master, box))), over_ground(resample(copy, dims(master, box))))
        readings.append(f"{value:.1f} dB at {box}")
        ok = ok and value >= BAR
    print(f"{OUT}: {len(data)} bytes, q{QUALITY}, {copy.size[0]} by {copy.size[1]}; " + "; ".join(readings) + (" ok" if ok else " NOT OK"))
    if not ok:
        print("not written: under 41 dB at a measured box, or over 16 KB")
        return 1
    with open(os.path.join(MACHINE, OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
