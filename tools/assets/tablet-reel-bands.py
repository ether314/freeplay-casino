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
    python3 tools/assets/tablet-reel-bands.py --phone --ks 1.0,1.07   # the same for a phone window, 320 to 600 px wide, 1.0x to 4.0x (queue 573 item 83; PHONE_K in js/games/slots.js)
    python3 tools/assets/tablet-reel-bands.py --side --ks 1.0,1.1   # the same for a window held sideways, 480 to 900 px wide, 1.0x to 4.0x, both height classes (queue 573 item 121; the margins are PHONE_K in js/games/slots.js); TRB_WSTEP and TRB_DSTEP coarsen the grid for a quick look
    python3 tools/assets/tablet-reel-bands.py --winside --ks 1.0,1.1   # the win pictures (halos) on a window held sideways (queue 573 item 122; WIN_SIDE_K in js/games/slots.js)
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
# queue 573 item 122: the win pictures' ladders (the page's own, kept in tools/assets/reel-bands.py GROUPS), for the sideways win modes below
WIN_LADDERS = {sym: GROUP_LADDER for g in ('wincrown', 'windiamond', 'winbars', 'wingems', 'winstar', 'winseven') for GROUP_LADDER in [rb.GROUPS[g][1]] for sym in rb.GROUPS[g][0]}
W_LO, W_HI = 601, 900
D_LO, D_HI = 100, 300   # hundredths


def box_css(w):
    return min(0.17599 * w - 9.992, 146.39)


# queue 573 item 83 (phone window, 320 to 600 px wide, density 1.0x to 4.0x): the reel box is the smaller of two lines. A line fitted to 320 to 500 px is 0.18800 * width - 16.3975 (largest miss 0.05 px of 141 widths measured
# at 320 to 600 on a step of 2, tools/playtest/phone-reel-box.cjs), and above 533 px the tablet line takes over (0.17599 * width - 9.992, the same box as a window 601 and wider).
PHONE_W_LO, PHONE_W_HI = 320, 600
PHONE_D_LO, PHONE_D_HI = 100, 400   # hundredths
PHONE_LINES = ((0.188, 16.3975), (0.17599, 9.992))


def phone_box_css(w):
    return min(a * w - c for a, c in PHONE_LINES)


# queue 573 item 121 (a phone or small tablet held sideways, 480 to 900 px wide): `body .stage .cabinet > .frame` is zoomed 0.62 on a landscape window 331 to 430 px high and 0.5 on one 330 px high or less (css/app.css, UI-set-1720 and 1722),
# so the reel is drawn well under the width formula above (844 by 390: 63.8 CSS px, not 138.5). The drawn box (the bounding rect, in CSS px; the layout box the formulas above describe is not it) is the smaller of two lines in each class
# (a least-squares fit to every width from 480 to 900 on a step of 1, tools/playtest/tablet-reel.cjs with SIDE=T or SIDE=S; the largest miss is 0.008 px), the same at every height inside the class (measured at 340 to 430 and at 240 to 330).
SIDE_W_LO, SIDE_W_HI = 480, 900
SIDE_D_LO, SIDE_D_HI = 100, 400   # hundredths
SIDE_T_LINES = ((0.09089, 11.2357), (0.08545, 8.3339))   # 331 to 430 px high
SIDE_S_LINES = ((0.10001, 10.4134), (0.09400, 7.2047))   # 240 to 330 px high


def side_t_box_css(w):
    return min(a * w - c for a, c in SIDE_T_LINES)


def side_s_box_css(w):
    return min(a * w - c for a, c in SIDE_S_LINES)


# queue 573 item 123: the same two height classes on a window 901 px wide and up (the desktop stage zoom of css/scene.css also applies there): the drawn box is a line of the width up to a cap, a window 1,061 px wide (T) and 1,085 px wide (S) and wider
# drawing it at the cap (T 85.83 CSS px, S 95.97), measured at every 4 px from 901 to 2,000 at 360, 300 and 430 px high (the same at 360 and 430); the largest miss is 0.07 and 0.08 px
SIDE2_W_LO, SIDE2_W_HI = 901, 1100
SIDE2_T = ((0.08984, 9.46795), 85.828)
SIDE2_S = ((0.09876, 8.80055), 95.969)


def side2_t_box_css(w):
    return min(SIDE2_T[0][0] * w - SIDE2_T[0][1], SIDE2_T[1])


def side2_s_box_css(w):
    return min(SIDE2_S[0][0] * w - SIDE2_S[0][1], SIDE2_S[1])


