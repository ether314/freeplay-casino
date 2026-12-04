#!/usr/bin/env python3
"""The Gem Rush reel frame's copies at the boxes they draw (art lane, queue 428 item 12: the base frame and the Boost frame).

css/scene.css draws `.machine-gem-rush .frame` (base) and `.stage.machine-gem-rush.boost .frame` (Boost) as border images from a 1024 px
copy with a 98 px slice and a 24 px border. The whole copy draws at 1024 * 24 / 98 = 250.78 CSS px times the stage zoom times the density,
whatever the copy's width (a copy of width W takes the slice 98 * W / 1024, so it draws the same). The stage zooms on short windows
(min-width 901 px and max-height 900 px: 0.65 up to 740 px high, 0.70 to 800, 0.80 to 900), so the drawn box is 250.78 x zoom x density
device px.

The reference of each family is its shipped 1024 px copy: gemrush-frame.webp (base) and gemrush-frame-boost.webp (Boost). The 624 px
gemrush-frame.png is an older picture (commit 3fd4ce52 made the served frame a separate 1024 px render, whose source is not in the repo),
so it is not the reference. The band copies are named gemrush-frame-band-<W>.webp and gemrush-frame-boost-band-<W>.webp (with -q100 or
-lossless when not quality 95), so tools/playtest/master-check.py does not measure them against the stale PNG.

BANDS is the table css/scene.css serves, per family. Each row is (copy width, mode, zoom group, lo, hi): the copy is encoded at that mode,
it serves the densities lo <= density < hi (None = open on that side), and it draws in the zoom group (z1 = zoom 1; zs = the short
windows). The grid is the densities 1, 1.125, ..., 4 (25 points); each grid point must fall in exactly one band of its group. A copy is
kept only when its ratio on the smallest box (copy px / drawn px) is 1.5 or less and it reads at least 41 dB at every box in its band.
The probe: both the reference and the copy are resampled to the box with premultiplied Lanczos, composited over (30, 20, 40), and compared
with PSNR. tools/assets/frame-band-sizes.py writes the copies from this table and refuses one that fails, so the two cannot drift.

Usage: python3 tools/playtest/frame-boxes.py [--all]     (from the repo root; needs Pillow with WebP support and numpy)
       --all prints every box, not each copy's range
Exit 1 when a copy fails its band, is missing, or a grid point is not in exactly one band.
"""
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40, 255)
K = 1024 * 24 / 98  # 250.78: the drawn size of the whole copy, per unit of zoom times density, in CSS px
SLICE = 98  # each family's reference copy has this slice, in its own px (the copies take 98 * W / 1024)
TARGET = 41.0
RATIO = 1.5
GRID = 0.125  # the densities probed: 1, 1.125, ..., 4
ZOOMS = {"z1": [1.0], "zs": [0.65, 0.70, 0.80]}  # z1: zoom 1 (default); zs: the short windows (min-width 901 px, max-height 900 px)

MASTERS = {
    "base": os.path.join(MACHINE, "gemrush-frame.webp"),
    "boost": os.path.join(MACHINE, "gemrush-frame-boost.webp"),
}
PREFIX = {"base": "gemrush-frame-band", "boost": "gemrush-frame-boost-band"}

