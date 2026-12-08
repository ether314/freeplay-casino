#!/usr/bin/env python3
# queue 586 item 2 (art lane, 2026-12-08): assets/machine/crest-gem-320.webp is now the 384 px master re-encoded at quality 98 (42.9 dB at the 338 px box on 390 by 844 at 4x; this script's 320 copy read 40.1). Do not re-run this script without re-measuring that copy. Queue 588 item 2 (2026-12-08) did the same to assets/machine/crest-gem-288.webp: now the 384 master at quality 98 (43.3 dB at the 309 px box on 360 by 800 at 4x; the 288 copy read 39.4).
"""The lobby crest's 2x and 3x base copies for wide tiles: crest-gem-288.webp (2x) and crest-gem-320.webp (3x), and their Boost twins
(art lane, queue 407 item 14).

The lobby tile's crest is `.art-machine:has(> img[src*="tile-gem-rush"])::before` in css/scene.css, 24% of the tile's width. Its 2x base
was crest-gem-224.webp (8.3 KB) and its 3x base crest-gem-256.webp (9.7 KB). On a 540 by 960 phone at 2x (a 241 px crest box) the 224 read
38.3 dB, under the 39 dB bar; on a 480 by 800 phone at 2x (212 px) it read 39.5; on a 390 by 844 phone at 3x (253 px) the 256 read 39.8.
The Boost copy at 2x (768 by 1024, 166 px) read 40.6.

The 288 copy is drawn at 169 px on a 390 px phone at 2x (1.7 times, the picture-sizes flag), so the 2x crest uses two copies: the 240
copy (q95, 9 KB) for a tile 334 to 400 px wide, where the box is 160 to 192 px, and the 288 copy for wider tiles (css/scene.css).

Measured with the probe's method (premultiplied Lanczos, composited over the ground colour):
- 240 at 169 and 192 px (q95): 42.3 and 41.4 dB, and 240 at 241 px reads 38.8, so it is not used above 192 px.
- 288 at 241 px: lossless 21.3 KB reads 51.6 dB; q95 11.3 KB reads 41.5 (the Boost 288 q95 reads 41.8). The q95 is the choice (+3 KB).
- 320 at 253 px: lossless 24.9 KB reads 53.8 dB; q95 13.1 KB reads 42.3, and at 300 px it reads 41.1 (the Boost 320 q95 reads 42.5 and 41.3).
  The q95 is the choice (+3.4 KB).

The big-win card's crests (crest-gem-256.webp and crest-gem-boost-256.webp, css/scene.css) are not changed: they are other pictures.

Written only when each copy reads 41 dB or more at each of its measured boxes and weighs no more than 16 KB.

Usage: python3 tools/assets/crest-gem-288-320.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
# (master, out name, size, the boxes to measure at, the device px the copy is for)
JOBS = [
    ("crest-gem.png", "crest-gem-240.webp", 240, (169, 192)),
    ("crest-gem-boost.png", "crest-gem-boost-240.webp", 240, (169, 192)),
    ("crest-gem.png", "crest-gem-288.webp", 288, (241,)),
    ("crest-gem-boost.png", "crest-gem-boost-288.webp", 288, (241,)),
    ("crest-gem.png", "crest-gem-320.webp", 320, (253, 300)),
    ("crest-gem-boost.png", "crest-gem-boost-320.webp", 320, (253, 300)),
]
QUALITY = 95
GROUND = (30, 20, 40, 255)
BAR = 41.0
MAX_BYTES = 16 * 1024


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
    for master_name, out, size, boxes in JOBS:
        master = Image.open(os.path.join(MACHINE, master_name)).convert("RGBA")
        buf = io.BytesIO()
        resample(master, (size, size)).save(buf, "WEBP", quality=QUALITY, method=6)
        data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        ok = len(data) <= MAX_BYTES
        readings = []
        for box in boxes:
            value = psnr(over_ground(resample(master, (box, box))), over_ground(resample(copy, (box, box))))
            readings.append(f"{value:.2f} dB at {box} by {box}")
            ok = ok and value >= BAR
        results.append((out, data))
        print(f"{out}: {len(data)} bytes, q{QUALITY}; " + "; ".join(readings) + (" ok" if ok else " NOT OK"))
        if not ok:
            print("not written: under 41 dB at a measured box, or over 16 KB")
            return 1
    for out, data in results:
        with open(os.path.join(MACHINE, out), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
