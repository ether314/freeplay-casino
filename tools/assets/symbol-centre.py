#!/usr/bin/env python3
"""Where each Gem Rush symbol's ink sits in its picture, as a share of the picture's size.

Usage: python3 tools/assets/symbol-centre.py [name ...]   (default: the ten base symbols)
Prints the opaque pixels' bounding box (its width and height as a share of the picture, and its centre's offset from the
picture's centre) and the ink centroid (the alpha-weighted centre). A positive y offset sits low in the picture. The halos are
full-bleed and centred on these symbols (art lane, queue LN, 2026-11-30), so a symbol cannot be moved without its halo.
Measurement only: it writes nothing.
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SYMBOLS = os.path.join(ROOT, 'assets', 'symbols-3d', 'webp')
DEFAULT = ['amethyst', 'bars', 'crown', 'diamond', 'emerald', 'ruby', 'seven', 'seven-gem', 'star', 'topaz']


def measure(name):
    im = Image.open(os.path.join(SYMBOLS, f'{name}.webp')).convert('RGBA')
    a = np.asarray(im)[:, :, 3].astype(float)
    H, W = a.shape
    ys, xs = np.where(a > 40)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    gy, gx = np.mgrid[0:H, 0:W]
    tot = a.sum()
    return {
        'w': (x1 - x0) / W * 100, 'h': (y1 - y0) / H * 100,
        'bx': ((x0 + x1) / 2 - W / 2) / W * 100, 'by': ((y0 + y1) / 2 - H / 2) / H * 100,
        'mx': ((a * gx).sum() / tot - W / 2) / W * 100, 'my': ((a * gy).sum() / tot - H / 2) / H * 100,
    }


def main(argv):
    names = argv or DEFAULT
    print(f"{'symbol':<11}{'box w%':>8}{'box h%':>8}{'box cx%':>9}{'box cy%':>9}{'centroid cx%':>14}{'centroid cy%':>14}")
    for n in names:
        m = measure(n)
        print(f"{n:<11}{m['w']:>8.1f}{m['h']:>8.1f}{m['bx']:>9.1f}{m['by']:>9.1f}{m['mx']:>14.1f}{m['my']:>14.1f}")
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
