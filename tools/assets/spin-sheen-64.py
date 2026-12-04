#!/usr/bin/env python3
"""The SPIN sheen's copy for the 1x desktop, spin-sheen-64.webp (art lane, queue 407 item 4).

The SPIN sheen is a soft gradient that the SPIN button draws over its face (`.machine-gem-rush .btn-spin::after` in css/scene.css, with a
CSS blur). On a 1x desktop screen it draws about 58 by 118 device px, and the 96 px copy it used (spin-sheen-96.webp, 878 bytes) is 1.65
times that box, which picture-sizes flags at 1280 px 1x.

This writes the 64 px copy from the sheen's master (spin-sheen.png, 512 by 160), premultiplied Lanczos, then WebP lossless (method 6), the
house recipe for a small picture. The sheen is blurred on the page, so the probe's figure is the one that counts: the probe applies the
element's CSS blur to the copy and to its reference (tools/playtest/machine-draws.cjs, load_box). Run the probe on the 1x desktop before
the rule is kept: `VIEWS=1280x800@1 ROUTES=slots node tools/playtest/machine-draws.cjs` must read the copy at 41 dB or more.

Usage: python3 tools/assets/spin-sheen-64.py     (run from the repo root; needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = os.path.join(MACHINE, "spin-sheen.png")
OUT = os.path.join(MACHINE, "spin-sheen-64.webp")
WIDTH = 64


def main():
    master = Image.open(MASTER).convert("RGBA")
    height = round(WIDTH * master.height / master.width)
    out = master.convert("RGBa").resize((WIDTH, height), Image.LANCZOS).convert("RGBA")
    out.save(OUT, "WEBP", lossless=True, method=6)
    print("wrote", OUT, out.size, os.path.getsize(OUT), "bytes; measure it with the probe (see the docstring)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
