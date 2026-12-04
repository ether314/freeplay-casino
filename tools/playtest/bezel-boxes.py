#!/usr/bin/env python3
"""The Gem Rush reel window's bezel at the sizes its border image draws (art lane, queue 428 item 5).

css/scene.css draws the bezel as a border image (`.machine-gem-rush .frame::after`: `border: 9px`, `border-image: ... 35 / 9px`), so the
480 px copy is cut into 35 px slices and each slice draws at 9 CSS px times the density. The whole copy therefore draws at 480 times 9
over 35 device px per side: 123 at 1x, 185 at 1.5x, 247 at 2x, 370 at 3x and 494 at 4x. picture-sizes.cjs measures background pictures and does not
read border images, so it does not see this picture; this script measures it instead. The method is the probe's: the master
(window-bezel.png, 480 px) and the copy are both resampled to the drawn size with premultiplied Lanczos, composited over (30, 20, 40), and
compared with PSNR.

Usage: python3 tools/playtest/bezel-boxes.py     (from the repo root; needs Pillow with WebP support and numpy)
"""
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40, 255)
SLICE = 35  # the border image's slice, in copy px
BORDER = 9  # the border's width, CSS px
TARGET = 41.0


def prem(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    master = Image.open(os.path.join(MACHINE, "window-bezel.png")).convert("RGBA")
    copy = Image.open(os.path.join(MACHINE, "window-bezel.webp")).convert("RGBA")
    worst = 0.0
    for dpr in (1, 1.5, 2, 2.5, 3, 3.5, 4):
        s = BORDER * dpr / SLICE  # device px per copy px
        w, h = max(1, round(copy.width * s)), max(1, round(copy.height * s))
        value = psnr(over_ground(prem(master, (w, h))), over_ground(prem(copy, (w, h))))
        ratio = copy.width / w
        worst = max(worst, ratio)
        flag = "" if value >= TARGET else "  UNDER THE 41 dB TARGET"
        print(f"{dpr:>4}x  drawn {w}x{h} device px ({ratio:.2f} times, copy {copy.width} px): {value:6.2f} dB{flag}")
    print(f"largest copy-to-drawn ratio: {worst:.2f} times (the border image is not read by picture-sizes.cjs)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