# (copy width, mode, zoom group, lo, hi): the band edges css/scene.css serves; hi is the upper edge, shared with the next band
BANDS = {
    "base": [
        (320, "q95", "z1", None, 1.0625),
        (400, "q95", "z1", 1.0625, 1.3125),
        (496, "q95", "z1", 1.3125, 1.8125),
        (624, "q95", "z1", 1.8125, 2.8125),
        (752, "q95", "z1", 2.8125, 3.8125),
        (816, "q95", "z1", 3.8125, None),
        (240, "lossless", "zs", None, 1.4375),
        (304, "lossless", "zs", 1.4375, 1.8125),
        (368, "lossless", "zs", 1.8125, 1.9375),
        (480, "q95", "zs", 1.9375, 2.0625),
        (496, "q95", "zs", 2.0625, 2.3125),
        (560, "q95", "zs", 2.3125, 2.5625),
        (624, "q95", "zs", 2.5625, 3.3125),
        (752, "q95", "zs", 3.3125, None),
    ],
    "boost": [
        (320, "q95", "z1", None, 1.1875),
        (448, "q95", "z1", 1.1875, 1.8125),
        (496, "q95", "z1", 1.8125, 2.0625),
        (624, "q95", "z1", 2.0625, 2.8125),
        (704, "q95", "z1", 2.8125, 3.5625),
        (816, "q95", "z1", 3.5625, None),
        (208, "lossless", "zs", None, 1.1875),
        (304, "q95", "zs", 1.1875, 1.4375),
        (304, "lossless", "zs", 1.4375, 1.5625),
        (384, "q100", "zs", 1.5625, 1.8125),
        (448, "q95", "zs", 1.8125, 2.0625),
        (496, "q95", "zs", 2.0625, 2.5625),
        (624, "q95", "zs", 2.5625, 3.5625),
        (640, "q95", "zs", 3.5625, 3.9375),
        (736, "q95", "zs", 3.9375, None),
    ],
}


def file_name(family, width, mode):
    """q95 is the plain name; the other modes carry their name, so two copies of one width never collide."""
    stem = f"{PREFIX[family]}-{width}"
    return f"{stem}.webp" if mode == "q95" else f"{stem}-{mode}.webp"


def prem(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def grid_points(lo, hi):
    """The grid densities inside a band: lo <= density < hi, with None open on that side."""
    out = []
    for k in range(25):
        g = round(1.0 + k * GRID, 4)
        if (lo is None or g >= lo) and (hi is None or g < hi):
            out.append(g)
    return out


def boxes(group, points):
    """The square boxes, in device px, that a copy draws at across its band: every zoom of its group at every density in the band."""
    return sorted({round(K * z * g) for z in ZOOMS[group] for g in points})


def measure(master, copy, bx):
    values = {d: psnr(over_ground(prem(master, (d, d))), over_ground(prem(copy, (d, d)))) for d in bx}
    return values, min(values.values())


def main():
    all_boxes = "--all" in sys.argv[1:]
    status = 0
    print(f"frame copies: drawn box = {K:.2f} x zoom x density device px; ratio = copy px / smallest box; target {TARGET} dB, ratio {RATIO}")
    for family in BANDS:
        master = Image.open(MASTERS[family]).convert("RGBA")
        for group in ZOOMS:
            for g in grid_points(None, None):
                hits = [b for b in BANDS[family] if b[2] == group and g in grid_points(b[3], b[4])]
                if len(hits) != 1:
                    status = 1
                    print(f"{family}: grid point {g} in group {group} is in {len(hits)} bands (must be 1)")
        print(f"{family} reference {MASTERS[family]}")
        for width, mode, group, lo, hi in BANDS[family]:
            name = file_name(family, width, mode)
            path = os.path.join(MACHINE, name)
            if not os.path.exists(path):
                print(f"{name}: missing")
                status = 1
                continue
            copy = Image.open(path).convert("RGBA")
            bx = boxes(group, grid_points(lo, hi))
            values, worst = measure(master, copy, bx)
            ratio = width / bx[0]
            bad = ratio > RATIO or worst < TARGET
            if bad:
                status = 1
            edges = f"{'' if lo is None else lo}-{'' if hi is None else hi}"
            print(f"{name} {group} {edges}: slice {SLICE * width / 1024:.2f}, {os.path.getsize(path)} bytes, boxes {bx[0]}-{bx[-1]} px, "
                  f"ratio {ratio:.2f} at {bx[0]} px, min {worst:.2f} dB{'  FAILS' if bad else ''}")
            if all_boxes:
                for d in bx:
                    print(f"    {d:5d} px: {values[d]:6.2f} dB, ratio {width / d:.2f}")
    return status


if __name__ == "__main__":
    sys.exit(main())
