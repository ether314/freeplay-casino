#!/usr/bin/env python3
"""The SPIN button's base face at 192 px, for 1x screens (art lane, round 189, item KQ).

css/scene.css draws the Gem Rush SPIN button from spin-gem.webp (256 px, 9.7 KB) at every screen that no media rule overrides, including 2x
desktops and tablets, so that file cannot change. On a 1x screen the button is drawn at 97 device px (a desktop) and about 138 px (a tablet),
and the 256 px face is 2.6 and 1.9 times those. This writes spin-gem-192.webp from the PNG source (spin-gem.png, 560 by 300) with the same
method as the other SPIN recodes (premultiplied Lanczos, WebP at quality 95, method 6), and prints its PSNR at the two 1x sizes against the
source, over the button's dark ground. The bar is 39 dB. A 160 px copy measures 38.3 dB at 138 px, so 192 px is the smallest that passes both.
css/scene.css uses the copy under `max-resolution: 1.49dppx` only.

Usage: python3 tools/assets/spin-192.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "spin-gem.png")
OUT = os.path.join(MACHINE, "spin-gem-192.webp")
WIDTH = 192
QUALITY = 95
GROUND = (30, 20, 40)  # the lobby's dark ground behind the button's face
DRAWN = (97, 138)  # device px of the button on a 1x desktop and a 1x tablet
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
    scaled(source, WIDTH).save(OUT, "WEBP", quality=QUALITY, method=6)
    copy = Image.open(OUT).convert("RGBA")
    values = [psnr(over(scaled(source, d)), over(scaled(copy, d))) for d in DRAWN]
    ok = min(values) >= BAR
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes): " + ", ".join(f"{d} px {v:.2f} dB" for d, v in zip(DRAWN, values))
          + f" {'ok' if ok else 'UNDER'}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
