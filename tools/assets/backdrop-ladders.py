#!/usr/bin/env python3
"""Density ladders for the stage backdrops (art lane, queue 573 items 132 and 133): one `image-set` list per CSS rule, one copy per density, each copy at the lowest quality that reads.

Each backdrop was a `1x, 2x` pair, so every density above 1x took the big 2x file for a box that was often a third of it (a 390 by 844 phone at 3x drew the dice backdrop at 1074 px from a
2560 px, 75.7 KB file). A rule's list is now (descriptor, copy) rungs: the browser takes the first descriptor at or above the page's density. A rung's copy is read at the widest box its
density can draw (the rule's widest drawn width in CSS px, times the rung's descriptor, capped at the master's width): PSNR against the master, both Lanczos-resized to that box and compared as RGB,
the method of the art lane's other generators. A copy is saved at the lowest quality from QMIN up (steps of 5) that reads FLOOR dB or better there. QMIN is 75 on purpose: PSNR does not see banding
in smooth gradients, and an earlier plan without a floor read 42.0 dB at quality 50.

A family (FAMILIES): its master PNG, the file name pattern `assets/bg-<family>-<width>.webp`, and its rules. A rule is the start of its line in css/scene.css, its widest drawn width in CSS px (a `cover`
background draws as wide as max(box width, box height times the picture's aspect), measured over every route that uses it and window widths 320 to 1920: `$SC/cover-boxes.cjs` of the session notes) and either
explicit rungs or None, which builds them: for each density step the smallest copy in AVAIL that is MARGIN times the widest drawn width at that density or more (a copy never goes above the master).

Usage (from the repo root; needs Pillow with WebP support and numpy):
    python3 tools/assets/backdrop-ladders.py dice            # prints the plan: each copy's quality, bytes and reading, and each rule's list
    python3 tools/assets/backdrop-ladders.py table --write   # writes assets/bg-table-<width>.webp and rewrites the rules' lists in css/scene.css
    python3 tools/assets/backdrop-ladders.py --check         # every family: exits 1 when a file on disk reads under FLOOR at its widest box, or css/scene.css differs from the lists
"""
import io
import math
import os
import re
import sys

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
CSS = os.path.join(ROOT, 'css', 'scene.css')
FLOOR = 42.0   # the lane's bar is 41.5; a half dB over it for a real browser's own resize
QMIN = 75
MARGIN = 1.12
STEPS = [1, 1.25, 1.5, 2, 2.5, 3, 4]
AVAIL = [320, 480, 640, 800, 960, 1200, 1280, 1600, 1920, 2400, 2560]

