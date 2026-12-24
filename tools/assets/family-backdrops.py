# The six family table backdrops (css/families.css): assets/family/bg-<family>.webp, 384 x 384, seamless, shown at 192 CSS px.
# Each is a lit cloth: a height field (a weave plus the family's own embossed pattern), one lamp from the upper left, over the
# family's backing colour (--fam-bg). The variation is kept small so light text stays readable and the flat ring js/theme.js
# draws round a bare part (--isle-bg) still matches the cloth. Every term has a whole number of periods, so the tile repeats
# without a seam. Deterministic (a fixed seed), NumPy and Pillow only.
#
# Run from the repo root:  python3 tools/assets/family-backdrops.py
import os

import numpy as np
from PIL import Image

N = 384
OUT = 'assets/family'
BG = {  # the same colours as --fam-bg in css/families.css
    'cards': (11, 42, 30), 'dice': (43, 13, 21), 'wheels': (37, 22, 6),
    'slots': (42, 10, 38), 'arcade': (6, 31, 48), 'numbers': (24, 17, 56),
}
yy, xx = np.mgrid[0:N, 0:N].astype(float)
ACCENT = {  # --fam-accent: the raised pattern catches a little of it
    'cards': (95, 216, 155), 'dice': (255, 144, 132), 'wheels': (255, 194, 71),
    'slots': (255, 134, 204), 'arcade': (87, 204, 255), 'numbers': (179, 157, 255),
}
TAU = 2 * np.pi


def wave(v, periods):
    return np.cos(TAU * periods * v / N)


def dots(px, py, step, radius):
    """Domed round studs on a square lattice of the given step (a divisor of N)."""
    dx = (px + step / 2) % step - step / 2
    dy = (py + step / 2) % step - step / 2
    return np.sqrt(np.clip(1 - (dx * dx + dy * dy) / radius ** 2, 0, 1))


def pattern(family):
    if family == 'cards':  # a diamond lattice with a pip in each cell
        lattice = np.maximum(wave(xx + yy, 8), wave(xx - yy, 8)) ** 12
        dx, dy = (xx % 48) - 24, (yy % 48) - 24
        return lattice * 0.7 + np.clip(1 - (np.abs(dx) + np.abs(dy)) / 7, 0, 1)
    if family == 'dice':  # five-spot pips
        return dots(xx, yy, 96, 7) + dots(xx - 48, yy - 48, 96, 7) + 0.6 * dots(xx - 48, yy, 96, 4)
    if family == 'wheels':  # rings round a lattice of hubs
        dx = (xx % 128) - 64
        dy = (yy % 128) - 64
        r = np.sqrt(dx * dx + dy * dy)
        return np.clip(1 - r / 62, 0, 1) ** 0.3 * (0.5 + 0.5 * np.cos(TAU * r / 16)) ** 4
    if family == 'slots':  # hanging velvet pleats
        return 1.2 * (0.5 + 0.5 * wave(xx + 5 * wave(yy, 2), 8)) ** 2
    if family == 'arcade':  # slanted confetti dashes
        u, v = (xx + yy) % 64, (xx - yy) % 64
        dash = np.clip(1 - np.abs(v - 32) / 3.5, 0, 1) * np.clip(1 - np.abs(u - 20) / 11, 0, 1)
        return 1.4 * dash + dots(xx - 40, yy - 8, 64, 4.5)
    # numbers: squared paper
    line = lambda v, step, w: np.clip(1 - np.abs((v + step / 2) % step - step / 2) / w, 0, 1)
    return np.maximum(line(xx, 96, 2.4), line(yy, 96, 2.4)) + 0.45 * np.maximum(line(xx, 24, 1.4), line(yy, 24, 1.4))


def render(family, seed):
    rng = np.random.default_rng(seed)
    grain = rng.random((N, N))
    grain = (grain + np.roll(grain, 1, 0) + np.roll(grain, 1, 1) + np.roll(grain, (1, 1), (0, 1))) / 4 - 0.5
    weave = 0.18 * wave(xx, 96) * wave(yy, 96)
    raised = pattern(family)
    height = 2.0 * raised + weave + 0.9 * grain
    gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / 2
    gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / 2
    normal = np.dstack([-gx, -gy, np.ones_like(gx)])
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    lamp = np.array([-0.55, -0.65, 0.52])
    lamp /= np.linalg.norm(lamp)
    shade = normal @ lamp - lamp[2]
    light = 1 + 0.30 * shade + 0.06 * grain + 0.10 * wave(xx, 96) * wave(yy, 96)
    light = np.clip(light / light.mean(), 0.7, 1.4)
    # the pattern's own colour is added about its mean, so the tile's average stays the backing colour
    tint = 0.10 * np.clip(raised, 0, 1.6)
    rgb = np.array(BG[family], float) * light[..., None] + np.array(ACCENT[family], float) * (tint - tint.mean())[..., None]
    return Image.fromarray(np.clip(np.rint(rgb), 0, 255).astype(np.uint8), 'RGB')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for i, family in enumerate(BG):
        path = f'{OUT}/bg-{family}.webp'
        render(family, 20261224 + i).save(path, 'WEBP', quality=82, method=6)
        print(path, os.path.getsize(path))
