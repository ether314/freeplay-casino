#!/usr/bin/env python3
"""coin-stack-3-25.webp, lossless, from the three-coin master (art lane, queue 573 item 15).

The TOTAL BET stack draws 21 CSS px on a 1280 by 700 to 736 px window, where the stage zoom gives it 25 device px at density 1.29 and 1.3 (1280 by 720
at 1.3x: the 24 copy read 40.5 dB, above the 39 bar and under the 41 target). Each copy is cut to its own box, so it draws at 1 times there. The copy
is used only at density 1.29 to 1.3 in that window (css/scene.css, after the item 11 and 12 rules). The 26 copy (the same window at 1.31 to 1.355x)
already exists; 1.31 and 1.32 were under the bar on the 24 copy (36.7 dB at 1.31x).

The source is the three-coin master, coin-stack-3.webp (256 px), which is the reference the probe measures against. The recipe is the house one:
premultiplied Lanczos resample, then WebP lossless (method 6). The copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-3-25-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
SIZES = (25,)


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