# the dice screens and tiles: widest box 561 (the lobby tile at a 599 px window; `.game .ck-screen` is 288 to 520); the coin tray is 564 to 1004 wide and 76 high
DICE_SCREEN = (561, [(1, 640), (1.25, 800), (1.5, 960), (2, 1280), (2.5, 1600), (3, 1920), (4, 2560)])
DICE_TRAY = (1004, [(1, 1280), (1.5, 1600), (2, 2560)])
FAMILIES = {
    'dice': {
        'master': 'assets/dice/bg-dice-2560.png', 'aspect': 0.625,
        'rules': {'.art.art-dice {': DICE_SCREEN, '.game .ck-screen {': DICE_SCREEN, '.game.longestrun .lr-coins {': DICE_TRAY},
    },
    # the table: `.felt` is 326 to 891 wide (baccarat at 599 px), `.rt-grid` (roulette, a tall box) 559 to 1086 and shares the `.felt` rule, `.hl-slot` 138 to 264, the lobby's card tile 263 to 561
    'table': {
        'master': 'assets/table/bg-table-2400.png', 'aspect': 2 / 3,
        'rules': {
            '.felt, .rt-grid {': (1086, None),
            '.art.art-rl {': (561, None),
            '.game.suithunt .hl-slot,': (264, None),
            '.game .hl-slot:not(.felt .hl-slot) {': (264, None),
        },
    },
    # the Pride stage (queue 140 b; band-free rungs in queue 142 a): its 1x copy needs sharp-YUV colour (cwebp -sharp_yuv at quality 100 reads 42.1 dB at 1247 px, 98 KB; Pillow's lossy encoder reads 40.7 at best). Its 1x draw at exactly the widest width (1247) has an overdraw of 1.29 at the narrowest window (968)
    'sin-pride': {
        'master': 'assets/sin-backdrops/bg-sin-pride-2400.png', 'aspect': 2 / 3, 'sharp': True,
        'rules': {'html .stage.sin-pride {': (1247, [(1, 1247), (1.16, 1440), (1.35, 1680), (1.57, 1950), (1.82, 2260), (2, 2400)])},
    },
    # the Gem Pairs lobby tile (queue 144 a): `.art.art-memory` is drawn 282 px (900x1080, the narrowest box 263 by 188) to 442 px (480x667) at every density, a 1.57 spread. Each copy is 420 px times the previous descriptor, so a density's narrowest draw is at most 1.5 times its copy, and the widest draw upscales by at most 1.15. The browser's request log had 1200 at 1x and 2400 at 1.25x and 2x (2.7 to 6.8 times the box)
    'pairs-tile': {
        'master': 'assets/pairs/bg-pairs-2400.png', 'aspect': 2 / 3,
        'rules': {'.art.art-memory {': (442, [(1.1, 420), (1.2, 462), (1.3, 504), (1.4, 546), (1.5, 588), (1.6, 630), (1.7, 672), (1.8, 714), (1.9, 756), (2, 798), (2.25, 840), (2.5, 945), (2.75, 1050), (3, 1155), (3.5, 1260), (4, 1470)])},
    },
    # the Gem Pairs game stage (queue 143): a cover background drawn at 540 px at every window (height-driven, the box is 360 px tall), so the automatic rungs keep every density within 1.4 times the box (margin 1.12 times the step). The lobby tile (`.art.art-memory`, drawn 282 to 442 px) is not in this family: its spread is 1.57, so no single copy keeps both ends under 1.5 (queue 144)
    'pairs-stage': {
        'master': 'assets/pairs/bg-pairs-2400.png', 'aspect': 2 / 3,
        'rules': {'.mg:has(.gp-grid) .mg-stage {': (540, None)},
    },
    # the Sins stages (queue 137, band-free rungs in queue 141): a cover background, widest draw 1247 px (900x667), narrowest 968 (1024x667). Rung steps of about 1.16 keep every density's copy at most 1.5 times the narrowest draw (1.16 steps: 1447 / 968 is under 1.5)
    'sin-gluttony': {
        'master': 'assets/sin-backdrops/bg-sin-gluttony-2400.png', 'aspect': 2 / 3,
        'rules': {'html .stage.sin-gluttony {': (1247, [(1, 1247), (1.16, 1440), (1.35, 1680), (1.57, 1950), (1.82, 2260), (2, 2400)])},
    },
    'sin-greed': {
        'master': 'assets/sin-backdrops/bg-sin-greed-2400.png', 'aspect': 2 / 3,
        'rules': {'html .stage.sin-greed {': (1247, [(1, 1247), (1.16, 1440), (1.35, 1680), (1.57, 1950), (1.82, 2260), (2, 2400)])},
    },
    'sin-wrath': {
        'master': 'assets/sin-backdrops/bg-sin-wrath-2400.png', 'aspect': 2 / 3,
        'rules': {'html .stage.sin-wrath {': (1247, [(1, 1247), (1.16, 1440), (1.35, 1680), (1.57, 1950), (1.82, 2260), (2, 2400)])},
    },
    'sin-envy': {
        'master': 'assets/sin-backdrops/bg-sin-envy-2400.png', 'aspect': 2 / 3,
        'rules': {'html .stage.sin-envy {': (1247, [(1, 1247), (1.16, 1440), (1.35, 1680), (1.57, 1950), (1.82, 2260), (2, 2400)])},
    },
    'sin-sloth': {
        'master': 'assets/sin-backdrops/bg-sin-sloth-2400.png', 'aspect': 2 / 3,
        'rules': {'html .stage.sin-sloth {': (1247, [(1, 1247), (1.16, 1440), (1.35, 1680), (1.57, 1950), (1.82, 2260), (2, 2400)])},
    },
    'sin-lust': {
        'master': 'assets/sin-backdrops/bg-sin-lust-2400.png', 'aspect': 2 / 3,
        'rules': {'html .stage.sin-lust {': (1247, [(1, 1247), (1.16, 1440), (1.35, 1680), (1.57, 1950), (1.82, 2260), (2, 2400)])},
    },
}


def set_re(fam):
    return re.compile(r"image-set\(url\('\.\./assets/bg-%s-\d+\.webp'\) [\d.]+x(?:, url\('\.\./assets/bg-%s-\d+\.webp'\) [\d.]+x)*\)" % (fam, fam))


def path_of(fam, w):
    return os.path.join(ROOT, 'assets', f'bg-{fam}-{w}.webp')


def set_of(fam, rungs):
    return 'image-set(' + ', '.join(f"url('../assets/bg-{fam}-{w}.webp') {d:g}x" for d, w in rungs) + ')'


def master_width(fam):
    return Image.open(os.path.join(ROOT, FAMILIES[fam]['master'])).size[0]


def rungs_of(fam, spec):
    box, rungs = spec
    if rungs is not None:
        return rungs
    top = master_width(fam)
    out = []
    for d in STEPS:
        need = box * d * MARGIN
        w = next((x for x in AVAIL if x >= need and x <= top), top)
        if out and out[-1][1] == w:
            out[-1] = (d, w)   # the higher descriptor absorbs the lower: one copy serves both
        else:
            out.append((d, w))
    return out


def hardest(fam):
    """copy width -> the widest box (device px) any rung of any rule of the family draws it at, never above the master's width"""
    top = master_width(fam)
    out = {}
    for spec in FAMILIES[fam]['rules'].values():
        for d, w in rungs_of(fam, spec):
            out[w] = max(out.get(w, 0), min(int(round(spec[0] * d)), top))
    return out


_masters, _refs = {}, {}


