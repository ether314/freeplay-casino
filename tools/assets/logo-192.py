#!/usr/bin/env python3
"""The Gem Rush logo's copies for 1x phones under 600 px: logo-gem-rush-192.webp and logo-gem-rush-boost-192.webp (art lane, queue 407 item 2).

The logo draws 146 by 36 device px on a 1x phone under 600 px (the 390 by 844 and 360 by 640 phones). Its 1x copy before was 288 px
(23 KB normal, 18 KB boost), which is 1.98 times that box, and picture-sizes flags it at 390 px 1x. A 192 px copy is 1.32 times the box.

The copies are written from the logo's masters (logo-gem-rush.png and logo-gem-rush-boost.png, 1024 by 256) at 192 by 48 px, premultiplied
Lanczos, then WebP lossless (method 6). The lossy encodes do not keep the lettering's edges at this size: q95 reads 37.0 dB (normal) and
38.2 dB (boost) at the phone box, under the bar; lossless reads 44.1 and 45.1 dB, for 12.4 KB and 9.2 KB.

Each file is measured at the phone box (146 by 36) against its master cut to the same box, in the probe's method (premultiplied Lanczos,
composited over (30, 20, 40)). Both are written only when both read 41 dB or more and each weighs no more than 14 KB. The 2x and 3x copies (512 and 896),
the desktop 1x copy (288) and the 896 copies are not touched here.

Usage: python3 tools/assets/logo-192.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
SIZE = (192, 48)  # the masters are 1024 by 256 (4 to 1); 192 by 48 keeps that ratio
BOX = (146, 36)  # the 1x phone box under 600 px
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_BYTES = 14 * 1024
JOBS = [
    ("logo-gem-rush.png", "logo-gem-rush-192.webp"),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-192.webp"),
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
    for src, out in JOBS:
        master = Image.open(os.path.join(MACHINE, src)).convert("RGBA")
        buf = io.BytesIO()
        resample(master, SIZE).save(buf, "WEBP", lossless=True, method=6)
        data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        value = psnr(over_ground(resample(master, BOX)), over_ground(resample(copy, BOX)))
        results.append((out, data, value))
        print(f"{out}: {len(data)} bytes, {value:.2f} dB at {BOX[0]} by {BOX[1]} device px")
    if any(v < BAR or len(d) > MAX_BYTES for _, d, v in results):
        print(f"not written: a copy is under {BAR} dB or over {MAX_BYTES} bytes")
        return 1
    for out, data, _ in results:
        with open(os.path.join(MACHINE, out), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
