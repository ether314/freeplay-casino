#!/usr/bin/env python3
"""Join the rendered Gem Pairs cards into the one file the page loads (art lane, 2026-12-15, queue item 24).

    python3 tools/assets/gempairs-pieces-finish.py DIR

DIR holds the PNGs of tools/assets/gempairs-pieces.py: plate-{back,front,match}.png. They become one sheet of three pictures side by side (assets/gempairs/plates.webp,
480 by 213: each picture is 160 by 213, twice a card's 79 by 105 CSS px), so a card's state change moves background-position and never waits on a new file.
css/gempairsskin.css picks the picture with background-position 0% (back), 50% (front) and 100% (the front of a matched card).
"""
import os
import sys

from PIL import Image

PLATES = ['plate-back', 'plate-front', 'plate-match']
W, H = 160, 213


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    os.makedirs(os.path.join('assets', 'gempairs'), exist_ok=True)
    sheet = Image.new('RGBA', (W * len(PLATES), H), (0, 0, 0, 0))
    for i, p in enumerate(PLATES):
        sheet.paste(Image.open(os.path.join(src, p + '.png')).convert('RGBA').resize((W, H), Image.LANCZOS), (i * W, 0))
    out = os.path.join('assets', 'gempairs', 'plates.webp')
    sheet.save(out, 'WEBP', quality=82, alpha_quality=90, method=6)
    print(out, sheet.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
