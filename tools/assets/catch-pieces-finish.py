#!/usr/bin/env python3
"""Write the rendered Gem Catch basket as the file the page loads (art lane, 2026-12-15, queue item 29).

    python3 tools/assets/catch-pieces-finish.py DIR

DIR holds basket.png of tools/assets/catch-pieces.py. It becomes assets/catch/basket.webp at 148 by 44 (the 74 by 22 px basket at 2x); css/catchskin.css lays it over the basket, edge to edge.
"""
import os
import sys

from PIL import Image


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    os.makedirs(os.path.join('assets', 'catch'), exist_ok=True)
    im = Image.open(os.path.join(sys.argv[1], 'basket.png')).convert('RGBA').resize((148, 44), Image.LANCZOS)
    out = os.path.join('assets', 'catch', 'basket.webp')
    im.save(out, 'WEBP', quality=82, alpha_quality=90, method=6)
    print(out, im.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