MODES = {
    'tablet': dict(w=(W_LO, W_HI), d=(D_LO, D_HI), box=box_css, const='TABLET_K'),
    'phone': dict(w=(PHONE_W_LO, PHONE_W_HI), d=(PHONE_D_LO, PHONE_D_HI), box=phone_box_css, const='PHONE_K'),
    'sidet': dict(w=(SIDE_W_LO, SIDE_W_HI), d=(SIDE_D_LO, SIDE_D_HI), box=side_t_box_css, const='PHONE_K'),
    'sides': dict(w=(SIDE_W_LO, SIDE_W_HI), d=(SIDE_D_LO, SIDE_D_HI), box=side_s_box_css, const='PHONE_K'),
    'sidet2': dict(w=(SIDE2_W_LO, SIDE2_W_HI), d=(SIDE_D_LO, SIDE_D_HI), box=side2_t_box_css, const='PHONE_K'),
    'sides2': dict(w=(SIDE2_W_LO, SIDE2_W_HI), d=(SIDE_D_LO, SIDE_D_HI), box=side2_s_box_css, const='PHONE_K'),
    # queue 573 item 122: the win pictures on a window held sideways, one margin per halo (WIN_SIDE_K in js/games/slots.js), the same boxes
    'winsidet': dict(w=(SIDE_W_LO, SIDE_W_HI), d=(SIDE_D_LO, SIDE_D_HI), box=side_t_box_css, const='WIN_SIDE_K', ladders=WIN_LADDERS),
    'winsides': dict(w=(SIDE_W_LO, SIDE_W_HI), d=(SIDE_D_LO, SIDE_D_HI), box=side_s_box_css, const='WIN_SIDE_K', ladders=WIN_LADDERS),
    'winsidet2': dict(w=(SIDE2_W_LO, SIDE2_W_HI), d=(SIDE_D_LO, SIDE_D_HI), box=side2_t_box_css, const='WIN_SIDE_K', ladders=WIN_LADDERS),
    'winsides2': dict(w=(SIDE2_W_LO, SIDE2_W_HI), d=(SIDE_D_LO, SIDE_D_HI), box=side2_s_box_css, const='WIN_SIDE_K', ladders=WIN_LADDERS),
}
# the exploration grid (not --check): every TRB_WSTEP px of width and TRB_DSTEP hundredths of density; --check always reads every pair
WSTEP, DSTEP = int(os.environ.get('TRB_WSTEP', '1')), int(os.environ.get('TRB_DSTEP', '1'))


def k_in_slots(mode='tablet'):
    src = open(os.path.join(ROOT, 'js', 'games', 'slots.js')).read()
    const = MODES[mode]['const']
    if const == 'WIN_SIDE_K':
        m = re.search(r"const WIN_SIDE_K = \{([^}]*)\};", src)
        if not m:
            raise SystemExit('WIN_SIDE_K not found in js/games/slots.js')
        return {k.strip().strip("'\""): float(v) for k, v in re.findall(r"('?[\w-]+'?)\s*:\s*([\d.]+)", m.group(1))}
    m = re.search(r"const " + const + r" = file === 'crown' \|\| file === 'diamond' \? ([\d.]+) : file === 'star' \|\| file === 'seven-gem' \? ([\d.]+) : ([\d.]+);", src)
    if m:
        cd, ss, gm = map(float, m.groups())
        return {**{s: gm for s in ('amethyst', 'emerald', 'topaz', 'ruby', 'bars')}, 'crown': cd, 'diamond': cd, 'star': ss, 'seven-gem': ss}
    # the phone margin has its own crown and diamond values since queue 573 item 83: `file === 'crown' ? 1.22 : file === 'diamond' ? 1.18 : file === 'star' || file === 'seven-gem' ? 1.05 : 1.1`
    m = re.search(r"const " + const + r" = file === 'crown' \? ([\d.]+) : file === 'diamond' \? ([\d.]+) : file === 'star' \|\| file === 'seven-gem' \? ([\d.]+) : ([\d.]+);", src)
    if not m:
        raise SystemExit(const + ' not found in js/games/slots.js')
    cr, di, ss, gm = map(float, m.groups())
    return {**{s: gm for s in ('amethyst', 'emerald', 'topaz', 'ruby', 'bars')}, 'crown': cr, 'diamond': di, 'star': ss, 'seven-gem': ss}


def sim(args):
    mode, sym, k = args
    m = MODES[mode]
    cands = m.get('ladders', LADDERS)[sym]
    bad, tot, low, worst_at, over = 0, 0, 99.0, None, 0.0
    ws, ds = (1, 1) if '--check' in sys.argv else (WSTEP, DSTEP)
    for w in range(m['w'][0], m['w'][1] + 1, ws):
        box = m['box'](w)
        for dk in range(m['d'][0], m['d'][1] + 1, ds):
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
    return sym, k, bad, tot, round(low, 1), worst_at, over / tot, mode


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
        jobs = []
        for mode in MODES:
            ks = k_in_slots(mode)
            jobs += [(mode, s, ks[s]) for s in MODES[mode].get('ladders', LADDERS)]
    else:
        modes = ['phone'] if '--phone' in sys.argv else ['sidet', 'sides', 'sidet2', 'sides2'] if '--side' in sys.argv else ['winsidet', 'winsides', 'winsidet2', 'winsides2'] if '--winside' in sys.argv else ['tablet']
        tried = [float(x) for x in (sys.argv[sys.argv.index('--ks') + 1] if '--ks' in sys.argv else '1.0,1.04,1.06,1.07,1.1,1.14,1.15').split(',')]
        jobs = [(mode, s, k) for mode in modes for k in tried for s in MODES[mode].get('ladders', LADDERS)]
    with Pool(4) as p:
        res = p.map(sim, jobs)
    failed = False
    for mode in MODES:
        rm = [r for r in res if r[7] == mode]
        if not rm:
            continue
        for k in sorted({r[1] for r in rm}):
            rs = [r for r in rm if r[1] == k]
            print(f'{mode} k {k}: under {TARGET:g} dB {sum(r[2] for r in rs)} of {sum(r[3] for r in rs)} | mean oversize {sum(r[6] for r in rs) / len(rs):.2f}')
            for r in rs:
                if r[2]:
                    failed = True
                    print(f'    {r[0]}: {r[2]} under, lowest {r[4]} at (width, density, copy, drawn px) {r[5]}')
    if check:
        print('RESULT:', 'a pair reads under 41 dB at the margins in js/games/slots.js' if failed else f'no pair under 41 dB at the margins in js/games/slots.js ({sum(r[3] for r in res)} pairs, lowest {min(r[4] for r in res)})')
        sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
