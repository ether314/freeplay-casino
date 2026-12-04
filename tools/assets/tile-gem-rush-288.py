#!/usr/bin/env python3
"""The Gem Rush lobby tile's 1.5x copy, assets/machine/tile-gem-rush-288.webp (art lane, queue 410 item 1).

The tile is an `<img>` with density descriptors (js/lobby.js, `gemRushTile`): 1x takes tile-gem-rush-192, and 1.5 device pixels takes
the 2x candidate, tile-gem-rush-384. On the 844 by 390 phone at 1.5 the tile draws 207 device px, so the 384 is 1.86 times its box
(picture-sizes.cjs lobby, `tile-gem-rush-384` flagged). The 384 reads 51.8 dB at 207 px.

A 288 copy is 1.39 times that box. Lossy WebP reads badly here (35.7 dB at 207 px at quality 95, 35.9 at quality 98; the tile has
transparent edges and a glow, and lossy encoding of the colour under them costs the composite). The lossless copy reads 49.9 dB at
207 px and 45.6 at 240 px, and weighs 55.8 KB against the 384's 99.4 KB. So it trades 1.9 dB at 207 px for 43 KB less, and it is the
1.5 density candidate, not a replacement for the 2x and 3x copies.

Written only when the copy reads 41 dB or more at each measured box and weighs no more than 1.25 times the 384 copy.

Superseded for the 1.5x density by tile-gem-rush-240.py (art queue 427 item 2): js/lobby.js no longer ships this copy. It is kept
because tile-gem-rush-224.py reads its size as the byte reference.

Usage: python3 tools/assets/tile-gem-rush-288.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "tile-gem-rush.png"
REF = "tile-gem-rush-384.webp"
OUT = "tile-gem-rush-288.webp"
SIZE = (288, 288)
BOXES = (207, 240)  # the 844 by 390 phone at 1.5 (207 device px), and a wider 1.5 tile (240)
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_RATIO = 1.25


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
    ref_bytes = os.path.getsize(os.path.join(MACHINE, REF))
    buf = io.BytesIO()
    resample(master, SIZE).save(buf, "WEBP", lossless=True, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    ok = len(data) <= MAX_RATIO * ref_bytes
    readings = []
    for box in BOXES:
        value = psnr(over_ground(resample(master, (box, box))), over_ground(resample(copy, (box, box))))
        readings.append(f"{value:.1f} dB at {box}")
        ok = ok and value >= BAR
    print(f"{OUT}: {len(data)} bytes, lossless (the {REF} is {ref_bytes}); " + "; ".join(readings) + (" ok" if ok else " NOT OK"))
    if not ok:
        print("not written: under 41 dB at a measured box, or over 1.25 times the 384 copy")
        return 1
    with open(os.path.join(MACHINE, OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
