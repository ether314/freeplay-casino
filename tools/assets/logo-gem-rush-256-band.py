#!/usr/bin/env python3
"""The Gem Rush logo's 256 copies for densities 1.16 to 1.19 on 1x-to-1.2 desktop windows 601 px wide and up, 501 to 800 px high (art lane, queue 430 item 18).

At density 1.19 on 1366 by 768 the logo draws 205 by 51 device px, and on 1280 by 720 it draws 191 by 48. The 224 copies (the rule for densities up to
1.2) read 40.7 to 41.1 dB at 205 px and 42.8 to 43.0 dB at 191 px; the boost copy is under the 41 target at 1366 by 768. At 1.16 to 1.19 the boxes are
186 to 205 px wide, so a 256 copy is 1.25 to 1.38 times each box, and it sits in the 0.9 to 1.5 ratio. The 1x band keeps the 224 copy (a 256 copy
there is 1.6 times the box, as item 18 measured).

The copies are the logo master resampled to 256 by 64: lossless WebP (method 6), premultiplied Lanczos, as the other logo copies. A copy is written only
when it reads 41 dB or better against its master at every box in the band (widths 180 to 210 px, 4 to 1), with the ratio at 0.9 to 1.5 on both axes.
A copy that exists is never overwritten: it is measured as it stands and reported as "kept (existing)" or "NOT KEPT".

Usage: python3 tools/assets/logo-gem-rush-256-band.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40)  # the lobby's dark ground behind the pictures
TARGET = 41.0
ASPECT = 4.0
BOX_W = range(180, 211)  # the logo's device widths in the band (186 to 205 px at 1.16 to 1.19 on 1280 and 1366 wide windows)
# (master, copy, copy width, copy height)
JOBS = [
    ("logo-gem-rush.png", "logo-gem-rush-256.webp", 256, 64),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-256.webp", 256, 64),
]


def stretched(im, w, h):
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, GROUND + (255,)), im).convert("RGB")


def psnr(a, b):
    mse = float(np.mean((np.asarray(a, dtype=np.float64) - np.asarray(b, dtype=np.float64)) ** 2))
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    failed = []
    for master, name, cw, ch in JOBS:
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
        for bw in BOX_W:
            bh = round(bw / ASPECT)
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
        print(f"{status} {out} ({len(data)} B): {len(readings)} boxes, lowest {worst[2]:.2f} dB at {worst[0]} by {worst[1]} px "
              f"(copy {cw / worst[0]:.2f} times wide)", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
