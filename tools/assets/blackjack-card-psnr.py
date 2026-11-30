#!/usr/bin/env python3
"""The Blackjack lobby tile's card body at the 3x phone's drawn size (art lane, round 184, item HM).

The card body (css/scene.css, `.art-bj .mini-card.mini-3d::before`) is 110 CSS px wide for a 74 px card, and the tile scales the card: on a
390 by 844 phone at 3x the card is 91 CSS px, so the body is about 135 CSS px, 406 device px. The 3x copy (blackjack-card.webp, 330 px) is
0.81 times that: an upscale of 1.23. The lane's bar is the PSNR at the drawn size, against the 440 px source (blackjack-card.png) cut to the
same size, over the lobby ground: 46.0 dB at 406 device px, so the copy stays (a 406 px copy would be 57 KB, 21 KB more, for no measurable
gain). At 2x the 256 px copy is 0.95 times its body (270 device px) and passes on ratio.

Usage: python3 tools/assets/blackjack-card-psnr.py     (run from the repo root; needs Pillow)
"""
import math
import os

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "blackjack-card.png")  # 440 by 584: 4 px per CSS px
COPY = os.path.join(MACHINE, "blackjack-card.webp")  # 330 by 438: the 3x copy
DRAWN = 406  # device px of the card body on a 390 by 844 phone at 3x
GROUND = (30, 20, 40)  # the lobby's dark ground behind the tile
BAR = 39.0


def scaled(im, width):
    height = max(1, round(width * im.height / im.width))
    return im.convert("RGBa").resize((width, height), Image.LANCZOS).convert("RGBA")


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def main():
    source = Image.open(SOURCE).convert("RGBA")
    copy = Image.open(COPY).convert("RGBA")
    p = psnr(over(scaled(source, DRAWN)), over(scaled(copy, DRAWN)))
    print(f"the 3x copy ({copy.size[0]} px) at {DRAWN} device px against the source: {p:.2f} dB {'ok' if p >= BAR else 'UNDER'} (bar {BAR:.0f})")
    return 0 if p >= BAR else 1


if __name__ == "__main__":
    raise SystemExit(main())
