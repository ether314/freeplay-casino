#!/usr/bin/env python3
"""Regenerates the 512 by 256 base copies of the Gem Rush coin pile from their PNGs (art lane, queue 428 item 1).

tools/assets/machine-webp.py writes the copy of every PNG in assets/machine/ on each run, at the quality its header gives for the coin
(95), with method 6. These three base copies lacked the PNGs' sparkle glints: coin-pile.webp read 26.8 dB against its PNG, coin-pile-m.webp
27.8 and coin-pile-s.webp 29.1 (tools/playtest/master-check.py). Regenerating them at the generator's settings makes each one what the
generator would write, so the next full run changes nothing here. A full run would also rewrite every other copy, so this script writes
only these three.

No page or stylesheet loads the base copies: the route draws the sized variants, which carry the glints. The base copies are not drawn,
so the 41 dB target for drawn copies does not gate them. A copy is written only when it reads at least 39 dB against its PNG (the floor
master-check.py enforces), both composited over (30, 20, 40) as the probe composites them. The two are the same size, so no resample is
needed.

Usage: python3 tools/assets/coin-pile-base.py     (from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
NAMES = ["coin-pile", "coin-pile-m", "coin-pile-s"]
QUALITY = 95
GROUND = (30, 20, 40, 255)
FLOOR = 39.0
TARGET = 41.0


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    failed = False
    for name in NAMES:
        src = os.path.join(MACHINE, name + ".png")
        out = os.path.join(MACHINE, name + ".webp")
        master = Image.open(src).convert("RGBA")
        buf = io.BytesIO()
        master.save(buf, "WEBP", quality=QUALITY, method=6)
        data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        value = psnr(over_ground(master), over_ground(copy))
        before = os.path.getsize(out)
        if value < FLOOR:
            print(f"{name}.webp: {value:.2f} dB at {copy.width} by {copy.height}: under the {FLOOR} dB floor, not written")
            failed = True
            continue
        with open(out, "wb") as fh:
            fh.write(data)
        note = "" if value >= TARGET else f" (under the {TARGET} dB target; not drawn, so the target does not apply)"
        print(f"{name}.webp: {before} -> {len(data)} bytes, {value:.2f} dB at {copy.width} by {copy.height} against its PNG{note}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
