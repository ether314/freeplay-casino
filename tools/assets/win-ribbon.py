#!/usr/bin/env python3
"""The big-win ribbon, re-rendered as folded red silk with bevelled gold trim and swallowtail tails (casino, 2026-12-24).

The banner's ribbon (`.bw-inner::before`, css/app.css) used to be three flat red rectangles with gold lines, and its lower gold rule ran
through the MEGA WIN amount. This draws the picture from vector shapes in code (numpy and Pillow; no Blender, no samples):

  - a red silk face with soft vertical folds, a top-to-bottom sheen and one specular streak;
  - a gold trim along the top and along the bottom edge, bevelled (a bright band between two dark ones);
  - two darker swallowtail tails under the face's lower corners, with a gold edge.

Geometry, as fractions of the picture (the picture is 4 by 1 in its own box, so the same fractions hold at every copy):
  face x 0.10 to 0.90, top trim y 0.020 to 0.055, lower trim y 0.965 to 0.995. The banner's inner box is 112 percent wide and 118
  percent tall of the picture's box with its middle at the same place, so the title (from the inner box's top) sits under the top trim
  and the amount (to the inner box's bottom, at 0.924 of the picture) sits above the lower trim at every width. Nothing is drawn inside
  the title's or the amount's rows except the silk.

The master is drawn at 2240 by 560 and reduced from there: ribbon-2240.webp (the truth for the bands), ribbon-1280.webp, ribbon.webp and
ribbon.png (1024 by 256, the master of the 640 copy). Then run tools/assets/ribbon-640.py (it reads ribbon.png) and
tools/assets/bigwin-ribbon-bands.py --write, which regenerates the density bands against the new 2240 copy.

Usage (from the repo root; needs numpy and Pillow with WebP support):
    python3 tools/assets/win-ribbon.py            # writes the four copies into assets/machine/
    python3 tools/assets/win-ribbon.py --check    # geometry model: reads the ribbon's CSS box from css/app.css and exits 1 when the
                                                  # lower trim would cross the amount or the top trim would reach the title (no pixels, no file)
The --check mode is a geometry model, not a pixel test: it reads the picture's height and centring from the `.bw-inner::before` rule in
css/app.css, and assumes the amount's bottom is the inner box's bottom (the amount is its last child, with no bottom padding). The pixels
are measured on a real render by tools/playtest/bigwin-rule.cjs, which is the proof of clearance.
"""
import os
import re
import sys

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'machine')
W, H = 2240, 560

FACE = (0.10, 0.90)
TOP_TRIM = (0.020, 0.055)
LOW_TRIM = (0.965, 0.995)
TAILS_TOP = 0.50
RED = np.array([161, 51, 70], float)
GOLD_STOPS = [  # (t, colour) along a bevelled trim: dark edge, bright crown, dark edge
    (0.00, (112, 66, 14)), (0.22, (226, 180, 84)), (0.36, (255, 236, 160)), (0.55, (214, 160, 60)), (0.85, (140, 88, 22)), (1.00, (96, 56, 10)),
]


def gold(t):
    out = np.zeros(t.shape + (3,))
    for (t0, c0), (t1, c1) in zip(GOLD_STOPS, GOLD_STOPS[1:]):
        m = (t >= t0) & (t <= t1)
        k = ((t - t0) / (t1 - t0))[m][:, None]
        out[m] = (1 - k) * np.array(c0, float) + k * np.array(c1, float)
    return out


