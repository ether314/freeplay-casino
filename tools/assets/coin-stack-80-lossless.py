#!/usr/bin/env python3
"""The 80 px copy of the Gem Rush bet stack, lossless (art lane, queue 428 item 3).

coin-stack-80.webp is the 2x copy of the base bet stack (css/scene.css, `.machine-gem-rush .hud-cell.bet::before`: the five-coin stack
the cell shows above a bet of 1000). The cell is 30 CSS px, so the copy draws at 60 device px on a 2x desktop wider than 900 px, where
it read 39.00 dB against the master at quality 95. This script writes the copy lossless instead: the same resample as machine-webp.py
(premultiplied Lanczos from the 256 px master), saved lossless at method 6. It is written only if it reads at least 41 dB at the 60 px
box, both composited over (30, 20, 40) as the probe composites them. machine-webp.py keeps the copy lossless (LOSSLESS_VARIANTS), so a
full run does not write the quality 95 copy back.

Usage: python3 tools/assets/coin-stack-80-lossless.py     (from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = os.path.join(MACHINE, "coin-stack.png")
OUT = os.path.join(MACHINE, "coin-stack-80.webp")
GROUND = (30, 20, 40, 255)
TARGET = 41.0
BOX = 60  # device px: the 30 CSS px cell at 2x, on a desktop wider than 900 px
FOR_RECORD = 45  # device px at 1.5x, where the 80 px copy is over 1.5 times (queue 428 item 7)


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
    size = master.width  # the master is square; the copy is 80 px wide
    print(f"current {os.path.basename(OUT)}: {Image.open(OUT).width} px, {os.path.getsize(OUT)} bytes, "
          f"{at_box(master, Image.open(OUT).convert('RGBA'), BOX):.2f} dB at {BOX} px")
    small = prem(master, (80, 80))
    buf = io.BytesIO()
    small.save(buf, "WEBP", lossless=True, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    value = at_box(master, copy, BOX)
    print(f"lossless {copy.width} px, {len(data)} bytes: {value:.2f} dB at {BOX} px, {at_box(master, copy, FOR_RECORD):.2f} dB at {FOR_RECORD} px "
          f"(master {size} px)")
    if value < TARGET:
        print(f"under {TARGET} dB at {BOX} px: not written")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print(f"written: {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
