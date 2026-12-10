#!/usr/bin/env python3
"""Turns the table backdrop's grey-beige light pool back into lit green felt (art lane, queue 573 item 163).

The Blender render (tools/assets/table-backdrop.py) lights the felt with two lamps; the tone mapper pushes the brightest part of the pool towards white, so the middle of every table
(Blackjack, Baccarat, High-Low, Dragon Tiger, Sic Bo, Three Card Poker and the rest of the family) read as a dumbbell-shaped smudge of warm grey, (104, 104, 90) at the centre, against a felt of
(15, 52, 34). Blender is not installed in the cloud session, so this post-processes the two PNG masters in place: each pixel's luma is kept, and its colour is blended (up to MAXW) towards the
felt's own hue at that luma, from LO to HI of luma, so the pool becomes a brighter, saturated green and the felt outside it does not move.

A PNG text chunk, `table-pool-green`, stops a second run from stacking the change. Run from the repo root, then rebuild the copies:
  python3 tools/assets/table-pool-green.py                       (writes assets/table/bg-table-1200.png and -2400.png)
  JOBS=4 python3 tools/assets/backdrop-ladders.py table --write  (the density ladder of assets/bg-table-*.webp)
  python3 tools/assets/table-pool-green.py --check               (exit 0 when both masters carry the chunk and the pool centre is saturated: at least 0.45)
"""
import os
import sys

import numpy as np
from PIL import Image
from PIL.PngImagePlugin import PngInfo

MASTERS = [os.path.join("assets", "table", n) for n in ("bg-table-1200.png", "bg-table-2400.png")]
KEY = "table-pool-green"
FELT = np.array([15.0, 52.0, 34.0])  # the felt outside the pool
MAXW = 0.85
LO, HI = 25.0, 80.0
MIN_SAT = 0.45  # the pool centre measured 0.15 before and about 0.63 after
LUMA = np.array([0.2126, 0.7152, 0.0722])


def smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def apply(path):
    im = Image.open(path)
    if KEY in getattr(im, "text", {}):
        print(f"{path}: already processed, left as it is")
        return
    a = np.asarray(im.convert("RGB")).astype(float)
    luma = (a * LUMA).sum(axis=2)
    tint = FELT / (FELT * LUMA).sum()
    w = MAXW * smooth((luma - LO) / (HI - LO))
    out = a * (1.0 - w[:, :, None]) + luma[:, :, None] * tint[None, None, :] * w[:, :, None]
    info = PngInfo()
    for k, v in getattr(im, "text", {}).items():
        info.add_text(k, v)
    info.add_text(KEY, f"maxw={MAXW} lo={LO} hi={HI}")
    Image.fromarray(np.clip(np.rint(out), 0, 255).astype(np.uint8), "RGB").save(path, pnginfo=info, optimize=True)
    print(f"{path}: {a.shape[1]} by {a.shape[0]}, written")


def centre_saturation(path):
    a = np.asarray(Image.open(path).convert("RGB")).astype(float)
    h, w = a.shape[:2]
    c = a[int(0.40 * h):int(0.60 * h), int(0.35 * w):int(0.65 * w)].mean(axis=(0, 1))
    return float((c.max() - c.min()) / max(c.max(), 1e-6)), c


def check():
    bad = 0
    for p in MASTERS:
        has = KEY in getattr(Image.open(p), "text", {})
        sat, c = centre_saturation(p)
        ok = has and sat >= MIN_SAT
        bad += 0 if ok else 1
        print(f"{os.path.basename(p)}: chunk {'yes' if has else 'NO'}, pool centre ({c[0]:.0f}, {c[1]:.0f}, {c[2]:.0f}) saturation {sat:.2f} (needs {MIN_SAT}), {'ok' if ok else 'FAIL'}")
    print("RESULT table-pool-green:", "0 findings" if not bad else f"{bad} finding(s)")
    return 1 if bad else 0


if __name__ == "__main__":
    if "--check" in sys.argv:
        sys.exit(check())
    for p in MASTERS:
        apply(p)
