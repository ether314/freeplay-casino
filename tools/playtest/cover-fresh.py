#!/usr/bin/env python3
# Are the lobby's pictures of the games still what the games look like? (art lane, 2026-12-22)
#
#   python3 tools/playtest/cover-fresh.py [--keep DIR] [--plant ID] [--compare-only]
#
# The table, card and puzzle games' lobby cards are photographs of the game, or hands drawn with the game's own card art. When that art changes, the
# card does not change by itself: the roulette card kept the old wheel after the wheel was rebuilt, and the puzzle cards kept flat tiles after
# the boards got glossy ones. This takes every such picture again into a
# temporary folder (table-covers, puzzle-covers, card-hands, blackjack-cover) and compares it with the committed one. A picture is STALE when it
# reads under 35.5 dB against the fresh one, or when more than 0.3% of its pixels differ by over 40 levels in a channel. Exit 1 on any.
# The boards in MOVING are photographed mid-animation, so two photos of the same art differ (up to 22 dB and 6%, measured 2026-12-22): they are
# listed as "moved" for a look by eye (High Striker's needle and Blackjack's last dealt card among them), and fail only past 12% of pixels (a redesign: the old roulette wheel read 25%). A small change to a
# moving board's art can therefore slip through.
# --plant ID paints a patch over ID's fresh picture first, to see that the comparison notices; --keep DIR leaves the fresh pictures there, and
# --compare-only compares what is already in it without taking the pictures again. About eight minutes. Needs Playwright, Pillow, numpy and cwebp.
import ast
import glob
import math
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
A = os.path.join(ROOT, 'tools', 'assets')
FLOOR_DB, MOST_CHANGED, MOVING_MOST = 35.5, 0.003, 0.12
MOVING = {'pride', 'greed', 'wrath', 'envy', 'sloth', 'gluttony', 'lust', 'strike', 'blackjack', 'switchgrid', 'marbles'}


def rendered():
    """The ids whose lobby picture is a Blender render (tools/assets/flagship-covers.py): puzzle-covers still photographs a few of them."""
    src = open(os.path.join(A, 'flagship-covers.py'), encoding='utf-8').read()
    cards = next(n for n in ast.parse(src).body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'CARD_COVERS')
    return set(ast.literal_eval(cards.value)) | {'roulette', 'plinko', 'crash', 'baccarat', 'dragontiger', 'threecard'}


def opt(name):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else None


def run(*cmd):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=600)
    if r.returncode:
        sys.exit(f'FAILED {" ".join(cmd)}\n{r.stdout[-800:]}\n{r.stderr[-1500:]}')


def main():
    work = opt('--keep') or tempfile.mkdtemp(prefix='cover-fresh-')
    out = os.path.join(work, 'covers')
    os.makedirs(out, exist_ok=True)
    if '--compare-only' not in sys.argv:
        py = [sys.executable, '-I']
        # the puzzle photos first: the steps after it make a few of the same ids another way, and must have the last word on them
        run('node', os.path.join(A, 'puzzle-covers.cjs'), os.path.join(work, 'puzzle'))
        run(*py, os.path.join(A, 'puzzle-covers.py'), '--src', os.path.join(work, 'puzzle'), '--out', out)
        for p in glob.glob(os.path.join(out, 'cover-*.webp')):  # it also composes ids whose lobby card is a dice picture elsewhere
            if not os.path.exists(os.path.join(ROOT, 'assets', 'tables', os.path.basename(p))):
                os.remove(p)
        run('node', os.path.join(A, 'table-covers.cjs'), os.path.join(work, 'table'))
        run(*py, os.path.join(A, 'table-covers.py'), os.path.join(work, 'table'), '--out', out)
        run(*py, os.path.join(A, 'card-hands.py'), '--out', out)
        run('node', os.path.join(A, 'blackjack-cover.cjs'), os.path.join(work, 'blackjack.png'))
        run(*py, os.path.join(A, 'blackjack-cover.py'), os.path.join(work, 'blackjack.png'), '--out', out)

    stale, moved, seen = [], [], 0
    blender = rendered()
    plant = opt('--plant')
    for path in sorted(glob.glob(os.path.join(out, 'cover-*.webp'))):
        name = os.path.basename(path)
        ident = name[len('cover-'):-len('.webp')]
        if ident in blender:
            continue
        committed = os.path.join(ROOT, 'assets', 'blackjack' if ident == 'blackjack' else 'tables', name)
        seen += 1
        if not os.path.exists(committed):
            stale.append(f'{ident}: no committed picture')
            continue
        new = Image.open(path).convert('RGB')
        if ident == plant:
            ImageDraw.Draw(new).rectangle((200, 100, 260, 150), fill=(255, 0, 255))
        old = Image.open(committed).convert('RGB')
        if old.size != new.size:
            stale.append(f'{ident}: size {old.size} committed, {new.size} now')
            continue
        d = np.asarray(old, dtype=float) - np.asarray(new, dtype=float)
        mse = float((d ** 2).mean())
        db = 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)
        changed = float((np.abs(d).max(axis=2) > 40).mean())
        if db < FLOOR_DB or changed > MOST_CHANGED:
            line = f'{ident}: {db:.1f} dB, {changed * 100:.2f}% of pixels changed'
            (moved if ident in MOVING and changed <= MOVING_MOST else stale).append(line)
    for line in moved:
        print('moved ' + line)
    for line in stale:
        print('STALE ' + line)
    print(f'RESULT cover-fresh: {seen} pictures compared, {len(stale)} stale, {len(moved)} moved (pictures in {out})')
    return 1 if stale or not seen else 0


if __name__ == '__main__':
    raise SystemExit(main())
