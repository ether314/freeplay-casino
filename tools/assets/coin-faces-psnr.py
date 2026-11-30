#!/usr/bin/env python3
"""The Hold and Win coin's face copies at the nine sizes of tools/playtest/coin-faces.cjs (art lane, round 193, item ET).

Each screen takes one copy and draws it at the coin's device width (the coin check's own figures). The copy is measured against the 384 px
face the page ships (assets/machine/hw-coin-face.webp), scaled to the same width and composited over the Hold and Win cell's dark ground,
which is the lane's convention for copies of a shipped picture (as for the dice). The bar is 39 dB. Exits 1 when a screen's copy is under it.

Usage: python3 tools/assets/coin-faces-psnr.py     (run from the repo root; needs Pillow)
"""
import math
import sys

from PIL import Image

GROUND = (30, 20, 40)
BAR = 39.0
REFERENCE = "assets/machine/hw-coin-face.webp"
# screen, device width of the coin (the coin check's figures), and the copy the screen takes
SIZES = [
    ("320 by 568 at 2x", 73, 128),
    ("375 by 667 at 2x", 91, 128),
    ("390 by 844 at 2x", 96, 128),
    ("360 by 740 at 3x", 129, 192),
    ("390 by 844 at 3x", 144, 192),
    ("768 by 1024 at 2x", 213, 256),
    ("1280 by 800 at 1x", 93, 128),
    ("1280 by 800 at 2x", 186, 192),
    ("1024 by 768 at 1x", 93, 128),
    ("844 by 390 at 2x", 236, 256),
    ("844 by 390 at 3x", 354, 384),
    ("568 by 320 at 1x", 76, 144),
    ("568 by 320 at 2x", 153, 256),
    ("844 by 390 at 1x", 118, 144),
]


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
    ref = Image.open(REFERENCE).convert("RGBA")
    copies = {}
    failed = False
    for screen, drawn, copy in SIZES:
        if copy not in copies:
            copies[copy] = Image.open(f"assets/machine/hw-coin-face{'' if copy == 384 else '-' + str(copy)}.webp").convert("RGBA")
        value = psnr(over(scaled(ref, drawn)), over(scaled(copies[copy], drawn)))
        ok = value >= BAR
        failed = failed or not ok
        print(f"{screen}: the {copy} px copy at {drawn} device px, {value:.1f} dB {'ok' if ok else 'UNDER the bar'}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
