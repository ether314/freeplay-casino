#!/usr/bin/env python3
"""Join the two rendered Lockpick dials into the sheet the page loads (art lane, 2026-12-15, queue item 26).

    python3 tools/assets/lockpick-pieces-finish.py DIR

DIR holds the PNGs of tools/assets/lockpick-pieces.py: dial-idle.png and dial-focus.png. They become one sheet of two pictures side by side, 215 by 98 px each (the 107.5 by
49 px dial at 2x): assets/lockpick/dials.webp. css/lockpickskin.css picks the picture with background-position 0% (idle) and 100% (a focused dial).
"""
import os
import sys

from PIL import Image

PARTS, SIZE = ['dial-idle', 'dial-focus'], (215, 98)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    os.makedirs(os.path.join('assets', 'lockpick'), exist_ok=True)
    sheet = Image.new('RGBA', (SIZE[0] * len(PARTS), SIZE[1]), (0, 0, 0, 0))
    for i, p in enumerate(PARTS):
        im = Image.open(os.path.join(sys.argv[1], p + '.png')).convert('RGBA').resize(SIZE, Image.LANCZOS)
        sheet.paste(im, (i * SIZE[0], 0))
    out = os.path.join('assets', 'lockpick', 'dials.webp')
    sheet.save(out, 'WEBP', quality=80, alpha_quality=88, method=6)
    print(out, sheet.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
