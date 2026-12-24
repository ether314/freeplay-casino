# The card family's rendered pieces (css/families/cards.css): assets/families/cards/{back,suits}.webp.
#   back   the family's card back: emerald, a gold frame, a lattice and a medallion (256 x 358, the card's own shape)
#   suits  four gold suit emblems in one strip, for the card-themed win moment (256 x 64, alpha)
# (A table cloth and a chip were drafted here too and held back: a cloth over a flat felt replaces that game's own art, which
# tools/playtest/families-check.cjs forbids, so they wait for a decision on the family rules.)
# Deterministic, NumPy and Pillow only, no Blender: a few seconds on the host.
#
# Run from the repo root:  python3 tools/assets/family_cards.py
import os

import numpy as np
from PIL import Image

OUT = 'assets/families/cards'
TAU = 2 * np.pi


def grid(n, h=None):
    h = n if h is None else h
    yy, xx = np.mgrid[0:h, 0:n].astype(float)
    return xx, yy


def lit(height):
    """Light from the upper left on a height field: a multiplier about 1 (its mean is 1)."""
    gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / 2
    gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / 2
    normal = np.dstack([-gx, -gy, np.ones_like(gx)])
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    lamp = np.array([-0.55, -0.65, 0.52])
    lamp /= np.linalg.norm(lamp)
    shade = normal @ lamp
    light = 1 + 1.6 * (shade - shade.mean())
    return np.clip(light / light.mean(), 0.75, 1.3)


def rounded_sdf(x, y, x0, y0, x1, y1, r):
    """Signed distance to a rounded rectangle (negative inside)."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    hx, hy = (x1 - x0) / 2 - r, (y1 - y0) / 2 - r
    qx, qy = np.abs(x - cx) - hx, np.abs(y - cy) - hy
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def save_rgb(rgb, path, quality):
    Image.fromarray(np.clip(np.rint(rgb), 0, 255).astype(np.uint8), 'RGB').save(path, 'WEBP', quality=quality, method=6)


def back(path):
    w, h = 256, 358
    xx, yy = grid(w, h)
    frame = rounded_sdf(xx, yy, 9, 9, w - 9, h - 9, 16)
    inner = rounded_sdf(xx, yy, 21, 21, w - 21, h - 21, 10)
    gold_edge = (frame <= 0) & (inner > 0)
    inside = inner <= 0
    lattice = np.maximum(np.cos(TAU * (xx + yy) / 26), np.cos(TAU * (xx - yy) / 26)) > 0.985
    cx, cy = w / 2, h / 2 + 4
    d = np.hypot((xx - cx) / 58, (yy - cy) / 74)  # the medallion: an oval, 58 by 74 px
    ring = (d > 0.84) & (d <= 1.0)
    diamond = (np.abs(xx - cx) / 30 + np.abs(yy - cy) / 40) <= 1
    medal = (d <= 0.84) & ~diamond
    emerald = np.array([12, 56, 40], float)
    gold = np.array([222, 178, 80], float)
    deep = np.array([6, 36, 26], float)
    height = 1.4 * gold_edge + 0.5 * (lattice & inside) + 1.2 * ring + 1.2 * diamond
    light = lit(height)
    rgb = emerald * light[..., None]
    rgb = np.where((inside & lattice)[..., None], gold * 0.55 * light[..., None], rgb)
    rgb = np.where(medal[..., None], deep * light[..., None], rgb)
    rgb = np.where((ring | diamond | gold_edge)[..., None], gold * light[..., None], rgb)
    save_rgb(rgb, path, 88)


def suit_masks(n):
    """The four suits as masks over an n by n cell: u and v run from -1 to 1, with v pointing up."""
    v, u = np.mgrid[0:n, 0:n].astype(float)
    u = (u + 0.5) / n * 2 - 1
    v = 1 - (v + 0.5) / n * 2
    X, Y = u * 1.25, v * 1.25 - 0.05  # a little smaller than the cell, so the lobes keep a margin
    heart = (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3 <= 0
    stem = (Y < -0.3) & (Y > -0.95) & (np.abs(X) <= 0.1 + 0.2 * (-0.3 - Y))
    sx, sy = X / 0.72, -(Y - 0.42) / 0.72  # a spade is a heart turned over and set above its stem
    spade = ((sx * sx + sy * sy - 1) ** 3 - sx * sx * sy ** 3 <= 0) | stem
    diamond = np.abs(X) + np.abs(Y) <= 1.05
    lobes = (np.hypot(X, Y - 0.42) <= 0.42) | (np.hypot(X + 0.45, Y + 0.12) <= 0.42) | (np.hypot(X - 0.45, Y + 0.12) <= 0.42) | (np.hypot(X, Y + 0.02) <= 0.3)
    club = lobes | stem
    return [heart, spade, diamond, club], u, v


def suits(path):
    cell, scale = 64, 4  # drawn at four times the size, then smoothed down
    big = cell * scale
    gold = np.array([240, 196, 92], float)
    masks, u, v = suit_masks(big)
    light = 0.82 + 0.28 * (-u - v) / 2  # lit from the upper left, as the other pieces are
    rgb = gold[None, None, :] * light[..., None]
    cells = [np.dstack([np.clip(np.rint(rgb), 0, 255), mask.astype(float) * 255]).astype(np.uint8) for mask in masks]
    strip = np.concatenate(cells, axis=1)
    img = Image.fromarray(strip, 'RGBA').resize((cell * 4, cell), Image.LANCZOS)
    img.save(path, 'WEBP', quality=90, method=6)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, make in [('back', back), ('suits', suits)]:
        path = f'{OUT}/{name}.webp'
        make(path)
        print(path, os.path.getsize(path))
