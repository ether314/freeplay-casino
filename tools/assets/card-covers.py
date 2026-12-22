# Lobby covers for seven card games (art lane, 2026-12-14): the cards the game dealt (photographed one by one by tools/assets/card-covers.cjs), fanned on a
# leather-rimmed felt of their own on a sunburst in the game's color, the way the table covers are. Writes assets/tables/cover-<id>.webp (510 by 312).
#   node tools/assets/card-covers.cjs <dir> && python3 -I tools/assets/card-covers.py <dir> [--sheet OUT.png]
import importlib.util
import json
import math
import os
import random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('dice_covers', os.path.join(HERE, 'dice-covers.py'))
D = importlib.util.module_from_spec(spec)
spec.loader.exec_module(D)
W, H = D.W, D.H
# --out DIR writes somewhere else (tools/playtest/cover-fresh.py composes the covers to compare them with the committed ones)
OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(HERE, '..', '..', 'assets', 'tables')

# id: (sunburst inner, sunburst outer, rays, felt light, felt dark, card height on the 680 px canvas, fan angle step in degrees, horizontal pitch as a share of a card's width)
GAMES = {
    'reddog': ('#e0457b', '#3a0a1e', 26, '#b0294f', '#4e0c24', 196, 9, 0.80),
    'fivecard': ('#5bb83a', '#0d2a08', 26, '#1f8a55', '#073120', 184, 8, 0.58),
    'acehunt': ('#7a55e0', '#140a38', 30, '#3a3470', '#0d0a26', 226, 0, 0.0),
    'samecolor': ('#4cc2f0', '#06243a', 26, '#2a5fb5', '#0a2250', 212, 8, 0.86),
    'suithunt': ('#ff7a59', '#3d1208', 26, '#1f8a4d', '#073a1d', 226, 0, 0.0),
    'letitride': ('#f2a33a', '#3b1c04', 26, '#1d7a46', '#08331c', 196, 8, 0.80),
    'hilo': ('#2f6fd8', '#06153a', 26, '#1c8a6e', '#06302a', 214, 9, 0.93),
}

# faint gold marks on the felt beside the cards: the four suits for Suit Hunt, an ace's letter for Ace Hunt, a higher and a lower arrow for High-Low
MARKS = {'suithunt': ['\u2660', '\u2665', '\u2666', '\u2663'], 'acehunt': ['A', 'A'], 'hilo': ['\u25b2', '\u25bc']}
FONTS = ['/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']


def marks(im, key, cx, cy):
    glyphs = MARKS.get(key)
    font = None
    for f in FONTS:
        if os.path.exists(f):
            font = ImageFont.truetype(f, 84)
            break
    if not glyphs or font is None:
        return
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    spots = [(cx - 190, cy - 50), (cx - 190, cy + 50), (cx + 190, cy - 50), (cx + 190, cy + 50)] if len(glyphs) == 4 else [(cx - 190, cy), (cx + 190, cy)]
    for g, (x, y) in zip(glyphs, spots):
        d.text((x, y), g, font=font, anchor='mm', fill=(255, 214, 120, 84))
    im.alpha_composite(lay)


def hexrgb(c):
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def felt_panel(light, dark, w=540, h=300):
    """A leather rim with gold piping and a stitched seam around a felt with a fine grain; returns an RGBA picture of w by h."""
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # leather rim: a dark brown gradient, lighter on top
    rim = Image.new('RGBA', (w, h))
    rd = ImageDraw.Draw(rim)
    for y in range(h):
        t = y / (h - 1)
        rd.line((0, y, w, y), fill=(int(98 - 52 * t), int(54 - 30 * t), int(32 - 18 * t), 255))
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), 40, fill=255)
    im.paste(rim, (0, 0), m)
    d.rounded_rectangle((1, 1, w - 2, h - 2), 40, outline=(255, 214, 120, 200), width=3)  # gold piping on the outer edge
    # felt: a radial gradient with grain
    inset = 22
    fw, fh = w - 2 * inset, h - 2 * inset
    lr, lg, lb = hexrgb(light)
    dr, dg, db = hexrgb(dark)
    felt = Image.new('RGB', (fw, fh))
    px = felt.load()
    cx, cy = fw / 2, fh * 0.46
    maxd = math.hypot(fw / 2, fh * 0.62)
    for y in range(fh):
        for x in range(fw):
            t = min(1.0, math.hypot((x - cx) * 0.9, (y - cy) * 1.15) / maxd)
            t = t * t * 0.9 + t * 0.1
            px[x, y] = (int(lr + (dr - lr) * t), int(lg + (dg - lg) * t), int(lb + (db - lb) * t))
    rnd = random.Random(7)
    grain = Image.effect_noise((fw, fh), 22).convert('L')
    felt = ImageChops.add(felt, Image.merge('RGB', (grain, grain, grain)).point(lambda v: int((v - 128) * 0.10)), 1.0, 0)
    fm = Image.new('L', (fw, fh), 0)
    ImageDraw.Draw(fm).rounded_rectangle((0, 0, fw - 1, fh - 1), 26, fill=255)
    im.paste(felt, (inset, inset), fm)
    d.rounded_rectangle((inset, inset, w - inset - 1, h - inset - 1), 26, outline=(0, 0, 0, 130), width=3)  # the felt's shadowed edge under the rim
    # stitched seam between the rim and the felt, and a faint gold line inside the felt
    seam = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(seam)
    sd.rounded_rectangle((11, 11, w - 12, h - 12), 32, outline=(236, 204, 140, 150), width=2)
    gap = Image.new('L', (w, h), 255)
    gd = ImageDraw.Draw(gap)
    for k in range(0, 2 * (w + h), 14):  # break the seam into stitches with short gaps along both diagonals
        gd.line((k, 0, k - h, h), fill=0, width=5)
    seam.putalpha(ImageChops.multiply(seam.getchannel('A'), gap))
    im.alpha_composite(seam)
    d.rounded_rectangle((inset + 14, inset + 14, w - inset - 15, h - inset - 15), 16, outline=(255, 214, 120, 90), width=2)
    # a soft top light across the felt
    gl = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse((w * 0.12, -h * 0.35, w * 0.88, h * 0.45), fill=(255, 255, 255, 34))
    gl = gl.filter(ImageFilter.GaussianBlur(26))
    gm = Image.new('L', (w, h), 0)
    ImageDraw.Draw(gm).rounded_rectangle((inset, inset, w - inset - 1, h - inset - 1), 26, fill=255)
    gl.putalpha(ImageChops.multiply(gl.getchannel('A'), gm))
    im.alpha_composite(gl)
    return im


