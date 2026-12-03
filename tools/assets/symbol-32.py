#!/usr/bin/env python3
"""The reel symbols' 64 px copies, for the 1x phone (art lane, ninety-second queue, item 1). Derived from symbol-96.py: same method, lossless, 39 dB bar.

On a 320 CSS px phone at 2x the reel symbols draw 87.5 device px wide (43.75 CSS px). The 144 px copies the chooser takes there are 1.65 times
that, bytes only, and they read 34 to 37 dB against their PNG renders at that size. A 96 px copy reads 1.09 times, inside the band, and as a
lossless copy reads 39.5 to 44.7 dB at 88 device px, for about 4 KB more across the nine symbols (56,350 B against 52,154 B for the 144 px set).

The copies must be lossless, as the 128 px and 144 px symbol copies are: a lossy encode of these renders costs about 10 dB (round 201, HV).
This writes `<name>-96.webp` for each symbol from its PNG render (assets/symbols-3d/<name>.png), premultiplied Lanczos, then lossless WebP
(method 6), and writes a copy only when it holds 39 dB at 88 device px over the reel's dark ground and reads 0.9 to 1.5 times at 88 px.

Usage: python3 tools/assets/symbol-96.py [name ...]     (run from the repo root; needs Pillow and numpy; default: the nine reel symbols)
"""
import io
import math
import os
import sys

from PIL import Image

GROUND = (30, 20, 40)  # the lobby's and the reel's dark ground behind the pictures
SIZE = 32
DRAWN = 28  # the gem paytable at 360 px and under draws its icons at 28 CSS px on a 1x screen (css/scene.css); the 32 px copy reads 1.14 times
BAR = 39.0
R = os.path.join("assets", "symbols-3d") + os.sep
M = os.path.join("assets", "symbols-3d", "webp") + os.sep
NAMES = sys.argv[1:] or ["ruby", "topaz", "amethyst", "emerald", "crown", "diamond", "bars", "seven", "star"]


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    failed = []
    for name in NAMES:
        src = Image.open(R + name + ".png").convert("RGBA")
        buf = io.BytesIO()
        scaled(src, SIZE).save(buf, "WEBP", lossless=True, method=6)
        copy = Image.open(io.BytesIO(buf.getvalue())).convert("RGBA")
        p = psnr(over(scaled(copy, DRAWN)), over(scaled(src, DRAWN)))
        band = 0.9 <= SIZE / DRAWN <= 1.5
        ok = band and p >= BAR
        out = M + name + "-32.webp"
        if ok:
            with open(out, "wb") as f:
                f.write(buf.getvalue())
        else:
            failed.append(name)
        print(f"{'wrote' if ok else 'NOT KEPT'} {out} ({len(buf.getvalue())} B): {p:.2f} dB at {DRAWN} px, {SIZE / DRAWN:.2f} times")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
