#!/usr/bin/env python3
"""Write the rendered High Striker pictures as the two files the page loads (art lane, 2026-12-15, queue item 28).

    python3 tools/assets/strike-pieces-finish.py DIR

DIR holds the PNGs of tools/assets/strike-pieces.py: gauge.png and marker.png. The gauge becomes assets/strike/gauge.webp at 192 by 600 (the 96 by 300 px gauge at 2x) and the
marker assets/strike/marker.webp at 216 by 32 (the 108 by 16 px marker at 2x). css/strikeskin.css lays each over its element, edge to edge.
"""
import os
import sys

from PIL import Image

FILES = [('gauge', (192, 600)), ('marker', (216, 32))]


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    os.makedirs(os.path.join('assets', 'strike'), exist_ok=True)
    for name, size in FILES:
        im = Image.open(os.path.join(sys.argv[1], name + '.png')).convert('RGBA').resize(size, Image.LANCZOS)
        out = os.path.join('assets', 'strike', name + '.webp')
        im.save(out, 'WEBP', quality=80, alpha_quality=90, method=6)
        print(out, im.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
