#!/usr/bin/env python3
"""The Gem Rush logo's copy for 3x landscape phones (art lane, round 194, item FR).

On a 844 by 390 phone at 3x the logo is drawn about 739 device px wide (`.machine-gem-rush .logo`, css/scene.css). The 640 px copy the 3x
candidate takes measured 35.9 dB there, and the 768 px copy 37.7 dB. This writes logo-gem-rush-896.webp from the logo's render
(logo-gem-rush.png, 1024 by 256) at WebP quality 92 (method 6), Lanczos, premultiplied, and measures it at 739 device px against the render
scaled the same way, over the dark ground. The bar is 39 dB; the file is written only when it passes (896 px: 39.4 dB, 42 KB). The portrait 3x
phone (437 px) keeps the 640 px copy.

Usage: python3 tools/assets/logo-896.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "logo-gem-rush.png")
OUT = os.path.join(MACHINE, "logo-gem-rush-896.webp")
WIDTH = 896
QUALITY = 92
MEASURE = 739  # device px of the logo on a 3x landscape phone
GROUND = (30, 20, 40)
BAR = 39.0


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
    source = Image.open(SOURCE).convert("RGBA")
    buf = io.BytesIO()
    scaled(source, WIDTH).save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    buf.seek(0)
    copy = Image.open(buf).convert("RGBA")
    value = psnr(over(scaled(source, MEASURE)), over(scaled(copy, MEASURE)))
    ok = value >= BAR
    print(f"logo-gem-rush-896.webp: {len(data)} bytes, {value:.2f} dB at {MEASURE} device px {'ok' if ok else 'UNDER'}")
    if not ok:
        print("not written: under the bar")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
