#!/usr/bin/env python3
"""Request margins for the reel picture on an upright tablet (art lane, queue 573 item 61).

On a window 601 to 900 px wide, at any height from 320 px up (queue 573 item 61e took the 501 px floor off), the Gem Rush reel picture is drawn `min(0.17599 * width - 9.992, 146.39)` CSS px wide whatever the height (96 CSS px at 601,
146.4 from 900 and wider; css/scene.css), but the `sizes` clauses asked a fixed 125 px (130 px for the sharp symbols at 1x), so the browser took the same copy at 601 wide as at 768
wide, and a copy 0 to 5 percent above its box reads 36 to 40.9 dB against the master. js/games/slots.js now asks for the box times a margin (`TABLET_K`); the browser takes the
smallest srcset copy at or above the request (`request = sizes * density`), the picture is drawn `round(box * density)` device px, and the reading is the PSNR of that copy against
its master, both premultiplied (RGBa) Lanczos-resized to the drawn size and composited over the page colour (30, 20, 40) (the method of tools/assets/reel-bands.py).

This tool models that pick for every width from 601 to 900 on a step of 1 px and every density from 1.00 to 3.00 on a step of 0.01 (the clause has no density limit), for the nine
reel symbols, and reports the pairs under 41 dB. A margin is the smallest on a grid of 0.01 that leaves none. tools/playtest/tablet-reel.cjs reads the picks a real browser makes.

Usage (from the repo root; needs Pillow and numpy; about two minutes):
    python3 tools/assets/tablet-reel-bands.py                  # prints, for each margin tried, the pairs under 41 dB and the mean oversize
    python3 tools/assets/tablet-reel-bands.py --check          # exits 1 when a pair reads under 41 dB at the margins in js/games/slots.js, or when slots.js does not use them
    python3 tools/assets/tablet-reel-bands.py --ks 1.05,1.06   # margins to try (every group at each)
    echo '[["crown","crown-117.webp",110]]' | python3 tools/assets/tablet-reel-bands.py --pairs   # reads [symbol, file, drawn px] triples from stdin, prints the readings (for tools/playtest/tablet-reel.cjs)
"""
import importlib.util
import math
import os
import re
import sys
from multiprocessing import Pool

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
spec = importlib.util.spec_from_file_location('reel_bands', os.path.join(ROOT, 'tools', 'assets', 'reel-bands.py'))
rb = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rb)

TARGET = 41.0
# the symbol groups: the srcset ladder, and the margin js/games/slots.js uses for them
LADDERS = {'amethyst': rb.GEM, 'emerald': rb.GEM, 'topaz': rb.GEM, 'ruby': rb.GEM, 'bars': rb.GEM, 'crown': rb.CROWN, 'diamond': rb.DIAMOND, 'star': rb.PT_COPIES, 'seven-gem': rb.PT_COPIES}
W_LO, W_HI = 601, 900
D_LO, D_HI = 100, 300   # hundredths


def box_css(w):
    return min(0.17599 * w - 9.992, 146.39)


def k_in_slots():
    src = open(os.path.join(ROOT, 'js', 'games', 'slots.js')).read()
    m = re.search(r"const TABLET_K = file === 'crown' \|\| file === 'diamond' \? ([\d.]+) : file === 'star' \|\| file === 'seven-gem' \? ([\d.]+) : ([\d.]+);", src)
    if not m:
        raise SystemExit('TABLET_K not found in js/games/slots.js')
    cd, ss, gm = map(float, m.groups())
    return {**{s: gm for s in ('amethyst', 'emerald', 'topaz', 'ruby', 'bars')}, 'crown': cd, 'diamond': cd, 'star': ss, 'seven-gem': ss}


def sim(args):
    sym, k = args
    cands = LADDERS[sym]
    bad, tot, low, worst_at, over = 0, 0, 99.0, None, 0.0
    for w in range(W_LO, W_HI + 1):
        box = box_css(w)
        for dk in range(D_LO, D_HI + 1):
            d = dk / 100
            copy = rb.pick(cands, k * box * d)
            drawn = int(math.floor(box * d + 0.5))
            v = rb.reading(sym, copy, drawn)
            tot += 1
            over += copy / (box * d)
            if v < TARGET:
                bad += 1
            if v < low:
                low, worst_at = v, (w, d, copy, drawn)
    return sym, k, bad, tot, round(low, 1), worst_at, over / tot


def pairs():
    import json
    out = []
    for sym, f, box in json.load(sys.stdin):
        m = re.match(r'^' + re.escape(sym) + r'(?:-(\d+))?\.webp$', f)
        if not m:
            raise SystemExit(f'not a copy of {sym}: {f}')
        w = int(m.group(1)) if m.group(1) else 384
        own = os.path.join(rb.SYM, f'{sym}-{w}.png')   # a copy with its own render (diamond-512.png) is read against that render, as tools/playtest/machine-draws.cjs does (queue 573 item 80)
        if m.group(1) and os.path.exists(own):
            import numpy as np
            from PIL import Image
            mse = np.mean((rb.comp(Image.open(os.path.join(rb.SYM, 'webp', f)), int(box)) - rb.comp(Image.open(own), int(box))) ** 2)
            out.append(99.0 if mse == 0 else round(10 * math.log10(255 * 255 / mse), 2))
            continue
        out.append(round(rb.reading(sym, w, int(box)), 2))
    print(json.dumps(out))


def main():
    if '--pairs' in sys.argv:
        return pairs()
    check = '--check' in sys.argv
    if check:
        ks = k_in_slots()
        jobs = [(s, ks[s]) for s in LADDERS]
    else:
        tried = [float(x) for x in (sys.argv[sys.argv.index('--ks') + 1] if '--ks' in sys.argv else '1.0,1.04,1.06,1.07,1.1,1.14,1.15').split(',')]
        jobs = [(s, k) for k in tried for s in LADDERS]
    with Pool(4) as p:
        res = p.map(sim, jobs)
    failed = False
    for k in sorted({r[1] for r in res}):
        rs = [r for r in res if r[1] == k]
        print(f'k {k}: under {TARGET:g} dB {sum(r[2] for r in rs)} of {sum(r[3] for r in rs)} | mean oversize {sum(r[6] for r in rs) / len(rs):.2f}')
        for r in rs:
            if r[2]:
                failed = True
                print(f'    {r[0]}: {r[2]} under, lowest {r[4]} at (width, density, copy, drawn px) {r[5]}')
    if check:
        print('RESULT:', 'a pair reads under 41 dB at the margins in js/games/slots.js' if failed else f'no pair under 41 dB at the margins in js/games/slots.js ({sum(r[3] for r in res)} pairs, lowest {min(r[4] for r in res)})')
        sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
