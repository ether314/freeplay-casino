#!/usr/bin/env python3
"""The Gem Rush lobby tile's 1.5x copy, assets/machine/tile-gem-rush-231.webp (art lane, queue 427 item 2; renamed to 231 in queue 696 item 3). Re-running it writes a new encode: measure the result with machine-draws before adopting it.

The tile is an `<img>` with density descriptors (js/lobby.js, `gemRushTile`): 1x takes tile-gem-rush-192, 1.25 device pixels takes
tile-gem-rush-224, 1.5 takes the copy this script writes, and 2x the 384. The 1.5 candidate was the 288 copy. On a phone held sideways at
1.34 the tile draws 185 device px, so the 288 is 1.56 times its box (picture-sizes.cjs lobby, flagged). A density can only pick one copy,
and a `<picture>` would break the `.art-machine:has(> img[src*="tile-gem-rush"])` selectors in css/scene.css, which need the img to be a
direct child, so the fix is the copy the 1.5 density takes.

The 224 reads 39.3 dB at 231 px (the upright phone at 1.5x), so it cannot take the 1.5 candidate. This 240 copy reads 47.3 dB at 185 px
(1.30 times), 44.1 at 207 (1.16 times) and 41.8 at 231 (1.04 times), and it is lossless (lossy WebP reads badly on this tile: see
tile-gem-rush-288.py). It weighs 40 KB against the 288's 55.8 KB. A 256 reads 43.4 dB at 231 px and weighs 46 KB, so the smaller 240 is
the one taken.

Written only when the copy reads 41 dB or more at each measured box, and draws at 1.5 times or less at each of them.

Usage: python3 tools/assets/tile-gem-rush-240.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = os.path.join(MACHINE, "tile-gem-rush.png")
OUT = os.path.join(MACHINE, "tile-gem-rush-231.webp")  # queue 696 item 3: the 1.5x copy is 231 px (queue 695); the 240 file was removed
SIZE = (231, 231)
BOXES = (231,)  # the 1.5x lobby box (154 CSS px times 1.5); the 1.4x and 1.45x copies are tile-gem-rush-216 and tile-gem-rush-224-145 (queue 695)
GROUND = (30, 20, 40, 255)
BAR = 42.0  # the adoption floor (queue 683 rule)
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
    master = Image.open(MASTER).convert("RGBA")
    buf = io.BytesIO()
    resample(master, SIZE).save(buf, "WEBP", lossless=True, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")

    worst = 99.0
    failed = False
    for box in BOXES:
        value = psnr(over_ground(resample(master, (box, box))), over_ground(resample(copy, (box, box))))
        ratio = copy.width / box
        worst = min(worst, value)
        failed = failed or ratio > MAX_RATIO
        print(f"{os.path.basename(OUT)}: {len(data)} bytes, {value:.2f} dB at {box} by {box} device px, {ratio:.2f} times")
    if worst < BAR or failed:
        print(f"not written: under {BAR} dB, or over {MAX_RATIO} times, at one of the boxes")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print("written", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
