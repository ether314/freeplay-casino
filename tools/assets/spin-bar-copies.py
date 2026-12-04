#!/usr/bin/env python3
"""The Gem Rush SPIN bar's copies on sideways phones 601 to 760 px wide (art lane, queue 430 item 12).

On a landscape phone from 601 to 760 px wide (height up to 500 px, density 1.09 or less) the SPIN button is a wide bar, 66 px tall, drawn
`100% 100%` (css/app.css line 344 and css/scene.css). Its width is about 0.83 of the window: 495 device px at 601 wide, 635 at 760. The
sheen is 42 percent of the bar's width and 106 px tall. The old copies (128 px and 64 px wide, both masters' shapes) were stretched 4.3
times across the bar, and read 34.7 to 40.6 dB there (667 by 375 at 1x: `spin-gem-128.webp` 35.1, `spin-sheen-64.webp` 34.7,
`spin-gem-boost-192.webp` 38.7, `spin-sheen-boost-64.webp` 37.1).

A copy must keep the bar's shape, so the four copies below are the master resampled to the box's own shape: 600 by 66 for the bar and 256 by
106 for the sheen. One copy serves the whole band: the copy-to-box ratio is 0.94 to 1.21 across the bar (495 to 635 px) and 0.96 to 1.23 across
the sheen (208 to 267 px). A 264 px sheen copy read 39.3 dB at 228 px (base); 256 px reads 44.7 dB at its worst box. The bar copy is not used on a density above 1.09, where its box is 1.25 times wider in device pixels (queue 430
item 12 records that band as open).

Each copy is lossless WebP (method 6), made from its master (the same PNG or WebP the existing copies came from) with premultiplied Lanczos.
A copy is written only when it reads 41 dB or better against its master at every box it serves (boxes every 10 px across each range), with the
copy-to-box ratio between 0.9 and 1.5 on both axes. A copy that exists is never overwritten: it is measured as it stands and reported as
"kept (existing)" or "NOT KEPT".

Usage: python3 tools/assets/spin-bar-copies.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40)  # the lobby's dark ground behind the pictures
TARGET = 41.0
# (master, copy, copy width, copy height, box widths (lo, hi), box height)
JOBS = [
    ("spin-gem.png", "spin-gem-bar-600.webp", 600, 66, (495, 635), 66),
    ("spin-gem-boost.png", "spin-gem-boost-bar-600.webp", 600, 66, (495, 635), 66),
    ("spin-sheen.png", "spin-sheen-bar-256.webp", 256, 106, (208, 267), 106),
    ("spin-sheen-boost.webp", "spin-sheen-boost-bar-256.webp", 256, 106, (208, 267), 106),
]


def stretched(im, w, h):
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, GROUND + (255,)), im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def boxes(lo, hi):
    return list(range(lo, hi + 1, 10)) + ([hi] if (hi - lo) % 10 else [])


def main():
    failed = []
    for master, name, cw, ch, (lo, hi), bh in JOBS:
        src = Image.open(os.path.join(MACHINE, master)).convert("RGBA")
        out = os.path.join(MACHINE, name)
        existed = os.path.exists(out)
        if existed:
            with open(out, "rb") as f:
                data = f.read()
        else:
            buf = io.BytesIO()
            stretched(src, cw, ch).save(buf, "WEBP", lossless=True, method=6)
            data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        readings = []
        for bw in boxes(lo, hi):
            p = psnr(over(stretched(copy, bw, bh)), over(stretched(src, bw, bh)))
            readings.append((bw, bh, p, cw / bw, ch / bh))
        ok = all(p >= TARGET and 0.9 <= rw <= 1.5 and 0.9 <= rh <= 1.5 for _, _, p, rw, rh in readings)
        if ok and not existed:
            with open(out, "wb") as f:
                f.write(data)
        if not ok:
            failed.append(out)
        worst = min(readings, key=lambda r: r[2])
        status = "NOT KEPT" if not ok else ("kept (existing)" if existed else "wrote")
        print(f"{status} {out} ({len(data)} B): {len(readings)} boxes {lo} to {hi} by {bh} px, lowest {worst[2]:.2f} dB at {worst[0]} px "
              f"(copy {cw / worst[0]:.2f} times wide)")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
