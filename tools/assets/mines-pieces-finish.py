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


def feather_shadow(im):
    """The shadow catcher is a square and would leave its edge on the tile: fade the dark, see-through pixels out toward the sides."""
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and a < 170 and max(r, g, b) < 60:
                d = (((x + 0.5) / w - 0.5) ** 2 + ((y + 0.5) / h - 0.5) ** 2) ** 0.5
                px[x, y] = (r, g, b, int(a * max(0.0, min(1.0, (0.42 - d) / 0.14))))
    return im


def lone_bomb(src):
    """The bomb by itself, cropped to what is drawn and padded to a square: Whack-a-Gem's and Gem Catch's (assets/pieces/bomb.webp).
    DIR is from: blender -b -P tools/assets/mines-pieces.py -- --out DIR --kind pieces --only bomb --bare --scale 4"""
    im = Image.open(os.path.join(src, 'piece-bomb.png')).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    side = max(im.size)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    out = os.path.join('assets', 'pieces', 'bomb.webp')
    sq.resize((128, 128), Image.LANCZOS).save(out, 'WEBP', quality=82, alpha_quality=90, method=6)
    print(out, os.path.getsize(out), 'bytes')


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    if sys.argv[1] == '--bare-bomb':
        return lone_bomb(sys.argv[2])
    src = sys.argv[1]
    os.makedirs(os.path.join('assets', 'mines'), exist_ok=True)
    for name, parts, side in FAMILIES:
        sheet = Image.new('RGBA', (side * len(parts), side), (0, 0, 0, 0))
        for i, p in enumerate(parts):
            im = Image.open(os.path.join(src, p + '.png')).convert('RGBA').resize((side, side), Image.LANCZOS)
            if p in ('piece-gem', 'piece-bomb'):
                im = feather_shadow(im)
            sheet.paste(im, (i * side, 0))
        out = os.path.join('assets', 'mines', name + '.webp')
        sheet.save(out, 'WEBP', quality=80, alpha_quality=88, method=6)
        print(out, sheet.size, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
