# The Blackjack table's printed felt and its lounge backdrop (art lane, 2026-12-13, the owner's goal: "making blackjack hyper realistic and
# visually stunning"). Two pictures for tools/assets/blackjack-table.py, which renders the table in Blender:
#   felt-print-<variant>.png   the ink printed on the felt (gold lettering, cream lines), on a transparent ground; the cloth itself is a shader
#   lounge-bokeh.png           the room behind the dealer: out-of-focus lamps on a dark ground
# Both are this project's own drawings. The lettering is Cinzel (OFL, assets/fonts), the suits are DejaVu Sans.
#
# Run from the repo root (system Python with Pillow, fontTools and brotli):
#   python3 tools/assets/blackjack-felt.py <work dir> [--pays "3 TO 2"]
# The table's measurements (metres) are the constants below; blackjack-table.py reads the same file (felt-layout.json) so the two agree.
import json
import math
import os
import random
import sys

from fontTools.ttLib import TTFont
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
argv = sys.argv[1:]
WORK = os.path.abspath(argv[0] if argv and not argv[0].startswith('--') else 'blackjack-work')
PAYS = argv[argv.index('--pays') + 1] if '--pays' in argv else '3 TO 2'
VARIANT = argv[argv.index('--variant') + 1] if '--variant' in argv else 'base'
os.makedirs(WORK, exist_ok=True)

# ---- the table, in metres. x runs left to right, y from the player (negative) to the dealer (positive). ----
LAYOUT = {
    'a': 0.40,          # half the felt's width
    'b': 0.34,          # the depth of the player's half-ellipse (the felt's nearest point is y = -b)
    'top': 0.24,        # the dealer's straight edge
    'bet': [0.0, -0.228],   # the betting circle
    'bet_r': 0.05,
    'player_y': -0.098,     # the centre line of the player's cards
    'dealer_y': 0.142,      # the centre line of the dealer's cards
    'arc_c': -0.74,         # the centre of the lettering's circle (below the player, so the lines bow toward the dealer)
    'arc_main': 0.772,      # radius of the main line's baseline
    'arc_sub': 0.739,       # radius of the small line's baseline
}
with open(os.path.join(WORK, 'felt-layout.json'), 'w') as f:
    json.dump(LAYOUT, f, indent=1)

A, B, TOP = LAYOUT['a'], LAYOUT['b'], LAYOUT['top']
PPM = 5120                  # texture pixels per metre (0.2 mm a pixel)
SS = 2                      # supersampling for the masks
W, H = round(2 * A * PPM), round((TOP + B) * PPM)
px = lambda x: (x + A) * PPM * SS
py = lambda y: (TOP - y) * PPM * SS
mm = lambda v: v * 0.001 * PPM * SS


def ttf(woff2, name):
    out = os.path.join(WORK, name)
    if not os.path.exists(out):
        f = TTFont(os.path.join(ROOT, 'assets/fonts', woff2))
        f.flavor = None
        f.save(out)
    return out


CINZEL = ttf('cinzel-700.woff2', 'cinzel-700.ttf')
SUITS = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'

gold = Image.new('L', (W * SS, H * SS), 0)      # the lettering and the ornaments
cream = Image.new('L', (W * SS, H * SS), 0)     # the fine lines
dg, dc = ImageDraw.Draw(gold), ImageDraw.Draw(cream)


def outline(off, n=240):
    """The felt's edge moved inward by `off` metres: the dealer's straight edge, the two sides, the player's half-ellipse."""
    a, b, top = A - off, B - off, TOP - off
    pts = [(-a, top), (a, top)]
    for i in range(n + 1):
        t = math.pi * i / n
        pts.append((a * math.cos(t), -b * math.sin(t)))
    return [(px(x), py(y)) for x, y in pts]


def ring(draw, off, width_mm):
    pts = outline(off)
    draw.line(pts + [pts[0], pts[1]], fill=255, width=round(mm(width_mm)), joint='curve')


def circle(draw, cx, cy, r, width_mm):
    draw.ellipse([px(cx - r), py(cy + r), px(cx + r), py(cy - r)], outline=255, width=round(mm(width_mm)))


