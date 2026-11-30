#!/usr/bin/env python3
"""The Gem Rush Boost SPIN button's face at 192 px, for 1x screens (art lane, round 190, item KS).

The boost face (css/scene.css, `.stage.machine-gem-rush.boost .btn-spin`) is spin-gem-boost.webp at 256 px (9.9 KB), and on a 1x screen the button
is drawn at 97 device px (a desktop) and 138 (a tablet): 2.64 and 1.86 times. Its only source is spin-gem-boost-784.webp (784 by 420, a WebP,
no PNG), so the copy is measured against that file. This writes spin-gem-boost-192.webp from it with the SPIN recodes' method (premultiplied
Lanczos, WebP at quality 95, method 6) and prints its PSNR at the two 1x sizes over the button's dark ground. The bar is 39 dB.
css/scene.css uses the copy under `max-resolution: 1.49dppx` only; 2x desktops and tablets keep the 256 px face.

Usage: python3 tools/assets/spin-boost-192.py     (run from the repo root; needs Pillow with WebP support)
"""
import math
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
SOURCE = os.path.join(MACHINE, "spin-gem-boost-784.webp")
OUT = os.path.join(MACHINE, "spin-gem-boost-192.webp")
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
