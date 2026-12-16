#!/usr/bin/env python3
"""Join the rendered strip pieces into the three sheets the page loads (art lane, 2026-12-15, queue item 14).

    python3 tools/assets/walk-pieces-finish.py DIR

DIR holds the PNGs of tools/assets/walk-pieces.py: slab-{dark,ivory,gold}-sq.png (Random Walk's 64 px tiles), slab-{dark,ivory,gold}-cell.png (Edge Walk's 44 by 48 px cells) and
ball-{red,blue,dark}-ball.png (Two From the Bag's 64 px balls). Each family becomes one sheet of three pictures side by side, so a state change in the game moves the background
position and never waits on a new file: assets/walk/slabs-sq.webp, slabs-cell.webp and balls.webp. css/walkskin.css picks the picture with background-position 0%, 50% or 100%.
"""
import os
import sys

from PIL import Image

FAMILIES = [
    ('slabs-sq', ['slab-dark-sq', 'slab-ivory-sq', 'slab-gold-sq'], (128, 128)),
    ('slabs-cell', ['slab-dark-cell', 'slab-ivory-cell', 'slab-gold-cell'], (88, 96)),
    ('balls', ['ball-red-ball', 'ball-blue-ball', 'ball-dark-ball'], (128, 128)),
]


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    os.makedirs(os.path.join('assets', 'walk'), exist_ok=True)
    for name, parts, (w, h) in FAMILIES:
        sheet = Image.new('RGBA', (w * 3, h), (0, 0, 0, 0))
        for i, p in enumerate(parts):
            im = Image.open(os.path.join(src, p + '.png')).convert('RGBA').resize((w, h), Image.LANCZOS)
            sheet.paste(im, (i * w, 0))
        out = os.path.join('assets', 'walk', name + '.webp')
        sheet.save(out, 'WEBP', quality=78, alpha_quality=85, method=6)
        print(out, sheet.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
