#!/usr/bin/env python3
"""Shrink the Penalty ball render to the picture the page loads (art lane, 2026-12-15, queue item 13).

    python3 tools/assets/penalty-ball-finish.py DIR/ball.png

ball.png is the output of tools/assets/penalty-ball.py (RGBA, square, supersampled). It is shrunk to 160 px and written as assets/penalty/ball.webp, which css/penaltyskin.css lays over the
game's .pen-ball box (36 px at its largest, so 160 px serves a 3x screen with room to spare).
"""
import os
import sys

from PIL import Image


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    im = Image.open(sys.argv[1]).convert("RGBA").resize((160, 160), Image.LANCZOS)
    out = os.path.join("assets", "penalty", "ball.webp")
    im.save(out, "WEBP", quality=85, alpha_quality=90, method=6)
    print(out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
