#!/usr/bin/env python3
"""Join the rendered Mines pictures into the two sheets the page loads (art lane, 2026-12-15, queue item 19).

    python3 tools/assets/mines-pieces-finish.py DIR

DIR holds the PNGs of tools/assets/mines-pieces.py: plate-{hidden,safe,mine,boom}.png (the tile in each state) and piece-{gem,bomb,burst}.png (what sits on it).
Each family becomes one sheet of pictures side by side, so a state change in the game moves background-position and never waits on a new file:
assets/mines/plates.webp (4 pictures, 512 by 128) and assets/mines/pieces.webp (3 pictures, 384 by 128). css/minesskin.css picks the picture with
background-position 0%, 33.333%, 66.667% and 100% for the plates and 0%, 50% and 100% for the pieces.
"""
import os
import sys

from PIL import Image

FAMILIES = [
    ('plates', ['plate-hidden', 'plate-safe', 'plate-mine', 'plate-boom'], 128),
    ('pieces', ['piece-gem', 'piece-bomb', 'piece-burst'], 128),
]


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    os.makedirs(os.path.join('assets', 'mines'), exist_ok=True)
    for name, parts, side in FAMILIES:
        sheet = Image.new('RGBA', (side * len(parts), side), (0, 0, 0, 0))
        for i, p in enumerate(parts):
            im = Image.open(os.path.join(src, p + '.png')).convert('RGBA').resize((side, side), Image.LANCZOS)
            sheet.paste(im, (i * side, 0))
        out = os.path.join('assets', 'mines', name + '.webp')
        sheet.save(out, 'WEBP', quality=80, alpha_quality=88, method=6)
        print(out, sheet.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
