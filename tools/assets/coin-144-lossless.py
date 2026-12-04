#!/usr/bin/env python3
"""The coin symbol's 144 px copy, assets/symbols-3d/webp/coin-144.webp, rewritten lossless (art lane, queue 410 item 2).

The 144 copy was 5.8 KB and read 34.1 dB at 126 device px (the 844 by 390 phone at 1.5, where the lobby's landscape coin draws 124 to 126
px). Nothing referenced it: the coin is a sharp symbol and never took the non-sharp srcset that offered the 144 copy. Queue 410 item 2 adds
the 144 candidate to the sharp symbols (js/lobby.js, `sharpImg`), so the coin needs a copy that holds at its box.

A lossless 144 (WebP method 6) from coin.png, resampled premultiplied Lanczos, reads 45.3 dB at 124 px and 44.9 at 126 (12.3 KB). The
128 copy it replaces read 39.7 and 40.0 at the same boxes, under the 41 dB target, and the 144 copy is 2 KB heavier.

Written only when the copy reads 41 dB or more at each measured box and weighs no more than 16 KB.

Usage: python3 tools/assets/coin-144-lossless.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

SYMBOLS = os.path.join("assets", "symbols-3d")
MASTER = "coin.png"
OUT = "coin-144.webp"
SIZE = (144, 144)
BOXES = (124, 126, 134)  # the 844 by 390 phone at 1.5 (124 and 126 px), and a 1.25 phone's tile (107 CSS px at 1.25: 134 px)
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


def main():
    master = Image.open(os.path.join(SYMBOLS, MASTER)).convert("RGBA")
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
    print(f"{OUT}: {len(data)} bytes, lossless; " + "; ".join(readings) + (" ok" if ok else " NOT OK"))
    if not ok:
        print("not written: under 41 dB at a measured box, or over 16 KB")
        return 1
    with open(os.path.join(SYMBOLS, "webp", OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
