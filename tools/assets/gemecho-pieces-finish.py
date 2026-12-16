#!/usr/bin/env python3
"""Join the rendered Gem Echo pads into the one file the page loads (art lane, 2026-12-15, queue item 25).

    python3 tools/assets/gemecho-pieces-finish.py DIR

DIR holds the PNGs of tools/assets/gemecho-pieces.py: plate-<colour>-{dim,lit}.png for ruby, emerald, topaz and amethyst. They become one sheet of eight pictures side by
side (assets/gemecho/plates.webp, 1792 by 224: each picture is 224 square, 1.57 times a pad's 143 CSS px, as the bezel's fine grain made the 2x sheet 64 KB and this one a
third of that), in the order ruby dim, ruby lit, emerald dim, emerald lit, topaz dim,
topaz lit, amethyst dim, amethyst lit, so a pad lighting up moves background-position and never waits on a new file. css/gemechoskin.css picks the picture with
background-position n * 14.2857%.
"""
import os
import sys

from PIL import Image

ORDER = [f'plate-{c}-{s}' for c in ('ruby', 'emerald', 'topaz', 'amethyst') for s in ('dim', 'lit')]
SIDE = 224


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    os.makedirs(os.path.join('assets', 'gemecho'), exist_ok=True)
    sheet = Image.new('RGBA', (SIDE * len(ORDER), SIDE), (0, 0, 0, 0))
    for i, p in enumerate(ORDER):
        sheet.paste(Image.open(os.path.join(src, p + '.png')).convert('RGBA').resize((SIDE, SIDE), Image.LANCZOS), (i * SIDE, 0))
    out = os.path.join('assets', 'gemecho', 'plates.webp')
    sheet.save(out, 'WEBP', quality=68, alpha_quality=85, method=6)
    print(out, sheet.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
