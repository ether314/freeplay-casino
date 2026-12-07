#!/usr/bin/env python3
"""The Boost SPIN sheen's copy for the 1440 by 820 window at density 1.15, spin-sheen-boost-56.webp (art lane, queue 430 item 34l).

The Boost sheen is drawn over the Boost SPIN button (`.stage.machine-gem-rush.boost .btn-spin::after` in css/scene.css, with a CSS blur) and its box
is stretched to the picture (`100% 100%`). On 1440 by 820 at 1.15x the box is 53 by 109 device px, and the 48 by 98 copy (spin-sheen-boost-48.webp) is
upscaled 1.10 to 1.11 times there and reads 38.8 dB: under the 39 bar. The button's shape is fixed, so the box's shape (about 0.49 wide to tall) holds on
every window; only the size changes. A 56 by 115 copy is 1.06 times the box, and it keeps the box's shape, so the browser does no more than that.

This writes the 56 by 115 copy from the Boost sheen's master (spin-sheen-boost.webp, 512 by 160) with the recipe of tools/assets/spin-sheen-boost-64.py
(premultiplied Lanczos, then WebP lossless, method 6). It is written only if it does not exist. The rule that draws it is in css/scene.css after the
boost 48 rule, for density 1.1 to 1.19 on 901 px and wider windows 801 to 900 px tall. Check it with
`ROUTES=slotsboost VIEWS=1440x820@1.15,1440x900@1.19 node tools/playtest/machine-draws.cjs` (the sheen line reads 41 dB or better).

Usage: python3 tools/assets/spin-sheen-boost-56-lossless.py     (run from the repo root; needs Pillow with WebP support)
"""
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
MASTER = os.path.join(MACHINE, "spin-sheen-boost.webp")
OUT = os.path.join(MACHINE, "spin-sheen-boost-56.webp")
WIDTH = 56
HEIGHT = 115  # 56 by 115 is 0.487 wide to tall, the 53 by 109 box is 0.486


def main():
    if os.path.exists(OUT):
        print("kept (existing)", OUT, os.path.getsize(OUT), "bytes")
        return 0
    master = Image.open(MASTER).convert("RGBA")
    out = master.convert("RGBa").resize((WIDTH, HEIGHT), Image.LANCZOS).convert("RGBA")
    out.save(OUT, "WEBP", lossless=True, method=6)
    print("wrote", OUT, out.size, os.path.getsize(OUT), "bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
