#!/usr/bin/env python3
"""Gem Swap board backdrop copies cut to the board's own square box (art lane, queue 149 item 3).

css/scene.css paints `html .gw-board` with cover fit into a square box (380 css px wide; 358 on a 390 px phone). Only the
centre 800 by 800 of the 1200 by 800 master (and of the 2400 by 1600 master) is ever shown. These copies are that same
centre crop resized to the box: assets/bg-swap-board-380.webp (1x) and assets/bg-swap-board-760.webp (2x, enough for
the 358 css phone board at 2x as well), so the overdraw is 1.0 on desktop and 1.06 on the phone at 2x.
Run from the repo root: python3 tools/assets/swap-board-copies.py
"""
import os
import sys

from PIL import Image

JOBS = [
    (os.path.join("assets", "swap", "bg-swap-1200.png"), 380, os.path.join("assets", "bg-swap-board-380.webp")),
    (os.path.join("assets", "swap", "bg-swap-2400.png"), 760, os.path.join("assets", "bg-swap-board-760.webp")),
]


def centre_square(im):
    """The part of im that a cover fit into a square shows: the centred square of the shorter side."""
    sw, sh = im.size
    side = min(sw, sh)
    left, top = (sw - side) // 2, (sh - side) // 2
    return im.crop((left, top, left + side, top + side))


def main():
    for src, side, out in JOBS:
        im = Image.open(src).convert("RGB")
        board = centre_square(im).resize((side, side), Image.LANCZOS)
        board.save(out, "WEBP", quality=90, method=6)
        print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes ({side} by {side}) from {src}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
