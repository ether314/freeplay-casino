#!/usr/bin/env python3
"""Lifts the Penalty pitch out of the dark (art lane, queue 573 item 161).

The Blender render (tools/assets/pitch-backdrop.py) came out at a mean of about (17, 50, 28), a luma of 31 of 255, against the page's own fallback green (27, 125, 76): on the board the pitch read
as a dim bottle-green slab under the goal. Blender is not installed in the cloud session, so this post-processes the four PNG masters in place (400, 720, 1500 and 3000 px wide):

  * a gamma lift on the turf (GAMMA), a touch more saturation (SAT), and broad mown bands across the width (BANDS bands, plus or minus STRIPE) over the render's own fine stripes;
  * applied only where the pixel is turf (green well above red and blue), so the white goal line, the goal area and the penalty box keep their pixels.

Everything is in fractions of the width, so all four masters get the same picture. A PNG text chunk, `pitch-turf-lift`, stops a second run from stacking the lift. Run from the repo root, then rebuild the copies:
  python3 tools/assets/pitch-turf-lift.py             (writes the masters)
  python3 tools/assets/pitch-backdrop-webp.py         (rebuilds assets/bg-pitch-400.webp and -720.webp)
  python3 tools/assets/pitch-turf-lift.py --check     (exit 0 when every master carries the chunk, the turf luma is at least 50 and each webp copy is at 41.5 dB or better, the lane bar against its master)
"""
import os
import sys

import numpy as np
from PIL import Image
from PIL.PngImagePlugin import PngInfo

MASTERS = [os.path.join("assets", "pitch", f"bg-pitch-{n}.png") for n in (400, 720, 1500, 3000)]
COPIES = {"bg-pitch-400.png": "bg-pitch-400.webp", "bg-pitch-720.png": "bg-pitch-720.webp"}
KEY = "pitch-turf-lift"
GAMMA = 0.66
SAT = 1.15
BANDS = 9
STRIPE = 0.05
MIN_LUMA = 50.0  # the render measured 30.7; after the lift 54.1


def smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def turf_mask(a):
    g = a[:, :, 1] - np.maximum(a[:, :, 0], a[:, :, 2])
    return smooth((g - 8.0) / 22.0)


def apply(path):
    im = Image.open(path)
    if KEY in getattr(im, "text", {}):
        print(f"{path}: already processed, left as it is")
        return
    a = np.asarray(im.convert("RGB")).astype(float)
    h, w = a.shape[:2]
    m = turf_mask(a)
    lifted = 255.0 * np.power(a / 255.0, GAMMA)
    grey = lifted.mean(axis=2, keepdims=True)
    lifted = grey + (lifted - grey) * SAT
    u = (np.arange(w) + 0.5) / w
    band = np.tanh(3.0 * np.sin(2.0 * np.pi * BANDS * u)) / np.tanh(3.0)
    lifted = lifted * (1.0 + STRIPE * band)[None, :, None]
    out = a * (1.0 - m[:, :, None]) + np.clip(lifted, 0, 255) * m[:, :, None]
    info = PngInfo()
    for k, v in getattr(im, "text", {}).items():
        info.add_text(k, v)
    info.add_text(KEY, f"gamma={GAMMA} sat={SAT} bands={BANDS} stripe={STRIPE}")
    Image.fromarray(np.rint(out).astype(np.uint8), "RGB").save(path, pnginfo=info, optimize=True)
    print(f"{path}: {w} by {h}, turf pixels {int((m > 0.5).sum())}, written")


def check():
    bad = 0
    for p in MASTERS:
        im = Image.open(p)
        has = KEY in getattr(im, "text", {})
        a = np.asarray(im.convert("RGB")).astype(float)
        m = turf_mask(a)
        luma = float((a.mean(axis=2) * m).sum() / max(m.sum(), 1e-6))
        note = ""
        ok = has and luma >= MIN_LUMA
        name = os.path.basename(p)
        if name in COPIES:
            c = np.asarray(Image.open(os.path.join("assets", COPIES[name])).convert("RGB")).astype(float)
            mse = ((a - c) ** 2).mean()
            db = 99.0 if mse == 0 else 10.0 * np.log10(255.0 ** 2 / mse)
            ok = ok and db >= 41.5
            note = f", {COPIES[name]} reads {db:.2f} dB against it (needs 41.5)"
        bad += 0 if ok else 1
        print(f"{name}: chunk {'yes' if has else 'NO'}, turf luma {luma:.1f} (needs {MIN_LUMA:.0f}){note}, {'ok' if ok else 'FAIL'}")
    print("RESULT pitch-turf-lift:", "0 findings" if not bad else f"{bad} finding(s)")
    return 1 if bad else 0


if __name__ == "__main__":
    if "--check" in sys.argv:
        sys.exit(check())
    for p in MASTERS:
        apply(p)
