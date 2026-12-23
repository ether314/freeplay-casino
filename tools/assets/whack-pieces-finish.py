#!/usr/bin/env python3
"""Cut and join the rendered Whack-a-Gem pictures into the file the page loads (art lane, 2026-12-15, queue item 27).

    python3 tools/assets/whack-pieces-finish.py DIR

DIR holds the PNGs of tools/assets/whack-pieces.py: hole-back.png and hole-rim.png. The hole becomes one sheet of two 224 by 224 pictures side by side
(assets/whack/holes.webp: the pit with its rim and dark floor, then the rim alone). The rim picture keeps only the front half of the ring: its alpha is 0 above 54% of the
height and 1 from 60%, so what css/whackskin.css lays over the item (the hole's ::after) is the lip the item rises from behind, and the pit above it shows through.
"""
import os
import sys

import numpy as np
from PIL import Image

HOLE = 224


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
    # the bomb (assets/pieces/bomb.webp) is the Mines one: tools/assets/mines-pieces-finish.py --bare-bomb

if __name__ == '__main__':
    main()
