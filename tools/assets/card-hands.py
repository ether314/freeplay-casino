# Drawn lobby covers for the games whose picture is not a hand of cards (art lane, 2026-12-15): Star Pair's tiles, Pairing Up's links, Two Bag, Edge Walk,
# Walk and Rock Paper Scissors, on the felt panel and sunburst of tools/assets/card-covers.py. Writes assets/tables/cover-<id>.webp (510 by 312). The card
# hands are Blender renders (tools/assets/flagship-covers.py, CARD_COVERS).
#   python3 -I tools/assets/card-hands.py [--only walk,rps] [--sheet OUT.png]
import importlib.util
import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('card_covers', os.path.join(HERE, 'card-covers.py'))
CC = importlib.util.module_from_spec(spec)
spec.loader.exec_module(CC)
D = CC.D
W, H = D.W, D.H
OUT = CC.OUT

argv = sys.argv[1:]

FONT = next((f for f in CC.FONTS if os.path.exists(f)), None)

def star(size, fill=(255, 205, 70, 255), edge=(150, 90, 10, 255)):
    """A five-point star on a transparent square, drawn at 4x."""
    s = size * 4
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        r = s * (0.47 if i % 2 == 0 else 0.20)
        pts.append((s / 2 + r * math.cos(a), s / 2 + r * math.sin(a) + s * 0.02))
    ImageDraw.Draw(im).polygon(pts, fill=fill, outline=edge, width=max(2, s // 40))
    return im.resize((size, size), Image.LANCZOS)


def drop(im, pic, cx, cy, angle=0.0):
    """Sets `pic` centred on (cx, cy), turned `angle` degrees, with a soft shadow under it."""
    rot = pic.rotate(angle, resample=Image.BICUBIC, expand=True) if angle else pic
    pos = (round(cx - rot.width / 2), round(cy - rot.height / 2))
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    blk = Image.new('RGBA', rot.size, (0, 0, 0, 255))
    blk.putalpha(rot.getchannel('A').point(lambda v: int(v * 0.62)))
    sh.alpha_composite(blk, (pos[0] + 3, pos[1] + 11))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    im.alpha_composite(rot, pos)


def tiles(im, cx, cy):
    """Star Pair: two rows of five tiles, two of them turned up to a gold star."""
    font = ImageFont.truetype(FONT, 44) if FONT else None
    t, gap = 78, 12
    for r in range(2):
        for c in range(5):
            x = cx + (c - 2) * (t + gap)
            y = cy + (r - 0.5) * (t + gap)
            lit = (r, c) in ((0, 1), (1, 3))
            tile = Image.new('RGBA', (t, t), (0, 0, 0, 0))
            g = ImageDraw.Draw(tile)
            for yy in range(t):
                k = yy / (t - 1)
                col = (int(255 - 40 * k), int(244 - 50 * k), int(214 - 70 * k)) if lit else (int(98 - 40 * k), int(70 - 34 * k), int(206 - 70 * k))
                g.line((0, yy, t, yy), fill=col + (255,))
            m = Image.new('L', (t * 4, t * 4), 0)
            ImageDraw.Draw(m).rounded_rectangle((0, 0, t * 4 - 1, t * 4 - 1), 18 * 4, fill=255)
            tile.putalpha(m.resize((t, t), Image.LANCZOS))
            g = ImageDraw.Draw(tile)
            g.rounded_rectangle((1, 1, t - 2, t - 2), 18, outline=(255, 214, 120, 200), width=2)
            if lit:
                tile.alpha_composite(star(58), (10, 9))
            elif font:
                g.text((t / 2, t / 2 + 2), '?', font=font, anchor='mm', fill=(255, 255, 255, 235))
            drop(im, tile, x, y)


def links(im, cx, cy):
    """Pairing Up: four people on the left, four jobs on the right, gold links crossing between them."""
    font = ImageFont.truetype(FONT, 40) if FONT else None
    xl, xr = cx - 150, cx + 150
    ys = [cy + (i - 1.5) * 62 for i in range(4)]
    pairs = [(0, 1), (1, 0), (2, 3), (3, 2)]
    d = ImageDraw.Draw(im)
    for a, b in pairs:
        d.line((xl, ys[a], xr, ys[b]), fill=(255, 214, 120, 230), width=8)
    for i, y in enumerate(ys):
        for x, label in ((xl, 'ABCD'[i]), (xr, '1234'[i])):
            tok = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
            g = ImageDraw.Draw(tok)
            g.ellipse((2, 2, 61, 61), fill=(255, 196, 66, 255), outline=(150, 90, 10, 255), width=4)
            if font:
                g.text((32, 33), label, font=font, anchor='mm', fill=(60, 30, 4, 255))
            drop(im, tok, x, y)


def ball(r, fill, edge):
    """A glossy ball on a transparent square, drawn at 4x."""
    s = r * 2 * 4
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    g = ImageDraw.Draw(im)
    g.ellipse((4, 4, s - 5, s - 5), fill=fill + (255,), outline=edge + (255,), width=8)
    hi = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(hi).ellipse((s * 0.2, s * 0.12, s * 0.62, s * 0.44), fill=(255, 255, 255, 150))
    im.alpha_composite(hi.filter(ImageFilter.GaussianBlur(s * 0.03)))
    sh = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((s * 0.12, s * 0.5, s * 0.92, s * 1.02), fill=(0, 0, 0, 70))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(s * 0.06)))
    return im.resize((r * 2, r * 2), Image.LANCZOS)


