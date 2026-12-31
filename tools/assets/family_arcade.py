# The arcade family's art (css/families.css, js/fx.js winBanner): four original WebP files under assets/family/.
#   arcade-frame.webp   a 96 x 96 bezel for the arcade stage: a navy rim with a gold edge, a cyan line and a ring of lit bulbs.
#                       It is sliced 24 px at each corner (border-image), so the corners stay whole and the edges repeat.
#   arcade-prize.webp   a 384 x 384 star medal: the big-win picture on the arcade family's win moment.
#   arcade-token.webp   a 64 x 64 playful token (gold rim, cyan ring, pink face, gold star): Bucket Pick's ball.
#   arcade-pellet.webp  a 32 x 32 glossy cyan pellet with a pink core: Bucket Pick's pegs.
# Deterministic (no randomness), NumPy and Pillow only, drawn in code; no sample, no existing art.
#
# Run from the repo root:  python3 tools/assets/family_arcade.py
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = 'assets/family'
FRAME = 96   # the bezel tile
RIM = 24     # the bezel's width, which is also its slice at the corners
CORNER = 20  # the outer corner radius
TAU = 2 * np.pi
yy, xx = np.mgrid[0:FRAME, 0:FRAME].astype(float) + 0.5


def inside_rounded(size, radius):
    """How far each pixel lies inside a rounded square: 0 on its edge, RIM at the opening, positive inside."""
    half = size / 2
    qx = np.abs(xx - half) - (half - radius)
    qy = np.abs(yy - half) - (half - radius)
    outside = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0))
    inner = np.minimum(np.maximum(qx, qy), 0)
    return -(outside + inner - radius)


def dots(step, radius):
    """Domed round bulbs on a square lattice of the given step (a divisor of FRAME)."""
    dx = (xx + step / 2) % step - step / 2
    dy = (yy + step / 2) % step - step / 2
    return np.sqrt(np.clip(1 - (dx * dx + dy * dy) / radius ** 2, 0, 1))


def frame():
    d = inside_rounded(FRAME, CORNER)
    shape = np.clip(d + 0.5, 0, 1)                    # the outer edge, anti-aliased
    band = np.clip(RIM - d + 0.5, 0, 1) * shape       # the rim; the opening stays clear
    navy = np.array([22, 34, 84], float)[None, None] * (1 - d[..., None] / (2 * RIM)) \
        + np.array([12, 20, 52], float)[None, None] * (d[..., None] / (2 * RIM))
    gold = np.clip(1 - np.abs(d - 1.4) / 1.6, 0, 1)   # the gold edge line
    cyan = np.clip(1 - np.abs(d - 19.0) / 1.2, 0, 1)  # the cyan line inside the bulbs
    lit = dots(8, 2.6) * np.exp(-((d - 12.0) / 3.4) ** 2)  # one lit bulb per lattice cell in the band
    rgb = navy
    rgb = rgb * (1 - gold[..., None]) + np.array([255, 206, 96], float) * gold[..., None]
    rgb = rgb * (1 - cyan[..., None]) + np.array([87, 204, 255], float) * cyan[..., None]
    glow = np.array([87, 204, 255], float)
    rgb = rgb * (1 - lit[..., None] * 0.55) + glow * lit[..., None] * 0.55
    rgb = rgb * (1 - lit[..., None] ** 3) + np.array([255, 248, 210], float) * lit[..., None] ** 3
    alpha = np.clip(np.maximum(band, 0), 0, 1)
    img = np.dstack([np.clip(np.rint(rgb), 0, 255), np.rint(alpha * 255)]).astype(np.uint8)
    return Image.fromarray(img, 'RGBA')


def star(cx, cy, outer, inner, points=5, turn=-np.pi / 2):
    pts = []
    for i in range(points * 2):
        r = outer if i % 2 == 0 else inner
        a = turn + i * np.pi / points
        pts.append((cx + r * np.cos(a), cy + r * np.sin(a)))
    return pts


def sparkle(draw, cx, cy, r, colour):
    draw.polygon([(cx, cy - r), (cx + r * 0.22, cy - r * 0.22), (cx + r, cy), (cx + r * 0.22, cy + r * 0.22),
                  (cx, cy + r), (cx - r * 0.22, cy + r * 0.22), (cx - r, cy), (cx - r * 0.22, cy - r * 0.22)], fill=colour)


def prize():
    s = 1536  # drawn at four times the size, then reduced, so the edges are smooth
    k = s / 2
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([k - 720, k - 720, k + 720, k + 720], fill=(255, 206, 96, 255))   # gold rim
    draw.ellipse([k - 672, k - 672, k + 672, k + 672], fill=(87, 204, 255, 255))   # cyan ring
    draw.ellipse([k - 624, k - 624, k + 624, k + 624], fill=(18, 30, 74, 255))     # navy disc
    draw.polygon(star(k, k + 30, 520, 220), fill=(255, 206, 96, 255))              # the star
    draw.polygon(star(k, k + 30, 380, 160), fill=(255, 236, 170, 255))             # its lit core
    draw.polygon(star(k, k + 30, 150, 60), fill=(255, 134, 204, 255))              # the pink heart of it
    for cx, cy, r in [(k - 560, k - 430, 120), (k + 540, k - 380, 90), (k + 470, k + 520, 110), (k - 470, k + 500, 80)]:
        sparkle(draw, cx, cy, r, (255, 255, 255, 240))
    return img.resize((384, 384), Image.LANCZOS)


def token():
    # drawn at four times the size and reduced, as the prize is; the gloss is a soft white light over the upper left of the face
    s = 256
    k = s / 2
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([2, 2, s - 2, s - 2], fill=(255, 206, 96, 255))     # gold rim
    draw.ellipse([18, 18, s - 18, s - 18], fill=(87, 204, 255, 255))  # cyan ring
    draw.ellipse([34, 34, s - 34, s - 34], fill=(255, 134, 204, 255))  # pink face
    draw.polygon(star(k, k + 4, 52, 22), fill=(255, 206, 96, 255))    # gold star in the middle
    draw.polygon(star(k, k + 4, 30, 12), fill=(255, 236, 170, 255))   # its lit core
    gloss = Image.new('L', (s, s), 0)
    ImageDraw.Draw(gloss).ellipse([56, 46, 146, 112], fill=160)
    gloss = gloss.filter(ImageFilter.GaussianBlur(10))
    white = Image.new('RGBA', (s, s), (255, 255, 255, 255))
    white.putalpha(gloss)
    img = Image.alpha_composite(img, white)
    return img.resize((64, 64), Image.LANCZOS)


def pellet():
    s = 128
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.ellipse([4, 4, s - 4, s - 4], fill=(87, 204, 255, 255))      # cyan bead
    draw.ellipse([34, 34, s - 34, s - 34], fill=(255, 134, 204, 255))  # pink core
    gloss = Image.new('L', (s, s), 0)
    ImageDraw.Draw(gloss).ellipse([26, 22, 56, 46], fill=200)
    gloss = gloss.filter(ImageFilter.GaussianBlur(4))
    white = Image.new('RGBA', (s, s), (255, 255, 255, 255))
    white.putalpha(gloss)
    img = Image.alpha_composite(img, white)
    return img.resize((32, 32), Image.LANCZOS)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, img in [('arcade-frame', frame()), ('arcade-prize', prize()), ('arcade-token', token()), ('arcade-pellet', pellet())]:
        path = f'{OUT}/{name}.webp'
        img.save(path, 'WEBP', quality=90, method=6)
        print(path, os.path.getsize(path))
