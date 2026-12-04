#!/usr/bin/env python3
"""The Gem Rush logo's 2x copies for the short windows: logo-gem-rush-384.webp and logo-gem-rush-boost-384.webp (art lane, queue 420 item 7).

On a 2x screen 501 to 740 px high the logo's box is 160.2 by 40 CSS px at 1280 by 720, which is 320 by 80 device px. The 512 copy it took
drew 1.60 times that box and reads 51.6 dB (normal) and 52.0 (boost). picture-sizes flags it. The 1280 by 800 and 1366 by 768 windows
(345 device px, the 512 at 1.48 times) are not in this band and keep the 512.

The copies are written from the logo's masters (logo-gem-rush.png and logo-gem-rush-boost.png, 1024 by 256) at 384 by 96 px, premultiplied
Lanczos, then WebP lossless (method 6). Each is measured at the 320 by 80 box against its master cut to the same box, in the probe's method
(composited over (30, 20, 40)). The copies read 46.8 dB (normal) and 47.1 (boost) at 1.20 times, and weigh 27.9 and 27.7 KB against the 512's
43.6 and 37.1 KB. Both are written only when both read 41 dB or more, draw at 1.5 times or less, and weigh less than the 512 they replace.

Usage: python3 tools/assets/logo-384-short-2x.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
SIZE = (384, 96)  # the masters are 1024 by 256 (4 to 1); 384 by 96 keeps that ratio
BOX = (320, 80)  # the 2x logo box on a 1280 by 720 window (160.2 by 40 CSS px)
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_RATIO = 1.5
JOBS = [
    ("logo-gem-rush.png", "logo-gem-rush-512.webp", "logo-gem-rush-384.webp"),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-512.webp", "logo-gem-rush-boost-384.webp"),
]


def resample(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    results = []
    failed = False
    for src, replaces, out in JOBS:
        master = Image.open(os.path.join(MACHINE, src)).convert("RGBA")
        buf = io.BytesIO()
        resample(master, SIZE).save(buf, "WEBP", lossless=True, method=6)
        data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        value = psnr(over_ground(resample(master, BOX)), over_ground(resample(copy, BOX)))
        ratio = copy.width / BOX[0]
        old = os.path.getsize(os.path.join(MACHINE, replaces))
        print(f"{out}: {len(data)} bytes (the {replaces} it replaces: {old}), {value:.2f} dB at 320 by 80 device px, {ratio:.2f} times")
        results.append((out, data))
        failed = failed or value < BAR or ratio > MAX_RATIO or len(data) >= old
    if failed:
        print("not written: a copy misses the bar, the ratio or the byte budget")
        return 1
    for out, data in results:
        with open(os.path.join(MACHINE, out), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
