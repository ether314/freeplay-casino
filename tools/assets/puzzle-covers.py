# Lobby covers for the puzzle games (art lane, 2026-12-15): each game's own board (photographed by tools/assets/puzzle-covers.cjs) in a gold rim on a sunburst
# whose color is the game's own (the hue steps by the golden ratio, so neighbors in the list never look alike), with a soft glow behind the board and a few
# sparkles. Composed on dice-covers.py's sunburst at 680 by 416 and shrunk to 510 by 312. Writes assets/tables/cover-<id>.webp, except for the ids in
# tools/assets/lobby-covers.json, whose cover is a rendered scene (tools/assets/lobby_covers.py).
#   node tools/assets/puzzle-covers.cjs <dir> && python3 -I tools/assets/puzzle-covers.py --src <dir> [--only tidepools,geartrain] [--sheet OUT.png]
import colorsys
import importlib.util
import json
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('dice_covers', os.path.join(HERE, 'dice-covers.py'))
D = importlib.util.module_from_spec(spec)
spec.loader.exec_module(D)
W, H = D.W, D.H
# --out DIR writes somewhere else (tools/playtest/cover-fresh.py composes the covers to compare them with the committed ones)
OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(HERE, '..', '..', 'assets', 'tables')

argv = sys.argv[1:]
SRC = argv[argv.index('--src') + 1] if '--src' in argv else None
if not SRC:
    sys.exit('usage: puzzle-covers.py --src DIR [--only a,b] [--sheet OUT.png]   (DIR from tools/assets/puzzle-covers.cjs)')

IDS = ('newhigh ladder pickthree switchgrid geartrain cheapestroute symmetrygrid mirrormaze tidepools roombooking mapcolors hailstone treeheight stacksort heapswaps linkup '
       'towermoves pancakesort nimheaps slidepuzzle latincheck roundrobin codebreaker magicsquare mirrorrun ladderclimb chainreact waterjugs stablematch parkinglot longestclimb '
       'ropeknots lanternrow elevatorstops tilespiral dominolinks seatingchart weighingscale beadstring tightrope tugofwar hatcheck oddone ladderrungs mailboxmix lowdrop '
       'evenoddsplit secondhigh bracket balancebeam cyclecount tangle zigzag compasspick colorruns orbitmatch multiplierduo ringecho dominochain exactlytwo vaultkey longestrun '
       'doublepick triplepick threecolor '
       'fantan andarbahar shutbox yacht '
       'twobag scratch bingo marbles penalty gemswap pachinko pickbox overunder rising alldiff bothbig eitherbig justonebig loneone allsame rps plus3 edgewalk subsetsum dialspread gapfill luckyseven walk echo strike lockpick dig bitflip tileflip').split()
# A tile's sunburst color follows its position in IDS: add new ids at the END, or every tile after them changes color and reads as stale.
BOX_W, BOX_H = 480, 280    # the board is fitted inside this on the 680 by 416 canvas
MAX_ASPECT = 4.6           # a band wider than this (a strip of dice across the whole page) is cropped to its middle


def hex_of(rgb):
    return '#%02x%02x%02x' % tuple(int(round(c * 255)) for c in rgb)


def palette(i):
    hue = (i * 0.61803398875 + 0.07) % 1.0
    inner = colorsys.hsv_to_rgb(hue, 0.60, 0.95)
    outer = colorsys.hsv_to_rgb(hue, 0.88, 0.24)
    return hex_of(inner), hex_of(outer)