def balls(im, cx, cy):
    """Two From the Bag: six balls, two of them red."""
    reds = {(0, 2), (1, 0)}
    for row in range(2):
        for col in range(3):
            red = (row, col) in reds
            b = ball(46, (212, 42, 48) if red else (244, 240, 230), (110, 18, 22) if red else (150, 146, 136))
            drop(im, b, cx + (col - 1) * 112, cy + (row - 0.5) * 108)


def track(im, cx, cy):
    """Edge Walk: a track from -4 to +2, a marker on 0."""
    font = ImageFont.truetype(FONT, 34) if FONT else None
    t, gap = 64, 8
    for k, v in enumerate(range(-4, 3)):
        x = cx + (k - 3) * (t + gap)
        tile = Image.new('RGBA', (t, t), (0, 0, 0, 0))
        g = ImageDraw.Draw(tile)
        col = (198, 60, 70) if v == -4 else (240, 190, 70) if v == 2 else (70, 80, 150)
        g.rounded_rectangle((0, 0, t - 1, t - 1), 14, fill=col + (255,), outline=(255, 214, 120, 220), width=3)
        if font:
            g.text((t / 2, t / 2 + 1), f'{v:+d}' if v else '0', font=font, anchor='mm', fill=(255, 255, 255, 240))
        drop(im, tile, x, cy + 26)
    b = ball(24, (255, 205, 70), (150, 90, 10))
    drop(im, b, cx + (4 - 3) * (t + gap), cy - 30)   # the marker stands on the 0 tile, the fifth of seven


def walk(im, cx, cy):
    """Random Walk: three steps of plus or minus one from a start dot."""
    pts = [(-3, 0), (-1, 1), (1, 0), (3, 1)]
    xs = [cx + p[0] * 70 for p in pts]
    ys = [cy + 42 - p[1] * 84 for p in pts]
    d = ImageDraw.Draw(im)
    for k in range(3):
        d.line((xs[k], ys[k], xs[k + 1], ys[k + 1]), fill=(255, 214, 120, 235), width=9)
    for k in range(4):
        b = ball(24 if k not in (0, 3) else 28, (255, 205, 70) if k in (0, 3) else (244, 240, 230), (150, 90, 10) if k in (0, 3) else (150, 146, 136))
        drop(im, b, xs[k], ys[k])


