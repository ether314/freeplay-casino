#!/usr/bin/env python3
"""The machine pictures that were under the bar at the density they are drawn at (art lane, round 193, item EU).

Three copies are written from their repo renders, at WebP quality 92 (method 6), Lanczos, premultiplied; each is measured at its drawn device
width against its render scaled the same way, over the dark ground (the bar is 39 dB). The script writes the files only when every one passes.
  - assets/machine/coin-stack-96.webp (from coin-stack.png, 256 px): the TOTAL BET stack at 2x, drawn at 60 device px. The 80 px copy measured
    38.7 dB there.
  - assets/machine/coin-stack-128.webp: the same stack at 3x, drawn at 90 device px. The 80 px copy the browser took there (its 2x candidate)
    measured 36.2 dB, and the 40 px copy 28.6 dB.
  - assets/machine/logo-gem-rush-640.webp (from logo-gem-rush.png, 1024 by 256): the Gem Rush logo at 3x, drawn at 437 device px. The 480 px copy
    measured 37.1 dB there, and a higher-quality encode of that copy changed nothing (the copy's own resolution is the limit).
css/scene.css gives those copies to the 2x and 3x candidates (the TOTAL BET image-set, and the logo's image-set). The logo's 1x and 2x
candidates are unchanged.

Usage: python3 tools/assets/eu-machine-copies.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import io
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
QUALITY = 92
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


def encode(source, width):
    buf = io.BytesIO()
    scaled(source, width).save(buf, "WEBP", quality=QUALITY, method=6)
    data = buf.getvalue()
    buf.seek(0)
    return data, Image.open(buf).convert("RGBA")


def main():
    stack = Image.open(os.path.join(MACHINE, "coin-stack.png")).convert("RGBA")
    logo = Image.open(os.path.join(MACHINE, "logo-gem-rush.png")).convert("RGBA")
    jobs = [
        ("coin-stack-96.webp", stack, 96, 60),
        ("coin-stack-128.webp", stack, 128, 90),
        ("logo-gem-rush-640.webp", logo, 640, 437),
    ]
    results = []
    for name, source, width, drawn in jobs:
        data, copy = encode(source, width)
        value = psnr(over(scaled(source, drawn)), over(scaled(copy, drawn)))
        results.append((name, data, value))
        print(f"{name}: {len(data)} bytes, {value:.2f} dB at {drawn} device px {'ok' if value >= BAR else 'UNDER'}")
    if any(v < BAR for _, _, v in results):
        print("not written: a copy is under the bar")
        return 1
    for name, data, _ in results:
        with open(os.path.join(MACHINE, name), "wb") as fh:
            fh.write(data)
    print("written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
