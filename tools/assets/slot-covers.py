#!/usr/bin/env python3
# The nine small slots' lobby pictures (art lane, 2026-12-14; the owner: "diversity is key"). The lobby drew the same purple burst with flat symbols
# behind all of them (Triple Seven and Nudge Reels were the same picture). Each world now has a cover of its own: its rendered scene
# (assets/slotscenes/<world>-1000.webp) behind three of its own modeled symbols (assets/slotscenes/sym-<world>-<name>.webp), the middle one the
# game's lead symbol. Cluster Pop's cover is its forged tiles. Composed here with PIL (a soft glow behind the lead symbol, a shadow under each, a
# darkening toward the bottom so the symbols stand off the scene), 340 by 208 px: twice the art box of a lobby card (170 by 104), cropped to fit by
# `object-fit: cover` where a tile is another shape.
#
#   python3 tools/assets/slot-covers.py            writes assets/slotscenes/cover-<world>.webp
import os

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SC = os.path.join(HERE, '..', '..', 'assets', 'slotscenes')
W, H = 340, 208

# world: (left, middle, right symbol, glow colour behind the middle one)
COVERS = {
    'vegas': (('bar', 'seven', 'cherry'), (255, 200, 80)),
    'neon': (('bell', 'seven', 'cherry'), (255, 60, 216)),
    'royal': (('bell', 'crown', 'bar'), (255, 215, 90)),
    'saloon': (('cherry', 'bell', 'bar'), (255, 200, 110)),
    'cosmos': (('bell', 'star', 'seven'), (150, 190, 255)),
    'deepsea': (('cherry', 'bell', 'seven'), (120, 240, 230)),
    'emerald': (('cherry', 'diamond', 'seven'), (120, 255, 190)),
    'blossom': (('bell', 'cherry', 'bar'), (255, 170, 200)),
}


def scene(world):
    im = Image.open(os.path.join(SC, f'{world}-1000.webp')).convert('RGB')
    s = max(W / im.width, (H * 1.12) / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = (im.width - W) // 2
    y = int((im.height - H) * 0.62)
    return im.crop((x, y, x + W, y + H)).convert('RGBA')


def shade(base):
    """A gentle darkening toward the bottom edge, so the symbols stand off the scene."""
    g = Image.new('L', (1, H))
    for y in range(H):
        t = max(0.0, (y - H * 0.45) / (H * 0.55))
        g.putpixel((0, y), int(95 * t * t))
    g = g.resize((W, H))
    dark = Image.new('RGBA', (W, H), (8, 6, 20, 255))
    dark.putalpha(g)
    return Image.alpha_composite(base, dark)


def glow(base, color, cx, cy, r):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse((cx - r, cy - r * 0.8, cx + r, cy + r * 0.8), fill=(*color, 150))
    layer = layer.filter(ImageFilter.GaussianBlur(r * 0.45))
    return Image.alpha_composite(base, layer)


def put(base, sym, size, cx, cy, rot):
    im = Image.open(sym).convert('RGBA').resize((size, size), Image.LANCZOS)
    im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
    shadow = Image.new('RGBA', im.size, (10, 4, 24, 0))
    shadow.putalpha(im.getchannel('A').point(lambda a: int(a * 0.55)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(size * 0.045))
    x, y = int(cx - im.width / 2), int(cy - im.height / 2)
    base.alpha_composite(shadow, (x, y + int(size * 0.07)))
    base.alpha_composite(im, (x, y))


def cover(world):
    (a, b, c), gc = COVERS[world]
    im = glow(shade(scene(world)), gc, W // 2, 118, 86)
    sym = lambda n: os.path.join(SC, f'sym-{world}-{n}.webp')
    put(im, sym(a), 112, 74, 138, 10)
    put(im, sym(c), 112, 266, 138, -10)
    put(im, sym(b), 156, W // 2, 116, 0)
    return im


def forge():
    im = glow(shade(scene('forge')), (255, 140, 40), W // 2, 118, 90)
    tile = lambda n: os.path.join(SC, f'tile-forge-{n}.webp')
    # three over two, the way the game's board packs them
    for n, x, y, s in ((0, 94, 84, 92), (3, 170, 70, 100), (4, 246, 84, 92), (1, 132, 152, 90), (2, 208, 152, 90)):
        put(im, tile(n), s, x, y, 0)
    return im


def main():
    total = 0
    for world in list(COVERS) + ['forge']:
        im = forge() if world == 'forge' else cover(world)
        dst = os.path.join(SC, f'cover-{world}.webp')
        im.convert('RGB').save(dst, 'WEBP', quality=82, method=6)
        n = os.path.getsize(dst)
        total += n
        print(f'cover-{world}.webp {im.size} {n // 1024} KB')
    print('total', total // 1024, 'KB')


if __name__ == '__main__':
    main()
