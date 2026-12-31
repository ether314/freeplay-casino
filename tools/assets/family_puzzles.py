# The numbers and puzzles family's rendered tile face (css/families.css, --fam-tile): assets/family/tile-numbers.webp, 160 x 160.
# A light lilac lacquered tile: a lit lacquer that runs from the family's soft lilac (--fam-soft) at the top to its accent at the
# foot, a sheen from the upper left, a faint dot lattice and a brass inlay line 9 px in from the edge, with a thin deep-violet rim
# (--fam-deep). It is light on purpose: the tile's dark numbers (css/stacksort.css) stay readable on it. The picture is square and
# opaque; a tile's own border-radius clips its corners. Deterministic (no random terms), NumPy and Pillow only, the same method as family-backdrops.py.
# The numbers family's board corner (css/families.css, --fam-corner): assets/family/corner-numbers.webp, 36 x 36 (drawn at 18 px), a rosette:
# a brass ring round a lilac lacquer boss with a small sheen. It is radially symmetric, so one picture serves all four corners of a board.
# Run from the repo root:  python3 tools/assets/family_puzzles.py
import os

import numpy as np
from PIL import Image

N = 160
OUT = 'assets/family'
DEEP = np.array([79, 58, 154], float)      # --fam-deep (#4f3a9a)
SOFT = np.array([229, 221, 255], float)    # --fam-soft (#e5ddff)
ACCENT = np.array([179, 157, 255], float)  # --fam-accent (#b39dff)
BRASS = np.array([226, 186, 92], float)    # the walnut-and-brass tray's brass, kept close to the gold tokens
WHITE = np.array([255, 255, 255], float)

yy, xx = np.mgrid[0:N, 0:N].astype(float)


def edge_dist(px, py):
    """Distance in pixels to the nearest edge of the square."""
    return np.minimum(np.minimum(px, N - 1 - px), np.minimum(py, N - 1 - py))


def lattice(px, py, step, radius):
    """Domed dots on a square lattice of the given step (a divisor of N)."""
    dx = (px + step / 2) % step - step / 2
    dy = (py + step / 2) % step - step / 2
    return np.sqrt(np.clip(1 - (dx * dx + dy * dy) / radius ** 2, 0, 1))


def render():
    # lacquer: a vertical gradient from the soft lilac to the accent, with a sheen from the upper left
    t = yy / (N - 1)
    lacquer = SOFT[None, None, :] * (1 - t)[..., None] + ACCENT[None, None, :] * t[..., None]
    sheen = np.clip(1 - np.hypot(xx - 40, yy - 36) / 120, 0, 1) ** 2 * 0.5
    img = lacquer + sheen[..., None] * (WHITE - lacquer)
    # the dot lattice, a little deeper than the lacquer
    dots = lattice(xx, yy, 20, 2.2) * 0.3
    img = img + dots[..., None] * (ACCENT - img) * 0.5
    # the brass inlay: a line 9 px in from the edge, 1.6 px wide, with a soft highlight on its inside
    d = edge_dist(xx, yy)
    inlay = np.clip(1 - np.abs(d - 9) / 1.6, 0, 1)
    img = img * (1 - inlay[..., None]) + BRASS * inlay[..., None]
    lip = np.clip(1 - np.abs(d - 11) / 1.2, 0, 1) * 0.35
    img = img + lip[..., None] * (WHITE - img)
    # a thin deep-violet rim at the very edge so the tile reads on the cloth
    rim = np.clip((d - 1) / 1.5, 0, 1)
    img = img * rim[..., None] + DEEP[None, None, :] * (1 - rim[..., None])
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB')


M = 36
my, mx = np.mgrid[0:M, 0:M].astype(float)


def render_corner():
    # radius from the centre in pixels; the boss fills the middle, the brass ring sits round it, a violet rim outside
    r = np.hypot(mx + 0.5 - M / 2, my + 0.5 - M / 2)
    boss = np.clip((11.2 - r) / 1.0, 0, 1)              # the lacquer boss, inside the ring
    t = np.clip((my + 0.5) / M, 0, 1)                  # the lacquer: soft lilac at the top, accent at the foot
    lacquer = SOFT[None, None, :] * (1 - t)[..., None] + ACCENT[None, None, :] * t[..., None]
    sheen = np.clip(1 - np.hypot(mx - 13, my - 12) / 7, 0, 1) ** 2 * 0.6
    lacquer = lacquer + sheen[..., None] * (WHITE - lacquer)
    ring = np.clip(1 - np.abs(r - 13.2) / 2.2, 0, 1)   # the brass ring, 4.4 px wide
    rim = np.clip((r - 15.2) / 1.2, 0, 1)              # fades to the violet rim at the edge
    img = lacquer * boss[..., None] + DEEP[None, None, :] * (1 - boss[..., None])
    img = img * (1 - ring[..., None]) + BRASS * ring[..., None]
    img = img * (1 - rim[..., None]) + DEEP * rim[..., None]
    alpha = np.clip((17.6 - r) / 0.9, 0, 1) * 255      # transparent outside the rosette
    out = np.dstack([np.clip(img, 0, 255), alpha]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    render().save(os.path.join(OUT, 'tile-numbers.webp'), 'WEBP', quality=90, method=6)
    print('wrote', os.path.join(OUT, 'tile-numbers.webp'))
    render_corner().save(os.path.join(OUT, 'corner-numbers.webp'), 'WEBP', quality=92, method=6)
    print('wrote', os.path.join(OUT, 'corner-numbers.webp'))
