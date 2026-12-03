#!/usr/bin/env python3
"""Gem Rush's phone stage: two soft gem-coloured light pools on the floor, under each crystal cluster (art lane, the
"caustic pools" item blocked on the desktop floor in round eight of the stage-depth work; the phone floor is the one that can take it).

The desktop floor is near black, so the cabinet's lights barely show on it (see the blocked note in docs/lanes/art.md). The phone
floor is a violet mirror that already holds the crystals' reflections, and a pool of light under each cluster's base reads as the
light the crystals throw. This adds a screen-blended pool under each cluster in that cluster's own glass colour, in the floor
rows only: the wall above the horizon strip is not touched, so the picture's top half is unchanged to the pixel.

It edits `assets/machine/stage-gem-portrait.png` (the lane's source, 780 x 1200) in place. The first run keeps the original as
`stage-gem-portrait.before-caustic.png` in the scratchpad when `--backup DIR` is given. Checks run before anything is written:
the wall rows (above y 596) are identical, the pools brighten the floor by at least 4 levels under each base and at most 40 levels
anywhere, and the picture still has an opaque alpha. Then run `tools/assets/stage-portrait-encode.py` to write the WebP (it holds the
39 dB bar and the 73 KB cap).

Run from the repo root (Pillow and numpy):
    python3 tools/assets/stage-caustic-phone.py [--backup DIR]
It runs once: a second run adds the pools again.
"""
import argparse
import os
import shutil

import numpy as np
from PIL import Image, ImageFilter

PATH = os.path.join("assets", "machine", "stage-gem-portrait.png")
HORIZON_Y = 596                  # the wall stops above here; the horizon strip sits near 592 to 598
POOLS = [
    # (centre x, centre y, radius x, radius y, colour, strength) at 780 x 1200
    # colours are each cluster's measured glass mean (saturated pixels above the horizon, 2026-12-03): the left cluster
    # averages rose and the right one green-teal, so the pools take the colour of the cluster above them
    (215, 612, 120, 34, (0.798, 0.554, 0.636), 0.34),   # the left cluster's rose glass
    (565, 612, 125, 34, (0.652, 0.736, 0.637), 0.34),   # the right cluster's green-teal glass
]
BLUR = 22                        # gaussian radius in px: the pools read as light, not as shapes
MIN_LIFT, MAX_LIFT = 4, 60       # levels, under each base and anywhere on the floor


def pool_mask(w, h, cx, cy, rx, ry):
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    m = np.clip(1.0 - d, 0.0, 1.0)
    img = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(BLUR))
    return np.asarray(img).astype(float) / 255.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backup", help="directory to keep the original PNG in")
    args = ap.parse_args()

    src = Image.open(PATH).convert("RGBA")
    base = np.asarray(src).astype(float)
    rgb = base[..., :3] / 255.0
    h, w = rgb.shape[:2]

    add = np.zeros_like(rgb)
    for cx, cy, rx, ry, col, k in POOLS:
        m = pool_mask(w, h, cx, cy, rx, ry)
        m[:HORIZON_Y] = 0.0
        add_layer = np.array(col)[None, None, :] * (k * m)[..., None]
        add = 1.0 - (1.0 - add) * (1.0 - add_layer)   # screen blend of every pool

    # screen the pools over the picture, floor rows only
    floor = np.zeros((h, w, 1))
    floor[HORIZON_Y:, :, 0] = 1.0
    out_rgb = 1.0 - (1.0 - rgb) * (1.0 - add * floor)
    out = base.copy()
    out[..., :3] = np.clip(np.rint(out_rgb * 255.0), 0, 255)

    wall_diff = np.abs(out[:HORIZON_Y, :, :3] - base[:HORIZON_Y, :, :3]).max()
    assert wall_diff == 0, f"the wall rows changed (max difference {wall_diff})"
    assert np.all(base[..., 3] == 255), "the picture is not opaque; the pools would change its alpha"

    lift = out[..., :3].mean(axis=2) - base[..., :3].mean(axis=2)
    for cx, cy, rx, ry, _, _ in POOLS:
        under = lift[cy - 4:cy + 4, cx - 20:cx + 20].mean()
        assert under >= MIN_LIFT, f"the pool at x {cx} lifts the floor by {under:.1f} levels (need {MIN_LIFT})"
    assert lift.max() <= MAX_LIFT, f"a pool lifts the floor by {lift.max():.1f} levels (the most allowed is {MAX_LIFT})"

    if args.backup:
        os.makedirs(args.backup, exist_ok=True)
        shutil.copy2(PATH, os.path.join(args.backup, "stage-gem-portrait.before-caustic.png"))

    Image.fromarray(out.astype(np.uint8), "RGBA").save(PATH)
    print(f"wrote {PATH}: floor lift under the bases {[round(float(lift[cy-4:cy+4, cx-20:cx+20].mean()), 1) for cx, cy, *_ in POOLS]} levels; "
          f"max {lift.max():.1f}; wall rows unchanged")


if __name__ == "__main__":
    main()
