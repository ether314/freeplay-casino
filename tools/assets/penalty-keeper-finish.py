#!/usr/bin/env python3
"""Shrink the Penalty keeper renders to the pictures the page loads (art lane, 2026-12-15, queue item 11).

    python3 tools/assets/penalty-keeper-finish.py DIR

DIR holds keeper-ready-raw.png and keeper-dive-raw.png from tools/assets/penalty-keeper.py (RGBA, square, supersampled). Each is shrunk to 640 px and written as
assets/penalty/keeper-ready.webp and keeper-dive.webp, which js/keeperart.js lays at x = -60, y = -45, 180 by 180 units of the old SVG's 60 by 90 viewBox. The color is smoothed a
little and every transparent pixel is given one flat color, so the file is small; the alpha edge is kept.
"""
import os
import sys

from PIL import Image, ImageFilter

SIZE = 640


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    os.makedirs(os.path.join("assets", "penalty"), exist_ok=True)
    for pose in ("ready", "dive"):
        raw = Image.open(os.path.join(sys.argv[1], f"keeper-{pose}-raw.png")).convert("RGBA")
        im = raw.resize((SIZE, SIZE), Image.LANCZOS)
        r, g, b, a = im.split()
        rgb = Image.merge("RGB", (r, g, b)).filter(ImageFilter.GaussianBlur(0.5))
        mask = a.point(lambda v: 255 if v > 8 else 0).filter(ImageFilter.MaxFilter(3))
        rgb = Image.composite(rgb, Image.new("RGB", (SIZE, SIZE), (235, 90, 160)), mask)
        out = os.path.join("assets", "penalty", f"keeper-{pose}.webp")
        Image.merge("RGBA", (*rgb.split(), a)).save(out, "WEBP", quality=78, alpha_quality=85, method=6)
        print(out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
