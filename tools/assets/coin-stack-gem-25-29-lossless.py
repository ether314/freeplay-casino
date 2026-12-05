#!/usr/bin/env python3
"""coin-stack-25 to coin-stack-31 .webp, lossless, from the gem BET coin stack's master (art lane, queue 573 items 21, 29 and 42).

The desktop BET cell draws the coin stack at 30 CSS px times the stage zoom and the density, so its box changes with the window. The 24 copy
(css/scene.css, `.machine-gem-rush .hud-cell.bet::before`, 901 px and wider, 900 px and under in height) draws 25 device px at 1280 by 800 at 1.2x,
26 at 1.25x, 27 at 1.3x, 28 at 1280 by 744 at 1.33x and 29 at 1366 by 768 at 1.375x. HEAD readings (machine-draws, gem3d): 37.9, 35.8, 34.4, 32.9 and
31.8 dB. A copy cut to each box in one pass is exact (the item 37, 110 and 124 lesson), so each reads at its own box with no second resample.
The copies are used only in their windows and density bands (css/scene.css, after the 24 rule).

The source is the BET coin stack's master, coin-stack.png, the reference the probe measures against. The recipe is the house one: premultiplied Lanczos
resample, then WebP lossless (method 6). Each copy is written only if it does not exist.

Run from the repo root (Pillow, as the other lane scripts):
    python3 tools/assets/coin-stack-gem-25-29-lossless.py
"""
import os

from PIL import Image

MACHINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "machine")
SIZES = (25, 26, 27, 28, 29, 30, 31)  # 30 is the 1440 by 900 box at 1.25x (queue 573 item 29) and the 1366 by 768 box at 1.408 to 1.456x (item 42); 31 is the 1366 by 768 box at 1.456 to 1.503x (item 42, 30.4 dB with the 24 copy)


def main():
    src = Image.open(os.path.join(MACHINE, "coin-stack.png")).convert("RGBa")
    for size in SIZES:
        dst = os.path.join(MACHINE, f"coin-stack-{size}.webp")
        if os.path.exists(dst):
            print("kept (existing)", os.path.normpath(dst))
            continue
        out = src.resize((size, size), Image.LANCZOS).convert("RGBA")
        out.save(dst, "WEBP", lossless=True, method=6)
        print("wrote", os.path.normpath(dst), out.size, os.path.getsize(dst), "bytes")


if __name__ == "__main__":
    main()
