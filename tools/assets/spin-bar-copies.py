#!/usr/bin/env python3
"""The Gem Rush SPIN bar's copies on landscape windows 601 to 760 px wide (art lane, queue 430 items 12 and 16).

On a landscape window from 601 to 760 px wide (height up to 500 px) the SPIN button is a bar, drawn `100% 100%`. At 1x its box is 495 to 635
device px wide and 66 tall, and its sheen is 42 percent of that width and 105.6 px tall. The square 128 and 64 copies that drew it were stretched
about four times across, and read 34.7 to 40.6 dB at 1x (queue 430 item 12). At density 1.1 to 1.49 the bar is 1.1 to 1.49 times those boxes, and
the old copies read 33.7 to 38.3 dB there (queue 430 item 16).

A copy keeps the bar's own shape: it is the master resampled to its band's bar shape, lossless WebP (method 6), premultiplied Lanczos. Three bands:
  1x      density 1.00: bar 600 by 66, sheen 256 by 106 (the 1x CSS band runs to 1.09; at 1.04 the bar copy reads 40.8 dB, so 1.01 to 1.09 is measured by machine-draws, not here)
  low     density 1.10 to 1.24: bar 760 by 80, sheen 320 by 128
  high    density 1.25 to 1.49: bar 900 by 96, sheen 376 by 160
  2x      density 1.50 to 1.79: bar 1060 by 128, sheen 448 by 180; 1.80 to 2.19: bar 1290 by 150, sheen 540 by 240; 2.20 to 2.49: bar 1500 by 160,
          sheen 640 by 256 (one copy per band: a single copy cannot hold the 0.9 to 1.5 ratio over 1.5 to 2.49, the box is 2.1 times wider)
One copy per band serves its whole range: the copy-to-box ratio stays at 0.9 to 1.5 on both axes at every box. The boxes are the CSS widths of the
bar (495 to 635 px, by 10 px) at each density in the band (by 0.01). A copy is written only when it reads 41 dB or better against its master at every
one of those boxes. A copy that exists is never overwritten: it is measured as it stands and reported as "kept (existing)" or "NOT KEPT".

Usage: python3 tools/assets/spin-bar-copies.py     (run from the repo root; needs Pillow with WebP support)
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
SHEEN_H = 105.6  # the sheen's height in CSS px (the bar's height plus 30 percent above and below)
SHEEN_W = 0.42  # the sheen's width as a share of the bar's width
CSS_W = list(range(495, 636, 10))  # the bar's CSS width, from 601 to 760 px wide
# (master, copy, copy width, copy height, family, density band)
JOBS = [
    ("spin-gem.png", "spin-gem-bar-600.webp", 600, 66, "bar", (1.00, 1.00)),
    ("spin-gem-boost.png", "spin-gem-boost-bar-600.webp", 600, 66, "bar", (1.00, 1.00)),
    ("spin-sheen.png", "spin-sheen-bar-256.webp", 256, 106, "sheen", (1.00, 1.00)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-bar-256.webp", 256, 106, "sheen", (1.00, 1.00)),
    ("spin-gem.png", "spin-gem-bar-760.webp", 760, 80, "bar", (1.10, 1.24)),
    ("spin-gem-boost.png", "spin-gem-boost-bar-760.webp", 760, 80, "bar", (1.10, 1.24)),
    ("spin-sheen.png", "spin-sheen-bar-320.webp", 320, 128, "sheen", (1.10, 1.24)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-bar-320.webp", 320, 128, "sheen", (1.10, 1.24)),
    ("spin-gem.png", "spin-gem-bar-900.webp", 900, 96, "bar", (1.25, 1.49)),
    ("spin-gem-boost.png", "spin-gem-boost-bar-900.webp", 900, 96, "bar", (1.25, 1.49)),
    ("spin-sheen.png", "spin-sheen-bar-376.webp", 376, 160, "sheen", (1.25, 1.49)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-bar-376.webp", 376, 160, "sheen", (1.25, 1.49)),
    # density 1.50 to 1.79, 1.80 to 2.19 and 2.20 to 2.49 (queue 430 item 17)
    ("spin-gem.png", "spin-gem-bar-1060.webp", 1060, 128, "bar", (1.50, 1.79)),
    ("spin-gem-boost.png", "spin-gem-boost-bar-1060.webp", 1060, 128, "bar", (1.50, 1.79)),
    ("spin-sheen.png", "spin-sheen-bar-448.webp", 448, 180, "sheen", (1.50, 1.79)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-bar-448.webp", 448, 180, "sheen", (1.50, 1.79)),
    ("spin-gem.png", "spin-gem-bar-1290.webp", 1290, 150, "bar", (1.80, 2.19)),
    ("spin-gem-boost.png", "spin-gem-boost-bar-1290.webp", 1290, 150, "bar", (1.80, 2.19)),
    ("spin-sheen.png", "spin-sheen-bar-540.webp", 540, 240, "sheen", (1.80, 2.19)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-bar-540.webp", 540, 240, "sheen", (1.80, 2.19)),
    ("spin-gem.png", "spin-gem-bar-1500.webp", 1500, 160, "bar", (2.20, 2.49)),
    ("spin-gem-boost.png", "spin-gem-boost-bar-1500.webp", 1500, 160, "bar", (2.20, 2.49)),
    ("spin-sheen.png", "spin-sheen-bar-640.webp", 640, 256, "sheen", (2.20, 2.49)),
    ("spin-sheen-boost.webp", "spin-sheen-boost-bar-640.webp", 640, 256, "sheen", (2.20, 2.49)),
]


def stretched(im, w, h):
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, GROUND + (255,)), im).convert("RGB")


def psnr(a, b):
    mse = float(np.mean((np.asarray(a, dtype=np.float64) - np.asarray(b, dtype=np.float64)) ** 2))
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def device_boxes(family, dlo, dhi):
    """The device boxes (w, h) the family draws across a density band, at each CSS bar width."""
    out = []
    for i in range(round((dhi - dlo) * 100) + 1):
        d = round(dlo + i * 0.01, 2)
        for c in CSS_W:
            if family == "bar":
                out.append((round(d * c), round(d * BAR_H)))
            else:
                out.append((round(SHEEN_W * d * c), round(d * SHEEN_H)))
    return sorted(set(out))


def main():
    failed = []
    for master, name, cw, ch, family, (dlo, dhi) in JOBS:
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
        boxes = device_boxes(family, dlo, dhi)
        readings = []
        for bw, bh in boxes:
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
              f"lowest {worst[2]:.2f} dB at {worst[0]} by {worst[1]} px (copy {cw / worst[0]:.2f} times wide)")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