def rps(im, cx, cy):
    """Rock Paper Scissors: a stone, a sheet and a pair of shears."""
    tok = lambda: Image.new('RGBA', (150, 150), (0, 0, 0, 0))
    # rock
    r = tok()
    big = Image.new('RGBA', (600, 600), (0, 0, 0, 0))
    g = ImageDraw.Draw(big)
    g.polygon([(80, 360), (130, 190), (260, 110), (420, 120), (520, 250), (500, 440), (330, 520), (150, 480)], fill=(128, 132, 146, 255), outline=(60, 62, 78, 255))
    g.polygon([(150, 250), (260, 160), (400, 170), (360, 260), (230, 300)], fill=(176, 180, 196, 255))
    r = big.resize((150, 150), Image.LANCZOS)
    drop(im, r, cx - 170, cy)
    # paper
    big = Image.new('RGBA', (600, 600), (0, 0, 0, 0))
    g = ImageDraw.Draw(big)
    g.rounded_rectangle((120, 60, 480, 540), 36, fill=(250, 248, 240, 255), outline=(150, 146, 136, 255), width=12)
    for k in range(6):
        g.line((190, 170 + k * 62, 410, 170 + k * 62), fill=(120, 150, 220, 255), width=10)
    drop(im, big.resize((150, 150), Image.LANCZOS), cx, cy)
    # scissors
    big = Image.new('RGBA', (600, 600), (0, 0, 0, 0))
    g = ImageDraw.Draw(big)
    g.polygon([(300, 330), (210, 40), (260, 30), (340, 300)], fill=(214, 220, 232, 255), outline=(90, 96, 116, 255))
    g.polygon([(300, 330), (390, 40), (340, 30), (260, 300)], fill=(190, 198, 214, 255), outline=(90, 96, 116, 255))
    g.ellipse((150, 380, 290, 520), outline=(214, 60, 70, 255), width=34)
    g.ellipse((310, 380, 450, 520), outline=(214, 60, 70, 255), width=34)
    drop(im, big.resize((150, 150), Image.LANCZOS), cx + 170, cy)


# id: (sunburst inner, outer, rays, felt light, felt dark, card height, fan step, pitch, [faces], faint marks, extra)
HANDS = {
    'starpair':   ('#f2c63a', '#3a2c04', 26, '#3a3a8a', '#12123a', 0, 0, 0, [], None, ('tiles',)),
    'pairingup':  ('#38a0f0', '#06203a', 26, '#1a5aa0', '#0a2250', 0, 0, 0, [], None, ('links',)),
    'twobag':     ('#e8505a', '#3a0a10', 26, '#8a2a3a', '#3a0e18', 0, 0, 0, [], None, ('balls',)),
    'edgewalk':   ('#58a0e8', '#06203a', 26, '#1a4a8a', '#0a2250', 0, 0, 0, [], None, ('track',)),
    'walk':       ('#a0d048', '#1a2a04', 26, '#3a7a2a', '#0e340c', 0, 0, 0, [], None, ('walk',)),
    'rps':        ('#f08a4a', '#3a1604', 26, '#9a4a1a', '#401c06', 0, 0, 0, [], None, ('rps',)),
}


def build(key):
    sun_in, sun_out, rays, light, dark, ch, step, pitch, names, glyphs, extra = HANDS[key]
    im = D.backdrop(sun_in, sun_out, rays)
    pw, ph = 540, 300
    panel = CC.felt_panel(light, dark, pw, ph)
    px, py = (W - pw) // 2, (H - ph) // 2 + 6
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((px - 2, py + 12, px + pw + 2, py + ph + 18), 40, fill=(0, 0, 0, 150))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    im.alpha_composite(panel, (px, py))
    cx, cy = W // 2, py + ph // 2 + 10
    if extra[0] == 'tiles':
        tiles(im, cx, cy)
    elif extra[0] == 'links':
        links(im, cx, cy)
    else:
        {'balls': balls, 'track': track, 'walk': walk, 'rps': rps}[extra[0]](im, cx, cy)
    return im.convert('RGB').resize((510, 312), Image.LANCZOS)


if __name__ == '__main__':
    only = argv[argv.index('--only') + 1].split(',') if '--only' in argv else []
    sheet = argv[argv.index('--sheet') + 1] if '--sheet' in argv else None
    os.makedirs(OUT, exist_ok=True)
    made, total = [], 0
    for k in only or list(HANDS):
        im = build(k)
        dst = os.path.join(OUT, f'cover-{k}.webp')
        im.save(dst, 'WEBP', quality=86, method=6)
        n = os.path.getsize(dst)
        total += n
        made.append(im)
        print(f'cover-{k}.webp {n} bytes')
    print('total', total)
    if sheet:
        cols = 4
        rows = (len(made) + cols - 1) // cols
        sh = Image.new('RGB', (cols * 520, rows * 322), (255, 255, 255))
        for i, im in enumerate(made):
            sh.paste(im, ((i % cols) * 520 + 5, (i // cols) * 322 + 5))
        sh.save(sheet)
