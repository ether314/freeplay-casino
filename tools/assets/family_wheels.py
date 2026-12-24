# The wheel family's own pictures (css/families/wheels.css): a seamless table backdrop and the gold spoke burst behind a big win
# while a wheel game is open. Original, drawn here from rings and rays; the
# face, rim and pointer of the Lucky Wheel are not redrawn (assets/wheel/*).
#
# Deterministic (fixed seed), NumPy and Pillow only. Run from the repo root:  python3 tools/assets/family_wheels.py
# Output: assets/families/wheels/backdrop.webp (384 x 384, seamless, shown at 192 CSS px) and burst.webp (1280 x 1280, transparent; drawn at up to 190vmax, so 1280 keeps the upscale to about 2x on a 1280-wide desktop).
# Each is WebP, quality 82.
import os

import numpy as np
from PIL import Image

OUT = 'assets/families/wheels'
BASE = np.array([37, 22, 6], float)     # --fam-bg of the wheels family (css/families.css)
GOLD = np.array([255, 194, 71], float)  # --fam-accent
SOFT = np.array([255, 231, 168], float)  # --fam-soft


def lerp(a, b, t):
    return a + (b - a) * np.clip(t, 0.0, 1.0)[..., None]


def backdrop():
    n = 384
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    # toroidal distance from the corners: the rings meet across the tile edges, so the tile repeats without a seam
    dx = np.minimum(xx, n - xx)
    dy = np.minimum(yy, n - yy)
    r = np.sqrt(dx * dx + dy * dy) / n
    rings = 0.5 + 0.5 * np.cos(2 * np.pi * 8 * r)            # a groove every 48 px
    groove = rings ** 10                                      # thin bright lines
    dim = 0.5 + 0.5 * np.cos(2 * np.pi * 8 * r + np.pi)       # the wide bands between the lines
    rng = np.random.default_rng(20261224)
    weave = rng.normal(0, 1, (n, n))
    weave = (weave + np.roll(weave, 1, 0) + np.roll(weave, 1, 1)) / 3.0   # smooth, still periodic
    rgb = lerp(BASE, BASE * 1.35, dim * 0.5)
    rgb = lerp(rgb, GOLD * 0.55, groove * 0.6)
    rgb = lerp(rgb, SOFT, groove ** 3 * 0.25)
    rgb = rgb + weave[..., None] * 3.0
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB')


def burst():
    n = 1280
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    x, y = xx - n / 2, yy - n / 2
    r = np.sqrt(x * x + y * y) / (n / 2)
    theta = np.arctan2(y, x)
    rays = (0.5 + 0.5 * np.cos(20 * theta)) ** 3              # twenty rays, as the big-win rays
    fall = np.clip(1 - r, 0, 1) ** 1.5
    core = np.clip(1 - r * 3, 0, 1)
    a = np.clip(rays * fall * 0.9 + core * 0.5, 0, 1)
    rgb = lerp(GOLD, SOFT, core)
    out = np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, img in (('backdrop', backdrop()), ('burst', burst())):
        img.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=82, method=6)
        print(name, img.size)


if __name__ == '__main__':
    main()
