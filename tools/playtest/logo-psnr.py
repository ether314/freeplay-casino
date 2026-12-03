#!/usr/bin/env python3
"""PSNR of the Gem Rush plaque copies at the device boxes the page draws them in (art lane, queue 325 item 2).

Usage (from the repo root): python3 tools/playtest/logo-psnr.py
Each row is one copy and one box the page draws it in: the plaque is 146 CSS px on a phone (146, 291 and 437 device px at 1x,
2x and 3x), and 160 to 246 on a desktop (1x) and 320 to 493 (2x). The 896 copy serves 2.5x and wider screens (739 device px).
The method is the one in tools/playtest/win-psnr.py: RGBa Lanczos resize to the drawn size, composited over (30, 20, 40),
compared as RGB. Prints one line per row and exits 1 if any row is under 39 dB (the bar).
Which copy each density draws is in css/scene.css (`.machine-gem-rush .logo`, `.stage.machine-gem-rush.boost .logo`).
"""
import math
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
MACHINE = os.path.join(ROOT, 'assets', 'machine')
BG = (30, 20, 40, 255)
BAR = 39.0
# copy width -> the drawn device widths it serves (height is a quarter of the width: the master is 1024 by 256)
PLAN = {288: [146, 160, 246], 512: [291, 320, 464, 493, 437], 896: [437, 739]}
PLATES = [('logo-gem-rush', 'logo-gem-rush.png'), ('logo-gem-rush-boost', 'logo-gem-rush-boost.png')]


def load(path, w, h):
    im = Image.open(path).convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    return np.asarray(Image.alpha_composite(Image.new('RGBA', (w, h), BG), im).convert('RGB')).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    failed = False
    for base, master in PLATES:
        for cw, widths in PLAN.items():
            for dw in widths:
                dh = round(dw / 4)
                value = psnr(load(os.path.join(MACHINE, f'{base}-{cw}.webp'), dw, dh), load(os.path.join(MACHINE, master), dw, dh))
                flag = '' if value >= BAR else '  UNDER THE BAR'
                failed = failed or value < BAR
                print(f'{base}: copy {cw} at {dw} by {dh} device px: {value:.1f} dB{flag}')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
