# Lobby covers for the card games that deal a hand or a pick (art lane, 2026-12-15): the rendered faces of js/card-art.js (tools/assets/card-faces.cjs writes them
# all) set as the hand each game's rule asks for (two aces, a run of three, five reds, a flush) on the felt panel and sunburst of tools/assets/card-covers.py.
# Where a game has no hand to show (Star Pair's tiles, Pairing Up's links) the picture is drawn. Writes assets/tables/cover-<id>.webp (510 by 312).
#   node tools/assets/card-faces.cjs <dir> && python3 -I tools/assets/card-hands.py --src <dir> [--only twin,doubleace] [--sheet OUT.png]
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
SRC = argv[argv.index('--src') + 1] if '--src' in argv else None
if not SRC:
    sys.exit('usage: card-hands.py --src DIR [--only a,b] [--sheet OUT.png]   (DIR from tools/assets/card-faces.cjs)')

FONT = next((f for f in CC.FONTS if os.path.exists(f)), None)

SUITS = {'s': '♠', 'h': '♥', 'd': '♦', 'c': '♣'}
ROUND = 28 / 512   # the corner radius of a face, as a share of its width (the games' own 5.5%)


def face(name, height):
    """One face (or 'back') at `height` px with its corners rounded."""
    pic = Image.open(os.path.join(SRC, name + '.png')).convert('RGBA')
    w = round(pic.width * height / pic.height)
    pic = pic.resize((w, height), Image.LANCZOS)
    r = max(4, round(ROUND * w))
    mask = Image.new('L', (w * 4, height * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w * 4 - 1, height * 4 - 1), r * 4, fill=255)
    pic.putalpha(mask.resize((w, height), Image.LANCZOS))
    return pic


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


def marks(im, glyphs, cx, cy):
    if not glyphs or not FONT:
        return
    font = ImageFont.truetype(FONT, 84)
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    spots = [(cx - 190, cy - 50), (cx - 190, cy + 50), (cx + 190, cy - 50), (cx + 190, cy + 50)] if len(glyphs) == 4 else [(cx - 190, cy), (cx + 190, cy)]
    for g, (x, y) in zip(glyphs, spots):
        d.text((x, y), g, font=font, anchor='mm', fill=(255, 214, 120, 84))
    im.alpha_composite(lay)


