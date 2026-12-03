#!/usr/bin/env python3
"""Art lane: two measurements the art notes used to repeat by hand (queues 334, 341 and 345), and a self-test.

  band: banding in a gradient. Along each row given, count the neighbouring pixel pairs whose
        largest channel step is N levels or more, and the runs of them. A step counts only when the level
        it leaves and the level it enters each hold for --persist px (default 3, within 1 level), and not
        within --persist px of a row's end, so a one-pixel speck does not count. Exit 1 if any row has one.
          python3 tools/playtest/band-steps.py band IMAGE --row Y:X0:X1 [--row ...] [--levels 3] [--persist 3]
  edge: the colour profile of a picture's outer edge, from its boundary inward, on one side (a frame's rim).
          python3 tools/playtest/band-steps.py edge IMAGE --side right|left|top|bottom [--depth 12] [--step 2]
  selftest: a positive control (a ramp of 4-level steps on 4 px plateaus must give steps and exit 1) and a
            negative control (a one-pixel speck on a flat row must give none and exit 0), built in memory.
          python3 tools/playtest/band-steps.py selftest

RGBA images are composited over (30, 20, 40), the background of the art checks. The boundary of an
RGBA picture is its first pixel of alpha above 127 along the middle row or column; an RGB picture's is the
first pixel that differs from the background by more than 8 levels. Reads only; writes nothing.
"""
import argparse
import sys

import numpy as np
from PIL import Image

BG = (30, 20, 40)


def load(path):
    """Return (RGB array composited over BG, alpha array or None)."""
    im = Image.open(path)
    alpha = None
    if im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info):
        im = im.convert('RGBA')
        alpha = np.asarray(im.getchannel('A'), dtype=np.int32)
        im = Image.alpha_composite(Image.new('RGBA', im.size, BG + (255,)), im)
    return np.asarray(im.convert('RGB'), dtype=np.int32), alpha


def count_steps(row, levels, persist):
    """Steps of `levels` or more in a row of RGB pixels, that hold for `persist` px on both sides. Returns (steps, runs)."""
    d = np.abs(np.diff(row, axis=0)).max(axis=1)
    m = d >= levels
    for i in np.nonzero(m)[0]:
        if i - persist + 1 < 0 or i + 1 + persist > len(row):
            m[i] = False              # too close to the row's end to hold both levels for `persist` px
            continue
        before = row[i - persist + 1:i + 1]
        after = row[i + 1:i + 1 + persist]
        if np.abs(before - before[-1]).max() > 1 or np.abs(after - after[0]).max() > 1:
            m[i] = False              # a speck: the level it leaves or enters does not hold
    prev = np.concatenate(([False], m[:-1]))
    return int(m.sum()), int(np.sum(m & ~prev))


def band(args):
    rgb, _ = load(args.image)
    found = False
    for spec in args.row:
        y, x0, x1 = (int(v) for v in spec.split(':'))
        row = rgb[y, x0:x1 + 1]
        steps, runs = count_steps(row, args.levels, args.persist)
        d = np.abs(np.diff(row, axis=0)).max(axis=1) if len(row) > 1 else np.zeros(1)
        found = found or steps > 0
        print(f'band y={y} x {x0}..{x1}: steps of {args.levels}+ levels {steps}, runs {runs}, '
              f'largest raw step {int(d.max())}, levels min {row.min(axis=0).tolist()} '
              f'max {row.max(axis=0).tolist()}')
    return 1 if found else 0


def selftest(_args):
    # positive control: a ramp of 4-level steps, each level held for 4 px; the rule must count its steps
    ramp = np.repeat(np.arange(40, 40 + 4 * 15, 4), 4)[:60]
    pos_row = np.repeat(ramp[:, None], 3, axis=1).astype(np.int32)
    pos_steps, _ = count_steps(pos_row, 3, 3)
    # negative control: one bright pixel on a flat row; the rule must count nothing
    neg_row = np.full((60, 3), 20, dtype=np.int32)
    neg_row[30] = 60
    neg_steps, _ = count_steps(neg_row, 3, 3)
    ok_pos = pos_steps >= 10
    ok_neg = neg_steps == 0
    print(f'selftest positive control (ramp, 4-level steps): {pos_steps} steps, expected 10 or more: {"ok" if ok_pos else "FAIL"}')
    print(f'selftest negative control (one-pixel speck): {neg_steps} steps, expected 0: {"ok" if ok_neg else "FAIL"}')
    if ok_pos and ok_neg:
        print('selftest PASS')
        return 0
    print('selftest FAIL')
    return 1


def edge(args):
    rgb, alpha = load(args.image)
    h, w = rgb.shape[:2]
    if args.side in ('left', 'right'):
        line = rgb[h // 2, :]
        mask = alpha[h // 2, :] > 127 if alpha is not None else np.abs(line - np.array(BG)).max(axis=1) > 8
        idx = np.nonzero(mask)[0]
        start = idx[0] if args.side == 'left' else idx[-1]
        step = 1 if args.side == 'left' else -1
        pix = [tuple(int(v) for v in rgb[h // 2, start + step * i]) for i in range(0, args.depth, args.step)]
        at = int(start)
    else:
        line = rgb[:, w // 2]
        mask = alpha[:, w // 2] > 127 if alpha is not None else np.abs(line - np.array(BG)).max(axis=1) > 8
        idx = np.nonzero(mask)[0]
        start = idx[0] if args.side == 'top' else idx[-1]
        step = 1 if args.side == 'top' else -1
        pix = [tuple(int(v) for v in rgb[start + step * i, w // 2]) for i in range(0, args.depth, args.step)]
        at = int(start)
    print(f'edge {args.side}: boundary at {at} px (of {w} by {h}), inward every {args.step} px from it: {pix}')
    return 0


def main():
    p = argparse.ArgumentParser(description='Banding (band), frame-edge profile (edge) and a self-test (selftest).')
    sub = p.add_subparsers(dest='cmd', required=True)
    b = sub.add_parser('band', help='count neighbouring steps of N levels or more along rows')
    b.add_argument('image')
    b.add_argument('--row', action='append', required=True, metavar='Y:X0:X1')
    b.add_argument('--levels', type=int, default=3)
    b.add_argument('--persist', type=int, default=3,
                   help='px that the level a step leaves and the level it enters must each hold (default 3; a speck does not count)')
    e = sub.add_parser('edge', help='colour profile from an outer edge inward')
    e.add_argument('image')
    e.add_argument('--side', required=True, choices=['left', 'right', 'top', 'bottom'])
    e.add_argument('--depth', type=int, default=12)
    e.add_argument('--step', type=int, default=2)
    sub.add_parser('selftest', help='a positive and a negative control, built in memory')
    args = p.parse_args()
    if args.cmd == 'band':
        return band(args)
    if args.cmd == 'selftest':
        return selftest(args)
    return edge(args)


if __name__ == '__main__':
    sys.exit(main())
