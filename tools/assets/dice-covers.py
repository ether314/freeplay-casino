# Lobby covers for the dice games (art lane, 2026-12-14): the rendered dice of tools/assets/casino-die.py on a sunburst and a felt dish, one palette per game.
# Composed with PIL from the resting-dice sprite sheets (assets/dice/casino-<color>-rest.webp: six faces across, three rotations down, 192 px cells with
# the shadow baked in), at 680 by 416 and shrunk to 340 by 208. Writes assets/dice/cover-<id>.webp (a few KB each).
#   python3 -I tools/assets/dice-covers.py [--only craps,sicbo] [--sheet OUT.png]
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
DICE = os.path.join(ROOT, 'assets', 'dice')
W, H = 680, 416
SHEETS = {c: Image.open(os.path.join(DICE, f'casino-{c}-rest.webp')).convert('RGBA') for c in ('ivory', 'red')}


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def backdrop(inner, outer, ray=26, cx=0.5, cy=0.56):
    """A radial glow from `inner` to `outer`, with a sunburst of pale rays from the centre and a soft vignette."""
    g = Image.radial_gradient('L').resize((int(W * 1.5), int(H * 1.5)), Image.BICUBIC)
    ox, oy = int(W * 1.5 / 2 - W * cx), int(H * 1.5 / 2 - H * cy)
    mask = g.crop((ox, oy, ox + W, oy + H))
    im = Image.composite(Image.new('RGB', (W, H), rgb(outer)), Image.new('RGB', (W, H), rgb(inner)), mask).convert('RGBA')
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(rays)
    px, py = W * cx, H * cy
    n = 22
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 0.5) / n
        d.polygon([(px, py), (px + 1200 * math.cos(a0), py + 1200 * math.sin(a0)), (px + 1200 * math.cos(a1), py + 1200 * math.sin(a1))], fill=(255, 255, 255, ray))
    im.alpha_composite(rays.filter(ImageFilter.GaussianBlur(1.2)))
    shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shade).rectangle((0, int(H * 0.82), W, H), fill=(0, 0, 0, 70))
    im.alpha_composite(shade.filter(ImageFilter.GaussianBlur(22)))
    return im


def dish(im, felt, rim, cx=0.5, cy=0.70, rx=0.40, ry=0.19):
    """A felt oval with a thin gold rim, the dish the dice sit in."""
    box = (W * (cx - rx), H * (cy - ry), W * (cx + rx), H * (cy + ry))
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((box[0] - 6, box[1] + 8, box[2] + 6, box[3] + 14), fill=(0, 0, 0, 120))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    d = ImageDraw.Draw(im)
    d.ellipse(box, fill=rgb(felt) + (255,), outline=rgb(rim) + (255,), width=5)
    inner = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(inner).ellipse((box[0] + 7, box[1] + 7, box[2] - 7, box[3] - 7), outline=(0, 0, 0, 90), width=10)
    im.alpha_composite(inner.filter(ImageFilter.GaussianBlur(5)))


def put_die(im, color, face, row, cx, cy, size, tilt=0.0):
    """One resting die from the sprite sheet, `size` px across, centred on (cx, cy), turned `tilt` degrees in the picture's plane."""
    cell = SHEETS[color].crop(((face - 1) * 192, row * 192, face * 192, row * 192 + 192))
    cell = cell.resize((int(size), int(size)), Image.LANCZOS)
    if tilt:
        cell = cell.rotate(tilt, Image.BICUBIC, expand=True)
    im.alpha_composite(cell, (int(cx - cell.width / 2), int(cy - cell.height / 2)))


def gold_line(im, pts, width=6, alpha=230):
    ImageDraw.Draw(im).line(pts, fill=(255, 210, 90, alpha), width=width, joint='curve')