def arc_line(draw, radius, half_angle, width_mm, n=160):
    pts = []
    for i in range(n + 1):
        t = -half_angle + 2 * half_angle * i / n
        pts.append((px(radius * math.sin(t)), py(LAYOUT['arc_c'] + radius * math.cos(t))))
    draw.line(pts, fill=255, width=round(mm(width_mm)), joint='curve')
    return pts[0], pts[-1]


def arc_text(mask, text, radius, cap_m, font_path, tracking=0.08):
    """Letters set on a circle about (0, arc_c), reading left to right for the player; `cap_m` is the capital height in metres."""
    size = 400
    font = ImageFont.truetype(font_path, size)
    cap = font.getbbox('H')[3] - font.getbbox('H')[1]
    k = cap_m * PPM * SS / cap                  # texture pixels per font unit at this size
    adv = [font.getlength(ch) * k + tracking * cap_m * PPM * SS for ch in text]
    total = sum(adv)
    r_px = radius * PPM * SS
    t = -total / 2 / r_px
    for ch, w in zip(text, adv):
        mid = t + (w / 2) / r_px
        t += w / r_px
        if ch == ' ':
            continue
        box = font.getbbox(ch)
        gw, gh = box[2] - box[0] + 40, size + 160
        glyph = Image.new('L', (gw, gh), 0)
        ImageDraw.Draw(glyph).text((20 - box[0], 60), ch, font=font, fill=255)
        base_y = 60 + font.getbbox('H')[3]      # the baseline inside the glyph picture
        glyph = glyph.resize((max(1, round(gw * k)), max(1, round(gh * k))), Image.LANCZOS)
        # turn the glyph about its baseline's middle, then set that point on the circle
        cx_g, cy_g = glyph.width / 2, base_y * k
        pad = int(max(glyph.size) * 1.5)
        canvas = Image.new('L', (pad * 2, pad * 2), 0)
        canvas.paste(glyph, (round(pad - cx_g), round(pad - cy_g)))
        canvas = canvas.rotate(-math.degrees(mid), resample=Image.BICUBIC, center=(pad, pad))
        x, y = px(radius * math.sin(mid)), py(LAYOUT['arc_c'] + radius * math.cos(mid))
        ox, oy = round(x - pad), round(y - pad)
        region = (ox, oy, ox + pad * 2, oy + pad * 2)
        mask.paste(ImageChops.lighter(mask.crop(region), canvas), region)
    return total / 2 / r_px                     # the half-angle the line covers


def suit(mask, ch, x, y, size_m, angle=0.0):
    font = ImageFont.truetype(SUITS, round(size_m * PPM * SS * 1.25))
    box = font.getbbox(ch)
    g = Image.new('L', (box[2] - box[0] + 20, box[3] - box[1] + 20), 0)
    ImageDraw.Draw(g).text((10 - box[0], 10 - box[1]), ch, font=font, fill=255)
    g = g.rotate(angle, resample=Image.BICUBIC, expand=True)
    ox, oy = round(px(x) - g.width / 2), round(py(y) - g.height / 2)
    region = (ox, oy, ox + g.width, oy + g.height)
    mask.paste(ImageChops.lighter(mask.crop(region), g), region)


# the border: a gold rule and a hairline inside it
ring(dg, 0.017, 2.2)
ring(dc, 0.0235, 0.7)

# the betting circle: a gold ring, a hairline, and a small diamond at its heart
bx, by = LAYOUT['bet']
circle(dg, bx, by, LAYOUT['bet_r'], 2.4)
circle(dc, bx, by, LAYOUT['bet_r'] - 0.0058, 0.7)
suit(cream, '♦', bx, by, 0.016)

# the lettering: a ribbon of two hairlines with the payout between them, and the dealer's rule under it
R1, R2 = LAYOUT['arc_main'], LAYOUT['arc_sub']
CAP1, CAP2 = 0.0205, 0.0088
half = arc_text(gold, 'BLACKJACK PAYS ' + PAYS, R1, CAP1, CINZEL, tracking=0.16) + 0.022
l1, r1 = arc_line(dc, R1 + CAP1 + 0.0075, half, 0.8)
l2, r2 = arc_line(dc, R1 - 0.0075, half, 0.8)
for (xa, ya), (xb, yb) in ((l1, l2), (r1, r2)):
    dc.line([(xa, ya), (xb, yb)], fill=255, width=round(mm(0.8)))
