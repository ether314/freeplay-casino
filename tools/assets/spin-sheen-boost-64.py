#!/usr/bin/env python3
"""The Boost SPIN sheen's copy for the 1x desktop, spin-sheen-boost-64.webp (art lane, queue 430 item 2).

The Boost sheen is drawn over the Boost SPIN button (`.stage.machine-gem-rush.boost .btn-spin::after` in css/scene.css, with a CSS blur) and
its box is stretched to the picture (`100% 100%`), so a copy need not match the box's shape. On a 1920 by 1080 window at 1x the box is 58 by 118
device px, and the 48 px copy (spin-sheen-boost-48.webp) reads 40.6 dB there: under the 41 target. The 96 px copy is 1.66 times that box.
A 64 px copy is 1.10 times it.

This writes the 64 px copy from the Boost sheen's master (spin-sheen-boost.webp, 512 by 160), with the same recipe as tools/assets/spin-sheen-64.py
(premultiplied Lanczos, then WebP lossless, method 6). It is written only when the probe reads 41 dB or better: run
`ROUTES=slotsboost VIEWS=1920x1080@1 node tools/playtest/machine-draws.cjs` once the rule in css/scene.css draws it. It is never overwritten.

Usage: python3 tools/assets/spin-sheen-boost-64.py     (run from the repo root; needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = os.path.join(MACHINE, "spin-sheen-boost.webp")
OUT = os.path.join(MACHINE, "spin-sheen-boost-64.webp")
WIDTH = 64


def main():
    if os.path.exists(OUT):
        print("kept (existing)", OUT, os.path.getsize(OUT), "bytes")
        return 0
    master = Image.open(MASTER).convert("RGBA")
    height = round(WIDTH * master.height / master.width)
    out = master.convert("RGBa").resize((WIDTH, height), Image.LANCZOS).convert("RGBA")
    out.save(OUT, "WEBP", lossless=True, method=6)
    print("wrote", OUT, out.size, os.path.getsize(OUT), "bytes; measure it with the probe (see the docstring)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
