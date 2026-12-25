#!/usr/bin/env python3
"""Draws the big-win banner's ribbon: folded red silk with bevelled gold trim and folded tails (ui lane, casino-bigwin-banner).

The ribbon replaces the flat red slab of the earlier art. Its footprint is the same as before, so the sizes the CSS
and tools/assets/bigwin-ribbon-bands.py expect hold: the face is x 102 to 920 and y 58 to 192 of a 1024 by 256 picture, the
upper gold rule is y 58 to 66, the lower gold rule (the one tools/playtest/bigwin-rule.cjs measures) is y 186 to 196, and the
two tails hang from y 190 to 256 at the left and right edges. Everything is drawn in 1024 by 256 units at the 2240 by 560
size (the lane's truth copy), then the other copies are resized from it with Lanczos.

Writes, in assets/machine/: ribbon-2240.webp (2240 by 560), ribbon-1280.webp (1280 by 320), ribbon.webp (1024 by 256),
ribbon-640.webp (640 by 160) and ribbon.png (the 1024 by 256 master).

Usage (from the repo root; needs Pillow and numpy):
    python3 tools/assets/win-ribbon.py            # writes the five files
    python3 tools/assets/win-ribbon.py --check    # exits 1 when a file is missing or has the wrong size
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'machine')
BASE_W, BASE_H = 1024, 256
TRUE_W, TRUE_H = 2240, 560  # 2.1875 times the 1024 picture: the copy the lane takes as the truth
COPIES = [  # (file, width, height, resample from the truth copy)
    ('ribbon-2240.webp', 2240, 560),
    ('ribbon-1280.webp', 1280, 320),
    ('ribbon.webp', 1024, 256),
    ('ribbon-640.webp', 640, 160),
]
MASTER = 'ribbon.png'
SS = 4  # supersampling for the polygon masks

SILK = np.array([160, 48, 70], dtype=float)  # the crimson of the earlier art
GOLD_LIGHT = np.array([255, 236, 160], dtype=float)
GOLD = np.array([222, 176, 80], dtype=float)
GOLD_DARK = np.array([138, 88, 20], dtype=float)


def mask_of(polys, w, h):
    """Anti-aliased coverage of the polygons (1024 units) at the truth size, drawn at SS times and reduced."""
    k = w / BASE_W
    big = Image.new('L', (w * SS, h * SS), 0)
    d = ImageDraw.Draw(big)
    for p in polys:
        d.polygon([(x * k * SS, y * k * SS) for x, y in p], fill=255)
    return np.asarray(big.resize((w, h), Image.BOX), dtype=float) / 255.0


def over(pre, acc, rgb, a):
    """Composites a colour layer over the picture so far. The picture is kept premultiplied (pre = colour times alpha,
    acc = alpha) and divided by its alpha at the end, so the edges of every layer blend without a dark fringe."""
    a3 = a[..., None]
    pre = rgb * a3 + pre * (1.0 - a3)
    acc = a + acc * (1.0 - a)
    return pre, acc


def ramp(t, stops):
    """Piecewise-linear colour ramp over t in 0..1; stops is a list of (t, rgb)."""
    t = np.clip(t, 0.0, 1.0)
    out = np.zeros(t.shape + (3,))
    for (t0, c0), (t1, c1) in zip(stops[:-1], stops[1:]):
        m = (t >= t0) & (t <= t1)
        u = ((t - t0) / max(t1 - t0, 1e-9))[..., None]
        out[m] = (np.asarray(c0) * (1 - u) + np.asarray(c1) * u)[m]
    return out


def draw(w, h):
    k = w / BASE_W
    X = (np.arange(w) + 0.5) / k  # 1024 units
    Y = (np.arange(h) + 0.5) / k  # 1024 units (the same scale in y)
    XX, YY = np.meshgrid(X, Y)

    rgb = np.zeros((h, w, 3))  # premultiplied colour
    alpha = np.zeros((h, w))

    # tails: folded silk hanging under each end, darker toward their bottoms, with a fold shadow on the inner edge
    left_tail = [(0, 190), (148, 190), (148, 256), (0, 256)]
    left_fold = [(148, 190), (176, 196), (176, 256), (148, 256)]
    tail_shade = 0.72 - 0.22 * np.clip((YY - 190) / 66, 0, 1)
    tail_rgb = SILK[None, None, :] * tail_shade[..., None]
    fold_rgb = SILK[None, None, :] * 0.55 * np.ones_like(tail_shade)[..., None]
    for poly, col in ((left_tail, tail_rgb), (left_fold, fold_rgb)):
        m = mask_of([poly], w, h)
        rgb, alpha = over(rgb, alpha, col, m)
    # the right tail is the left one mirrored in x
    mir = lambda p: [(1024 - x, y) for x, y in p]
    for poly, col in ((mir(left_tail), tail_rgb[:, ::-1]), (mir(left_fold), fold_rgb[:, ::-1])):
        m = mask_of([poly], w, h)
        rgb, alpha = over(rgb, alpha, col, m)

    # the face: folded silk, with soft vertical folds, a sheen and a shade that deepens toward the bottom
    face = [(102, 58), (920, 58), (920, 192), (102, 192)]
    v = np.clip((YY - 58) / (192 - 58), 0, 1)
    folds = 0.07 * np.sin(2 * np.pi * XX / 176.0 + 0.6) + 0.04 * np.sin(2 * np.pi * XX / 61.0 - 1.1)
    sheen = 0.07 * np.exp(-((XX - 360) / 70.0) ** 2) + 0.04 * np.exp(-((XX - 700) / 45.0) ** 2)
    shade = 1.0 + folds + sheen + 0.05 - 0.14 * v
    face_rgb = np.clip(SILK[None, None, :] * shade[..., None], 0, 255)
    m = mask_of([face], w, h)
    rgb, alpha = over(rgb, alpha, face_rgb, m)

    # bevelled gold trim: the upper rule (y 58 to 66) and the lower rule (y 186 to 196), each lit in the middle
    up_t = (YY - 58) / 8.0
    low_t = (YY - 186) / 10.0
    up_col = ramp(up_t, [(0, GOLD_DARK), (0.3, GOLD_LIGHT), (0.55, GOLD), (1, GOLD_DARK)])
    low_col = ramp(low_t, [(0, GOLD_DARK), (0.3, GOLD_LIGHT), (0.6, GOLD), (1, GOLD_DARK)])
    up_m = mask_of([[(102, 58), (920, 58), (920, 66), (102, 66)]], w, h)
    low_m = mask_of([[(102, 186), (920, 186), (920, 196), (102, 196)]], w, h)
    rgb, alpha = over(rgb, alpha, up_col, up_m)
    rgb, alpha = over(rgb, alpha, low_col, low_m)

    # a fine highlight line under the upper gold rule, and the gold rule across each tail
    hi = np.clip(1 - np.abs(YY - 68.5) / 0.8, 0, 1)[..., None] * np.array([240.0, 120.0, 130.0])
    hi_m = mask_of([[(102, 66.5), (920, 66.5), (920, 70), (102, 70)]], w, h) * (np.abs(YY - 68.5) < 1.6)
    rgb, alpha = over(rgb, alpha, np.broadcast_to(hi, rgb.shape), hi_m * 0.45)
    tail_gold = [[(0, 238), (176, 238), (176, 246), (0, 246)], mir([(0, 238), (176, 238), (176, 246), (0, 246)])]
    t_up = np.clip((YY - 238) / 8.0, 0, 1)
    tgold_col = ramp(t_up, [(0, GOLD_DARK), (0.35, GOLD_LIGHT), (0.6, GOLD), (1, GOLD_DARK)])
    for poly in tail_gold:
        rgb, alpha = over(rgb, alpha, tgold_col, mask_of([poly], w, h))

    colour = rgb / np.maximum(alpha, 1e-6)[..., None]
    out = np.dstack([np.clip(colour, 0, 255), alpha * 255.0]).round().astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def main():
    if '--check' in sys.argv:
        bad = []
        for name, w, h in COPIES + [(MASTER, BASE_W, BASE_H)]:
            p = os.path.join(OUT, name)
            if not os.path.exists(p) or Image.open(p).size != (w, h):
                bad.append(name)
        if bad:
            print('ribbon files missing or the wrong size: ' + ', '.join(bad))
            sys.exit(1)
        # a flat slab fails: the face must carry folds (its brightness varies across the middle row) and the lower gold rule
        # must be lit in its band (y 186 to 196 of 256)
        a = np.asarray(Image.open(os.path.join(OUT, 'ribbon-2240.webp')).convert('RGBA'), dtype=float)
        k = TRUE_W / BASE_W
        row = a[int(160 * k), int(130 * k):int(890 * k)]
        lum = row[:, :3].mean(axis=1)
        spread = float(lum.std())
        gold = a[int(186 * k):int(196 * k), int(300 * k):int(700 * k)]
        lit = float(((gold[..., 0] > 200) & (gold[..., 1] > 150) & (gold[..., 3] > 200)).mean())
        if spread < 4.0 or lit < 0.5:
            print(f'ribbon face flat (brightness spread {spread:.1f}) or lower gold rule not lit ({lit:.2f})')
            sys.exit(1)
        print(f'ok: the five ribbon files are present at their sizes; face spread {spread:.1f}, lower rule lit {lit:.2f}')
        return
    true = draw(TRUE_W, TRUE_H)
    for name, w, h in COPIES:
        im = true if (w, h) == (TRUE_W, TRUE_H) else true.resize((w, h), Image.LANCZOS)
        im.save(os.path.join(OUT, name), 'WEBP', quality=92, method=6)
    true.resize((BASE_W, BASE_H), Image.LANCZOS).save(os.path.join(OUT, MASTER))
    print('wrote the ribbon copies and the master into ' + OUT)


if __name__ == '__main__':
    main()
