#!/usr/bin/env python3
"""The lobby's roulette tile at 1x, roulette-wheel-192.webp (art lane, queue 407 item 6).

The lobby's roulette tile is a fixed 180 CSS px box (`.mini-wheel.mini-wheel-3d` in css/scene.css), and its only copy, roulette-wheel.webp,
is 576 px (21 KB). On a 1x phone that is 180 device px, so the copy is 3.2 times the box, which picture-sizes flags at 390 px 1x.

This writes the 192 px copy from the wheel's master (roulette-wheel.png, 576 px), premultiplied Lanczos, then WebP lossless (method 6). At
the 180 px box it reads 44.2 dB against the master cut to the same box (the shipped 576 lossy copy reads 40.8). A lossy 192 reads about
34 dB, under the bar, so it was not used. It costs about 8 KB more than the 576 lossy copy and it is drawn only at 1x (css/scene.css, the
max-resolution 1.49dppx rule after the tile's rule). The 2x copy (roulette-wheel.webp, drawn at 360 device px) is not changed here: it is
the parked item in the art notes (queue 407, decision of 2026-12-04).

Written only when the copy reads 41 dB or more at 180 by 180 and weighs no more than 32 KB.

Usage: python3 tools/assets/roulette-wheel-192.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = os.path.join(MACHINE, "roulette-wheel.png")
OUT = os.path.join(MACHINE, "roulette-wheel-192.webp")
SIZE = (192, 192)
BOX = (180, 180)  # the lobby tile's 1x box (180 CSS px at 1x)
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_BYTES = 32 * 1024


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
    value = psnr(over_ground(resample(master, BOX)), over_ground(resample(copy, BOX)))
    print(f"{os.path.basename(OUT)}: {len(data)} bytes, {value:.2f} dB at {BOX[0]} by {BOX[1]} device px, {SIZE[0] / BOX[0]:.2f} times")
    if value < BAR or len(data) > MAX_BYTES:
        print(f"not written: under {BAR} dB or over {MAX_BYTES} bytes")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print("written", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
