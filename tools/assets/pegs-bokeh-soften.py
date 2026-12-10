#!/usr/bin/env python3
"""Softens the out-of-focus discs of the pegs backdrop (art lane, queue 573 item 147).

tools/assets/pegs-backdrop.py renders the Plinko and Pachinko night backdrop in Blender: a violet wall, a light pool, and sixteen bokeh discs in front of it, out of focus. Filmic and the
emission strength turn the discs into flat, opaque, pastel circles with a hard edge (about 78 percent grey at their centre against a 6 percent wall), so on the board they read as stray
bubbles, and a gold peg on one of them loses its contrast. This is the step after the render: it finds the discs, rebuilds the wall behind each one, and puts each back as a dim,
saturated, softly edged light with a brighter rim, as an out-of-focus lamp looks. The glints (small bright points) and the wall are not touched.

How: the pixels brighter than 0.30 (mean of the channels) are the discs and the glints; an opening with a radius of 20 px at 2400 px wide (scaled with the width) keeps the discs and drops the
glints; the mask grows 5 px to take in the out-of-focus ring. The wall behind each disc is filled row by row from the nearest wall pixel on each side, then blurred. Inside the mask the picture is
blurred 2.2 px, its saturation is raised (SAT), and it is mixed over the wall at K of its difference, brighter at the rim (a 22 px blur of the mask gives the distance to the edge) by RIM.
Run it on the raw render. The output PNG carries a text chunk (`pegs-bokeh-soften`), and a file that has it is left as it is: a second run would find the softened discs again (their rims are above the
threshold) and dim them twice.

Usage (from the repo root; needs Pillow and numpy):
    python3 tools/assets/pegs-bokeh-soften.py                     # assets/pegs/bg-pegs-1200.png and bg-pegs-2400.png, in place
    python3 tools/assets/pegs-bokeh-soften.py in.png out.png      # one file
Then rewrite the copies: python3 tools/assets/pegs-backdrop-webp.py, python3 tools/assets/pegs-board-copies.py and
JOBS=4 python3 tools/assets/backdrop-ladders.py pegs pegs-wide pegs-phone --write
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter
from PIL.PngImagePlugin import PngInfo

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
MASTERS = [os.path.join(ROOT, "assets", "pegs", "bg-pegs-1200.png"), os.path.join(ROOT, "assets", "pegs", "bg-pegs-2400.png")]
THRESHOLD = 0.30
K = 0.30    # how much of the disc's difference from the wall stays (0.55 until queue 573 item 162: at 1280 the discs still read as bubbles over the pegs)
SAT = 1.9   # saturation of the disc colour (the Filmic render left it pastel)
RIM = 0.25  # how much brighter the disc is at its edge than at its centre (0.6 until item 162)
MARK = "pegs-bokeh-soften"


def morph(mask, kind, r):
    im = Image.fromarray((mask * 255).astype(np.uint8))
    im = im.filter(kind(2 * int(round(r)) + 1))
    return np.asarray(im) > 127


def blur(a, sigma):
    return np.asarray(Image.fromarray(np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(sigma))).astype(np.float64) / 255


def soften(src, dst):
    raw = Image.open(src)
    if MARK in getattr(raw, "text", {}):
        if os.path.abspath(src) != os.path.abspath(dst):
            raw.convert("RGB").save(dst)
        print(f"{os.path.basename(src)}: already softened, left as it is")
        return
    im8 = raw.convert("RGB")
    w, h = im8.size
    s = w / 2400.0
    img = np.asarray(im8).astype(np.float64) / 255
    bright = img.mean(2) > THRESHOLD
    disc = morph(morph(bright, ImageFilter.MinFilter, max(2, 20 * s)), ImageFilter.MaxFilter, max(2, 20 * s))
    disc = morph(disc, ImageFilter.MaxFilter, max(1, 5 * s))
    info = PngInfo()
    info.add_text(MARK, f"K={K} SAT={SAT} RIM={RIM} THRESHOLD={THRESHOLD}")
    if not disc.any():
        Image.fromarray((img * 255 + 0.5).astype(np.uint8)).save(dst, pnginfo=info)
        print(f"{os.path.basename(src)}: no discs above {THRESHOLD}, written unchanged")
        return
    wall = img.copy()
    xs = np.arange(w)
    for y in range(h):
        row = disc[y]
        if row.any() and not row.all():
            good = ~row
            for c in range(3):
                wall[y, row, c] = np.interp(xs[row], xs[good], img[y, good, c])
    wall = blur(wall, 14 * s)
    soft = blur(disc.astype(np.float64), 3.5 * s)[..., None]
    soft_img = blur(img, 2.2 * s)
    mean = soft_img.mean(2, keepdims=True)
    vivid = np.clip(mean + (soft_img - mean) * SAT, 0, 1)
    depth = blur(disc.astype(np.float64), 22 * s)[..., None]
    rim = np.clip((1 - depth) * 2, 0, 1)
    lamp = wall + K * (vivid - wall) * (1 - RIM * 0.5 + RIM * 0.9 * rim)
    out = img * (1 - soft) + lamp * soft
    Image.fromarray(np.clip(out * 255 + 0.5, 0, 255).astype(np.uint8)).save(dst, pnginfo=info)
    print(f"{os.path.basename(src)}: {disc.mean() * 100:.1f} percent of the picture was disc, softened -> {os.path.relpath(dst, ROOT)}")


def main():
    args = sys.argv[1:]
    if len(args) == 2:
        soften(args[0], args[1])
    else:
        for m in MASTERS:
            soften(m, m)
    return 0


if __name__ == "__main__":
    sys.exit(main())
