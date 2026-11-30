#!/usr/bin/env python3
"""The five-coin TOTAL BET stack's copy for a 1x landscape window (art lane, round 194, item FV).

On a 568 by 320 window at 1x the TOTAL BET cell draws its stack 30 device px wide, and the 40 px copy the 1x candidate takes measured 36.9 dB
there (the bar is 39 dB); 48 px measured 38.3 dB, and 56 px 39.8 dB. This writes coin-stack-56.webp from the render (coin-stack.png, 256 px) at
WebP quality 92 (method 6), Lanczos, premultiplied, and measures it at 30 device px against the render scaled the same way, over the dark ground.
It writes the file only when it passes. css/scene.css uses it under `max-height: 500px` at 1x only; a 1x desktop keeps the 40 px copy.

Usage: python3 tools/assets/coin-stack-56.py     (run from the repo root; needs Pillow with WebP support)
"""
import io
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "coin-stack.png")
OUT = os.path.join(MACHINE, "coin-stack-56.webp")
WIDTH = 56
QUALITY = 92
MEASURE = 30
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
    print(f"coin-stack-56.webp: {len(data)} bytes, {value:.2f} dB at {MEASURE} device px {'ok' if ok else 'UNDER'}")
    if not ok:
        print("not written: under the bar")
        return 1
    with open(OUT, "wb") as fh:
        fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
