#!/usr/bin/env python3
"""WebP copies of the Gem Rush machine's pictures (assets/machine/*.png), which the base Gem Rush route loads.

The PNGs are the sources (Blender and GIMP output, written by the tools/assets/gemrush-*.py scripts and the gimp/ scripts). The
route loads the .webp copies, so the first load of the slots route drops from about 3.9 MB to well under 1 MB. Quality 95 for the
velvet (its fine grain is the point of the GIMP pass: at 90 it smooths), 90 for the two crystal stages (their glows and dark
areas do not show the difference at 1:1), 95 for the frame, plaque, bezel, spin face, logo, glow ring and coin, which are
9-slice borders and sprites with alpha. Pillow is used because ImageMagick's WebP writer ignores its quality setting below 100.

Usage: python3 tools/assets/machine-webp.py          (writes next to each PNG; needs Pillow with WebP support)
"""
import glob
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MACHINE = os.path.join(HERE, "..", "..", "assets", "machine")
QUALITY = {"reel-velvet": 95, "stage-gem": 90, "stage-gem-portrait": 90}
DEFAULT = 95

total_png = total_webp = 0
for src in sorted(glob.glob(os.path.join(MACHINE, "*.png"))):
    name = os.path.splitext(os.path.basename(src))[0]
    out = os.path.join(MACHINE, name + ".webp")
    q = QUALITY.get(name, DEFAULT)
    im = Image.open(src)
    im.load()
    im.save(out, "WEBP", quality=q, method=6)
    a, b = os.path.getsize(src), os.path.getsize(out)
    total_png += a
    total_webp += b
    print(f"{name:22s} q{q}  {a:9d} -> {b:7d} bytes")
print(f"total {total_png} -> {total_webp} bytes")
sys.exit(0)
