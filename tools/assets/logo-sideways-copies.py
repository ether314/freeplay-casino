#!/usr/bin/env python3
"""The Gem Rush logo's copies on landscape windows 601 to 760 px wide at densities 1.25 to 2.49 (art lane, queue 430 item 19).

On a landscape window (601 to 760 px wide, 500 px high or less) the logo is `contain` in a box 0.302 times the window's width: 181 CSS px at 601 wide,
230 at 760, 4 to 1 in shape. At density d its device box is d times that, so the box runs from 227 by 57 device px (1.25 density, 601 wide) to
572 by 143 (2.49 density, 760 wide). Its widest box is 1.5 times its narrowest in any one density band, and the copy-to-box ratio must stay at 0.9 to 1.5
on both axes at every box in the band. That is only reachable when the band's widest box is at most about 1.43 times its narrowest, and a copy about 5
percent wider than the widest box (ratio 1.05) is what holds 41 dB, since upscaling a copy loses more than downscaling it. So the logo takes six bands:

  band (CSS density edges)  copy    copy-to-box ratio   existing or new
  1.250 to 1.375            340     1.08 to 1.50         new (logo-gem-rush-340, boost-340)
  1.375 to 1.495            368     1.07 to 1.47         new
  1.495 to 1.665            404     1.06 to 1.49         new
  1.665 to 1.795            452     1.10 to 1.50         new
  1.795 to 1.995            484     1.06 to 1.49         new
  1.995 to 2.195            512     1.02 to 1.41         existing (the 2x base copy)
  2.195 to 2.495            560     0.98 to 1.40         new

The shared edges match the CSS bands (`min-resolution` and `max-resolution` both inclusive), so no density falls between two bands. Measured at
the time of writing: the lowest reading in each band is 42.7 dB (340, normal), 42.7 (368), 43.0 (404), 45.2 (452), 44.2 (484), 41.9 (512) and 41.9
(560) for the normal logo, and 42.7, 43.0, 43.1, 44.6, 44.0, 42.9 and 42.3 for Boost. Narrower copies failed: 320 read 37.8 dB at 340 px, 384 read
39.3 at 393 px, and 448 read 40.3 at 457 px (all 0.94 to 0.98 times their box), and a copy in one band for 1.25 to 1.49 cannot clear 41 at all.

A copy is lossless WebP (method 6), made from its PNG master (logo-gem-rush.png, logo-gem-rush-boost.png) with premultiplied Lanczos, the method of
tools/assets/spin-bar-copies.py. A new copy is written only when it reads 41 dB or better against its master at every box of its band; a copy that
exists is never overwritten: it is measured as it stands and reported as "kept (existing)" or "NOT KEPT".

Usage: python3 tools/assets/logo-sideways-copies.py     (run from the repo root; needs Pillow and numpy with WebP support)
"""
import io
import math
import os

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40)  # the dark ground behind the logo
TARGET = 41.0
LOGO_W = 0.302  # the logo's CSS width as a share of the window's width
ASPECT = 4.0  # the logo's width over its height (1024 by 256)
WINDOWS = list(range(601, 761, 10)) + [760]  # the window's width in CSS px, 601 to 760
# (master, copy, copy width, density band as CSS edges)
JOBS = [
    ("logo-gem-rush.png", "logo-gem-rush-340.webp", 340, (1.250, 1.375)),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-340.webp", 340, (1.250, 1.375)),
    ("logo-gem-rush.png", "logo-gem-rush-368.webp", 368, (1.375, 1.495)),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-368.webp", 368, (1.375, 1.495)),
    ("logo-gem-rush.png", "logo-gem-rush-404.webp", 404, (1.495, 1.665)),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-404.webp", 404, (1.495, 1.665)),
    ("logo-gem-rush.png", "logo-gem-rush-452.webp", 452, (1.665, 1.795)),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-452.webp", 452, (1.665, 1.795)),
    ("logo-gem-rush.png", "logo-gem-rush-484.webp", 484, (1.795, 1.995)),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-484.webp", 484, (1.795, 1.995)),
    ("logo-gem-rush.png", "logo-gem-rush-512.webp", 512, (1.995, 2.195)),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-512.webp", 512, (1.995, 2.195)),
    ("logo-gem-rush.png", "logo-gem-rush-560.webp", 560, (2.195, 2.495)),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-560.webp", 560, (2.195, 2.495)),
]


def stretched(im, w, h):
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, GROUND + (255,)), im).convert("RGB")


def psnr(a, b):
    mse = float(np.mean((np.asarray(a, dtype=np.float64) - np.asarray(b, dtype=np.float64)) ** 2))
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def device_boxes(lo, hi):
    """The device boxes (w, h) the logo draws across a density band, at each window width."""
    out = set()
    for i in range(round((hi - lo) * 100) + 1):
        d = round(lo + i * 0.01, 2)
        for w in WINDOWS:
            bw = round(d * LOGO_W * w)
            out.add((bw, round(bw / ASPECT)))
    return sorted(out)


def main():
    failed = []
    for master, name, cw, (lo, hi) in JOBS:
        src = Image.open(os.path.join(MACHINE, master)).convert("RGBA")
        out = os.path.join(MACHINE, name)
        existed = os.path.exists(out)
        if existed:
            with open(out, "rb") as f:
                data = f.read()
        else:
            buf = io.BytesIO()
            stretched(src, cw, round(cw / ASPECT)).save(buf, "WEBP", lossless=True, method=6)
            data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        ch = round(cw / ASPECT)
        readings = []
        for bw, bh in device_boxes(lo, hi):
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
        print(f"{status} {out} ({len(data)} B): {len(readings)} boxes at density {lo:.3f} to {hi:.3f}, "
              f"lowest {worst[2]:.2f} dB at {worst[0]} by {worst[1]} px (copy {cw / worst[0]:.2f} times wide)")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
