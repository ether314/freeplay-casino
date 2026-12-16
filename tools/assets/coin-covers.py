# Lobby covers for the coin games (art lane, 2026-12-15): the rendered coins of tools/assets/casino-coin.py (gold = heads, cyan steel = tails) on a sunburst and a felt
# dish, one palette and one picture of the rule per game. Composed with PIL like tools/assets/dice-covers.py (whose backdrop and dish it reuses), at 680 by 416 and
# shrunk to 340 by 208. Writes assets/coins/cover-<id>.webp (a few KB each).
#
#   blender -b -P tools/assets/casino-coin.py -- --out DIR --size 360 --samples 56      # the eight coin renders, once (about 3 minutes)
#   python3 -I tools/assets/coin-covers.py --src DIR [--only tripleheads,pickcoin] [--sheet OUT.png]
import importlib.util
import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'assets', 'coins')
spec = importlib.util.spec_from_file_location('dice_covers', os.path.join(HERE, 'dice-covers.py'))
dc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(dc)
W, H = dc.W, dc.H

argv = sys.argv[1:]
SRC = argv[argv.index('--src') + 1] if '--src' in argv else None
if not SRC:
    sys.exit('usage: coin-covers.py --src DIR [--only a,b] [--sheet OUT.png]')

_cache = {}


def sprite(name):
    """A render cropped to its picture (alpha above 6/255), with the soft shadow kept."""
    if name not in _cache:
        im = Image.open(os.path.join(SRC, name + '.png')).convert('RGBA')
        # The soft ground shadow runs into the render's frame, which would print a hard-edged rectangle on the felt: fade the alpha to nothing over the last 56 px of each side.
        w, h = im.size
        ramp = lambda i, n: min(1.0, i / 56.0, (n - 1 - i) / 56.0)
        edge = Image.new('L', (w, h))
        edge.putdata([int(255 * min(ramp(x, w), ramp(y, h))) for y in range(h) for x in range(w)])
        a = ImageChops.multiply(im.getchannel('A'), edge)
        im.putalpha(a)
        box = a.point(lambda v: 255 if v > 6 else 0).getbbox()
        _cache[name] = im.crop(box)
    return _cache[name]


def put(im, name, fx, fy, width, rot=0.0):
    sp = sprite(name)
    h = int(width * sp.height / sp.width)
    sp = sp.resize((int(width), h), Image.LANCZOS)
    if rot:
        sp = sp.rotate(rot, Image.BICUBIC, expand=True)
    im.alpha_composite(sp, (int(W * fx - sp.width / 2), int(H * fy - sp.height / 2)))


def die(im, face, fx, fy, size, tilt=0.0):
    dc.put_die(im, 'ivory', face, 0, W * fx, H * fy, size, tilt)


def card(im, suit, fx, fy, w, rot=0.0):
    """A playing card face with one big pip (a heart or a spade), drawn: the rank and the pip only."""
    h = int(w * 1.4)
    c = Image.new('RGBA', (w + 20, h + 20), (0, 0, 0, 0))
    sh = Image.new('RGBA', c.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((12, 16, w + 12, h + 16), 12, fill=(0, 0, 0, 120))
    c.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(c)
    d.rounded_rectangle((8, 8, w + 8, h + 8), 12, fill=(255, 253, 246, 255), outline=(40, 30, 50, 255), width=3)
    col = (200, 24, 44, 255) if suit == 'heart' else (24, 20, 34, 255)
    cx, cy, r = 8 + w / 2, 8 + h / 2, w * 0.2
    if suit == 'heart':
        d.ellipse((cx - 2 * r, cy - 1.7 * r, cx, cy + 0.3 * r), fill=col)
        d.ellipse((cx, cy - 1.7 * r, cx + 2 * r, cy + 0.3 * r), fill=col)
        d.polygon([(cx - 1.93 * r, cy - 0.25 * r), (cx + 1.93 * r, cy - 0.25 * r), (cx, cy + 2.0 * r)], fill=col)
    if rot:
        c = c.rotate(rot, Image.BICUBIC, expand=True)
    im.alpha_composite(c, (int(W * fx - c.width / 2), int(H * fy - c.height / 2)))


def spot(im, fx, fy, r, alpha=70):
    """A pool of light behind one coin."""
    g = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse((W * fx - r, H * fy - r, W * fx + r, H * fy + r), fill=(255, 244, 200, alpha))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(r * 0.35)))


# id: (inner, outer, rays, dish felt or None, dish rim, painter(im))
def _rollflip(im):
    die(im, 4, 0.27, 0.58, 150, -9)
    put(im, 'flat-gold', 0.62, 0.66, 170, 4)
    put(im, 'tilt-gold', 0.80, 0.50, 150)


def _coinpusher(im):
    put(im, 'stack-gold', 0.34, 0.60, 250)
    put(im, 'stack-gold', 0.66, 0.66, 230)
    put(im, 'flat-gold', 0.50, 0.40, 150, 8)
    put(im, 'edge-gold', 0.86, 0.60, 120)


def _coinstreak(im):
    for i, fx in enumerate((0.12, 0.31, 0.50, 0.69, 0.88)):
        put(im, 'flat-gold' if i < 4 else 'tilt-gold', fx, 0.60 - 0.035 * i, 118 + 8 * i, -6 + 3 * i)


def _headsrow(im):
    for i in range(8):
        put(im, 'flat-gold', 0.075 + i * 0.121, 0.66 - 0.07 * math.sin(i / 7 * math.pi), 92, 0)


def _tripleheads(im):
    put(im, 'tilt-gold', 0.24, 0.60, 190)
    put(im, 'tilt-gold', 0.50, 0.50, 210)
    put(im, 'tilt-gold', 0.76, 0.60, 190)


