#!/usr/bin/env python3
"""The Hold and Win coin face at 96 px for the smallest phones (art lane, round one hundred and seventy-nine, item DX).

On a 320 by 568 phone at 2x the coin is drawn 73 device px (36.6 CSS px), and the CSS fetched the 192 px copy: 2.6 times its drawn size.
This writes a 96 px copy of hw-coin-face-192.webp, WebP at quality 95, for those phones only (css/app.css, the max-width: 360px rule).
Measured at the drawn size: 42.0 dB at 73 device px (the bar is 39 dB). At 144 device px the 96 px copy would be soft (34 dB), so the
rule is for phones up to 360 px wide and 2x only, where the coin is 73 to 96 device px.

Usage: python3 tools/assets/hw-coin-face-96.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "hw-coin-face-192.webp")
OUT = os.path.join(MACHINE, "hw-coin-face-96.webp")
DRAWN = 73  # the coin on a 320 by 568 phone at 2x (36.6 CSS px)
GROUND = (30, 20, 40)  # the Hold and Win cell's dark ground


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
    scaled(source, 96).save(OUT, "WEBP", quality=95, method=6)
    copy = Image.open(OUT).convert("RGBA")
    p = psnr(over_ground(scaled(source, DRAWN)), over_ground(scaled(copy, DRAWN)))
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes): {p:.2f} dB at {DRAWN} device px {'ok' if p >= 39 else 'UNDER'}")
    return 0 if p >= 39 else 1


if __name__ == "__main__":
    raise SystemExit(main())
