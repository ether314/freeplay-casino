#!/usr/bin/env python3
"""The 128 px copy of each lobby die, for the lobby's 1x screens (art lane, round 187, item JO).

On a 1x desktop or tablet the lobby draws each die at 86 to 109 device px (measured at 1280 by 800, 1920 by 1080, 1024 by 768 and 768 by
1024, all at 1x). The copy the lobby fetched there was the 192 px one, which drew at 1.8 to 2.2 times its size (over-size: bytes only). This
writes assets/dice/die-N-128.webp from the same PNG source as the 192 px copy (dice-webp.py): premultiplied Lanczos, WebP at quality 95
(method 6). At quality 92 the worst die measured 39.11 dB, so 95 keeps a margin. js/lobby.js die() uses it as the 1x candidate (src), with
the 192 px copy at 2x and the 384 px at 3x.

Checked at the lobby ground (30, 20, 40), against the 384 px source scaled the same way, at each drawn size: the copy measures 39.5 dB or more
at 86 to 109 device px (bar 39 dB), and each file is 3.8 to 4.4 KB against 5.1 to 5.9 KB for the 192 px copy. The script exits 1 when any
die is under the bar at any of those sizes.

Usage: python3 tools/assets/die-128.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os
import sys

from PIL import Image

DICE = os.path.join("assets", "dice")
SIZE = 128
QUALITY = 95
GROUND = (30, 20, 40)  # the lobby's dark ground behind the dice
DRAWN = (86, 95, 100, 102, 107, 109)  # device px at 1x across the lobby's widths
BAR = 39.0


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    failed = False
    for n in range(1, 7):
        src_path = os.path.join(DICE, f"die-{n}.png")
        out = os.path.join(DICE, f"die-{n}-{SIZE}.webp")
        src = Image.open(src_path).convert("RGBA")
        if src.width != src.height:
            raise SystemExit(f"{src_path} is not square")
        small = src.convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
        small.save(out, "WEBP", quality=QUALITY, method=6)
        copy = Image.open(out).convert("RGBA")
        worst = min(psnr(over(scaled(src, d)), over(scaled(copy, d))) for d in DRAWN)
        ok = worst >= BAR
        failed = failed or not ok
        print(f"die-{n}-{SIZE}.webp  {os.path.getsize(out):5d} bytes  worst {worst:5.2f} dB at {min(DRAWN)} to {max(DRAWN)} device px  {'ok' if ok else 'FAIL'}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
