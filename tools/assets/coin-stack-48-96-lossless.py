#!/usr/bin/env python3
"""The bet stack's 96 px copy for the 2.5 to 3.49 density band on desktops wider than 900 px (art lane, queue 428 item 7).

The Gem Rush bet cell is 30 CSS px square (`.machine-gem-rush .hud-cell.bet::before`, css/scene.css). Above 900 px wide, the five-coin
stack drew too large on the densities between its copies: the 128 copy drew at 1.71 times on a 2.5x screen (75 device px) and read 40.3 dB
at 3x (90 px, 1.42 times). This script writes a lossless 96 px copy, which draws at 1.28 times or less at the band's lower edge (75 px,
49.7 dB) and reads 47.7 dB at 3x (90 px, 1.07 times) and 43.3 dB at the band's top (105 px, 3.49x).

The 1.5 to 1.99 band takes the existing coin-stack-64.webp (50.7 dB at 45 px, 1.42 times; 45.7 dB at 60 px), so no copy is written for it.
The 2x copy (80) keeps its rule, and 3.5x and up keep the 128.

The copy is the same resample as machine-webp.py (premultiplied Lanczos from the 256 px master, coin-stack.png), saved lossless at method 6.
It is written only if it reads at least 41 dB at both ends of the band, both resampled to the box and composited over (30, 20, 40), as the
probe composites them. machine-webp.py lists it in LOSSLESS_VARIANTS, so a full run keeps it.

Usage: python3 tools/assets/coin-stack-48-96-lossless.py     (from the repo root; needs Pillow with WebP support and numpy)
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
CELL = 30  # CSS px, the bet cell's ::before
# (copy width, density band), each band drawn at its two ends
BANDS = [(96, (2.5, 3.49))]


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
    for width, (lo, hi) in BANDS:
        boxes = [round(CELL * lo), round(CELL * hi)]
        buf = io.BytesIO()
        prem(master, (width, width)).save(buf, "WEBP", lossless=True, method=6)
        data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        values = [at_box(master, copy, b) for b in boxes]
        print(f"coin-stack-{width}: {len(data)} bytes; " + "; ".join(
            f"{b} px ({width / b:.2f} times): {v:.2f} dB" for b, v in zip(boxes, values)))
        out = os.path.join(MACHINE, f"coin-stack-{width}.webp")
        if min(values) < TARGET:
            print(f"  under {TARGET} dB at a band end: not written")
            status = 1
            continue
        with open(out, "wb") as fh:
            fh.write(data)
        print(f"  written: {out}")
    return status


if __name__ == "__main__":
    sys.exit(main())
