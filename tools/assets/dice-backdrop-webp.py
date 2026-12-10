#!/usr/bin/env python3
"""WebP copies of the dice backdrop, from the Blender render of tools/assets/dice-backdrop.py (art lane, manager decision 2026-12-09; the ladder is queue 573 item 132).

The master is assets/dice/bg-dice-2560.png (2560 by 1600). Three rules in css/scene.css draw it, each a `cover` background that is as wide as its box:
  `.art.art-dice` (the lobby's dice tiles, 263 to 561 CSS px wide) and `.game .ck-screen` (every dice game's screen, 288 to 520 CSS px)  -> the "screen" ladder, widest box 561 px;
  `.game.longestrun .lr-coins` (the coin tray, 564 to 1004 CSS px wide, 76 high)                                                      -> the "tray" ladder, widest box 1004 px.
Until item 132 each was `image-set(1280 1x, 2560 2x)`, so every density above 1x took the 75.7 KB 2560 copy for a box of 576 to 1194 device px (a 390 by 844 phone at 3x: 1074 px,
2.38 times; a 1366 by 768 laptop at 1.5x: 780 px, 3.28 times; the 2560 reads 46 to 50 dB against the master, 5 to 9 dB more than the 41.5 bar). The ladders below give every
density its own copy: a rung is (image-set descriptor, copy width), the browser takes the first descriptor at or above the page's density, and a copy is read at the widest box
its rung can draw (rule width times the descriptor: the density is at its highest there, and the box is the widest). Each copy is saved at the lowest quality (steps of 5, from QMIN) that
reads FLOOR dB or better there, and never below quality QMIN (PSNR against the master, both Lanczos-resized to the box, the method of the art lane's other generators).

Usage (from the repo root; needs Pillow with WebP support and numpy):
    python3 tools/assets/dice-backdrop-webp.py            # prints the plan: each copy's quality, bytes and reading, and the three image-set lists
    python3 tools/assets/dice-backdrop-webp.py --write    # writes assets/bg-dice-<width>.webp and rewrites the three image-set lists in css/scene.css
    python3 tools/assets/dice-backdrop-webp.py --check    # exits 1 when a file on disk reads under FLOOR at its widest box, or css/scene.css differs from the lists
"""
import io
import math
import os
import re
import sys

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
MASTER = os.path.join(ROOT, 'assets', 'dice', 'bg-dice-2560.png')
CSS = os.path.join(ROOT, 'css', 'scene.css')
FLOOR = 42.0   # the lane's bar is 41.5; a half dB over it for a real browser's own resize
QMIN = 75      # PSNR does not see banding in the velvet's smooth gradients, so no copy is saved below quality 75 (the 2560 reads 42.7 dB at quality 50 and bands)
ASPECT = 0.625   # 1600 / 2560
# rule line start -> (widest box in CSS px, [(image-set descriptor, copy width)])
SCREEN = (561, [(1, 640), (1.25, 800), (1.5, 960), (2, 1280), (2.5, 1600), (3, 1920), (4, 2560)])
TRAY = (1004, [(1, 1280), (1.5, 1600), (2, 2560)])
RULES = {'.art.art-dice {': SCREEN, '.game .ck-screen {': SCREEN, '.game.longestrun .lr-coins {': TRAY}
SET_RE = re.compile(r"image-set\(url\('\.\./assets/bg-dice-\d+\.webp'\) [\d.]+x(?:, url\('\.\./assets/bg-dice-\d+\.webp'\) [\d.]+x)*\)")


def path_of(w):
    return os.path.join(ROOT, 'assets', f'bg-dice-{w}.webp')


def set_of(rungs):
    return 'image-set(' + ', '.join(f"url('../assets/bg-dice-{w}.webp') {d:g}x" for d, w in rungs) + ')'


def hardest():
    """copy width -> the widest box (device px) any rung of any rule draws it at"""
    out = {}
    for box, rungs in {id(v): v for v in RULES.values()}.values():
        for d, w in rungs:
            out[w] = max(out.get(w, 0), int(round(box * d)))
    return out


_master = None
_refs = {}


def master():
    global _master
    if _master is None:
        _master = Image.open(MASTER).convert('RGB')
    return _master


def box_of(im, b):
    return np.asarray(im.resize((b, int(round(b * ASPECT))), Image.LANCZOS)).astype(np.float32)


def ref(b):
    if b not in _refs:
        _refs[b] = box_of(master(), b)
    return _refs[b]


def reading(im, b):
    m = float(np.mean((box_of(im, b) - ref(b)) ** 2))
    return 99.0 if m == 0 else 10 * math.log10(255 * 255 / m)


def cut(w):
    return master() if w == 2560 else master().resize((w, int(round(w * ASPECT))), Image.LANCZOS)


def encode(im, q):
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=q, method=6)
    return buf.getvalue()


def plan():
    out = {}
    for w, b in sorted(hardest().items()):
        base = cut(w)
        for q in range(QMIN, 101, 5):
            data = encode(base, q)
            r = reading(Image.open(io.BytesIO(data)).convert('RGB'), b)
            if r >= FLOOR or q == 100:
                out[w] = (q, data, b, r)
                break
    return out


def main():
    p = plan()
    for w, (q, data, b, r) in p.items():
        old = os.path.getsize(path_of(w)) if os.path.exists(path_of(w)) else 0
        print(f'bg-dice-{w}.webp: q{q}, {len(data)} bytes (on disk {old}), {r:.1f} dB at {b} px', file=sys.stderr)
    css = open(CSS).read()
    lines = css.split('\n')
    want = list(lines)
    for i, l in enumerate(lines):
        for start, (_box, rungs) in RULES.items():
            if l.startswith(start) and SET_RE.search(l):
                want[i] = SET_RE.sub(set_of(rungs), l, count=1)
    for start, (_box, rungs) in RULES.items():
        print(f'{start} {set_of(rungs)}', file=sys.stderr)
    if '--write' in sys.argv:
        for w, (q, data, b, r) in p.items():
            open(path_of(w), 'wb').write(data)
        open(CSS, 'w').write('\n'.join(want))
        print(f'wrote {len(p)} copies and the css/scene.css lists')
        return 0
    if '--check' in sys.argv:
        bad = 0
        low = 99.0
        for w, b in sorted(hardest().items()):
            if not os.path.exists(path_of(w)):
                print(f'missing {path_of(w)}', file=sys.stderr)
                bad += 1
                continue
            r = reading(Image.open(path_of(w)).convert('RGB'), b)
            low = min(low, r)
            if r < FLOOR:
                print(f'bg-dice-{w}.webp reads {r:.1f} dB at {b} px, under {FLOOR}', file=sys.stderr)
                bad += 1
        if want != lines:
            print('css/scene.css differs from the generated image-set lists', file=sys.stderr)
            bad += 1
        print(f'RESULT: {len(hardest())} dice backdrop copies, lowest {low:.1f} dB at the widest box of their rung, {"css matches" if want == lines else "css DIFFERS"}')
        return 1 if bad else 0
    return 0


if __name__ == '__main__':
    sys.exit(main())