arc_text(gold, 'DEALER STANDS ON ALL 17s', R2 - 0.0125, CAP2, CINZEL, tracking=0.2)
# the four suits flank the small line
for ch, t in (('♠', -0.215), ('♥', -0.188), ('♦', 0.188), ('♣', 0.215)):
    r = R2 - 0.0125 + CAP2 / 2
    suit(gold, ch, r * math.sin(t), LAYOUT['arc_c'] + r * math.cos(t), 0.0105, angle=-math.degrees(t))

# the dealer's two card places: faint corner ticks, so the far side of the cloth is not bare
for cx in (-0.0535, 0.0535):     # a card here is 82.6 by 115.6 mm: 1.3 times life size, as js/bj3d.js draws it
    x0, x1, y0, y1 = cx - 0.0445, cx + 0.0445, LAYOUT['dealer_y'] - 0.061, LAYOUT['dealer_y'] + 0.061
    t = 0.013
    for (xa, ya, sx, sy) in ((x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)):
        dc.line([(px(xa + sx * t), py(ya)), (px(xa), py(ya)), (px(xa), py(ya + sy * t))], fill=255, width=round(mm(0.7)), joint='curve')

gold = gold.resize((W, H), Image.LANCZOS)
cream = cream.resize((W, H), Image.LANCZOS)
# printed ink is not perfectly even: a little mottling in its cover
random.seed(11)
mottle = Image.effect_noise((W // 24, H // 24), 40).resize((W, H), Image.BICUBIC).point(lambda v: 236 + (v - 128) * 0.16)
gold = ImageChops.multiply(gold, mottle)
cream = ImageChops.multiply(cream, mottle)
out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
out = Image.composite(Image.new('RGBA', (W, H), (236, 190, 96, 255)), out, gold)
ink2 = Image.new('RGBA', (W, H), (244, 232, 200, 255))
ink2.putalpha(cream.point(lambda v: int(v * 0.8)))
out.alpha_composite(ink2)
out.putalpha(ImageChops.lighter(gold, cream.point(lambda v: int(v * 0.8))))
out.save(os.path.join(WORK, f'felt-print-{VARIANT}.png'))
print('felt print', out.size, PAYS)

# ---- the lounge behind the dealer: lamps far out of focus ----
bokeh_path = os.path.join(WORK, 'lounge-bokeh.png')
if not os.path.exists(bokeh_path):
    random.seed(5)
    BW, BH = 3072, 1152
    img = Image.new('RGB', (BW, BH), (0, 0, 0))
    d = ImageDraw.Draw(img)
    for y in range(BH):                         # a dark plum ground, a touch warmer low down
        k = y / BH
        d.line([(0, y), (BW, y)], fill=(int(10 + 16 * k), int(6 + 7 * k), int(16 + 10 * k)))
    lamps = Image.new('RGB', (BW, BH), (0, 0, 0))
    dl = ImageDraw.Draw(lamps)
    tints = [(255, 196, 96), (255, 170, 70), (255, 214, 150), (255, 120, 150), (150, 110, 255), (90, 200, 220), (255, 236, 200)]
    for _ in range(150):
        x, y = random.uniform(0, BW), random.gauss(BH * 0.46, BH * 0.2)
        r = random.uniform(16, 60) * (0.6 + 0.8 * (1 - abs(y / BH - 0.46)))
        c = random.choice(tints)
        k = random.uniform(0.2, 0.85)
        dl.ellipse([x - r, y - r, x + r, y + r], fill=tuple(int(v * k) for v in c))
    soft = lamps.filter(ImageFilter.GaussianBlur(7))
    glow = lamps.filter(ImageFilter.GaussianBlur(70))
    img = ImageChops.add(img, soft.point(lambda v: int(v * 0.62)))
    img = ImageChops.add(img, glow.point(lambda v: int(v * 0.5)))
    img.save(bokeh_path)
    print('bokeh', img.size)
