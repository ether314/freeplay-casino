#!/usr/bin/env python3
"""The Roulette wheel's copy for phones at 1.08 to 1.4 device pixels, assets/machine/roulette-wheel-256.webp (art lane, queue 411 item 3).

The wheel is drawn at 180 CSS px (`.mini-wheel.mini-wheel-3d`, css/scene.css). At 1.25 device pixels that is a 225 px box, and the 576 copy
(the base rule, for 1.08 and up) drew 2.56 times that: 44.0 dB, but 51 KB for a box that needs about a quarter of it. The 192 copy is a
1.17 times upscale at 225 and reads 38.1 dB, so the 192 rule stops at 1.07 density. Lossy WebP does not hold this wheel at 256 or 320: at
quality 95 a 256 copy reads 34.6 to 35.9 dB and a 320 copy 36.8 to 38.2 (the wheel's fine rim does not survive quantising). A lossless 256
copy is a downscale at every box from 194 (1.08) to 252 (1.4), reads 51.6, 48.2 and 44.7 dB at 194, 225 and 252, and weighs 46 KB, under the
51 KB the 576 copy weighs. It is the copy used.

The wheel master is the 576 source (roulette-wheel.png); the copy is resampled premultiplied Lanczos, over the same ground the lobby uses.
Written only when the copy reads 41 dB or more at each measured box and weighs no more than 48 KB.

Usage: python3 tools/assets/roulette-wheel-256.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "roulette-wheel.png"
OUT = "roulette-wheel-256.webp"
WIDTH = 256
BOXES = (194, 216, 225, 252)  # widths in device px: 1.08, 1.2, 1.25 and 1.4 times the 180 CSS px wheel
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_BYTES = 48 * 1024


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
    resample(master, dims(master, WIDTH)).save(buf, "WEBP", lossless=True, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    ok = len(data) <= MAX_BYTES
    readings = []
    for box in BOXES:
        value = psnr(over_ground(resample(master, dims(master, box))), over_ground(resample(copy, dims(master, box))))
        readings.append(f"{value:.1f} dB at {box}")
        ok = ok and value >= BAR
    print(f"{OUT}: {len(data)} bytes, lossless, {copy.size[0]} by {copy.size[1]}; " + "; ".join(readings) + (" ok" if ok else " NOT OK"))
    if not ok:
        print("not written: under 41 dB at a measured box, or over 48 KB")
        return 1
    with open(os.path.join(MACHINE, OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
