#!/usr/bin/env python3
"""The reel light bar's copy for phones under 600 px, lightbar-384.webp (art lane, queue 407 item 1).

The reel light bar is a 9 px strip. On a 1x phone under 600 px it draws 257 to 284 device px wide, so the 640 copy it drew before was
2.25 times its box (`tools/playtest/picture-sizes.cjs slots` at 390 px 1x flags it). A 384 px copy is 1.35 times the 284 px box, which
passes the check, and it reads well above the bar at both phone boxes.

The copy is written from the light bar's master (lightbar.png, 1024 by 48) at 384 by 18 px, premultiplied Lanczos, then WebP lossless
(method 6), the house recipe for a small picture. It reads 45.3 dB at 284 by 9 and 45.9 dB at 257 by 9 against the master cut to the
same box (the probe's method: both resampled to the box, composited over (30, 20, 40)). A lossy 384 at q95 reads 43.2 and 43.6 dB for
7.0 KB; the lossless copy is 5.1 KB and reads higher.

The file is written only when both boxes read 41 dB or more and the copy weighs no more than 12 KB. The 640 copy (11.2 KB) stays for
the 601 to 900 px band and up, where the light bar draws 537 to 693 px wide, and for the 2x and 3x candidates.

Usage: python3 tools/assets/lightbar-384.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
PNG = os.path.join(MACHINE, "lightbar.png")
OUT = os.path.join(MACHINE, "lightbar-384.webp")
SIZE = (384, 18)  # the master is 1024 by 48 (21.3 to 1); 384 by 18 keeps that ratio
GROUND = (30, 20, 40, 255)
BAR = 41.0
BOXES = [(284, 9), (257, 9)]  # the 1x phone boxes under 600 px (390 by 844 and 360 by 640, 1x)
MAX_BYTES = 12 * 1024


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
    buf = io.BytesIO()
    resample(master, SIZE).save(buf, "WEBP", lossless=True, method=6)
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
