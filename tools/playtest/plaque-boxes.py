#!/usr/bin/env python3
"""The Gem Rush title plaque's copies at the boxes they draw (art lane, queue 428 item 13: the base plaque and the Boost plaque).

css/scene.css draws `.machine-gem-rush .plaque` (base) and `.stage.machine-gem-rush.boost .plaque` (Boost) as border images from a 480 px
copy with a 57 px slice and an 18 px border. The whole copy draws at 480 * 18 / 57 = 151.58 CSS px times the stage zoom times the density,
whatever the copy's width (a copy of width W takes the slice 57 * W / 480, so it draws the same). The stage zooms on short windows
(min-width 901 px and max-height 900 px: 0.65 up to 740 px high, 0.70 to 800, 0.80 to 900), so the drawn box is 151.58 x zoom x density
device px.

The reference of the base plaque is its PNG, gemrush-plaque.png (480 px; the served copy agrees with it at 70 dB). The Boost plaque has no PNG,
so its reference is its shipped 480 px copy, gemrush-plaque-boost.webp. The band copies are named gemrush-plaque-band-<W>.webp and
gemrush-plaque-boost-band-<W>.webp (with -lossless or -q100 when not quality 95), so tools/playtest/master-check.py does not measure them
against the PNG under a different name.

BANDS is the table css/scene.css serves, per family. Each row is (copy width, mode, zoom group, lo, hi): the copy is encoded at that mode,
it serves the densities lo <= density < hi (None = open on that side), and it draws in the zoom group (z1 = zoom 1; zs = the short windows).
The grid is the densities 1, 1.125, ..., 4 (25 points); each grid point must fall in exactly one band of its group. A copy is kept only when
its ratio on the smallest box (copy px / drawn px) is 1.5 or less and it reads at least 41 dB at every box in its band. The probe: both the
reference and the copy are resampled to the box with premultiplied Lanczos, composited over (30, 20, 40), and compared with PSNR.
tools/assets/plaque-band-sizes.py writes the copies from this table and refuses one that fails, so the two cannot drift.

Usage: python3 tools/playtest/plaque-boxes.py [--all]     (from the repo root; needs Pillow with WebP support and numpy)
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
K = 480 * 18 / 57  # 151.58: the drawn size of the whole copy, per unit of zoom times density, in CSS px
SLICE = 57  # each family's reference copy has this slice, in its own px (the copies take 57 * W / 480)
REFERENCE_WIDTH = 480
TARGET = 41.0
RATIO = 1.5
GRID = 0.125  # the densities probed: 1, 1.125, ..., 4
ZOOMS = {"z1": [1.0], "zs": [0.65, 0.70, 0.80]}  # z1: zoom 1 (default); zs: the short windows (min-width 901 px, max-height 900 px)

MASTERS = {
    "base": os.path.join(MACHINE, "gemrush-plaque.png"),
    "boost": os.path.join(MACHINE, "gemrush-plaque-boost.webp"),
}
PREFIX = {"base": "gemrush-plaque-band", "boost": "gemrush-plaque-boost-band"}

# (copy width, mode, zoom group, lo, hi): the band edges css/scene.css serves; hi is the upper edge, shared with the next band
BANDS = {
    "base": [
        (208, "lossless", "z1", None, 1.4375),
        (264, "lossless", "z1", 1.4375, 1.8125),
        (304, "lossless", "z1", 1.8125, 2.0625),
        (360, "lossless", "z1", 2.0625, 2.5625),
        (416, "lossless", "z1", 2.5625, 2.8125),
        (480, "lossless", "z1", 2.8125, None),
        (144, "lossless", "zs", None, 1.0625),
        (136, "lossless", "zs", 1.0625, 1.1875),
        (176, "lossless", "zs", 1.1875, 1.3125),
        (200, "lossless", "zs", 1.3125, 1.5625),
        (232, "lossless", "zs", 1.5625, 1.8125),
        (256, "lossless", "zs", 1.8125, 2.0625),
        (312, "lossless", "zs", 2.0625, 2.4375),
        (368, "lossless", "zs", 2.4375, 2.9375),
        (424, "lossless", "zs", 2.9375, 3.5625),
        (480, "lossless", "zs", 3.5625, None),
    ],
    "boost": [
        (152, "lossless", "z1", None, 1.0625),
        (208, "lossless", "z1", 1.0625, 1.4375),
        (240, "lossless", "z1", 1.4375, 1.6875),
        (264, "lossless", "z1", 1.6875, 1.8125),
        (296, "lossless", "z1", 1.8125, 2.0625),
        (480, "lossless", "z1", 2.0625, None),
        (136, "lossless", "zs", None, 1.1875),
        (168, "lossless", "zs", 1.1875, 1.4375),
        (216, "lossless", "zs", 1.4375, 1.6875),
        (256, "lossless", "zs", 1.6875, 2.1875),
        (312, "lossless", "zs", 2.1875, 2.8125),
        (360, "lossless", "zs", 2.8125, 3.1875),
        (480, "lossless", "zs", 3.1875, None),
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
    print(f"plaque copies: drawn box = {K:.2f} x zoom x density device px; ratio = copy px / smallest box; target {TARGET} dB, ratio {RATIO}")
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
            print(f"{name} {group} {edges}: slice {SLICE * width / REFERENCE_WIDTH:.2f}, {os.path.getsize(path)} bytes, boxes {bx[0]}-{bx[-1]} px, "
                  f"ratio {ratio:.2f} at {bx[0]} px, min {worst:.2f} dB{'  FAILS' if bad else ''}")
            if all_boxes:
                for d in bx:
                    print(f"    {d:5d} px: {values[d]:6.2f} dB, ratio {width / d:.2f}")
    return status


if __name__ == "__main__":
    sys.exit(main())
