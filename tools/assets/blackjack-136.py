#!/usr/bin/env python3
"""The Blackjack lobby card body at 136 px, for 1x screens (art lane, round 192, item ER).

The lobby's card body (css/scene.css, `.art.art-bj .mini-card.mini-3d::before`) is stretched over its box, which is 135.7 by 180.1 device px on
a 1x desktop (1280 by 800; JP and tools/playtest/blackjack-card-body.cjs). The 1x candidate was blackjack-card-128.webp, which measured 38.9 dB
at that box (under the 39 dB bar by 0.12): an upscale of 1.06 to the box. A copy at the box's own width measures far more. This writes
blackjack-card-136.webp from the 440 by 584 source (blackjack-card.png) at 136 px wide, WebP at quality 90 (method 6), and prints its PSNR at
the 1x box against the source stretched the same way, over the lobby's dark ground. The bar is 39 dB. The 2x candidate (256 px) and the 3x one
are unchanged.

Usage: python3 tools/assets/blackjack-136.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "blackjack-card.png")
OUT = os.path.join(MACHINE, "blackjack-card-136.webp")
WIDTH = 136
QUALITY = 90
GROUND = (30, 20, 40)
BOX = (135.69, 180.10)  # device px of the card body on a 1x desktop (1280 by 800), from tools/playtest/blackjack-card-body.cjs
BAR = 39.0


def stretch(im, w, h):
    return im.convert("RGBa").resize((round(w), round(h)), Image.LANCZOS).convert("RGBA")


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    source = Image.open(SOURCE).convert("RGBA")
    height = round(WIDTH * source.height / source.width)
    source.convert("RGBa").resize((WIDTH, height), Image.LANCZOS).convert("RGBA").save(OUT, "WEBP", quality=QUALITY, method=6)
    copy = Image.open(OUT).convert("RGBA")
    value = psnr(over(stretch(source, *BOX)), over(stretch(copy, *BOX)))
    ok = value >= BAR
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes): {value:.2f} dB at {BOX[0]} by {BOX[1]} device px {'ok' if ok else 'UNDER'}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
