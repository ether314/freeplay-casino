#!/usr/bin/env python3
"""Gem Rush's desktop stage: two soft glass-coloured light pools on the floor, in front of each crystal cluster (art lane, round
twenty-five, 2026-12-03). The phone stage got its pools in `stage-caustic-phone.py`; the desktop floor is near black, so the
same lift was rejected earlier (V101-D). Decided 2026-12-03: a modest pool in each cluster's own glass colour, set below the
horizon and in front of the bases (the contact shadows already ground the bases, so the pools sit lower), reads as the light the
crystals throw forward. The wall and the horizon strip are not touched.

It works from the shipped pictures, which already have the contact shadows on them, so run it once and do NOT run
`gemrush-contact.py` again (it would shade the bases twice). Each picture is changed on its floor rows only:
  - `stage-gem.webp` (1280 by 800), WebP quality 90 (method 6), as shipped in round 25. Superseded (queue 401 item 2): the 1x is now
    one encode of the pooled PNG, by `stage-gem-1x-pooled.py`. Do not run this file for the 1x again: it would pool the 1x twice.
  - `stage-gem-2x.webp` (2560 by 1600), WebP quality 80, as shipped
  - `stage-gem-tablet.webp` (1536) and `stage-gem-tablet-1x.webp` (768), resized from the new 2x, quality 85, as shipped
Checks before anything is written: the wall rows are identical, the floor under each pool lifts at least 4 levels, no pixel lifts
more than 60 levels, and the alpha is untouched. Pass `--backup DIR` to keep the shipped pictures.

Run from the repo root (Pillow and numpy):
    python3 tools/assets/stage-caustic-desktop.py [--backup DIR]
"""
import argparse
import io
import os
import shutil

import numpy as np
from PIL import Image, ImageFilter

MACHINE = os.path.join("assets", "machine")
FILES = {"1x": "stage-gem.webp", "2x": "stage-gem-2x.webp"}
HORIZON_Y = 462          # at 1280 by 800; the horizon strip sits about 445 to 457
# (centre x, centre y, radius x, radius y, colour, strength) at 1280 by 800; the 2x picture doubles every number
POOLS = [
    (320, 530, 190, 40, (0.707, 0.651, 0.696), 0.50),   # the left cluster's glass mean, measured 2026-12-03
    (965, 530, 170, 40, (0.742, 0.633, 0.672), 0.50),   # the right cluster's glass mean
]
BLUR = 30                # at 1280; scaled by the picture's width
MIN_LIFT, MAX_LIFT = 4, 60


def pool_mask(w, h, cx, cy, rx, ry, blur):
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    m = np.clip(1.0 - d, 0.0, 1.0)
    img = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(img).astype(float) / 255.0


def add_pools(rgba, scale):
    h, w = rgba.shape[:2]
    rgb = rgba[..., :3] / 255.0
    add = np.zeros_like(rgb)
    for cx, cy, rx, ry, col, k in POOLS:
        m = pool_mask(w, h, cx * scale, cy * scale, rx * scale, ry * scale, BLUR * scale)
        m[: int(HORIZON_Y * scale)] = 0.0
        add = 1.0 - (1.0 - add) * (1.0 - np.array(col)[None, None, :] * (k * m)[..., None])
    floor = np.zeros((h, w, 1))
    floor[int(HORIZON_Y * scale):, :, 0] = 1.0
    out = rgba.copy()
    out[..., :3] = np.clip(np.rint((1.0 - (1.0 - rgb) * (1.0 - add * floor)) * 255.0), 0, 255)
    return out


def check(base, out, scale):
    cut = int(HORIZON_Y * scale)
    assert np.array_equal(out[:cut, :, :3], base[:cut, :, :3]), "the wall rows changed"
    assert np.array_equal(out[..., 3], base[..., 3]), "the alpha changed"
    lift = out[..., :3].mean(axis=2) - base[..., :3].mean(axis=2)
    for cx, cy, rx, ry, _, _ in POOLS:
        x, y = int(cx * scale), int(cy * scale)
        under = lift[y - int(4 * scale): y + int(4 * scale), x - int(20 * scale): x + int(20 * scale)].mean()
        assert under >= MIN_LIFT, f"the pool at x {cx} lifts the floor by {under:.1f} levels (need {MIN_LIFT})"
    assert lift.max() <= MAX_LIFT, f"a pool lifts the floor by {lift.max():.1f} levels (the most allowed is {MAX_LIFT})"
    return lift


def encode(img, quality):
    buf = io.BytesIO()
    img.save(buf, "WEBP", quality=quality, method=6)
    return buf.getvalue()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backup")
    args = ap.parse_args()

    base_1x = np.asarray(Image.open(os.path.join(MACHINE, FILES["1x"])).convert("RGBA")).astype(float)
    base_2x = np.asarray(Image.open(os.path.join(MACHINE, FILES["2x"])).convert("RGBA")).astype(float)
    out_1x = add_pools(base_1x, 1)
    out_2x = add_pools(base_2x, 2)
    lift_1x = check(base_1x, out_1x, 1)
    lift_2x = check(base_2x, out_2x, 2)

    img_1x = Image.fromarray(out_1x.astype(np.uint8), "RGBA")
    img_2x = Image.fromarray(out_2x.astype(np.uint8), "RGBA")
    tab = img_2x.resize((1536, 960), Image.LANCZOS)
    tab1x = img_2x.resize((768, 480), Image.LANCZOS)
    writes = {
        "stage-gem.webp": encode(img_1x, 90),
        "stage-gem-2x.webp": encode(img_2x, 80),
        "stage-gem-tablet.webp": encode(tab, 85),
        "stage-gem-tablet-1x.webp": encode(tab1x, 85),
    }
    if args.backup:
        os.makedirs(args.backup, exist_ok=True)
        for name in writes:
            shutil.copy2(os.path.join(MACHINE, name), os.path.join(args.backup, name))
    for name, data in writes.items():
        with open(os.path.join(MACHINE, name), "wb") as f:
            f.write(data)
        print(f"wrote {name}: {len(data)} bytes")
    print(f"floor lift under the pools: 1x {lift_1x.max():.1f} max, 2x {lift_2x.max():.1f} max")


if __name__ == "__main__":
    main()
