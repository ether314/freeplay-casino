#!/usr/bin/env python3
"""Turn the two rendered spheres into the sprite sheets the games load (art lane, 2026-12-15, queue item 12).

    python3 tools/assets/ball-sprites-finish.py DIR

DIR holds chrome.png and marble.png of tools/assets/ball-sprites.py: a lit grayscale sphere on transparent. Each becomes assets/balls/<name>.webp, a sheet of two 64 px layers side by side
(128 by 64): on the left a SHADING layer, mid-gray where the ball keeps the color the game gave it, darker toward the lower right and lighter toward the window (drawn with the
canvas "overlay" blend), and on the right a HIGHLIGHT layer, white with an alpha that rises where the light is mirrored (drawn normally on top). js/ball-sprite.js draws both.
"""
import os
import sys

import numpy as np
from PIL import Image

S = 64


def layers(path):
    im = Image.open(path).convert('RGBA')
    im = im.crop(im.getbbox()).resize((S, S), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255.0
    L = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    alpha = a[..., 3]
    inside = alpha > 0.5
    mean = float(L[inside].mean())
    # shading: re-centered on mid-gray so an average pixel leaves the color alone, with a gentler swing than the render (overlay doubles it)
    sh = np.clip(0.5 + (L - mean) * 0.85, 0.08, 0.96)
    shade = np.dstack([sh, sh, sh, alpha])
    # highlight: only the brightest mirrored light, as white with a soft alpha
    hi = np.clip((L - 0.8) / 0.2, 0.0, 1.0) ** 1.2
    spec = np.dstack([np.ones_like(hi), np.ones_like(hi), np.ones_like(hi), hi * alpha])
    return shade, spec


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    os.makedirs(os.path.join('assets', 'balls'), exist_ok=True)
    for name in ('chrome', 'marble'):
        shade, spec = layers(os.path.join(sys.argv[1], name + '.png'))
        sheet = np.concatenate([shade, spec], axis=1)
        out = Image.fromarray((np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')
        path = os.path.join('assets', 'balls', name + '.webp')
        out.save(path, 'WEBP', quality=88, alpha_quality=95, method=6)
        print(path, out.size, os.path.getsize(path), 'bytes')


if __name__ == '__main__':
    main()
