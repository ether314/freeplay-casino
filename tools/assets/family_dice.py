# The dice family's own pictures (css/families/dice.css, assets/families/dice/):
#   tray.webp      a seamless dice-tray backdrop: oxblood felt, a gold diamond lattice and a pip at each crossing (shown at 192 CSS px)
#   material.webp  a bone-ivory grain (RGBA) laid over the cube's faces, so the rolled die reads as a real die
#   rail.webp      a rounded gold ring for the border-image rail round the dice track (48 px, slice 16)
#   pips.webp      four rendered ivory dice with red pips for a big win (512 x 128, shown at 256 x 64 CSS px)
# Original, drawn here from lines, dots and rounded squares; no artwork from elsewhere.
#
# Deterministic (fixed seed), NumPy and Pillow only. Run from the repo root:  python3 tools/assets/family_dice.py
# Each is WebP, quality 82. The fixed tile sizes keep the tray and the material seamless.
import os

import numpy as np
from PIL import Image, ImageDraw

OUT = 'assets/families/dice'
BASE = np.array([43, 13, 21], float)       # --fam-bg of the dice family (css/families.css)
ACCENT = np.array([255, 144, 132], float)  # --fam-accent
SOFT = np.array([255, 213, 204], float)    # --fam-soft
GOLD = np.array([244, 200, 96], float)     # the rail and the lattice
IVORY = np.array([255, 246, 226], float)   # the dice
PIP = (150, 36, 38)                        # a dice pip


def lerp(a, b, t):
    return a + (b - a) * np.clip(t, 0.0, 1.0)[..., None]


def tray():
    n = 384  # a multiple of 48 and 96, so the lattice and the pips meet across the tile edges
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    s, d = (xx + yy) % 48, (xx - yy) % 48
    line = np.maximum(np.clip(1 - np.minimum(s, 48 - s) / 1.2, 0, 1), np.clip(1 - np.minimum(d, 48 - d) / 1.2, 0, 1))
    px = (xx - 48) % 96 - 48
    py = (yy - 48) % 96 - 48
    dist = np.sqrt(px * px + py * py)
    pip_fill = np.clip(1 - (dist - 5) / 1.0, 0, 1)
    pip_rim = np.clip(1 - np.abs(dist - 7) / 1.0, 0, 1)
    dim = 0.5 + 0.5 * np.cos(2 * np.pi * (xx + yy) / 96)
    rng = np.random.default_rng(20261225)
    weave = rng.normal(0, 1, (n, n))
    weave = (weave + np.roll(weave, 1, 0) + np.roll(weave, 1, 1)) / 3.0  # smooth, still periodic
    rgb = lerp(BASE, BASE * 1.3, dim * 0.4)
    rgb = lerp(rgb, GOLD * 0.6, line * 0.55)
    rgb = lerp(rgb, ACCENT * 0.8, pip_fill * 0.7)
    rgb = lerp(rgb, GOLD, pip_rim * 0.8)
    rgb = rgb + weave[..., None] * 3.0
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB')


def material():
    n = 128  # seamless: the grain is smoothed with wrapped neighbours
    rng = np.random.default_rng(20261226)
    g = rng.normal(0, 1, (n, n))
    g = (g + np.roll(g, 1, 0) + np.roll(g, 1, 1) + np.roll(np.roll(g, 1, 0), 1, 1)) / 4.0
    a = np.clip(0.18 + 0.12 * g, 0, 0.5)
    rgb = np.broadcast_to(IVORY, (n, n, 3))
    out = np.dstack([rgb, a * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def rail():
    n = 48
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    xx, yy = xx + 0.5, yy + 0.5
    # signed distance to a rounded square (half size 22, corner radius 12): negative inside
    qx, qy = np.abs(xx - 24) - 10, np.abs(yy - 24) - 10
    sdf = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - 12
    band = np.clip(1 - np.abs(sdf + 3) / 2.2, 0, 1)
    rgb = lerp(SOFT, GOLD, yy / n)
    alpha = band * 255
    out = np.dstack([np.clip(rgb, 0, 255), alpha]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


FACES = {
    1: [(0.5, 0.5)],
    2: [(0.25, 0.25), (0.75, 0.75)],
    3: [(0.25, 0.25), (0.5, 0.5), (0.75, 0.75)],
    4: [(0.25, 0.25), (0.75, 0.25), (0.25, 0.75), (0.75, 0.75)],
    5: [(0.25, 0.25), (0.75, 0.25), (0.5, 0.5), (0.25, 0.75), (0.75, 0.75)],
    6: [(0.25, 0.25), (0.25, 0.5), (0.25, 0.75), (0.75, 0.25), (0.75, 0.5), (0.75, 0.75)],
}


def pips():
    W, H, S = 512, 128, 4  # drawn at 4x and reduced, so the edges are smooth
    img = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    size, gap = 104, 12
    x0 = (W - (4 * size + 3 * gap)) // 2
    y0 = (H - size) // 2
    for i, face in enumerate([6, 4, 3, 5]):
        x = (x0 + i * (size + gap)) * S
        y = y0 * S
        draw.rounded_rectangle([x, y, x + size * S, y + size * S], radius=18 * S, fill=(255, 246, 226, 255), outline=(120, 30, 30, 255), width=3 * S)
        for fx, fy in FACES[face]:
            cx, cy = x + fx * size * S, y + fy * size * S
            r = 9 * S
            draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=PIP + (255,))
    return img.resize((W, H), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, img in (('tray', tray()), ('material', material()), ('rail', rail()), ('pips', pips())):
        img.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=82, method=6)
        print(name, img.size)


if __name__ == '__main__':
    main()