def render():
    xs = (np.arange(W) + 0.5) / W  # fraction across
    ys = (np.arange(H) + 0.5) / H  # fraction down
    X, Y = np.meshgrid(xs, ys)
    rgb = np.zeros((H, W, 3))
    alpha = np.zeros((H, W))

    # tails: two swallowtails hanging from the face's lower corners, mirrored; the bottom edge dips to 0.90 at each tail's middle
    for mirror in (False, True):
        x = (1 - X) if mirror else X
        dip = 1 - np.abs(x - 0.055) / 0.055  # 0 at the tail's outer edges, 1 at its middle
        bottom = LOW_TRIM[1] - 0.095 * np.clip(dip, 0, 1)
        tail = (x >= 0.0) & (x <= 0.11) & (Y >= TAILS_TOP) & (Y <= bottom)
        shade = 0.66 + 0.12 * np.clip((Y - TAILS_TOP) / (LOW_TRIM[1] - TAILS_TOP), 0, 1)
        rgb[tail] = RED * shade[tail][:, None]
        alpha[tail] = 1.0
        edge = tail & (Y >= 0.860) & (Y <= 0.895)  # a gold edge across each tail, above its notch
        rgb[edge] = gold((Y[edge] - 0.860) / 0.035)

    # the face: red silk with folds, a sheen and darker sides
    face = (X >= FACE[0]) & (X <= FACE[1]) & (Y >= TOP_TRIM[0]) & (Y <= LOW_TRIM[1])
    u = np.clip((X - FACE[0]) / (FACE[1] - FACE[0]), 0, 1)
    folds = 1 + 0.075 * np.sin(2 * np.pi * (3.2 * u) + 0.6 * np.sin(2 * np.pi * 1.3 * u))
    vert = 1.07 - 0.16 * np.clip((Y - TOP_TRIM[0]) / (LOW_TRIM[1] - TOP_TRIM[0]), 0, 1)
    sheen = 0.16 * np.exp(-((u - 0.34) / 0.028) ** 2) + 0.07 * np.exp(-((u - 0.71) / 0.012) ** 2)
    side = np.clip(np.minimum(u, 1 - u) / 0.03, 0.55, 1.0)
    body = RED[None, None, :] * (folds * vert * side)[..., None] + 255 * sheen[..., None]
    rgb[face] = body[face]
    alpha[face] = 1.0

    # gold trims across the face, bevelled
    for (y0, y1) in (TOP_TRIM, LOW_TRIM):
        band = face & (Y >= y0) & (Y <= y1)
        t = (Y[band] - y0) / (y1 - y0)
        g = gold(t)
        shine = 1 + 0.06 * np.sin(2 * np.pi * 2.4 * u[band])
        rgb[band] = np.clip(g * shine[:, None], 0, 255)

    img = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
    return Image.fromarray(img, 'RGBA')


def copies(master):
    out = {
        'ribbon-2240.webp': master,
        'ribbon-1280.webp': master.resize((1280, 320), Image.LANCZOS),
        'ribbon.webp': master.resize((1024, 256), Image.LANCZOS),
        'ribbon.png': master.resize((1024, 256), Image.LANCZOS),
    }
    return out


def css_ribbon_box():
    """Reads the picture's height (a fraction of the inner box) and its vertical centring from css/app.css."""
    with open(os.path.join(ROOT, 'css', 'app.css'), encoding='utf-8') as fh:
        css = fh.read()
    m = re.search(r'\.bw-inner::before\s*\{([^}]*)\}', css)
    if not m:
        raise SystemExit('check: no .bw-inner::before rule in css/app.css')
    rule = m.group(1)
    h = re.search(r'(?<![\w-])height:\s*([\d.]+)%', rule)
    top = re.search(r'(?<![\w-])top:\s*([\d.]+)%', rule)
    if not h or not top or 'translateY(-50%)' not in rule:
        raise SystemExit('check: .bw-inner::before no longer has height, top: 50% and translateY(-50%); update win-ribbon.py')
    if float(top.group(1)) != 50.0:
        raise SystemExit('check: .bw-inner::before top is not 50%; update win-ribbon.py')
    return float(h.group(1)) / 100.0


def check():
    """Returns (lower_margin, top_margin) in inner-box heights: the lower trim's top sits this far below the inner box's bottom, and the
    top trim's bottom sits this far above the inner box's top (the title's box). Both must be above 0."""
    h = css_ribbon_box()
    # centred picture: it starts (h - 1) / 2 inner heights above the inner box's top and is h tall
    lead = (h - 1.0) / 2.0
    lower = (LOW_TRIM[0] * h - lead) - 1.0
    top = -(TOP_TRIM[1] * h - lead)
    return lower, top


def main():
    if '--check' in sys.argv:
        lower, top = check()
        print(f'lower trim clears the amount by {lower * 100:.1f} percent of the inner box height')
        print(f'top trim clears the title by {top * 100:.1f} percent of the inner box height')
        sys.exit(0 if lower > 0 and top > 0 else 1)
    master = render()
    for name, im in copies(master).items():
        path = os.path.join(OUT, name)
        if name.endswith('.png'):
            im.save(path, 'PNG', optimize=True)
        else:
            im.save(path, 'WEBP', quality=95, method=6)
        print('wrote', os.path.relpath(path, ROOT))


if __name__ == '__main__':
    main()
