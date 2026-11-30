#!/usr/bin/env python3
"""The Gem Rush SPIN face at 560 px, rebuilt from its origin for sideways 3x phones (art lane, round 194, item FU).

spin-gem-560.webp is the 2x phone's and the sideways 3x phone's copy of the base SPIN face. On a phone held sideways at 3x (844 by 390 CSS
px) the button draws about 415 device px wide, and the shipped copy measured 39.35 dB there, with 0.35 dB to spare. The copy was re-encoded
from an earlier file (a second generation), so this rebuilds it from its origin, spin-gem.png (560 by 300), at WebP quality 92 (method 6),
Lanczos, premultiplied, and measures it at 415 device px against the origin over the SPIN's dark ground. It writes the file only when the
copy measures at least 39.5 dB (fresh: 41.1 dB, 32.8 KB against 30.9 KB). The Boost copy (41.5 dB shipped) is unchanged.

Usage: python3 tools/assets/spin-560-origin.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
ORIGIN = os.path.join(MACHINE, "spin-gem.png")
OUT = os.path.join(MACHINE, "spin-gem-560.webp")
WIDTH = 560
QUALITY = 92
MEASURE = 415
GROUND = (30, 20, 40)
BAR = 39.5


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
    origin = Image.open(ORIGIN).convert("RGBA")
    buf = io.BytesIO()
    scaled(origin, WIDTH).save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    buf.seek(0)
    copy = Image.open(buf).convert("RGBA")
    value = psnr(over(scaled(origin, MEASURE)), over(scaled(copy, MEASURE)))
    ok = value >= BAR
    print(f"spin-gem-560.webp: {len(data)} bytes, {value:.2f} dB at {MEASURE} device px against its origin {'ok' if ok else 'UNDER'}")
    if not ok:
        print("not written: under the bar")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
