#!/usr/bin/env python3
"""The base bet stack's pictures at their drawn boxes (art lane, queue 428 item 3; items 7 and 8 read it too).

The Gem Rush bet cell (`.machine-gem-rush .hud-cell.bet::before`, css/scene.css) is 30 CSS px square. It shows the five-coin stack
(coin-stack-40, -64, -80, -128) above a bet of 1000, and the three-coin and one-coin stacks (coin-stack-3-*, coin-stack-1-*) on the
middle and low bets. The probe's default state is a bet of 500 to 1000, so `picture-sizes.cjs slots` never draws the five-coin stack
on its default view. This script measures each base copy at the box it fills, the way the probe does: the master (coin-stack.png, a
256 px square) and the copy are both resampled to the drawn box with premultiplied Lanczos, composited over (30, 20, 40), and compared
with PSNR. It prints the drawn size, the ratio of copy width to drawn width, and the dB figure. The boxes are device px: 30 CSS px at the
density named, on a desktop wider than 900 px (the 900 px rule in css/scene.css swaps some copies for narrower windows). The three-coin
and one-coin stacks (coin-stack-3-*, coin-stack-1-*) are rendered separately (tools/assets/gemrush-stack.py), with no master here, so
they are not measured by this script.

Usage: python3 tools/playtest/bet-stack-boxes.py     (from the repo root; needs Pillow with WebP support and numpy)
"""
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40, 255)
CELL = 30  # CSS px, the bet cell's ::before

# (copy, device px box, what draws it)
CASES = [
    ("coin-stack-40", CELL * 1, "1x, wider than 900 px: the five-coin stack's 1x copy"),
    ("coin-stack-64", CELL * 2, "2x, 900 px and narrower: the five-coin stack's 2x copy there"),
    ("coin-stack-64", CELL * 1.5, "1.5x, wider than 900 px: the 64 copy for the 1.5 to 1.99 band, its lower edge"),
    ("coin-stack-64", CELL * 1.99, "1.99x, wider than 900 px: the 64 copy for the same band, its upper edge"),
    ("coin-stack-80", CELL * 2, "2x, wider than 900 px: the five-coin stack's 2x copy"),
    ("coin-stack-96", CELL * 2.5, "2.5x, wider than 900 px: the 96 copy for the 2.5 to 3.49 band, its lower edge"),
    ("coin-stack-96", CELL * 3, "3x, wider than 900 px: the 96 copy, the band's middle (was the 128 at 40.3 dB)"),
    ("coin-stack-96", CELL * 3.49, "3.49x, wider than 900 px: the 96 copy, the band's upper edge"),
    ("coin-stack-128", CELL * 3.5, "3.5x, wider than 900 px: the base's largest candidate, 128 (not changed)"),
]


def prem(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    master = Image.open(os.path.join(MACHINE, "coin-stack.png")).convert("RGBA")
    w, h = master.size
    worst = 0.0
    for name, box, label in CASES:
        copy = Image.open(os.path.join(MACHINE, name + ".webp")).convert("RGBA")
        s = min(box / w, box / h)  # the picture is contained in the square box, aspect kept
        dw, dh = max(1, round(w * s)), max(1, round(h * s))
        value = psnr(over_ground(prem(master, (dw, dh))), over_ground(prem(copy, (dw, dh))))
        ratio = copy.width / dw
        worst = max(worst, ratio)
        print(f"{name:15s} drawn {dw}x{dh} device px ({ratio:.2f} times, copy {copy.width} px) {value:6.2f} dB  {label}")
    print(f"largest copy-to-drawn ratio over these cases: {worst:.2f} times")
    return 0


if __name__ == "__main__":
    sys.exit(main())
