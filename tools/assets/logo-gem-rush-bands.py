#!/usr/bin/env python3
"""The Gem Rush logo's copies at densities 2.5 to 3.49 on landscape windows 601 to 760 px wide (art lane, queue 430 item 32).

On a landscape window 601 to 760 px wide the logo is 0.3026 of the window's width in CSS px (182 to 230), 4 to 1 in shape, and at density d it draws
0.3026 x W x d device px wide: 455 to 688 at density 2.50 to 2.99, and 545 to 803 at 3.00 to 3.49. The 896 copy (the rule for 2.5 and up) is 1.56 to
1.97 times its box at 2.50 to 2.99 on those windows, which `picture-sizes.cjs` flags. One copy per band holds the copy-to-box ratio at 0.9 to 1.5:
  2.50 to 2.99: 640 by 160, ratio 1.41 at the narrowest box (601 px at 2.50) and 0.93 at the widest (760 px at 2.99)
  3.00 to 3.49: 780 by 195, ratio 1.43 at 601 px at 3.00 and 0.97 at 760 px at 3.49
The 896 copy stays for 3.50 and up (its ratio there is 0.98 to 1.41).

The copies are the logo master resampled to the band's shape: lossless WebP (method 6), premultiplied Lanczos, as spin-bar-copies-3x.py. A copy is
written only when it reads 41 dB or better against its master at every box in its band, with the ratio at 0.9 to 1.5 on both axes. A copy that exists
is never overwritten: it is measured as it stands and reported as "kept (existing)" or "NOT KEPT".

Usage: python3 tools/assets/logo-gem-rush-bands.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40)  # the lobby's dark ground behind the pictures
TARGET = 41.0
LOGO_SHARE = 0.3026  # the logo's CSS width as a share of the window's width
ASPECT = 4.0  # the logo is 4 to 1
WINDOWS = list(range(601, 761, 5))
# (master, copy, copy width, copy height, density band)
JOBS = [
    ("logo-gem-rush.png", "logo-gem-rush-640.webp", 640, 160, (2.50, 2.99)),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-640.webp", 640, 160, (2.50, 2.99)),
    ("logo-gem-rush.png", "logo-gem-rush-780.webp", 780, 195, (3.00, 3.49)),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-780.webp", 780, 195, (3.00, 3.49)),
]


def stretched(im, w, h):
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, GROUND + (255,)), im).convert("RGB")


def psnr(a, b):
    mse = float(np.mean((np.asarray(a, dtype=np.float64) - np.asarray(b, dtype=np.float64)) ** 2))
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def device_boxes(dlo, dhi):
    """The device boxes (w, h) the logo draws across a density band, at each window width."""
    out = set()
    for i in range(round((dhi - dlo) * 100) + 1):
        d = round(dlo + i * 0.01, 2)
        for win in WINDOWS:
            w = round(LOGO_SHARE * win * d)
            out.add((w, round(w / ASPECT)))
    return sorted(out)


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