def fan(im, names, cx, cy, ch, step, pitch, tilt_one=-5, star_over=None):
    n = len(names)
    mid = (n - 1) / 2
    for i, nm in enumerate(names):
        card = face(nm, ch)
        ang = -(i - mid) * step if n > 1 else tilt_one
        x = cx + (i - mid) * pitch * card.width
        y = cy + (abs(i - mid) ** 1.7) * 7 - (n > 1) * 4
        drop(im, card, x, y, ang)
        if star_over == i:
            st = star(86)
            im.alpha_composite(st, (round(x - 43), round(y - ch / 2 - 52)))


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
    'twin':       ('#ff8a5c', '#3d1208', 26, '#b0441a', '#4a1604', 232, 7, 0.86, ['7h', '7c'], None, None),
    'redfive':    ('#e03a3a', '#380808', 26, '#a01a1a', '#440808', 188, 8, 0.58, ['3h', '9d', 'Qh', '6d', 'Ah'], None, None),
    'faces':      ('#d8aa2a', '#3a2804', 26, '#1f7a46', '#08331c', 212, 8, 0.80, ['Jc', 'Qh', 'Kd'], None, None),
    'aces5':      ('#6a4ad8', '#140a38', 26, '#2a2470', '#0d0a26', 188, 8, 0.58, ['As', 'Ah', '7c', 'Kd', '3s'], None, None),
    'thirteen':   ('#2aa8a0', '#032a28', 26, '#0d6a66', '#04302e', 232, 7, 0.86, ['9d', '4s'], None, None),
    'oddthree':   ('#e8a020', '#3b2404', 26, '#7a4a10', '#2e1904', 212, 8, 0.80, ['7h', '3c', '5d'], None, None),
    'samesuit':   ('#4cc2f0', '#06243a', 26, '#1f6ab0', '#0a2250', 232, 7, 0.86, ['4h', 'Jh'], ['♥', '♥'], None),
    'over14':     ('#e05a2a', '#3a1204', 26, '#9a3a14', '#401604', 232, 7, 0.86, ['Ks', '8h'], None, None),
    'topcard':    ('#8a5af0', '#1a0a42', 26, '#4a2a9a', '#1a0e3e', 262, 0, 0.0, ['Kh'], ['▲', '▲'], None),
    'pairparity': ('#3ab86a', '#062a14', 26, '#1a7a46', '#08331c', 232, 7, 0.86, ['4s', '8h'], None, None),
    'twinorsuit': ('#f07ab0', '#3a0a26', 26, '#a82a6a', '#44102c', 232, 7, 0.86, ['3c', 'Kc'], ['♣', '♣'], None),
    'doubleace':  ('#f2c63a', '#3a2c04', 26, '#9a2a2a', '#3e0c0c', 244, 7, 0.78, ['As', 'Ah'], None, None),
    'flushthree': ('#ff5a7a', '#3a0814', 26, '#7a1a4a', '#33081f', 212, 8, 0.80, ['4h', '8h', 'Qh'], ['♥', '♥'], None),
    'bothblack':  ('#5a6ad0', '#0a0f2e', 26, '#2a2f4a', '#0d1020', 232, 7, 0.86, ['9s', '5c'], ['♠', '♣'], None),
    'aceorking':  ('#d0a040', '#3a2a08', 26, '#7a1a3a', '#3a0c1c', 232, 7, 0.86, ['Ah', 'Ks'], None, None),
    'bothlow':    ('#4ab0d8', '#062030', 26, '#1a6a8a', '#08303e', 232, 7, 0.86, ['2c', '5d'], ['▼', '▼'], None),
    'bothhigh':   ('#f0803a', '#3a1604', 26, '#8a3a14', '#3e1806', 232, 7, 0.86, ['10d', 'Ks'], ['▲', '▲'], None),
    'pickcard':   ('#9a5af0', '#1a0a3a', 26, '#4a2a8a', '#1a0e3a', 206, 8, 0.74, ['back', 'back', 'back', 'back'], None, ('star', 1)),
    'cardrun':    ('#3ac0a8', '#042a24', 26, '#16756a', '#06302b', 212, 7, 0.80, ['7s', '8h', '9c'], None, None),
    'acefirst':   ('#e84a4a', '#380a0a', 26, '#8a2a2a', '#3a0e0e', 212, 8, 0.80, ['Kd', 'Ah', 'back'], None, None),
    'starpair':   ('#f2c63a', '#3a2c04', 26, '#3a3a8a', '#12123a', 0, 0, 0, [], None, ('tiles',)),
    'pickrank':   ('#60c040', '#0e2a06', 26, '#2a7a2a', '#0c340c', 232, 7, 0.86, ['Qd', 'Qc'], None, None),
    'picksuit':   ('#c060e0', '#2a0a38', 26, '#6a2a8a', '#2a0e3a', 232, 7, 0.86, ['5s', 'Js'], ['♠', '♠'], None),
    'pickcolor':  ('#e0306a', '#3a0a1e', 26, '#aa2050', '#44081f', 232, 7, 0.86, ['3d', '8h'], None, None),
    'pairingup':  ('#38a0f0', '#06203a', 26, '#1a5aa0', '#0a2250', 0, 0, 0, [], None, ('links',)),
    'cardpair':   ('#58c890', '#06281a', 26, '#1f8a55', '#073120', 188, 8, 0.58, ['3s', '3h', '8d', 'Jc', '5s'], None, None),
    'rising':     ('#f0a030', '#3a2204', 26, '#7a4a10', '#2e1904', 212, 8, 0.80, ['3s', '7h', 'Qd'], ['\u25b2', '\u25b2'], None),
    'plus3':      ('#2ab0a0', '#032a26', 26, '#0d6a60', '#04302b', 212, 8, 0.80, ['7d', '8c', '9s'], None, None),
    'luckyseven': ('#e8c030', '#3a2c04', 26, '#2a7a3a', '#0a3414', 232, 7, 0.86, ['3s', '4h'], ['7', '7'], None),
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
    marks(im, glyphs, cx, cy)
    if extra and extra[0] == 'tiles':
        tiles(im, cx, cy)
    elif extra and extra[0] == 'links':
        links(im, cx, cy)
    elif extra and extra[0] in ('balls', 'track', 'walk', 'rps'):
        {'balls': balls, 'track': track, 'walk': walk, 'rps': rps}[extra[0]](im, cx, cy)
    else:
        fan(im, names, cx, cy, ch, step, pitch, star_over=extra[1] if extra and extra[0] == 'star' else None)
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
