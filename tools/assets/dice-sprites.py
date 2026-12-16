#!/usr/bin/env python3
# Packs the renders of tools/assets/casino-die.py into the sprite sheets the dice skin (css/diceskin.css, js/dice-skin.js) draws from
# (art lane, 2026-12-14, the owner's goal "use the same skills like blender or gimp to make the dice games way more hyper realistic").
#
#   python3 tools/assets/dice-sprites.py <raw dir> [color ...]     (colors: red ivory green; none given means red and ivory; name only the one you rendered, so the others
#                                                                  are not re-encoded)
#
# For each colour:
#   assets/dice/casino-<color>-rest.webp     6 columns (the value up, 1 to 6) by 3 rows (three turns of the die on the felt), 192 px cells
#   assets/dice/casino-<color>-tumble.webp   8 columns, one row: the die in the air, motion-blurred, for the roll
# Every cell of a sheet is cropped with one box (the union of the die's body over all of the sheet's pictures, made square, with a margin that holds
# the nearer part of the shadow), so a die keeps its size from one value to the next and the cell can be stretched to the element it replaces. The
# shadow's far edge is faded to nothing at the cell's border over 52 px (the die itself is not faded), so the box cuts no hard line.
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'dice')
CELL = 192


def union_box(ims, margin=0.17, side=None, drop=0.04):
    box = None
    for im in ims:
        # the die's body: the pixels that are almost opaque (the soft shadow under it is far fainter)
        b = im.getchannel('A').point(lambda a: 255 if a > 150 else 0).getbbox()
        if b:
            box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    x0, y0, x1, y1 = box
    body = max(x1 - x0, y1 - y0)
    side = side or int(round(body * (1 + 2 * margin)))
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + body * drop  # a little lower: the shadow falls below the die (not for the roll: see pack)
    x0, y0 = int(round(cx - side / 2)), int(round(cy - side / 2))
    return (x0, y0, x0 + side, y0 + side)


def feather(cell, edge=5, reach=52):
    # The soft shadow of a die in the air runs well past the box (frame 3 of the tumble is still a quarter opaque at the border), and a 16 px ramp
    # cut it into a visible rectangle on a dark felt (found 2026-12-15, on Craps). So the shadow, and only the shadow, fades over `reach` px:
    # the die's body (almost opaque pixels, grown a little and blurred) keeps its alpha, everything else is multiplied by a wide smooth window
    # that is zero at the border. `edge` (5 px) is only a last guard for a body that would touch the border: a larger one dimmed the tip of a die that
    # sits near the border in the roll's frame 3.
    from PIL import ImageChops, ImageFilter
    w, h = cell.size
    a = cell.getchannel('A')
    body = a.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(2))
    win = Image.new('L', (w, h), 255)
    px = win.load()
    for y in range(h):
        for x in range(w):
            d = min(x, y, w - 1 - x, h - 1 - y)
            if d < reach:
                t = d / reach
                px[x, y] = int(255 * t * t * (3 - 2 * t))
    # factor = body + (1 - body) * window, so the die is untouched and the haze follows the window
    factor = ImageChops.add(body, ImageChops.multiply(ImageChops.invert(body), win))
    guard = Image.new('L', (w, h), 255)
    gp = guard.load()
    for y in range(h):
        for x in range(w):
            d = min(x, y, w - 1 - x, h - 1 - y)
            if d < edge:
                t = d / edge
                gp[x, y] = int(255 * t * t * (3 - 2 * t))
    cell.putalpha(ImageChops.multiply(ImageChops.multiply(a, factor), guard))
    return cell


def keep_clear(cell, margin=10):
    # A die in the air can sit so near its cell's border that its own body (not the shadow, which feather() fades) is cut off by it: the green set's tumble frame 3
    # came within 3 px (2026-12-15). A picture whose body is nearer than `margin` px to the border is shrunk about its centre until it is `margin` px in; pictures
    # that already clear it are returned untouched (so the red and ivory sheets come out as they did), and a picture in a 192 px cell loses at most a few percent.
    b = cell.getchannel('A').point(lambda a: 255 if a > 150 else 0).getbbox()
    if not b:
        return cell
    w, h = cell.size
    d = min(b[0], b[1], w - b[2], h - b[3])
    if d >= margin:
        return cell
    half = w / 2
    s = (half - margin) / (half - d)
    n = max(1, int(round(w * s)))
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    out.alpha_composite(cell.resize((n, n), Image.LANCZOS), ((w - n) // 2, (h - n) // 2))
    return out


def pack(raw, names, cols, rows, dst, side=None):
    ims = [Image.open(os.path.join(raw, n)).convert('RGBA') for n in names]
    # the roll's box is centered on the dice, not dropped: a die in the air is bigger than a resting one, and the drop left its corner 4 px from the border
    box = union_box(ims, side=side, drop=0 if side else 0.04)
    sheet = Image.new('RGBA', (CELL * cols, CELL * rows), (0, 0, 0, 0))
    for i, im in enumerate(ims):
        cell = feather(keep_clear(im.crop(box).resize((CELL, CELL), Image.LANCZOS)))
        sheet.paste(cell, ((i % cols) * CELL, (i // cols) * CELL))
    sheet.save(dst, 'WEBP', quality=84, method=6, alpha_quality=90)
    return os.path.getsize(dst), box[2] - box[0]


def main():
    raw = sys.argv[1] if len(sys.argv) > 1 else 'casino-die-raw'
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for color in (sys.argv[2:] or ['red', 'ivory']):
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
