# The Bingo hall stage's backdrop (casino-bingo-hall-stage): a lacquered violet panel with a warm brass sheen, a brass rim and rivets, drawn
# with Pillow so it needs no Blender run. It sits behind the score, the caller and the card (css/bingoskin.css, .bg-stage).
#
#   python3 tools/assets/bingo-hall.py [--out assets/pieces]
# Writes bingo-hall.webp (800 x 800, opaque). Needs python3-pil.
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

argv = sys.argv[1:]
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'pieces')))
W = H = 800


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


# 1. The lacquer: a deep violet field, darker at the edges, with a soft warm sheen high in the middle.
base = Image.new('RGB', (W, H))
px = base.load()
cx, cy = W * 0.5, H * 0.38
for y in range(H):
    for x in range(W):
        d = math.hypot((x - cx) / (W * 0.62), (y - cy) / (H * 0.62))
        t = min(1.0, d)
        col = lerp((74, 40, 150), (22, 10, 56), t ** 0.8)
        px[x, y] = col
sheen = Image.new('L', (W, H), 0)
sd = ImageDraw.Draw(sheen)
sd.ellipse((W * 0.18, H * 0.04, W * 0.82, H * 0.46), fill=120)
sheen = sheen.filter(ImageFilter.GaussianBlur(70))
gold = Image.new('RGB', (W, H), (255, 214, 120))
base = Image.composite(gold, base, sheen.point(lambda v: int(v * 0.34)))

# 2. Fine lacquer grain: faint diagonal streaks so the surface reads as varnished wood, not flat paint.
grain = Image.new('L', (W, H), 0)
gd = ImageDraw.Draw(grain)
for k in range(-H, W, 7):
    gd.line((k, 0, k + H, H), fill=(34 if (k // 7) % 3 else 12))
grain = grain.filter(ImageFilter.GaussianBlur(1.2))
base = Image.composite(Image.new('RGB', (W, H), (255, 255, 255)), base, grain)

# 3. The brass rim: a wide band of brass with a bright highlight line and a dark inner bevel.
draw = ImageDraw.Draw(base)
rim = 46
for i in range(rim):
    t = i / (rim - 1)
    shade = 1.0 - 0.28 * abs(t - 0.35)
    col = (min(255, int(255 * shade)), min(255, int(206 * shade)), int(92 * shade))
    draw.rectangle((i, i, W - 1 - i, H - 1 - i), outline=col)
draw.rectangle((rim - 2, rim - 2, W - rim + 1, H - rim + 1), outline=(255, 236, 170), width=3)
draw.rectangle((rim + 4, rim + 4, W - rim - 5, H - rim - 5), outline=(40, 18, 8), width=4)

# 4. Rivets: small brass domes set along the rim, each with a glint.
for n in range(12):
    t = n / 11
    for (x, y) in ((rim / 2 + t * (W - rim), rim / 2), (rim / 2 + t * (W - rim), H - rim / 2), (rim / 2, rim / 2 + t * (H - rim)), (W - rim / 2, rim / 2 + t * (H - rim))):
        draw.ellipse((x - 9, y - 9, x + 9, y + 9), fill=(150, 98, 30))
        draw.ellipse((x - 7, y - 8, x + 4, y + 3), fill=(255, 226, 150))

# 5. A vignette so the centre, behind the card, stays the calmest part of the panel.
vig = Image.new('L', (W, H), 0)
vd = ImageDraw.Draw(vig)
vd.ellipse((70, 70, W - 70, H - 70), fill=255)
vig = vig.filter(ImageFilter.GaussianBlur(90))
dark = Image.new('RGB', (W, H), (10, 4, 26))
base = Image.composite(base, dark, vig.point(lambda v: int(70 + v * 0.18)))

os.makedirs(OUT, exist_ok=True)
path = os.path.join(OUT, 'bingo-hall.webp')
base.save(path, 'WEBP', quality=84, method=6)
print(f'wrote {path} {base.size}')
