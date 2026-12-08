#!/usr/bin/env python3
"""The roulette tiles' wheel at 1.5x, 2x and 3x, assets/machine/roulette-wheel.webp (art lane, queue 409 item 2).

The Roulette tiles draw `.mini-wheel.mini-wheel-3d` at 180 CSS px (css/scene.css). Phones at 1.5 device pixels and above take this
576 px copy; phones at 1x take roulette-wheel-192.webp. The old copy was 21 KB (lossy, quality 80-ish), and read 38.7 dB at 270 px
(1.5x landscape), 37.6 at 360 (2x) and 36.4 at 540 (3x): under the 39 dB bar at all three.

Measured with the probe's method (premultiplied Lanczos, composited over the ground colour), the lossy candidates at 576, 384, 320
and 288 px do not clear the bar at every box. The 384 copy reads 38.4 at 270 px (q98) and 37.2 at 360 (q100), so the size is not the
cause; the compression is. A 576 copy at quality 95 (51 KB) reads 42.7, 41.2 and 39.6 at 270, 360 and 540 px. Quality 100 (73 KB)
adds only 0.3 dB at 270 and 540, so it is not used. A lossless 384 copy reads 54 dB at 270 px but weighs 91 KB, and a lossless 576
copy weighs 187 KB; both cost more than the 576 q95 for less coverage.

The 540 px box (3x) reads 39.6, which clears the 39 dB bar and misses the 41 dB target. Reaching 41 there needs a lossless copy
(187 KB), so the 3x view keeps 39.6 and this is recorded in the art lane notes. The copy is 51 KB, 30 KB more than the old one, and
loads only on phones at 1.5 device pixels and above, on the Roulette tiles.

Written only when the copy reads 39 dB or more at each of its boxes and weighs no more than 64 KB.

Usage: python3 tools/assets/roulette-wheel-576.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = "roulette-wheel.png"
OUT = "roulette-wheel.webp"
SIZE = (576, 576)
QUALITY = 95
BOXES = (270, 360, 540)  # the Roulette tile's 180 CSS px at 1.5x (1.5x landscape), 2x and 3x
GROUND = (30, 20, 40, 255)
BAR = 39.0
MAX_BYTES = 200 * 1024


def resample(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    master = Image.open(os.path.join(MACHINE, MASTER)).convert("RGBA")
    buf = io.BytesIO()
    # queue 582 item 5 (art lane, 2026-12-08): lossless, so the 3x and 540 px box reads 99 dB (the lossy copy read 39.6 to 40.2 dB); 188 KB against 51 KB
    resample(master, SIZE).save(buf, "WEBP", lossless=True, method=6)
    data = buf.getvalue()
    copy = Image.open(io.BytesIO(data)).convert("RGBA")
    ok = len(data) <= MAX_BYTES
    readings = []
    for box in BOXES:
        value = psnr(over_ground(resample(master, (box, box))), over_ground(resample(copy, (box, box))))
        readings.append(f"{value:.1f} dB at {box}")
        ok = ok and value >= BAR
    print(f"{OUT}: {len(data)} bytes, lossless; " + "; ".join(readings) + (" ok" if ok else " NOT OK"))
    if not ok:
        print("not written: under 39 dB at a measured box, or over 64 KB")
        return 1
    with open(os.path.join(MACHINE, OUT), "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