# id: (inner, outer, rays, dish felt or None, dish rim, [(color, face, row, x, y, size, tilt)], extra)
GAMES = {
    'craps': ('#1c8a52', '#04281a', 28, '#0f5a36', '#e8b830',
              [('red', 3, 0, 0.36, 0.55, 176, 14), ('red', 4, 2, 0.64, 0.52, 176, -10)], None),
    'sicbo': ('#5a2a86', '#12051f', 30, '#2a0f45', '#e8b830',
              [('ivory', 4, 1, 0.31, 0.57, 140, -12), ('ivory', 5, 0, 0.69, 0.57, 140, 12), ('ivory', 6, 2, 0.50, 0.44, 150, 4)], None),
    'chuckaluck': ('#b9741c', '#2b1604', 30, '#6a3a0c', '#ffd873',
                   [('ivory', 5, 0, 0.27, 0.58, 150, -10), ('ivory', 3, 1, 0.5, 0.5, 156, 5), ('ivory', 6, 2, 0.73, 0.58, 150, 11)], None),
    'dice': ('#6a3fc0', '#150a38', 28, '#2c1766', '#e8b830', [('ivory', 4, 0, 0.5, 0.52, 190, 6)], 'slider'),
    'twodice': ('#5a35b0', '#130830', 28, '#2c1766', '#e8b830',
                [('ivory', 5, 2, 0.36, 0.55, 172, -9), ('ivory', 3, 1, 0.64, 0.52, 172, 9)], None),
    'bigdie': ('#6e3ac4', '#17093a', 30, '#2c1766', '#e8b830', [('ivory', 5, 0, 0.5, 0.53, 220, 0)], None),
    'odddie': ('#1f8aa6', '#031b2a', 28, '#0b4a62', '#9fe6f5', [('ivory', 3, 2, 0.5, 0.53, 214, -5)], None),
    'topdie': ('#d4552a', '#2e0a05', 28, '#7a2410', '#ffd873', [('red', 6, 0, 0.5, 0.53, 214, 4)], None),
    'repeatroll': ('#3a4fc0', '#0a0f38', 28, '#1a2470', '#e8b830',
                   [('ivory', 2, 0, 0.36, 0.56, 168, -10), ('ivory', 2, 1, 0.64, 0.52, 168, 10)], None),
    'dicerace': ('#3a9a3a', '#06240a', 28, '#145a1c', '#ffe070',
                 [('ivory', 2, 1, 0.24, 0.62, 118, -8), ('ivory', 4, 2, 0.5, 0.54, 142, 4), ('red', 6, 0, 0.77, 0.46, 168, 10)], 'track'),
    'diceclimb': ('#2a6ad0', '#05163a', 28, '#123a82', '#e8b830',
                  [('ivory', 2, 0, 0.27, 0.64, 120, -6), ('ivory', 4, 1, 0.5, 0.54, 142, 3), ('ivory', 6, 2, 0.74, 0.43, 166, 8)], None),
    'dicehands': ('#b0224a', '#2e0614', 28, '#601228', '#ffd873',
                  [('ivory', 3, 0, 0.18, 0.58, 112, -8), ('ivory', 3, 1, 0.34, 0.5, 118, 4), ('ivory', 3, 2, 0.5, 0.58, 122, -3),
                   ('ivory', 5, 0, 0.66, 0.5, 118, 7), ('ivory', 5, 1, 0.82, 0.58, 112, -6)], None),
    'coupondice': ('#e0a21c', '#3a2204', 32, '#8a5a0c', '#fff0a0',
                   [('ivory', 6, 0, 0.36, 0.55, 172, -10), ('ivory', 6, 2, 0.64, 0.52, 172, 9)], None),
    'diceduel': ('#7a3a9a', '#1a0a2a', 30, None, '#e8b830',
                 [('red', 5, 0, 0.30, 0.54, 190, -9), ('ivory', 4, 2, 0.70, 0.54, 190, 9)], 'duel'),
}


SEAT = 0.085   # the dice are listed a little high; this seats them in the dish


def build(key):
    inner, outer, ray, felt, rim, dice, extra = GAMES[key]
    im = backdrop(inner, outer, ray)
    if extra == 'duel':
        # two halves: a darker tone on the left, a diagonal gold seam between the dice
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(ov).polygon([(0, 0), (W * 0.56, 0), (W * 0.44, H), (0, H)], fill=(120, 0, 20, 70))
        im.alpha_composite(ov)
        gold_line(im, [(W * 0.56, 0), (W * 0.44, H)], 5, 200)
    if felt:
        dish(im, felt, rim)
    d = ImageDraw.Draw(im)
    if extra == 'pass':
        gold_line(im, [(W * 0.1 + i * 8, H * 0.9 - math.sin(i / 70 * math.pi) * 22) for i in range(0, 70)], 6, 200)
    elif extra == 'slider':
        y = H * 0.88
        d.rounded_rectangle((W * 0.16, y - 7, W * 0.84, y + 7), 7, fill=(20, 10, 50, 200), outline=(255, 210, 90, 200), width=3)
        d.rounded_rectangle((W * 0.16, y - 7, W * 0.58, y + 7), 7, fill=(255, 190, 60, 235))
        d.ellipse((W * 0.58 - 15, y - 15, W * 0.58 + 15, y + 15), fill=(255, 255, 255, 255), outline=(255, 190, 60, 255), width=5)
    elif extra == 'track':
        for i in range(14):
            x = W * 0.08 + i * (W * 0.84 / 13)
            d.ellipse((x - 5, H * 0.9 - 5, x + 5, H * 0.9 + 5), fill=(255, 240, 150, 200))
    for color, face, row, fx, fy, size, tilt in sorted(dice, key=lambda t: t[4]):
        put_die(im, color, face, row, W * fx, H * (fy + SEAT - 0.02 * (len(dice) <= 3)), size * (1.2 if len(dice) <= 3 else 1.0), tilt)
    return im.convert('RGB').resize((340, 208), Image.LANCZOS)


if __name__ == '__main__':
    only = []
    sheet = None
    argv = sys.argv[1:]
    if '--only' in argv:
        only = argv[argv.index('--only') + 1].split(',')
    if '--sheet' in argv:
        sheet = argv[argv.index('--sheet') + 1]
    keys = only or list(GAMES)
    out = []
    total = 0
    for k in keys:
        im = build(k)
        dst = os.path.join(DICE, f'cover-{k}.webp')
        im.save(dst, 'WEBP', quality=84, method=6)
        n = os.path.getsize(dst)
        total += n
        out.append(im)
        print(f'cover-{k}.webp {n} bytes')
    print('total', total)
    if sheet:
        cols = 5
        rows = (len(out) + cols - 1) // cols
        sh = Image.new('RGB', (cols * 350, rows * 218), (255, 255, 255))
        for i, im in enumerate(out):
            sh.paste(im, ((i % cols) * 350 + 5, (i // cols) * 218 + 5))
        sh.save(sheet)
