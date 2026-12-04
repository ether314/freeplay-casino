#!/usr/bin/env python3
"""The TOTAL BET stack's copy at 3x (art lane, round 193, item EU; trimmed in queue 403 item 1).

assets/machine/coin-stack-128.webp is written from the stack's render (coin-stack.png, 256 px) at WebP quality 92 (method 6), Lanczos,
premultiplied. It is measured at its drawn device width (90 px at 3x) against the render scaled the same way, over the dark ground (the
bar is 39 dB), and the script writes the file only when it passes. The 80 px copy the browser took there (its 2x candidate) measured
36.2 dB, and the 40 px copy 28.6 dB.

Retired in queue 403 item 1, with their rules gone: coin-stack-96.webp (the TOTAL BET's 2x candidate is coin-stack-80.webp) and
logo-gem-rush-640.webp (the logo at 2.5 device pixels and up uses logo-gem-rush-896.webp). css/scene.css gives coin-stack-128.webp to
the TOTAL BET's 3x candidate.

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
    jobs = [
        ("coin-stack-128.webp", stack, 128, 90),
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
