#!/usr/bin/env python3
"""The Gem Rush portrait stage's 1x copy, stage-gem-portrait-600.webp (art lane, queue 406 item 1; 600 px from queue 1161, renamed by queue 1166).

The phone stage draws its picture at 1x in a box 461 to 497 device px wide (the 360 by 640 and 390 by 844 phones, cover-cropped; the
box is the full picture, 0.65 to 1 ratio of the 780 by 1200 PNG). The copy it drew before was 390 px wide, so the browser upscaled it
by up to 1.27 times and it read 39.3 to 39.8 dB against the PNG, under the 41 dB target the lane set for this picture.

The copy is written from the PNG master (stage-gem-portrait.png, which already has its caustic pools: tools/assets/stage-caustic-phone.py
runs once on it) at 600 by 923 px, premultiplied Lanczos, then WebP at quality 95 (method 6). 600 px is wider than the widest 1x box, so
every 1x box is a downscale. The 390 copy was the PNG resampled to 390 by 600 and encoded at quality 90 (reproduced byte for byte), so its
chain was right and only the size was wrong.

The copy is measured at both ends of the 1x boxes, resampled to the box in the same way the probe does (tools/playtest/machine-draws.cjs),
over the ground (30, 20, 40). The file is written only when both boxes read 41 dB or more and the copy weighs no more than 64 KB.
The 2x and 3x copies (stage-gem-portrait.webp, 780 px) are not touched here.

Usage: python3 tools/assets/stage-portrait-600.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
PNG = os.path.join(MACHINE, "stage-gem-portrait.png")
OUT = os.path.join(MACHINE, "stage-gem-portrait-600.webp")
SIZE = (600, 923)  # 600 by 1200 * 600 / 780, rounded (queue 1161: the 512 copy read 40.0 and 40.8 dB at 1.25x)
QUALITY = 95
GROUND = (30, 20, 40, 255)
BAR = 41.0
BOXES = [(461, 709), (497, 765)]  # the 1x phone boxes (360 by 640 and 390 by 844 at 1x, cover)
MAX_BYTES = 64 * 1024  # queue 1161: 63,414 bytes at 600 px, the decision recorded in docs/lanes/art.md


def resample(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    master = Image.open(PNG).convert("RGBA")
    base = resample(master, SIZE)
    buf = io.BytesIO()
    base.save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")

    worst = 99.0
    for w, h in BOXES:
        value = psnr(over_ground(resample(master, (w, h))), over_ground(resample(copy, (w, h))))
        worst = min(worst, value)
        print(f"{os.path.basename(OUT)}: {len(data)} bytes, {value:.2f} dB at {w} by {h} device px")
    if worst < BAR or len(data) > MAX_BYTES:
        print(f"not written: under {BAR} dB or over {MAX_BYTES} bytes")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print("written", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
