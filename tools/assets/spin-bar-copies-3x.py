#!/usr/bin/env python3
"""The Gem Rush SPIN bar's copies at densities 2.5 to 3.49 on landscape windows 601 to 760 px wide (art lane, queue 430 item 21).

At density 2.5 to 3.49 the bar is 495 to 635 CSS px wide (the windows 601 to 760 px wide) by 66 tall, so it draws 1237 to 2216 device px wide and
165 to 230 tall. A single copy cannot hold the copy-to-box ratio at 0.9 to 1.5 across that range (the widest box is 1.8 times the narrowest, and
0.9 times the widest is above 1.5 times the narrowest), so the band splits by density, as the 1.5 to 2.49 bands do in spin-bar-copies.py:
  2.50 to 2.99: bar 1780 by 184, and the copy's ratio is 0.94 to 1.44 wide and 0.93 to 1.12 tall across the band
  3.00 to 3.49: bar 2100 by 230, and the copy's ratio is 0.95 to 1.41 wide and 1.00 to 1.16 tall across the band
The copies are the bar master resampled to the band's bar shape: lossless WebP (method 6), premultiplied Lanczos, as spin-bar-copies.py. A copy is
written only when it reads 41 dB or better against its master at every box in its band, with the ratio at 0.9 to 1.5 on both axes. A copy that exists
is never overwritten: it is measured as it stands and reported as "kept (existing)" or "NOT KEPT". The sheens are unchanged (the 128 copies read 43 to
44 dB at 3x).

Usage: python3 tools/assets/spin-bar-copies-3x.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40)  # the lobby's dark ground behind the pictures
TARGET = 41.0
BAR_H = 66  # the bar's height in CSS px
CSS_W = list(range(495, 636, 10))  # the bar's CSS width, from 601 to 760 px wide
# (master, copy, copy width, copy height, density band)
JOBS = [
    ("spin-gem.png", "spin-gem-bar-1780.webp", 1780, 184, (2.50, 2.99)),
    ("spin-gem-boost.png", "spin-gem-boost-bar-1780.webp", 1780, 184, (2.50, 2.99)),
    ("spin-gem.png", "spin-gem-bar-2100.webp", 2100, 230, (3.00, 3.49)),
    ("spin-gem-boost.png", "spin-gem-boost-bar-2100.webp", 2100, 230, (3.00, 3.49)),
]


def stretched(im, w, h):
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, GROUND + (255,)), im).convert("RGB")


def psnr(a, b):
    mse = float(np.mean((np.asarray(a, dtype=np.float64) - np.asarray(b, dtype=np.float64)) ** 2))
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def device_boxes(dlo, dhi):
    """The device boxes (w, h) the bar draws across a density band, at each CSS bar width."""
    out = []
    for i in range(round((dhi - dlo) * 100) + 1):
        d = round(dlo + i * 0.01, 2)
        for c in CSS_W:
            out.append((round(d * c), round(d * BAR_H)))
    return sorted(set(out))


def main():
    failed = []
    for master, name, cw, ch, (dlo, dhi) in JOBS:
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
        for bw, bh in device_boxes(dlo, dhi):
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
        print(f"{status} {out} ({len(data)} B): {len(readings)} boxes at density {dlo:.2f} to {dhi:.2f}, "
              f"lowest {worst[2]:.2f} dB at {worst[0]} by {worst[1]} px (copy {cw / worst[0]:.2f} times wide)", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
