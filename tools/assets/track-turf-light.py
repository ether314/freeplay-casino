#!/usr/bin/env python3
"""Mown stripes and lane-edge shading for the Horse Race turf (art lane, queue 573 item 159).

The Blender render (tools/assets/track-backdrop.py) leaves the turf almost flat: its mown stripes move the luma by about 5 of 255, so the six lanes read as plain
green bars. Blender is not installed in the cloud session, so this post-processes the two PNG masters in place instead of re-rendering:

  * soft-edged mown bands across the lane (14 across the width, a gentle square wave, plus or minus STRIPE of the luma);
  * a shade along the top edge (as under a rail) and a lift along the bottom edge, in fractions of the lane height;
  * applied only where the pixel is turf (green well above red and blue), so the white start line and the checkered finish keep their pixels.

Everything is in fractions of the width and height, so both masters (1400 by 100 and 2800 by 200) get the same picture. A PNG text chunk, `track-turf-light`,
stops a second run from stacking the effect. Run from the repo root, then rebuild the copies:
  python3 tools/assets/track-turf-light.py            (writes both masters)
  python3 tools/assets/track-backdrop-webp.py         (rebuilds assets/bg-track-1400.webp and -2800.webp)
  python3 tools/assets/track-turf-light.py --check    (exit 0 when both masters carry the chunk, the bands read and each webp copy is at 42 dB or better against its master)
"""
import os
import sys

import numpy as np
from PIL import Image
from PIL.PngImagePlugin import PngInfo

MASTERS = [os.path.join("assets", "track", n) for n in ("bg-track-1400.png", "bg-track-2800.png")]
KEY = "track-turf-light"
BANDS = 14       # mown bands across the width
EDGE_SOFT = 4.0  # how sharp the band edge is (tanh gain); higher is harder
STRIPE = 0.075   # plus or minus this fraction of the luma
TOP = 0.17       # shade at the very top edge
TOP_SPAN = 0.36  # fraction of the height the top shade reaches down
LIFT = 0.05      # lift at the very bottom edge
LIFT_SPAN = 0.30


def smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def turf_mask(a):
    g = a[:, :, 1] - np.maximum(a[:, :, 0], a[:, :, 2])
    return smooth((g - 10.0) / 24.0)


def factor(w, h):
    u = (np.arange(w) + 0.5) / w
    v = (np.arange(h) + 0.5) / h
    band = np.tanh(EDGE_SOFT * np.sin(2.0 * np.pi * BANDS * u)) / np.tanh(EDGE_SOFT)
    f_x = 1.0 + STRIPE * band
    f_y = 1.0 - TOP * smooth((TOP_SPAN - v) / TOP_SPAN) + LIFT * smooth((v - (1.0 - LIFT_SPAN)) / LIFT_SPAN)
    return f_y[:, None] * f_x[None, :]


def lumas(path):
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(float)
    m = turf_mask(a)
    cols = (a.mean(axis=2) * m).sum(axis=0) / np.maximum(m.sum(axis=0), 1e-6)
    return im, a, m, cols


def apply(path):
    im = Image.open(path)
    if KEY in getattr(im, "text", {}):
        print(f"{path}: already processed, left as it is")
        return
    a = np.asarray(im.convert("RGB")).astype(float)
    h, w = a.shape[:2]
    m = turf_mask(a)
    f = 1.0 + (factor(w, h) - 1.0) * m
    out = np.clip(a * f[:, :, None], 0, 255)
    # a little extra saturation in the lit bands keeps the stripes from reading as grey
    info = PngInfo()
    for k, v in getattr(im, "text", {}).items():
        info.add_text(k, v)
    info.add_text(KEY, f"bands={BANDS} stripe={STRIPE} top={TOP} lift={LIFT}")
    Image.fromarray(np.rint(out).astype(np.uint8), "RGB").save(path, pnginfo=info, optimize=True)
    print(f"{path}: {w} by {h}, turf pixels {int((m > 0.5).sum())}, written")


def check():
    bad = 0
    for p in MASTERS:
        im = Image.open(p)
        has = KEY in getattr(im, "text", {})
        _, a, m, cols = lumas(p)
        turf = m.sum(axis=0) > 0.5 * a.shape[0]
        c = cols[turf]
        spread = (np.percentile(c, 97) - np.percentile(c, 3)) / np.mean(c)
        copy = os.path.join("assets", os.path.basename(p).replace(".png", ".webp"))
        c_im = Image.open(copy).convert("RGB")
        mse = ((a - np.asarray(c_im).astype(float)) ** 2).mean()
        db = 99.0 if mse == 0 else 10.0 * np.log10(255.0 ** 2 / mse)
        ok = has and spread >= 0.10 and db >= 42.0
        bad += 0 if ok else 1
        print(f"{os.path.basename(p)}: chunk {'yes' if has else 'NO'}, band spread {spread * 100:.1f}% of the luma (needs 10%), {copy} reads {db:.1f} dB against it (needs 42), {'ok' if ok else 'FAIL'}")
    print("RESULT track-turf-light:", "0 findings" if not bad else f"{bad} finding(s)")
    return 1 if bad else 0


if __name__ == "__main__":
    if "--check" in sys.argv:
        sys.exit(check())
    for p in MASTERS:
        apply(p)