def master(fam):
    if fam not in _masters:
        _masters[fam] = Image.open(os.path.join(ROOT, FAMILIES[fam]['master'])).convert('RGB')
    return _masters[fam]


def box_of(fam, im, b):
    return np.asarray(im.resize((b, int(round(b * FAMILIES[fam]['aspect']))), Image.LANCZOS)).astype(np.float32)


def reading(fam, im, b):
    if (fam, b) not in _refs:
        _refs[(fam, b)] = box_of(fam, master(fam), b)
    m = float(np.mean((box_of(fam, im, b) - _refs[(fam, b)]) ** 2))
    return 99.0 if m == 0 else 10 * math.log10(255 * 255 / m)


def cut(fam, w):
    m = master(fam)
    return m if w == m.size[0] else m.resize((w, int(round(w * FAMILIES[fam]['aspect']))), Image.LANCZOS)


def encode(im, q, sharp=False):
    # sharp: libwebp's sharp-YUV colour conversion through `cwebp` (apt package `webp`); Pillow has no such option. Needed where 4:2:0 colour costs the floor (queue 140 b).
    if sharp:
        import subprocess
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            src, dst = os.path.join(d, 'in.png'), os.path.join(d, 'out.webp')
            im.save(src, 'PNG')
            subprocess.run(['cwebp', '-quiet', '-q', str(q), '-sharp_yuv', '-m', '6', src, '-o', dst], check=True)
            with open(dst, 'rb') as f:
                return f.read()
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=q, method=6)
    return buf.getvalue()


def plan(fam):
    out = {}
    for w, b in sorted(hardest(fam).items()):
        base = cut(fam, w)
        for q in range(QMIN, 101, 5):
            data = encode(base, q, FAMILIES[fam].get('sharp', False))
            r = reading(fam, Image.open(io.BytesIO(data)).convert('RGB'), b)
            if r >= FLOOR or q == 100:
                out[w] = (q, data, b, r)
                break
    return out


# any backdrop image-set list, whichever family wrote it: a rule's first write replaces the list it already has (queue 143: the Gem Pairs stage still named bg-pairs-1200 and the check passed without rewriting it)
ANY_SET = re.compile(r"image-set\(url\('\.\./assets/bg-[\w-]+\.webp'\) [\d.]+x(?:, url\('\.\./assets/bg-[\w-]+\.webp'\) [\d.]+x)*\)")


def wanted_css(fam, lines):
    want = list(lines)
    sre = set_re(fam)
    for i, l in enumerate(lines):
        for start, spec in FAMILIES[fam]['rules'].items():
            if not l.startswith(start):
                continue
            new = set_of(fam, rungs_of(fam, spec))
            if sre.search(l):
                want[i] = sre.sub(new, want[i], count=1)
                continue
            m = ANY_SET.search(l)
            if not m:
                raise SystemExit(f'{start} has no backdrop image-set to replace')
            want[i] = l[:m.start()] + new + l[m.end():]
    return want


def run(fam, write, check):
    css = open(CSS).read()
    lines = css.split('\n')
    want = wanted_css(fam, lines)
    for start, spec in FAMILIES[fam]['rules'].items():
        print(f'{start} {set_of(fam, rungs_of(fam, spec))}', file=sys.stderr)
    if check:
        bad, low = 0, 99.0
        for w, b in sorted(hardest(fam).items()):
            if not os.path.exists(path_of(fam, w)):
                print(f'missing {path_of(fam, w)}', file=sys.stderr)
                bad += 1
                continue
            r = reading(fam, Image.open(path_of(fam, w)).convert('RGB'), b)
            low = min(low, r)
            if r < FLOOR:
                print(f'bg-{fam}-{w}.webp reads {r:.1f} dB at {b} px, under {FLOOR:g}', file=sys.stderr)
                bad += 1
        if want != lines:
            print(f'css/scene.css differs from the {fam} lists', file=sys.stderr)
            bad += 1
        print(f'RESULT {fam}: {len(hardest(fam))} copies, lowest {low:.1f} dB at the widest box of their rung, css {"matches" if want == lines else "DIFFERS"}')
        return bad
    p = plan(fam)
    total = 0
    for w, (q, data, b, r) in p.items():
        old = os.path.getsize(path_of(fam, w)) if os.path.exists(path_of(fam, w)) else 0
        total += len(data)
        print(f'bg-{fam}-{w}.webp: q{q}, {len(data)} bytes (on disk {old}), {r:.1f} dB at {b} px', file=sys.stderr)
    if write:
        for w, (q, data, b, r) in p.items():
            open(path_of(fam, w), 'wb').write(data)
        open(CSS, 'w').write('\n'.join(want))
        print(f'{fam}: wrote {len(p)} copies ({total} bytes) and the css/scene.css lists')
    return 0


def main():
    names = [a for a in sys.argv[1:] if not a.startswith('--')]
    check = '--check' in sys.argv
    fams = names or (list(FAMILIES) if check else [])
    if not fams:
        print(__doc__)
        return 2
    bad = 0
    for fam in fams:
        bad += run(fam, '--write' in sys.argv, check)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
