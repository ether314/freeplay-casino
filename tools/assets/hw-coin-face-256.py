#!/usr/bin/env python3
"""The Hold and Win coin face at 256 px for tablets at 2x (art lane, round 185, item IL).

A tablet at 2x draws the coin about 213 device px wide (768 by 1024 at 2x). The 2x candidate of the coin's image-set is the 192 px copy,
which is 0.90 times that: it passes the ratio but measures 38.3 dB at the drawn size, under the 39 dB bar. This writes
hw-coin-face-256.webp from the 384 px face (hw-coin-face.webp), WebP at quality 90 (method 6), Lanczos, premultiplied. Measured at 213 device
px: 42.1 dB, for 11.4 KB (the 384 face is 12.7 KB). css/app.css uses it for tablet widths at 2x (min-width 481px, max-width 1024px).

Usage: python3 tools/assets/hw-coin-face-256.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "hw-coin-face.webp")
OUT = os.path.join(MACHINE, "hw-coin-face-256.webp")
DRAWN = 213  # device px of the coin on a 768 by 1024 tablet at 2x
GROUND = (30, 20, 40)  # the Hold and Win cell's dark ground
BAR = 39.0


def scaled(im, width):
    height = max(1, round(width * im.height / im.width))
    return im.convert("RGBa").resize((width, height), Image.LANCZOS).convert("RGBA")


def over_ground(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    source = Image.open(SOURCE).convert("RGBA")
    scaled(source, 256).save(OUT, "WEBP", quality=90, method=6)
    copy = Image.open(OUT).convert("RGBA")
    p = psnr(over_ground(scaled(source, DRAWN)), over_ground(scaled(copy, DRAWN)))
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes): {p:.2f} dB at {DRAWN} device px {'ok' if p >= BAR else 'UNDER'}")
    return 0 if p >= BAR else 1


if __name__ == "__main__":
    raise SystemExit(main())