def card_picture(path, radius_css, css_h, height):
    """One captured card scaled to `height` px with its corners rounded; returns an RGBA picture."""
    pic = Image.open(path).convert('RGBA')
    w = round(pic.width * height / pic.height)
    pic = pic.resize((w, height), Image.LANCZOS)
    r = max(4, round(radius_css / css_h * height))
    mask = Image.new('L', (w * 4, height * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w * 4 - 1, height * 4 - 1), r * 4, fill=255)
    pic.putalpha(mask.resize((w, height), Image.LANCZOS))
    return pic


def build(key, src):
    sun_in, sun_out, rays, light, dark, ch, step, pitch = GAMES[key]
    meta = json.load(open(os.path.join(src, f'{key}.json')))
    n = len(meta)
    im = D.backdrop(sun_in, sun_out, rays)
    pw, ph = 540, 300
    panel = felt_panel(light, dark, pw, ph)
    px, py = (W - pw) // 2, (H - ph) // 2 + 6
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((px - 2, py + 12, px + pw + 2, py + ph + 18), 40, fill=(0, 0, 0, 150))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    im.alpha_composite(panel, (px, py))
    cx, cy = W // 2, py + ph // 2 + 10
    marks(im, key, cx, cy)
    mid = (n - 1) / 2
    for i in range(n):
        m = meta[i]
        card = card_picture(os.path.join(src, f'{key}-{i}.png'), m['radius'], m['h'], ch)
        ang = -(i - mid) * step if n > 1 else -5  # PIL rotates counter-clockwise; a hand leans to the right
        rot = card.rotate(ang, resample=Image.BICUBIC, expand=True)
        x = cx + (i - mid) * pitch * card.width
        y = cy + (abs(i - mid) ** 1.7) * 7 - (n > 1) * 4
        pos = (round(x - rot.width / 2), round(y - rot.height / 2))
        shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        a = rot.getchannel('A').point(lambda v: int(v * 0.62))
        blk = Image.new('RGBA', rot.size, (0, 0, 0, 255))
        blk.putalpha(a)
        shadow.alpha_composite(blk, (pos[0] + 3, pos[1] + 11))
        im.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(9)))
        im.alpha_composite(rot, pos)
    return im.convert('RGB').resize((510, 312), Image.LANCZOS)


if __name__ == '__main__':
    src = sys.argv[1]
    sheet = sys.argv[sys.argv.index('--sheet') + 1] if '--sheet' in sys.argv else None
    os.makedirs(OUT, exist_ok=True)
    made = []
    for key in GAMES:
        if not os.path.exists(os.path.join(src, f'{key}.json')):
            continue
        im = build(key, src)
        dst = os.path.join(OUT, f'cover-{key}.webp')
        im.save(dst, 'WEBP', quality=86, method=6)
        print(f'cover-{key}.webp', os.path.getsize(dst), 'bytes')
        made.append(im)
    if sheet and made:
        cols = 3
        rows = (len(made) + cols - 1) // cols
        sh = Image.new('RGB', (cols * 520, rows * 322), (255, 255, 255))
        for i, im in enumerate(made):
            sh.paste(im, ((i % cols) * 520 + 5, (i // cols) * 322 + 5))
        sh.save(sheet)