def _majority(im):
    put(im, 'tilt-gold', 0.24, 0.60, 190)
    put(im, 'tilt-steel', 0.50, 0.50, 200)
    put(im, 'tilt-gold', 0.76, 0.60, 190)


def _doubleheads(im):
    put(im, 'tilt-gold', 0.34, 0.56, 230)
    put(im, 'tilt-gold', 0.66, 0.56, 230)


def _mixed(im):
    put(im, 'tilt-gold', 0.34, 0.56, 230)
    put(im, 'tilt-steel', 0.66, 0.56, 230)


def _quad(im):
    put(im, 'flat-gold', 0.30, 0.52, 190, -6)
    put(im, 'flat-gold', 0.70, 0.52, 190, 6)
    put(im, 'flat-gold', 0.40, 0.76, 190, 4)
    put(im, 'flat-gold', 0.60, 0.76, 190, -4)


def _pick(im):
    spot(im, 0.5, 0.46, 110)
    put(im, 'flat-gold', 0.22, 0.66, 160, 5)
    put(im, 'tilt-gold', 0.50, 0.50, 230)
    put(im, 'flat-steel', 0.79, 0.66, 160, -5)


def _headshigh(im):
    put(im, 'tilt-gold', 0.38, 0.56, 230)
    die(im, 5, 0.72, 0.64, 150, 9)


def _headsred(im):
    put(im, 'tilt-gold', 0.36, 0.56, 230)
    card(im, 'heart', 0.72, 0.56, 120, 9)


def _tailseven(im):
    put(im, 'tilt-steel', 0.38, 0.56, 230)
    die(im, 4, 0.72, 0.64, 150, -9)


def _match3(im):
    put(im, 'tilt-steel', 0.24, 0.60, 190)
    put(im, 'tilt-steel', 0.50, 0.50, 210)
    put(im, 'tilt-steel', 0.76, 0.60, 190)


def _pattern(im):
    d = ImageDraw.Draw(im)
    d.line([(W * 0.24, H * 0.62), (W * 0.50, H * 0.62), (W * 0.76, H * 0.62)], fill=(255, 210, 90, 150), width=6)
    put(im, 'tilt-gold', 0.24, 0.58, 190)
    put(im, 'tilt-steel', 0.50, 0.58, 190)
    put(im, 'tilt-gold', 0.76, 0.58, 190)


def _firsttail(im):
    put(im, 'flat-gold', 0.15, 0.66, 130, -6)
    put(im, 'flat-gold', 0.34, 0.62, 140, 5)
    put(im, 'flat-gold', 0.53, 0.66, 130, -4)
    spot(im, 0.80, 0.46, 100)
    put(im, 'tilt-steel', 0.80, 0.52, 230)


def _towers(im):
    put(im, 'stack-gold', 0.22, 0.62, 200)
    put(im, 'stack-gold', 0.50, 0.50, 250)
    put(im, 'stack-gold', 0.78, 0.64, 190)


GAMES = {
    'rollflip': ('#3a8a6a', '#06241a', 28, '#14503a', '#ffd873', _rollflip),
    'coinpusher': ('#d05a28', '#340c04', 30, '#7a2a10', '#ffd873', _coinpusher),
    'coinstreak': ('#7a3ab0', '#1c0a38', 28, '#3a1860', '#e8b830', _coinstreak),
    'headsrow': ('#1f7ac0', '#04203a', 28, '#0e4478', '#e8b830', _headsrow),
    'tripleheads': ('#a8203e', '#2e0610', 30, '#601228', '#ffd873', _tripleheads),
    'majoritycoins': ('#2a9a6a', '#042a1c', 28, '#0e5a40', '#ffe070', _majority),
    'doubleheads': ('#c9a227', '#3a2a05', 30, '#6a4a0a', '#fff0a0', _doubleheads),
    'mixedcoins': ('#3a5ad0', '#0a1240', 28, '#16307a', '#e8b830', _mixed),
    'quadheads': ('#e0602a', '#3a1204', 30, '#8a2e0c', '#ffd873', _quad),
    'pickcoin': ('#8a3ab0', '#1c0630', 30, '#3e1658', '#e8b830', _pick),
    'headshigh': ('#20a0c0', '#04283a', 28, '#0c607a', '#e8b830', _headshigh),
    'headsred': ('#c02a5a', '#34061c', 28, '#701232', '#ffd873', _headsred),
    'tailseven': ('#4a3ab0', '#100a38', 28, '#241a66', '#9fe6f5', _tailseven),
    'coinmatch3': ('#1a8a8a', '#032a2a', 28, '#0a5252', '#9fe6f5', _match3),
    'coinpattern': ('#d4a020', '#3a2404', 30, '#7a540c', '#fff0a0', _pattern),
    'firsttail': ('#2a7ad0', '#05163a', 30, '#123a82', '#9fe6f5', _firsttail),
    'cointowers': ('#6a8a2a', '#142004', 28, '#385010', '#ffe070', _towers),
}


def build(key):
    inner, outer, ray, felt, rim, paint = GAMES[key]
    im = dc.backdrop(inner, outer, ray)
    if felt:
        dc.dish(im, felt, rim)
    paint(im)
    return im.convert('RGB').resize((340, 208), Image.LANCZOS)


if __name__ == '__main__':
    only = argv[argv.index('--only') + 1].split(',') if '--only' in argv else []
    sheet = argv[argv.index('--sheet') + 1] if '--sheet' in argv else None
    os.makedirs(OUT, exist_ok=True)
    out, total = [], 0
    for k in only or list(GAMES):
        im = build(k)
        dst = os.path.join(OUT, f'cover-{k}.webp')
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
