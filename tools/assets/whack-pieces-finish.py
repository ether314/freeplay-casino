#!/usr/bin/env python3
"""Cut and join the rendered Whack-a-Gem pictures into the two files the page loads (art lane, 2026-12-15, queue item 27).

    python3 tools/assets/whack-pieces-finish.py DIR

DIR holds the PNGs of tools/assets/whack-pieces.py: hole-back.png, hole-rim.png and bomb.png. The hole becomes one sheet of two 224 by 224 pictures side by side
(assets/whack/holes.webp: the pit with its rim and dark floor, then the rim alone). The rim picture keeps only the front half of the ring: its alpha is 0 above 54% of the
height and 1 from 60%, so what css/whackskin.css lays over the item (the hole's ::after) is the lip the item rises from behind, and the pit above it shows through. The bomb is
cropped to the drawn pixels (with its fuse), padded to a square and written at 128 by 128 (assets/whack/bomb.webp).
"""
import os
import sys

import numpy as np
from PIL import Image

HOLE = 224
BOMB = 128


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    os.makedirs(os.path.join('assets', 'whack'), exist_ok=True)
    back = Image.open(os.path.join(src, 'hole-back.png')).convert('RGBA').resize((HOLE, HOLE), Image.LANCZOS)
    rim = Image.open(os.path.join(src, 'hole-rim.png')).convert('RGBA').resize((HOLE, HOLE), Image.LANCZOS)
    a = np.array(rim).astype(np.float32)
    ys = (np.arange(HOLE) / HOLE)[:, None]
    ramp = np.clip((ys - 0.54) / 0.06, 0, 1)
    a[:, :, 3] *= ramp
    rim = Image.fromarray(a.astype(np.uint8), 'RGBA')
    sheet = Image.new('RGBA', (HOLE * 2, HOLE), (0, 0, 0, 0))
    sheet.paste(back, (0, 0))
    sheet.paste(rim, (HOLE, 0))
    out = os.path.join('assets', 'whack', 'holes.webp')
    sheet.save(out, 'WEBP', quality=78, alpha_quality=90, method=6)
    print(out, sheet.size, os.path.getsize(out), 'bytes')
    b = Image.open(os.path.join(src, 'bomb.png')).convert('RGBA')
    bb = b.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    b = b.crop(bb)
    side = max(b.size)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(b, ((side - b.width) // 2, side - b.height))   # sit the drawn part at the bottom of the square: the fuse sticks up into the spare room
    sq = sq.resize((BOMB, BOMB), Image.LANCZOS)
    out = os.path.join('assets', 'whack', 'bomb.webp')
    sq.save(out, 'WEBP', quality=82, alpha_quality=92, method=6)
    print(out, sq.size, os.path.getsize(out), 'bytes', 'bbox', bb)


if __name__ == '__main__':
    main()
