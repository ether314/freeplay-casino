#!/usr/bin/env python3
"""Join the rendered Gem Dig pictures into the two files the page loads (art lane, 2026-12-15, queue item 23).

    python3 tools/assets/gemdig-pieces-finish.py DIR

DIR holds the PNGs of tools/assets/gemdig-pieces.py: plate-{dirt,hollow,found,missed}.png and piece-diamond.png. The plates become one sheet of four pictures side by side
(assets/gemdig/plates.webp, 512 by 128), so a state change in the game moves background-position and never waits on a new file. The diamond becomes assets/gemdig/diamond.webp
(128 by 128) with a soft shadow added under it, drawn here: the render has none, because a Blender shadow catcher cannot sit on the pit's floor and its curved walls at once.
css/gemdigskin.css picks the plate with background-position 0%, 33.333%, 66.667% and 100% and lays the diamond over a found cell.
"""
import os
import sys

from PIL import Image, ImageFilter

PLATES = ['plate-dirt', 'plate-hollow', 'plate-found', 'plate-missed']
SIDE = 128


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    os.makedirs(os.path.join('assets', 'gemdig'), exist_ok=True)
    sheet = Image.new('RGBA', (SIDE * len(PLATES), SIDE), (0, 0, 0, 0))
    for i, p in enumerate(PLATES):
        sheet.paste(Image.open(os.path.join(src, p + '.png')).convert('RGBA').resize((SIDE, SIDE), Image.LANCZOS), (i * SIDE, 0))
    out = os.path.join('assets', 'gemdig', 'plates.webp')
    sheet.save(out, 'WEBP', quality=82, alpha_quality=90, method=6)
    print(out, sheet.size, os.path.getsize(out), 'bytes')

    gem = Image.open(os.path.join(src, 'piece-diamond.png')).convert('RGBA').resize((SIDE, SIDE), Image.LANCZOS)
    shadow = Image.new('RGBA', (SIDE, SIDE), (0, 0, 0, 0))
    a = gem.getchannel('A').point(lambda v: int(v * 0.5))
    shadow.putalpha(a)
    shadow = shadow.filter(ImageFilter.GaussianBlur(3))
    base = Image.new('RGBA', (SIDE, SIDE), (0, 0, 0, 0))
    base.alpha_composite(shadow, (3, 5))
    base.alpha_composite(gem)
    out = os.path.join('assets', 'gemdig', 'diamond.webp')
    base.save(out, 'WEBP', quality=86, alpha_quality=92, method=6)
    print(out, base.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
