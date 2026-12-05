#!/usr/bin/env python3
"""coin-stack-3-28.webp and coin-stack-3-29.webp, lossless, from the three-coin master (art lane, queue 573 item 8).

The TOTAL BET stack draws 21 CSS px on a window 1280 to 1400 px wide and 761 to 800 px tall (the same stage zoom as the 26 and 27 copies,
tools/assets/coin-stack-3-26-27-lossless.py). At density 1.35 that is 28 device px (21 times 1.35 is 28.35) and at 1.375 it is 29 (28.9). The 24 copy
drew them at 1.17 and 1.21 times: 1366 by 768 at 1.35x read 35.2 dB and at 1.375x 33.7, both under the 39 bar. Each copy is cut to its own box, so it
draws at 1 times there. The copies are used only at density 1.33 to 1.36 (28 px) and 1.37 to 1.4 (29 px), in the same window (css/scene.css, after the
stack-3 27 rule).

The source is the three-coin master, coin-stack-3.webp (256 px), which is the reference the probe measures against. The recipe is the house one:
premultiplied Lanczos resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-3-28-29-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
SIZES = (28, 29)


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
