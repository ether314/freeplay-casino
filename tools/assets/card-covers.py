# What the drawn lobby covers of tools/assets/card-hands.py share (art lane): the canvas and sunburst of dice-covers.py, the fonts and the leather-rimmed
# felt panel. The card games' own covers are Blender renders now (tools/assets/flagship-covers.py, CARD_COVERS, 2026-12-24).
import importlib.util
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

FONTS = ['/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']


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
