#!/usr/bin/env python3
"""The Gem Rush coin piles' copies for 1x screens (art lane, round 194, item EY).

The win heaps (`.cabinet.pile-*` and `.stage.machine-gem-rush.boost` in css/scene.css) draw each pile at a share of the win cell: 38 percent for
the large heap, 30 for the medium and 20 for the small. On a 1x desktop the cell is 125 device px, so the heaps draw at 47.5, 37.5 and 25 device
px, and the 1x copies shipped (140, 112 and 72 px) are 2.9 times those (over-size, bytes only; EV and EX). This writes a copy for each family
at the drawn size, from the largest shipped copy of that pile (its 3x copy: 166, 131 and 88 px), at WebP quality 92 (method 6), Lanczos,
premultiplied. Each is measured at its 1x drawn width against the 3x copy scaled the same way, over the dark ground: the shipped WebP is the
reference, because a heap has no PNG render in the repo (the lane's convention, as for the dice). The bar is 39 dB; the files are written only
when every one passes.

  gold:  coin-pile-80 (large), coin-pile-m-56, coin-pile-s-40
  teal:  coin-pile-m-teal-72, coin-pile-s-teal-48 (star-win heaps; no large teal heap; the teal detail needs the larger sizes)
  Boost: coin-pile-boost-80 (large), coin-pile-m-boost-56, coin-pile-s-boost-40

Usage: python3 tools/assets/pile-1x.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
QUALITY = 92
GROUND = (30, 20, 40)
BAR = 39.0
# output name, the 3x reference it is made from, the 1x width, the device width it is drawn at on a 1x desktop
JOBS = [
    ("coin-pile-80.webp", "coin-pile-166.webp", 80, 47.5),
    ("coin-pile-m-56.webp", "coin-pile-m-131.webp", 56, 37.5),
    ("coin-pile-s-40.webp", "coin-pile-s-88.webp", 40, 25.0),
    ("coin-pile-m-teal-72.webp", "coin-pile-m-teal-131.webp", 72, 37.5),
    ("coin-pile-s-teal-48.webp", "coin-pile-s-teal-88.webp", 48, 25.0),
    ("coin-pile-boost-80.webp", "coin-pile-boost-166.webp", 80, 47.5),
    ("coin-pile-m-boost-56.webp", "coin-pile-m-boost-131.webp", 56, 37.5),
    ("coin-pile-s-boost-40.webp", "coin-pile-s-boost-88.webp", 40, 25.0),
]


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    results = []
    for name, reference, width, drawn in JOBS:
        ref = Image.open(os.path.join(MACHINE, reference)).convert("RGBA")
        buf = io.BytesIO()
        scaled(ref, width).save(buf, "WEBP", quality=QUALITY, method=6)
        data = buf.getvalue()
        buf.seek(0)
        copy = Image.open(buf).convert("RGBA")
        value = psnr(over(scaled(ref, round(drawn))), over(scaled(copy, round(drawn))))
        results.append((name, data, value))
        print(f"{name}: {width} px, {len(data)} bytes, {value:.2f} dB at {drawn} device px against {reference} "
              f"{'ok' if value >= BAR else 'UNDER'}")
    if any(v < BAR for _, _, v in results):
        print("not written: a copy is under the bar")
        return 1
    for name, data, _ in results:
        with open(os.path.join(MACHINE, name), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
