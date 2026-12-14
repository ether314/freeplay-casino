#!/usr/bin/env python3
# Packs the renders of tools/assets/casino-die.py into the sprite sheets the dice skin (css/diceskin.css, js/dice-skin.js) draws from
# (art lane, 2026-12-14, the owner's goal "use the same skills like blender or gimp to make the dice games way more hyper realistic").
#
#   python3 tools/assets/dice-sprites.py <raw dir>
#
# For each colour (red, ivory):
#   assets/dice/casino-<color>-rest.webp     6 columns (the value up, 1 to 6) by 3 rows (three turns of the die on the felt), 192 px cells
#   assets/dice/casino-<color>-tumble.webp   8 columns, one row: the die in the air, motion-blurred, for the roll
# Every cell of a sheet is cropped with one box (the union of the die's body over all of the sheet's pictures, made square, with a margin that holds
# the nearer part of the shadow), so a die keeps its size from one value to the next and the cell can be stretched to the element it replaces. The
# shadow's far edge is feathered to nothing at the cell's border, so the box cuts no hard line.
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'dice')
CELL = 192


def union_box(ims, margin=0.17, side=None):
    box = None
    for im in ims:
        # the die's body: the pixels that are almost opaque (the soft shadow under it is far fainter)
        b = im.getchannel('A').point(lambda a: 255 if a > 150 else 0).getbbox()
        if b:
            box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    x0, y0, x1, y1 = box
    body = max(x1 - x0, y1 - y0)
    side = side or int(round(body * (1 + 2 * margin)))
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + body * 0.04  # a little lower: the shadow falls below the die
    x0, y0 = int(round(cx - side / 2)), int(round(cy - side / 2))
    return (x0, y0, x0 + side, y0 + side)


def feather(cell, edge=16):
    # fade the alpha to nothing over the outer `edge` px, so a shadow that runs past the box ends softly
    w, h = cell.size
    mask = Image.new('L', (w, h), 255)
    px = mask.load()
    for y in range(h):
        for x in range(w):
            d = min(x, y, w - 1 - x, h - 1 - y)
            if d < edge:
                t = d / edge
                px[x, y] = int(255 * t * t * (3 - 2 * t))
    a = cell.getchannel('A')
    from PIL import ImageChops
    cell.putalpha(ImageChops.multiply(a, mask))
    return cell


def pack(raw, names, cols, rows, dst, side=None):
    ims = [Image.open(os.path.join(raw, n)).convert('RGBA') for n in names]
    box = union_box(ims, side=side)
    sheet = Image.new('RGBA', (CELL * cols, CELL * rows), (0, 0, 0, 0))
    for i, im in enumerate(ims):
        cell = feather(im.crop(box).resize((CELL, CELL), Image.LANCZOS))
        sheet.paste(cell, ((i % cols) * CELL, (i // cols) * CELL))
    sheet.save(dst, 'WEBP', quality=84, method=6, alpha_quality=90)
    return os.path.getsize(dst), box[2] - box[0]


def main():
    raw = sys.argv[1] if len(sys.argv) > 1 else 'casino-die-raw'
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for color in ('red', 'ivory'):
        # rows are the three turns, columns the values: cell (value v, turn t) sits at column v - 1, row t
        names = [f'rest-{color}-{v}-{t}.png' for t in range(3) for v in range(1, 7)]
        n, side = pack(raw, names, 6, 3, os.path.join(OUT, f'casino-{color}-rest.webp'))
        # the tumble sheet is cut with the resting sheet's box size, so the die keeps its size when a roll ends and the picture changes
        m, _ = pack(raw, [f'tumble-{color}-{i}.png' for i in range(8)], 8, 1, os.path.join(OUT, f'casino-{color}-tumble.webp'), side=side)
        print(f'casino-{color}-rest.webp {n // 1024} KB, casino-{color}-tumble.webp {m // 1024} KB')
        total += n + m
    print('total', total // 1024, 'KB')


if __name__ == '__main__':
    main()
