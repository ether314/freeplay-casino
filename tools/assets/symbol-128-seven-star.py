#!/usr/bin/env python3
"""The lobby's seven and star symbols, 128 px copies for 1x screens: assets/symbols-3d/webp/seven-128.webp and star-128.webp
(art lane, queue 407 item 16).

At 600 by 900 1x the lobby draws seven and star at 89 and 92 device px. Their srcset had no 128 candidate (96, 144, 192, 288, 384), so the
107 px sizes of the lobby's tiles (min(30vw, 107px)) took the 144 copy at 1.56 to 1.61 times the box (picture-sizes.cjs lobby, 600 px 1x).
The 96 copies read 45 dB at 89 px but 40.3 (seven) and 39.6 (star) at 107 px, so they stay out of the tiles' sizes. The 128 copy is lossless
(WebP method 6) from seven.png and star.png, resampled premultiplied Lanczos, and it reads 49.9 dB (seven) and 52.0 (star) at 89 px,
50.6 and 52.2 at 92, 47.0 and 48.8 at 107, and 41.6 and 45.3 at 126 px (the HD tile's centre star, the nearest to the bar). It weighs 7.0 KB and 6.6 KB, less than
the 144 copies it sits beside (8.2 KB and 7.9 KB). The browser picks it for a 1x box from 97 to 128 px; a 2x or 3x screen never does.

Written only when each copy reads 41 dB or more at 89, 107 and 126 device px and weighs no more than 8 KB.

Usage: python3 tools/assets/symbol-128-seven-star.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

SYMBOLS = os.path.join("assets", "symbols-3d")
JOBS = [
    ("seven.png", "seven-128.webp"),
    ("star.png", "star-128.webp"),
]
SIZE = (128, 128)
BOXES = (89, 107, 126)  # the 1x boxes: the 600 px lobby's seven and star, the 390 px lobby's tiles, and the HD tile's centre star
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_BYTES = 8 * 1024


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
    for master_name, out in JOBS:
        master = Image.open(os.path.join(SYMBOLS, master_name)).convert("RGBA")
        buf = io.BytesIO()
        resample(master, SIZE).save(buf, "WEBP", lossless=True, method=6)
        data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        ok = len(data) <= MAX_BYTES
        readings = []
        for box in BOXES:
            value = psnr(over_ground(resample(master, (box, box))), over_ground(resample(copy, (box, box))))
            readings.append(f"{value:.1f} dB at {box}")
            ok = ok and value >= BAR
        print(f"{out}: {len(data)} bytes, lossless; " + "; ".join(readings) + (" ok" if ok else " NOT OK"))
        if not ok:
            print("not written: under 41 dB at a measured box, or over 8 KB")
            return 1
        results.append((out, data))
    for out, data in results:
        with open(os.path.join(SYMBOLS, "webp", out), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
