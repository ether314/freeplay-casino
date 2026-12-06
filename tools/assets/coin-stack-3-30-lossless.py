#!/usr/bin/env python3
"""coin-stack-3-30.webp, lossless, from the three-coin master (art lane, queue 573 item 43).

The TOTAL BET stack's box on a window 1280 to 1400 px wide and 761 to 800 px tall is 20.9517 CSS px (contain; the owner is 21.0412 by 20.9517, measured at
1280 by 761, 768 and 800, 1366 by 768 and 1400 by 761 and 800 alike), so its side is round(20.9517 d): 30 device px from 1.4081 to 1.4557. The 24 copy drew it
at 1.25 times there and read 32.8 dB (1366 by 768 at 1.45x, the probe); no 30 copy existed. The copy is cut to its own box, so it draws at 1 times. It is used
only in that window and density band (css/scene.css, with the stack-3 bands of queue 573 item 43).
The source is the three-coin master, coin-stack-3.webp (256 px), which is the reference the probe measures against. The recipe is the house one:
premultiplied Lanczos resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-3-30-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
SIZES = (30,)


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
