# Frog Pond's water backdrop (art lane, 2026-12-31): a still pond with ripples, reeds along both banks and a few lily flowers, drawn behind
# the strip and the bet buttons on .frg-board. css/frogpondskin.css paints it as the board's background.
#
#   python3 tools/assets/frog-pond-water.py [--out assets/pieces]
# Writes pond.webp (680 x 420, opaque, about 2x the board's 340 px width). Needs python3-pil (Pillow with WebP support). Deterministic: the
# same seed gives the same picture. The bottom 38% (from 0.62 H down) is darkened so the bet labels and the note stay readable on it.
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

argv = sys.argv[1:]
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'pieces')))
W, H = 680, 420
rnd = random.Random(20261231)


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


# 1. the water: a deep teal at the top, lighter green-teal toward the bank in front
img = Image.new('RGB', (W, H))
px = img.load()
top, bottom = (12, 52, 54), (38, 104, 96)
for y in range(H):
    base = lerp(top, bottom, y / (H - 1))
    for x in range(W):
        # a soft, slow mottling so the surface is not one flat colour
        m = math.sin(x * 0.021 + y * 0.013) * 4 + math.sin(x * 0.047 - y * 0.031) * 2.5
        px[x, y] = tuple(max(0, min(255, int(base[i] + m))) for i in range(3))

# 2. ripples: pale concentric rings around a few points, faded toward the edge
ripples = Image.new('RGBA', (W, H), (0, 0, 0, 0))
rd = ImageDraw.Draw(ripples)
for cx, cy, n in ((150, 150, 4), (520, 110, 3), (430, 300, 3), (250, 330, 2)):
    for k in range(1, n + 1):
        r = 14 + k * 17
        a = max(18, 70 - k * 14)
        rd.ellipse((cx - r, cy - r * 0.42, cx + r, cy + r * 0.42), outline=(214, 240, 226, a), width=2)
ripples = ripples.filter(ImageFilter.GaussianBlur(0.8))
img = Image.alpha_composite(img.convert('RGBA'), ripples)

# 3. reeds along the far bank (top) and the right edge: tall blades with a darker base and a light tip
reeds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
dr = ImageDraw.Draw(reeds)
for i in range(26):
    x = rnd.randint(-10, 120) if i % 2 == 0 else rnd.randint(560, 690)
    h = rnd.randint(120, 230)
    lean = rnd.uniform(-22, 22)
    w = rnd.randint(3, 6)
    dark = (rnd.randint(22, 40), rnd.randint(78, 106), rnd.randint(44, 62), 255)
    light = (rnd.randint(120, 150), rnd.randint(160, 190), rnd.randint(82, 104), 255)
    dr.polygon([(x, 0), (x + w, 0), (x + w + lean * 0.4, h * 0.8), (x + lean, h), (x + lean * 0.4, h * 0.8)], fill=dark)
    # a brown seed head on some of them
    if i % 4 == 0:
        dr.rounded_rectangle((x + lean * 0.5 - 4, h * 0.42, x + lean * 0.5 + 4, h * 0.42 + 26), radius=4, fill=(92, 60, 30, 255))
    dr.line([(x + w / 2, 0), (x + lean * 0.7 + w / 2, h * 0.6)], fill=light, width=1)
reeds = reeds.filter(ImageFilter.GaussianBlur(0.6))
img = Image.alpha_composite(img, reeds)

# 4. lily flowers: a few white cups with gold centres, sitting on the water
flowers = Image.new('RGBA', (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(flowers)
for cx, cy, s in ((300, 200, 15), (110, 300, 11), (560, 230, 13)):
    for k in range(6):
        ang = k * math.pi / 3
        px_, py_ = cx + math.cos(ang) * s * 0.55, cy + math.sin(ang) * s * 0.4
        fd.ellipse((px_ - s * 0.42, py_ - s * 0.32, px_ + s * 0.42, py_ + s * 0.32), fill=(250, 246, 236, 235))
    fd.ellipse((cx - s * 0.28, cy - s * 0.22, cx + s * 0.28, cy + s * 0.22), fill=(242, 199, 92, 255))
flowers = flowers.filter(ImageFilter.GaussianBlur(0.5))
img = Image.alpha_composite(img, flowers)

# 5. the bottom 38% (from 0.62 H down) darkens, so the bet labels and the note keep their contrast
shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(shade)
for y in range(int(H * 0.62), H):
    t = (y - H * 0.62) / (H * 0.38)
    sd.line([(0, y), (W, y)], fill=(6, 14, 14, int(150 * t)))
img = Image.alpha_composite(img, shade).convert('RGB')

os.makedirs(OUT, exist_ok=True)
path = os.path.join(OUT, 'pond.webp')
img.save(path, 'WEBP', quality=82, method=6)
print('wrote', path, img.size, os.path.getsize(path), 'bytes')
