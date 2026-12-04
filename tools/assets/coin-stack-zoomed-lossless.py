#!/usr/bin/env python3
"""The bet coin's lossless copies for the short windows, where the stage zooms (art lane, queue 428 item 8).

The Gem Rush bet cell is 30 CSS px square (`.machine-gem-rush .hud-cell.bet::before`, css/scene.css). On windows up to 900 px high the stage
zooms, to 0.65 at 720 px high and 0.80 at 900 px (1.0 from 901 px; tools/playtest/bet-cell-box.cjs measures it). So on a short desktop the
coin draws at 30 times the zoom times the density: 19.5 to 24 device px at 1x, and up to 84 at 3.49x. The copies written for a 1.0 zoom
(40, 64, 80, 96 and the wide-window 96) draw at up to 2.2 times on those windows. This script writes the four copies the zoomed bands are
missing, lossless, from the 256 px master (coin-stack.png). The shipped 40, 64, 80 and 96 copies already serve the other bands, with the
rules in css/scene.css (max-height 900 px):

- 24 for 1x (boxes 20 to 24);
- 48 for 1.7 to 1.99 (boxes 33 to 48);
- 56 for 2.0 to 2.24 (boxes 39 to 54);
- 72 for 2.5 to 2.99 (boxes 49 to 72).

Each copy is written only if its ratio on the smallest box is 1.5 or less and it reads at least 41 dB at every box in its band, both
resampled to the box and composited over (30, 20, 40), as the probe composites them. machine-webp.py lists the four names in VARIANTS and
LOSSLESS_VARIANTS, so a full run keeps them.

Usage: python3 tools/assets/coin-stack-zoomed-lossless.py     (from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = os.path.join(MACHINE, "coin-stack.png")
GROUND = (30, 20, 40, 255)
TARGET = 41.0
RATIO = 1.5
# (copy width, the device-px boxes its band draws at)
BANDS = [(24, [20, 24]), (48, [33, 39, 41, 48]), (56, [39, 44, 48, 54]), (72, [49, 58, 60, 72])]


def prem(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def at_box(master, copy, box):
    return psnr(over_ground(prem(master, (box, box))), over_ground(prem(copy, (box, box))))


def main():
    master = Image.open(MASTER).convert("RGBA")
    status = 0
    for width, boxes in BANDS:
        buf = io.BytesIO()
        prem(master, (width, width)).save(buf, "WEBP", lossless=True, method=6)
        data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        values = [at_box(master, copy, b) for b in boxes]
        ratio = width / min(boxes)
        print(f"coin-stack-{width}: {len(data)} bytes, ratio {ratio:.2f} at {min(boxes)} px; " + ", ".join(
            f"{b} px {v:.2f} dB" for b, v in zip(boxes, values)))
        out = os.path.join(MACHINE, f"coin-stack-{width}.webp")
        if ratio > RATIO or min(values) < TARGET:
            print(f"  not written: the ratio or the {TARGET} dB target fails in its band")
            status = 1
            continue
        with open(out, "wb") as fh:
            fh.write(data)
        print(f"  written: {out}")
    return status


if __name__ == "__main__":
    sys.exit(main())
