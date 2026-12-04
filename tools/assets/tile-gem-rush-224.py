#!/usr/bin/env python3
"""The Gem Rush lobby tile's 1.25x copy, assets/machine/tile-gem-rush-224.webp (art lane, queue 413 item 1).

The tile is an `<img>` with density descriptors (js/lobby.js, `gemRushTile`): 1x takes tile-gem-rush-192, 1.5 device pixels takes the
288 copy and 2x the 384. On a phone held sideways at 1.25 the tile draws 172 device px, so the 288 is 1.67 times its box
(picture-sizes.cjs lobby, flagged; the 288 reads 51.9 dB at 172 px). The 192 copy is a 1.12 times box there and reads 41.1 dB at 172 px,
but on an upright 1.25 phone the tile draws 193 px and the 192 reads 39.9 dB, under the target (queue 411 item 3).

A 224 copy is 1.30 times the sideways box and 1.16 times the upright one. Lossy WebP reads badly on this tile (transparent edges and a
glow; see tile-gem-rush-288.py), so the copy is lossless. Written only when it reads 41 dB or more at each measured box and weighs no
more than the 288 copy it would sit beside.

Usage: python3 tools/assets/tile-gem-rush-224.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "tile-gem-rush.png"
REF = "tile-gem-rush-288.webp"
OUT = "tile-gem-rush-224.webp"
SIZE = (224, 224)
BOXES = (172, 193)  # the sideways 1.25 tile (172 device px) and the upright 1.25 tile (193)
GROUND = (30, 20, 40, 255)
BAR = 41.0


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
    ok = len(data) <= ref_bytes
    readings = []
    for box in BOXES:
        value = psnr(over_ground(resample(master, (box, box))), over_ground(resample(copy, (box, box))))
        readings.append(f"{value:.1f} dB at {box}")
        ok = ok and value >= BAR
    print(f"{OUT}: {len(data)} bytes, lossless (the {REF} is {ref_bytes}); " + "; ".join(readings) + (" ok" if ok else " NOT OK"))
    if not ok:
        print("not written: under 41 dB at a measured box, or over the 288 copy's bytes")
        return 1
    with open(os.path.join(MACHINE, OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
