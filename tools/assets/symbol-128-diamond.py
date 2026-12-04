#!/usr/bin/env python3
"""The lobby's diamond symbol, a 128 px copy for 1x screens: assets/symbols-3d/webp/diamond-128.webp (art lane, queue 408 item 4).

On a 390 by 844 phone at 1x the centre diamond of a tile is drawn 128 device px, and a tile diamond 93 to 107 px. Both were drawn from the
diamond-136 copy, because the diamond's `<picture>` has a `(max-resolution: 1dppx)` source with that one copy for every tile-sized box
(js/lobby.js, the `sym3` diamond branch). At 128 device px that copy reads 39.8 dB: over the 39 dB bar, under the 41 dB target.

The copy is cut at 128 px, so the centre's 128 box is an exact match (68.5 dB). Measured at the tile boxes too: 43.6 dB at 107 px. A 124 px
copy was tried and reads 36.1 dB at 128 (an upscale) and 42.3 at 107, so it was not used. A copy at 124 device px is the only box the 128 copy
reads under 41 dB at (38.1 dB at 124, a second resample): no view tested draws a centre at 124 px. The copy is lossless (WebP method 6) from
diamond.png, premultiplied Lanczos.

Written only when the copy reads 41 dB or more at 93, 107 and 128 device px and weighs no more than 8 KB.

Usage: python3 tools/assets/symbol-128-diamond.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

SYMBOLS = os.path.join("assets", "symbols-3d")
MASTER = "diamond.png"
OUT = "diamond-128.webp"
SIZE = (128, 128)
BOXES = (93, 107, 128)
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
        print("not written: under 41 dB at a measured box, or over 8 KB")
        return 1
    with open(os.path.join(SYMBOLS, "webp", OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
