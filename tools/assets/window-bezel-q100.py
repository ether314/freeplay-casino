#!/usr/bin/env python3
"""The Gem Rush window bezel's copy at WebP quality 100, from its PNG (art lane, queue 428 item 5).

The bezel is drawn as a border image (`.machine-gem-rush .frame::after`, css/scene.css): its 480 px copy draws at 123, 185, 247 and 370
device px at 1x, 1.5x, 2x and 3x. At quality 90 (tools/assets/bezel-recode.py, round seventy-eight) the copy read 38.8 dB at 3x, under
the 39 dB bar. At quality 95 it reads 40.9 dB at 3x, and at quality 100 41.0 dB (30.9 KB, against 16.0 KB at quality 90 and 70.4 KB
lossless, which reads 99 dB). This writes the quality 100 copy from the PNG master, with the settings machine-webp.py uses for it, and
writes only if every drawn size reads at least 41 dB (tools/playtest/bezel-boxes.py measures the same sizes and figures).

Usage: python3 tools/assets/window-bezel-q100.py     (from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40, 255)
QUALITY = 100
SLICE = 35  # the border image's slice, in copy px
BORDER = 9  # CSS px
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
    buf = io.BytesIO()
    master.save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    worst = 99.0
    for dpr in (1, 1.5, 2, 3):
        s = round(copy.width * BORDER * dpr / SLICE)
        value = psnr(over_ground(prem(master, (s, s))), over_ground(prem(copy, (s, s))))
        worst = min(worst, value)
        print(f"{dpr}x drawn {s} device px: {value:.2f} dB")
    if worst < TARGET:
        print(f"lowest {worst:.2f} dB is under {TARGET} dB: not written")
        return 1
    with open(os.path.join(MACHINE, "window-bezel.webp"), "wb") as fh:
        fh.write(data)
    print(f"written: window-bezel.webp at quality {QUALITY}, {len(data)} bytes; lowest {worst:.2f} dB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