def board(key):
    meta = json.load(open(os.path.join(SRC, key + '.json')))
    pic = Image.open(os.path.join(SRC, key + '.png')).convert('RGBA')
    scale = pic.width / meta['w']                      # source pixels per CSS pixel (3)
    if pic.width / pic.height > MAX_ASPECT:             # crop a wide band to its middle
        keep = int(pic.height * MAX_ASPECT)
        left = (pic.width - keep) // 2
        pic = pic.crop((left, 0, left + keep, pic.height))
        corner = 0
    else:
        corner = int(meta['radius'] * scale)
    f = min((540 if pic.width / pic.height > 3 else BOX_W) / pic.width, BOX_H / pic.height)   # a wide band may run a little wider than a block
    w, h = max(8, int(pic.width * f)), max(8, int(pic.height * f))
    pic = pic.resize((w, h), Image.LANCZOS)
    r = max(0, int(corner * f))
    if r:                                               # the photograph's corners hold the page behind the rounded panel
        m = Image.new('L', (w * 4, h * 4), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, w * 4 - 1, h * 4 - 1), r * 4, fill=255)
        a = pic.getchannel('A')
        from PIL import ImageChops
        pic.putalpha(ImageChops.multiply(a, m.resize((w, h), Image.LANCZOS)))
    return pic, r


def sparkle(d, x, y, s, a):
    d.polygon([(x, y - s), (x + s * 0.28, y - s * 0.28), (x + s, y), (x + s * 0.28, y + s * 0.28), (x, y + s), (x - s * 0.28, y + s * 0.28), (x - s, y), (x - s * 0.28, y - s * 0.28)],
              fill=(255, 244, 200, a))


def build(key):
    i = IDS.index(key)
    inner, outer = palette(i)
    im = D.backdrop(inner, outer, 26)
    pic, r = board(key)
    cx, cy = W / 2, H * 0.5
    # a glow behind the board, then its shadow, its gold rim and the board
    gl = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse((cx - pic.width * 0.78, cy - pic.height * 0.9, cx + pic.width * 0.78, cy + pic.height * 0.9), fill=(255, 246, 214, 78))
    im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(38)))
    x0, y0 = int(cx - pic.width / 2), int(cy - pic.height / 2)
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((x0 - 2, y0 + 12, x0 + pic.width + 2, y0 + pic.height + 16), r + 4, fill=(0, 0, 0, 150))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    im.alpha_composite(pic, (x0, y0))
    rim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(rim).rounded_rectangle((x0 - 3, y0 - 3, x0 + pic.width + 2, y0 + pic.height + 2), r + 3, outline=(255, 214, 120, 235), width=5)
    im.alpha_composite(rim)
    sp = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(sp)
    rnd = random.Random(i * 7 + 3)
    for _ in range(4):
        side = rnd.choice((-1, 1))
        sparkle(d, cx + side * rnd.uniform(pic.width * 0.5 + 24, W * 0.46), cy + rnd.uniform(-pic.height * 0.7, pic.height * 0.7), rnd.uniform(9, 17), rnd.randint(150, 235))
    im.alpha_composite(sp)
    return im.convert('RGB').resize((510, 312), Image.LANCZOS)


if __name__ == '__main__':
    only = argv[argv.index('--only') + 1].split(',') if '--only' in argv else []
    sheet = argv[argv.index('--sheet') + 1] if '--sheet' in argv else None
    os.makedirs(OUT, exist_ok=True)
    made, total = [], 0
    # the tiles with a rendered scene keep it (tools/assets/lobby_covers.py); their ids stay in IDS, which sets every later tile's color
    with open(os.path.join(HERE, 'lobby-covers.json')) as f:
        rendered = set(json.load(f))
    for k in only or IDS:
        if k in rendered:
            continue
        if not os.path.exists(os.path.join(SRC, k + '.png')):
            print('missing', k)
            continue
        im = build(k)
        dst = os.path.join(OUT, f'cover-{k}.webp')
        im.save(dst, 'WEBP', quality=82, method=6)
        n = os.path.getsize(dst)
        total += n
        made.append(im)
        print(f'cover-{k}.webp {n} bytes')
    print('total', total)
    if sheet:
        cols = 6
        rows = (len(made) + cols - 1) // cols
        sh = Image.new('RGB', (cols * 260, rows * 162), (255, 255, 255))
        for i, im in enumerate(made):
            t = im.resize((250, 153), Image.LANCZOS)
            sh.paste(t, ((i % cols) * 260 + 5, (i // cols) * 162 + 4))
        sh.save(sheet)
