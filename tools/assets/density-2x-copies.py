#!/usr/bin/env python3
"""Four 2x copies that the 2x screens draw at about their own size (art lane, queue 407 item 5).

Confirming the phone 1x changes at 2x and 1280 px 2x (picture-sizes) found two pictures drawn far smaller than their 2x copy:

- The desktop 2x normal SPIN (spin-gem-560.webp, 32.8 KB) was 2.53 times too big at 1280 by 800 (221 px in picture-sizes, 194 by 104 in the
  probe), and it was set in queue 406 item 2 for fidelity (45.8 dB). The button's size depends on the window's height (the stage zooms
  0.65 to 1.0), so three faces cover the bands: spin-gem-320.webp for 741 to 900 px tall (14.4 KB, 41.8 dB at 194 by 104, 1.45 times at
  221 px); spin-gem-384-q95.webp for 901 px and taller, where the box is 276 by 148 (20.1 KB, 41.2 dB, 1.39 times); and the existing
  spin-gem.webp (256 px, 9.7 KB) for 740 px and under, where the box is about 179 by 96 (40.6 dB, 1.43 times). The 560 copy is no longer used
  for the desktop 2x normal SPIN.
- The phone's 2x logos (logo-gem-rush-512.webp and logo-gem-rush-boost-512.webp, 43.6 KB and 37 KB) draw 291 by 73 device px at 2x under
  600 px, 1.76 times. logo-gem-rush-320.webp and logo-gem-rush-boost-320.webp are WebP lossless at 320 by 80: 28.4 KB and 20.7 KB, 43.1 and
  42.5 dB at 291 by 73, 1.10 times. The lossy 320 at q95 reads 35.7 and 36.4 dB, under the bar, so it was not used.

Each copy is measured at its probe box, resampled in the probe's method (premultiplied Lanczos, composited over (30, 20, 40)). The file is
written only when every copy reads 41 dB or more at its box and fits its ratio. The 3x and desktop 2x logos (512 and 896), the desktop 2x
boost SPIN and the 1x copies are not touched here.

Usage: python3 tools/assets/density-2x-copies.py     (run from the repo root; needs Pillow with WebP support and numpy)
"""
import io
import math
import os
import sys

import numpy as np
from PIL import Image

MACHINE = os.path.join("assets", "machine")
GROUND = (30, 20, 40, 255)
BAR = 41.0
# (master, out name, width, lossy quality or None for lossless, probe box, the drawn px used for the ratio, the max ratio)
JOBS = [
    ("spin-gem.png", "spin-gem-320.webp", 320, 95, (194, 104), 221, 1.5),
    ("spin-gem.png", "spin-gem-384-q95.webp", 384, 95, (276, 148), 276, 1.5),
    ("logo-gem-rush.png", "logo-gem-rush-320.webp", 320, None, (291, 73), 291, 1.5),
    ("logo-gem-rush-boost.png", "logo-gem-rush-boost-320.webp", 320, None, (291, 73), 291, 1.5),
]


def resample(im, size):
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND)
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB")).astype(float)


def psnr(a, b):
    mse = np.mean((a - b) ** 2)
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    results = []
    for master_name, out, width, quality, box, drawn, max_ratio in JOBS:
        master = Image.open(os.path.join(MACHINE, master_name)).convert("RGBA")
        height = round(width * master.height / master.width)
        buf = io.BytesIO()
        if quality is None:
            resample(master, (width, height)).save(buf, "WEBP", lossless=True, method=6)
        else:
            resample(master, (width, height)).save(buf, "WEBP", quality=quality, method=6)
        data = buf.getvalue()
        copy = Image.open(io.BytesIO(data)).convert("RGBA")
        value = psnr(over_ground(resample(master, box)), over_ground(resample(copy, box)))
        ratio = width / drawn
        ok = value >= BAR and ratio <= max_ratio
        results.append((out, data, value, ratio, ok))
        print(f"{out}: {len(data)} bytes, {value:.2f} dB at {box[0]} by {box[1]} device px, {ratio:.2f} times {drawn} px "
              f"{'ok' if ok else 'NOT OK'}")
    if not all(r[4] for r in results):
        print("not written: a copy is under 41 dB or over the ratio")
        return 1
    for out, data, _, _, _ in results:
        with open(os.path.join(MACHINE, out), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
