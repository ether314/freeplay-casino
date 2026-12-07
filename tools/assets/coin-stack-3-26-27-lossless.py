#!/usr/bin/env python3
"""coin-stack-3-26.webp and coin-stack-3-27.webp, lossless, from the three-coin master (art lane, queue 570 item 4).

The TOTAL BET stack draws 21 CSS px on a window 901 px and wider and 501 to 800 px tall (the stage zooms to 0.7; coin-stack-3-24, queue 430 item 13). At
density 1.25 that is 26 device px (21 times 1.25 is 26.25) and at 1.3 it is 27 (27.3). The 24 copy drew them at 1.08 and 1.125 times: 1366 by 768 at 1.25x read
36.7 dB and at 1.3x 36.0, both under the 39 bar. Each copy is cut to its own box, so it draws at 1 times there. The copies are used only at density 1.22 to 1.26
(26 px) and 1.27 to 1.30 (27 px), in the same window (css/scene.css, after the stack-3 24 rule). The 1.19 and 1.2 densities keep the 24 copy (25 px).

The source is the three-coin master, coin-stack-3.webp (256 px), which is the reference the probe measures against. The recipe is the house one:
premultiplied Lanczos resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-3-26-27-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
SIZES = (26, 27)


def main():
    src = Image.open(os.path.join(MACHINE, "coin-stack-3.webp")).convert("RGBa")
    for size in SIZES:
        dst = os.path.join(MACHINE, f"coin-stack-3-{size}.webp")
        if os.path.exists(dst):
            print("kept (existing)", os.path.normpath(dst))
            continue
        out = src.resize((size, size), Image.LANCZOS).convert("RGBA")
        out.save(dst, "WEBP", lossless=True, method=6)
        print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")


if __name__ == "__main__":
    main()
