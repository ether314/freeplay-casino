#!/usr/bin/env python3
"""The Blackjack table's pictures, from nothing: assets/blackjack/table-<wide|tall>-<base|boost>.webp, and the wide seat's
smaller copy for 1x screens, table-wide-<base|boost>-1280.webp.

    python3 tools/assets/blackjack-plates.py <work dir> [--samples 320] [--noise 0.012] [--scale 100] [--threads 2] [--from-renders]

1. tools/assets/blackjack-felt.py prints the cloth's lettering for each table (Pillow).
2. tools/assets/blackjack-table.py renders the table from the wide seat and from the phone's (Blender, Cycles).
3. The Boost table differs only in its lettering, so only that part of the picture is rendered again and laid over the base picture.
4. The pictures are saved as WebP. The wide seat's picture is also saved at 1280 by 800: the stage is at most 960 CSS px wide, so a screen
   that shows it in 1280 device pixels or fewer (1x and 1.25x screens) loads that copy (js/bj3d.js picks), about half the bytes.

--from-renders skips steps 1 and 2 and reads the renders already in the work directory (table-<view>-<variant>.png), to save the WebP files again.

About 20 minutes on four cores; two threads by default (run it under `flock /tmp/hive-blender.lock`), about twice that. js/bj3d.js draws the cards and chips over these pictures with the same camera.
"""
import os
import subprocess
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
argv = sys.argv[1:]
WORK = os.path.abspath(argv[0])
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
SAMPLES, NOISE, SCALE = opt('--samples', '320'), opt('--noise', '0.012'), opt('--scale', '100')
THREADS = opt('--threads', '2')
# the part of each picture that holds the lettering (shares of the picture, from its top left)
LETTERING = {'wide': (0.22, 0.28, 0.78, 0.50), 'tall': (0.04, 0.31, 0.96, 0.55)}
FROM_RENDERS = '--from-renders' in argv
SMALL = {'wide': 1280}  # the smaller copy's width, per seat; the phone's seat has none (a phone shows it at 2x or 3x)
os.makedirs(WORK, exist_ok=True)
os.makedirs(os.path.join(ROOT, 'assets', 'blackjack'), exist_ok=True)


def run(*cmd):
    print('+', ' '.join(cmd), flush=True)
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL)


def render(view, variant, border=None):
    if FROM_RENDERS:
        return Image.open(os.path.join(WORK, f'table-{view}-{variant}.png')).convert('RGB')
    cmd = ['blender', '-b', '-t', THREADS, '--python', os.path.join(HERE, 'blackjack-table.py'), '--', WORK, '--view', view, '--variant', variant,
           '--samples', SAMPLES, '--noise', NOISE, '--scale', SCALE]
    if border:
        cmd += ['--border', ','.join(str(v) for v in border)]
    run(*cmd)
    return Image.open(os.path.join(WORK, f'table-{view}-{variant}.png')).convert('RGB')


if not FROM_RENDERS:
    run(sys.executable, os.path.join(HERE, 'blackjack-felt.py'), WORK)
    run(sys.executable, os.path.join(HERE, 'blackjack-felt.py'), WORK, '--variant', 'boost', '--pays', '2.2 TO 1')
for view in ('wide', 'tall'):
    base = render(view, 'base')
    part = render(view, 'boost', LETTERING[view])
    w, h = base.size
    x0, y0, x1, y1 = LETTERING[view]
    box = (round(x0 * w) + 2, round(y0 * h) + 2, round(x1 * w) - 2, round(y1 * h) - 2)
    boost = base.copy()
    boost.paste(part.crop(box), box[:2])
    for variant, im in (('base', base), ('boost', boost)):
        out = os.path.join(ROOT, 'assets', 'blackjack', f'table-{view}-{variant}.webp')
        im.save(out, quality=88, method=6)
        print('wrote', os.path.relpath(out, ROOT), im.size, os.path.getsize(out) // 1024, 'KB', flush=True)
        if view in SMALL:
            sw = SMALL[view]
            small = im.resize((sw, round(sw * h / w)), Image.LANCZOS)
            out = os.path.join(ROOT, 'assets', 'blackjack', f'table-{view}-{variant}-{sw}.webp')
            small.save(out, quality=88, method=6)
            print('wrote', os.path.relpath(out, ROOT), small.size, os.path.getsize(out) // 1024, 'KB', flush=True)
print('DONE')
