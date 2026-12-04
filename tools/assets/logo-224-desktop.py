#!/usr/bin/env python3
"""The Gem Rush logo's 1x copies for the short desktop windows: logo-gem-rush-224.webp and logo-gem-rush-boost-224.webp (art lane, queue 420 item 1).

On a 1x screen the logo's box follows the window's shorter side (measured in Chromium, `.machine-gem-rush .logo` on the slots route):
160.2 by 40 CSS px at 1280 by 720, 172.5 by 43.1 at 1280 by 800 and 1366 by 768, 197.1 at 1440 by 900 and 246.4 at 1920 by 1080.
The 288 copy it took before drew 1.80 times its box at 160 px and 1.67 times at 172.5, and picture-sizes flags both. The 192 copy
reads 42.4 and 42.9 dB at 160 px but only 39.9 and 40.9 dB at 172.5 px (under the 41 dB target).

The copies are written from the logo's masters (logo-gem-rush.png and logo-gem-rush-boost.png, 1024 by 256) at 224 by 56 px, premultiplied
Lanczos, then WebP lossless (method 6). Each is measured at the two flagged boxes (160 by 40 and 173 by 43) against its master cut to the same
box, in the probe's method (composited over (30, 20, 40)). The copies read 45.2 to 47.5 dB, and they are 11.9 KB (boost) and 15.9 KB (normal),
against the 288's 17.6 and 23.2 KB. Both are written only when both read 41 dB or more and each weighs no more than 17 KB.

The 288 copy stays on the 1920 by 1080 and 1440 by 900 windows (its box is 1.17 and 1.46 times the 288), and the 192 copies stay on the phones.

Usage: python3 tools/assets/logo-224-desktop.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
SIZE = (224, 56)  # the masters are 1024 by 256 (4 to 1); 224 by 56 keeps that ratio
BOXES = [(160, 40), (173, 43)]  # the two flagged 1x desktop boxes (1280 by 720; 1280 by 800 and 1366 by 768)
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_BYTES = 17 * 1024
JOBS = [
    ("logo-gem-rush.png", "logo-gem-rush-224.webp"),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-224.webp"),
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
        values = [psnr(over_ground(resample(master, box)), over_ground(resample(copy, box))) for box in BOXES]
        results.append((out, data, values))
        row = ", ".join(f"{box[0]} by {box[1]} device px {v:.2f} dB" for box, v in zip(BOXES, values))
        print(f"{out}: {len(data)} bytes, {row}")
    if any(min(vs) < BAR or len(d) > MAX_BYTES for _, d, vs in results):
        print(f"not written: a copy is under {BAR} dB or over {MAX_BYTES} bytes")
        return 1
    for out, data, _ in results:
        with open(os.path.join(MACHINE, out), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
