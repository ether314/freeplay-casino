#!/usr/bin/env python3
"""The Gem Rush reel window's bezel copies at the boxes they draw (art lane, queue 428 items 5 and 9).

css/scene.css draws the bezel as a border image (`.machine-gem-rush .frame::after`: `border: 9px`, `border-image: ... <slice> / 9px stretch`).
The slice is in copy px, so the whole copy draws at 9 CSS px over the slice, times the stage's zoom and the density. For the 480 px copy the
slice is 35 and the whole copy draws at 480 * 9 / 35 = 123.43 CSS px times the zoom times the density, whatever the copy's width (a copy of
width W takes the slice 35 * W / 480, so it draws the same). The stage zooms on short windows (min-width 901 px: 0.65 up to 740 px high,
0.70 to 800, 0.80 to 900; tools/playtest/bezel-box.cjs reads the zoom in the page), so the drawn box is 123.43 x zoom x density device px.

BANDS is the table css/scene.css serves: each copy and the densities (and zoom group: z1 = zoom 1, zs = the short windows) it covers. Each copy
is kept only when its ratio on the smallest box (copy px / drawn px) is 1.5 or less and it reads at least 41 dB at every box in its band. The
probe is the probe's: the master (window-bezel.png) and the copy are both resampled to the box with premultiplied Lanczos, composited over
(30, 20, 40), and compared with PSNR. tools/assets/window-bezel-sizes.py writes the copies from this table, so the two cannot drift.

Usage: python3 tools/playtest/bezel-boxes.py [--all]     (from the repo root; needs Pillow with WebP support and numpy)
       --all prints every box, not each copy's range
Exit 1 when a copy fails its band or is missing.
"""
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40, 255)
K = 480 * 9 / 35  # 123.43: the drawn size of the whole copy, per unit of zoom times density, in CSS px
SLICE = 35  # the 480 px copy's slice, in copy px
BORDER = 9  # the border's width, CSS px
TARGET = 41.0
RATIO = 1.5
GRID = 0.125  # the densities each band is probed at: 1, 1.125, ..., 4 (the common ones, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, are on it)
ZOOMS = {"z1": [1.0], "zs": [0.65, 0.70, 0.80]}  # z1: zoom 1 (default); zs: the short windows (min-width 901 px, max-height 900 px)
# (copy width, zoom group, density lo, density hi): the bands css/scene.css serves; hi is the upper edge of the band, shared with the next
BANDS = [
    (184, "z1", 1.0, 1.69),
    (312, "z1", 1.69, 2.94),
    (408, "z1", 2.94, 4.0),
    (120, "zs", 1.0, 1.31),
    (136, "zs", 1.31, 1.44),
    (168, "zs", 1.44, 1.69),
    (200, "zs", 1.69, 2.19),
    (256, "zs", 2.19, 2.94),
    (336, "zs", 2.94, 4.0),
]  # the top band ends at 4: the densities probed. Above 4 the 480 px copy (the fallback) is used, as before.


def prem(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def densities(lo, hi):
    """The grid densities inside a band. The band edges fall between grid points, so each grid point is in exactly one band."""
    return [round(1.0 + k * GRID, 4) for k in range(40) if lo - 1e-9 <= 1.0 + k * GRID <= hi + 1e-9]


def boxes(group, lo, hi):
    """The square boxes, in device px, that a copy draws at across its band: every zoom of its group at every density step."""
    return sorted({round(K * z * d) for z in ZOOMS[group] for d in densities(lo, hi)})


def main():
    all_boxes = "--all" in sys.argv[1:]
    master = Image.open(os.path.join(MACHINE, "window-bezel.png")).convert("RGBA")
    status = 0
    print(f"bezel copies: drawn box = {K:.2f} x zoom x density device px; ratio = copy px / smallest box; target {TARGET} dB, ratio {RATIO}")
    for width, group, lo, hi in BANDS:
        path = os.path.join(MACHINE, f"window-bezel-{width}.webp")
        if not os.path.exists(path):
            print(f"window-bezel-{width}.webp: missing")
            status = 1
            continue
        copy = Image.open(path).convert("RGBA")
        bx = boxes(group, lo, hi)
        values = {d: psnr(over_ground(prem(master, (d, d))), over_ground(prem(copy, (d, d)))) for d in bx}
        ratio = width / bx[0]
        worst = min(values.values())
        bad = ratio > RATIO or worst < TARGET
        status |= bad
        print(f"window-bezel-{width}.webp {group} {lo}-{hi}x: slice {SLICE * width / 480:.2f}, {os.path.getsize(path)} bytes, boxes "
              f"{bx[0]}-{bx[-1]} px, ratio {ratio:.2f} at {bx[0]} px, min {worst:.2f} dB{'  FAILS' if bad else ''}")
        if all_boxes:
            for d in bx:
                print(f"    {d:5d} px: {values[d]:6.2f} dB, ratio {width / d:.2f}")
    for dpr in (1, 2, 3, 4):
        box = round(K * dpr)
        base = Image.open(os.path.join(MACHINE, "window-bezel.webp")).convert("RGBA")
        v = psnr(over_ground(prem(master, (box, box))), over_ground(prem(base, (box, box))))
        print(f"fallback window-bezel.webp (480 px) at {dpr}x zoom 1: {box} px, ratio {480 / box:.2f}, {v:.2f} dB")
    return status


if __name__ == "__main__":
    sys.exit(main())
