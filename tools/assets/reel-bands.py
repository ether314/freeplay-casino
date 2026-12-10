#!/usr/bin/env python3
"""Density bands for the desktop reel pictures (art lane, queue 573 items 13, 30, 46 and 48).

The reel picture's `sizes` asks for a width, and the browser draws the smallest srcset copy at or above that width times the density (the request). The
reel box is the picture's CSS size times the density, rounded. On a desktop window (901 px wide and up) the box depends only on the window's height:
95.40 CSS px up to 740 px high (the clause asks 95), 102.797 from 741 to 800 (sharp symbols ask 117, the diamond 102.5) and 117.2 from 801 to 900 (both ask 117).
So at every density the pair (copy, box) is fixed, and a copy 0 to 4 percent above its box reads 36 to 40 dB against the master (the probe's method; a copy at
the exact box reads 65 dB, one 5 percent or more above reads 41 to 48). This tool models the picks and the readings offline (the same method as
tools/playtest/win-psnr.py, which matches the probe to 0.1 dB), lists every density interval where the natural pick reads under 41 dB, and for each picks the
smallest copy at or above the box that reads 41.5 dB or better (the exact copy when one exists), and the request that draws it. The result is the REEL_BANDS
table in js/games/slots.js: a few tight `(min-resolution) and (max-resolution)` clauses (edges to five decimals, a hundred-thousandth inside the box and candidate edges) placed ahead of the natural
ones. No copy is added and no density outside a band changes. The `gems` group is the four gems and the gold bars (item 48: the bars have the same copies and the same
clauses, 255 densities of 10,001 read 40.0 to 40.9 dB on the 95 px class without bands, and the table that serves the four gems already serves the bars).

Queue 573 item 64 added the win pictures (the halo and burst a winning Gem Rush cell shows): the cell keeps the reel symbol's `sizes` and takes the halo's own srcset, so each win
group (crown, diamond, star; the four gems, the bars and the seven are modelled and need no band) takes the reel group's effective request (its band, else its natural clause)
against the halo ladder, and the result is the WIN_BANDS table in js/games/slots.js, put ahead of the cell's `sizes` at win time. Adjacent poor intervals that take the same
copy are one entry there whatever their box, and the 0.00003 wide slivers at a reel band's edge are left alone.

Usage (from the repo root; needs Pillow and numpy):
    python3 tools/assets/reel-bands.py            # prints the table as JavaScript and the before/after summary
    python3 tools/assets/reel-bands.py --write    # puts REEL_BANDS, WIN_BANDS and PAYTABLE_BANDS into js/games/slots.js (the ladders are read from that file's srcset: queue 573 item 95)
    python3 tools/assets/reel-bands.py --check    # exits 1 when the model finds a reading under 41 dB left after the bands, or when js/games/slots.js differs (about 80 seconds)
"""
import json
import math
import os
import re
import subprocess
import sys

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SYM = os.path.join(ROOT, 'assets', 'symbols-3d')
BG = (30, 20, 40, 255)
TARGET = 41.0      # a natural reading under this gets a band
GOOD = 41.5        # a band's copy must read at least this at its box
GEM = [64, 96, 128, 143, 144, 160, 224, 288, 384]
CROWN = [57, 64, 96, 110, 111, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 126, 128, 143, 144, 146, 154, 160, 220, 224, 288, 384]
DIAMOND = [57, 64, 95, 96, 143, 144, 192, 220, 222, 224, 288, 384]
PT_COPIES = [64, 96, 144, 192, 288, 384]   # the Paytable icon's srcset (the diamond has no 64), and the star's and the seven gem's reel srcset
GROUPS = {'crown': (['crown'], CROWN), 'gems': (['amethyst', 'emerald', 'topaz', 'ruby', 'bars'], GEM), 'diamond': (['diamond'], DIAMOND),
          'star': (['star'], PT_COPIES), 'sevengem': (['seven-gem'], PT_COPIES),
          # the win pictures (queue 573 item 64): a winning cell keeps the reel symbol's `sizes` and takes the halo's own srcset (js/games/slots.js WIN ladders)
          'wincrown': (['crown-halo'], [128, 256, 288, 384]), 'windiamond': (['diamond-halo'], [64, 288, 384]), 'winbars': (['bars-halo'], [64, 288, 384]),
          'wingems': (['ruby-halo', 'topaz-halo', 'amethyst-halo', 'emerald-halo'], [64, 128, 256, 288, 384]), 'winstar': (['star-burst'], [288, 384]), 'winseven': (['seven-halo'], [64, 288, 384]),
          'ptcrown': (['crown'], PT_COPIES), 'ptgems': (['amethyst', 'emerald', 'topaz', 'ruby', 'bars', 'seven-gem'], PT_COPIES), 'ptdiamond': (['diamond'], PT_COPIES[1:])}
# class: (picture CSS px, {group: [(the clause's request in CSS px, lowest density, highest density)]})
LOW = float(os.environ.get('RB_LO', '0.5'))   # lowest density modelled; 0.5 reaches a browser zoomed out to 50 percent (queue 573 item 59; RB_LO=1.0 models the old floor)
HI = float(os.environ.get('RB_HI', '3.0'))   # highest density modelled for the reels: 3.0 reaches a sideways iPhone Pro Max (932 by 430 at 3x, queue 573 item 96); 2.49 reached a 2x laptop with the browser zoomed to 125 percent (item 63; RB_HI=2.49 or 2.0 models the old ceilings)
PT_HI = 3.0   # and for the Paytable icons (a 2x laptop zoomed in, a 3x tablet)
CLASSES = {
    'A': (95.40, {'crown': [(117.0, LOW, 1.09999), (95.0, 1.1, HI)], 'gems': [(117.0, LOW, 1.09999), (95.0, 1.1, HI)], 'diamond': [(95.0, LOW, HI)], 'star': [(95.0, LOW, HI)], 'sevengem': [(95.0, LOW, HI)]}),
    'B1': (102.797, {'crown': [(117.0, LOW, 1.49), (102.5, 1.49001, HI)], 'gems': [(117.0, LOW, 1.49), (102.5, 1.49001, HI)], 'diamond': [(102.5, LOW, HI)], 'star': [(102.5, LOW, HI)], 'sevengem': [(102.5, LOW, HI)]}),
    'B2': (117.2, {'crown': [(117.0, LOW, HI)], 'gems': [(117.0, LOW, HI)], 'diamond': [(117.0, LOW, HI)], 'star': [(117.0, LOW, HI)], 'sevengem': [(117.0, LOW, HI)]}),
    'C': (146.4, {'crown': [(146.0, LOW, HI)], 'gems': [(146.0, LOW, HI)], 'diamond': [(146.0, LOW, HI)], 'star': [(146.0, LOW, HI)], 'sevengem': [(146.0, LOW, HI)]}),
    # queue 573 item 60: the Paytable icons, on a window 481 px wide and up, are 48 CSS px; their `sizes` ask 48, and 52 from 1.2x to 1.4x
    'P': (48.0, {g: [(48.0, LOW, 1.19999), (52.0, 1.2, 1.4), (48.0, 1.40001, PT_HI)] for g in ('ptcrown', 'ptgems', 'ptdiamond')}),
}
# a win group's request is its reel group's (the reel band where one applies, else the natural clause)
WIN_OF = {'wincrown': 'crown', 'windiamond': 'diamond', 'winbars': 'gems', 'wingems': 'gems', 'winstar': 'star', 'winseven': 'sevengem'}
DESKTOP = ('A', 'B1', 'B2', 'C')
_masters, _cache = {}, {}
SLOTS = os.path.join(ROOT, 'js', 'games', 'slots.js')
REEL_GROUPS = ('crown', 'gems', 'diamond', 'star', 'sevengem')


def page_ladders():
    """The copies each reel symbol's `srcset` offers, read from the page itself (queue 573 item 95): the `const srcset = ...` expression of js/games/slots.js is run in node for each symbol file,
    so the model cannot drift from the page again (the tablet items added the diamond's 176, 195 and 206 copies and the gems' 117, 119 and 234, and this model went on assuming the older ladders:
    at 1.75x on a 95.4 px reel the page took `diamond-176` at 167 px, 39.9 dB, which the model read as `diamond-192`)."""
    src = open(SLOTS).read()
    m = re.search(r'  const srcset = (SHARP_AT_1X\.has\(file\).*?);\n  return h\(\'img\'', src, re.S)
    sharp = re.search(r'const SHARP_AT_1X = new Set\((\[.*?\])\);', src).group(1)
    exact = re.search(r'const EXACT_234 = new Set\((\[.*?\])\);', src).group(1)
    if not m:
        raise SystemExit('tools/assets/reel-bands.py: the srcset expression of js/games/slots.js was not found')
    files = sorted({s for g in REEL_GROUPS for s in GROUPS[g][0]})
    js_src = (f"const SHARP_AT_1X = new Set({sharp}), EXACT_234 = new Set({exact}); const out = {{}};"
              f"for (const file of {json.dumps(files)}) {{ const base = 'b/' + file; const srcset = {m.group(1)}; out[file] = [...new Set([...srcset.matchAll(/ (\\d+)w/g)].map((x) => +x[1]))].sort((a, b) => a - b); }}"
              "console.log(JSON.stringify(out));")
    return json.loads(subprocess.run(['node', '-e', js_src], capture_output=True, text=True, check=True).stdout)


LADDERS = None


def ladders_of(g):
    """{symbol: its copies} for a group: a reel group's symbols have the ladders of the page's srcset (they differ inside a group), the win and Paytable groups one ladder"""
    global LADDERS
    if g in REEL_GROUPS:
        if LADDERS is None:
            LADDERS = page_ladders()
        return {s: LADDERS[s] for s in GROUPS[g][0]}
    return {s: GROUPS[g][1] for s in GROUPS[g][0]}


def union_of(g):
    return sorted({w for l in ladders_of(g).values() for w in l})


def comp(im, size):
    im = im.convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA')
    return np.asarray(Image.alpha_composite(Image.new('RGBA', (size, size), BG), im).convert('RGB')).astype(float)


def reading(sym, w, box):
    key = (sym, w, box)
    if key not in _cache:
        if sym not in _masters:
            png = os.path.join(SYM, sym + '.png')
            _masters[sym] = Image.open(png if os.path.exists(png) else os.path.join(SYM, 'webp', sym + '.webp'))   # the seven gem has no PNG: its 384 webp is the master, as in the probe
        copy = Image.open(os.path.join(SYM, 'webp', f'{sym}.webp' if w == 384 else f'{sym}-{w}.webp'))   # the 384 copy is the unsuffixed file
        mse = np.mean((comp(copy, box) - comp(_masters[sym], box)) ** 2)
        _cache[key] = 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)
    return _cache[key]


def pick(cands, request):
    for w in cands:
        if w >= request - 1e-9:
            return w
    return cands[-1]


def worst(group, w, box):
    return min(reading(s, w, box) for s in GROUPS[group][0])


def worst_pick(group, request, box):
    """the lowest reading over the group's symbols, each at the copy its own srcset gives for `request`"""
    return min(reading(s, pick(l, request), box) for s, l in ladders_of(group).items())


def natural_intervals(css, ask, lo, hi, cands):
    pts = {lo, hi}
    for b in range(int(css * lo) - 1, int(css * hi) + 3):
        e = (b + 0.5) / css
        if lo < e < hi:
            pts.add(e)
    for w in cands:
        e = w / ask
        if lo < e < hi:
            pts.add(e)
    pts = sorted(pts)
    for a, c in zip(pts, pts[1:]):
        mid = (a + c) / 2
        yield a, c, pick(cands, ask * mid), int(math.floor(css * mid + 0.5))


def best_copy(group, cands, box, nbrs=()):
    """The smallest copy `w` of the group's copies at or above the box, such that a request just under `w` draws, in every symbol of the group (each has its own srcset: queue 573 item 95),
    a copy that reads GOOD at the box and TARGET at each box in `nbrs` (the box across an interval end that is a box edge, where the density of the edge itself belongs to both bands
    and the browser may draw either box: queue 573 item 68). With one ladder for the group this is the smallest copy that reads GOOD for every symbol."""
    lad = ladders_of(group)
    def pick_all(w):
        return [(s, pick(l, w)) for s, l in lad.items()]
    def low(w):
        return min([reading(s, c, box) for s, c in pick_all(w)] + [reading(s, c, n) for s, c in pick_all(w) for n in nbrs])
    for w in cands:
        if w >= box and all(reading(s, c, box) >= GOOD and all(reading(s, c, n) >= TARGET for n in nbrs) for s, c in pick_all(w)):
            return w
    return max((w for w in cands if w >= box), key=low)


def box_at(css, d):
    return int(math.floor(css * d + 0.5))


def r5(x, up):
    return (math.ceil if up else math.floor)(round(x * 1e5, 4)) / 1e5


def request_for(lo, hi, prev, top, depth=0):
    """A request in CSS px that draws `top` for every density from lo to hi: its request lies in (prev, top] with 0.1 px to spare."""
    mid = (lo + hi) / 2
    L = round(((prev + top) / 2) / mid, 3)
    if L * lo >= prev + 0.1 and L * hi <= top - 0.1:
        return [(lo, hi, L)]
    if depth >= 4:
        raise SystemExit(f'no request fits {lo}..{hi} for {prev}..{top}')
    m = r5(mid, False)
    return request_for(lo, m, prev, top, depth + 1) + request_for(r5(m + 1e-5, True), hi, prev, top, depth + 1)


def bands_for(css, g, rules):
    """-> (entries [(lo, hi, request)], natural intervals under TARGET, lowest natural reading) for one class and group, `rules` being [(ask, lo, hi)].
    Adjacent poor intervals that take the same copy are one entry whatever their box (a request only has to land between the copy below and the copy itself, so a different box
    does not matter once each box reads GOOD with that copy; queue 573 item 65: the reel table had required the same box since item 46)."""
    cands = union_of(g)
    poor = []
    for ask, lo, hi in rules:
        for a, c, w, b in natural_intervals(css, ask, lo, hi, cands):
            v = worst_pick(g, ask * (a + c) / 2, b)   # each symbol at the copy its own srcset gives
            if v < TARGET:
                at_lo, at_hi = a <= lo + 1e-12, c >= hi - 1e-12
                # an end that is a box edge (the box below it differs from the box above it) and lies inside the regime: the box on the far side must read TARGET with this copy too
                nb = ([b - 1] if not at_lo and box_at(css, a - 1e-7) != box_at(css, a + 1e-7) else []) + ([b + 1] if not at_hi and box_at(css, c - 1e-7) != box_at(css, c + 1e-7) else [])
                poor.append([a, c, b, best_copy(g, cands, b, nb), v, at_lo, at_hi])
    poor.sort()
    merged = []
    for p in poor:
        if merged and merged[-1][3] == p[3] and abs(merged[-1][1] - p[0]) < 1e-9:
            merged[-1][1] = p[1]
            merged[-1][4] = min(merged[-1][4], p[4])
            merged[-1][6] = p[6]
        else:
            merged.append(p)
    ents = []
    for a, c, b, top, v, at_lo, at_hi in merged:
        prev = max([w for w in cands if w < top] or [0])
        # an edge inside a regime is rounded outward to five decimals, so a band holds the density of the edge itself (queue 573 item 68: pulled in, a density that is exactly a box edge,
        # 1.25x on a 117.2 px picture, fell between two bands and read 40.4 dB): the copy reads 41 dB or better a box either side (best_copy), so it is as good at the edge, and the request has
        # 0.1 px to spare (request_for). The end of a regime's range (1.1, 1.49) is kept.
        lo, hi = (a if at_lo else r5(a, False)), (c if at_hi else r5(c, True))
        if hi <= lo or c - a < 5.1e-5:   # an interval 5e-5 wide or less lies wholly in the strips (2.5e-5 either side of an edge) that every table leaves alone
            continue
        ents += request_for(lo, hi, prev, top)
    return ents, len(poor), min([p[4] for p in merged] or [99])


def win_rules(table, cid, rg):
    """The reel group's effective request on class cid as [(ask, lo, hi)]: its band entries (request L) and, between them, its natural clauses."""
    out = []
    ents = sorted(table.get(cid, {}).get(rg, []))
    for ask, lo, hi in CLASSES[cid][1][rg]:
        at = lo
        for elo, ehi, L in ents:
            if ehi < lo or elo > hi:
                continue
            if elo > at + 1e-9:
                out.append((ask, at, elo))
            out.append((L, max(elo, lo), min(ehi, hi)))
            at = min(ehi, hi)
        if at < hi - 1e-9:
            out.append((ask, at, hi))
    return out


def build():
    table, stats = {}, {}
    for cid, (css, groups) in CLASSES.items():
        for g, rules in groups.items():
            ents, n, low = bands_for(css, g, rules)
            table.setdefault(cid, {})[g] = ents
            stats[(cid, g)] = (n, len(ents), low)
    # the win pictures: one table per desktop class, keyed by the win group
    for cid in DESKTOP:
        css = CLASSES[cid][0]
        for g, rg in WIN_OF.items():
            ents, n, low = bands_for(css, g, win_rules(table, cid, rg))
            table.setdefault('W' + cid, {})[g] = ents
            stats[('W' + cid, g)] = (n, len(ents), low)
    return table, stats


def ask_at(table, cid, rg, d):
    for lo, hi, L in table.get(cid, {}).get(rg, []):
        if lo <= d <= hi:
            return L
    for ask, lo, hi in CLASSES[cid][1][rg]:
        if lo <= d <= hi:
            return ask
    return None


def win_model(table, cid, g, d, banded=True):
    css = CLASSES[cid][0]
    for lo, hi, L in (table.get('W' + cid, {}).get(g, []) if banded else []):
        if lo <= d <= hi:
            return worst_pick(g, L * d, int(math.floor(css * d + 0.5)))
    ask = ask_at(table, cid, WIN_OF[g], d)
    return None if ask is None else worst_pick(g, ask * d, int(math.floor(css * d + 0.5)))


def model(table, cid, g, d):
    css, groups = CLASSES[cid]
    for lo, hi, L in table.get(cid, {}).get(g, []):
        if lo <= d <= hi:
            return worst_pick(g, L * d, int(math.floor(css * d + 0.5)))
    for ask, lo, hi in groups[g]:
        if lo <= d <= hi:
            return worst_pick(g, ask * d, int(math.floor(css * d + 0.5)))
    return None


def js(table):
    out = ['const REEL_BANDS = {']
    for cid, groups in table.items():
        if cid == 'P' or cid.startswith('W'):
            continue
        out.append(f"  {cid}: {{")
        for g, ents in groups.items():
            if ents:
                out.append(f"    {g}: [" + ', '.join(f'[{lo}, {hi}, {L}]' for lo, hi, L in ents) + '],')
        out.append('  },')
    out.append('};')
    return '\n'.join(out)


def js_win(table):
    out = ['const WIN_BANDS = {']
    for cid in DESKTOP:
        out.append(f"  {cid}: {{")
        for g, ents in table.get('W' + cid, {}).items():
            if ents:
                out.append(f"    {g[3:]}: [" + ', '.join(f'[{lo}, {hi}, {L}]' for lo, hi, L in ents) + '],')
        out.append('  },')
    out.append('};')
    return '\n'.join(out)


def js_pt(table):
    out = ['const PAYTABLE_BANDS = {']
    for g, ents in table.get('P', {}).items():
        out.append(f"  {g[2:]}: [" + ', '.join(f'[{lo}, {hi}, {L}]' for lo, hi, L in ents) + '],')
    out.append('};')
    return '\n'.join(out)


def main():
    table, stats = build()
    for (cid, g), (n, m, v) in stats.items():
        print(f'# class {cid} {g}: {n} natural intervals under {TARGET} dB (lowest {v:.1f}), {m} band clauses', file=sys.stderr)
    bad = 0
    for cid, (css, groups) in CLASSES.items():
        for g in groups:
            lo = min(r[1] for r in groups[g]); hi = max(r[2] for r in groups[g])
            edges = [(b + 0.5) / css for b in range(int(css * lo) - 1, int(css * hi) + 3)] + [w / ask for ask, _, _ in groups[g] for w in union_of(g)]
            before = after = strips = 0
            d = lo
            while d <= hi + 1e-9:
                n = model({}, cid, g, d)
                a = model(table, cid, g, d)
                if n is not None and n < TARGET: before += 1
                if a is not None and a < TARGET:
                    if min(abs(d - e) for e in edges) <= 2.5e-5: strips += 1   # the strip at an interval edge (see js/games/slots.js)
                    else: after += 1
                d = round(d + 0.00001, 6)
            print(f'# class {cid} {g}: densities (step 0.00001) under {TARGET} dB: {before} before, {after} after, {strips} more in the strips at interval edges', file=sys.stderr)
            bad += after
    # the win pictures, on the desktop classes: the reel group's effective request against the halo ladder
    for cid in DESKTOP:
        css = CLASSES[cid][0]
        for g, rg in WIN_OF.items():
            ask_edges = [e for lo, hi, _ in table.get(cid, {}).get(rg, []) for e in (lo, hi)] + [lo for _, lo, _ in CLASSES[cid][1][rg]] + [hi for _, _, hi in CLASSES[cid][1][rg]]
            edges = [(b + 0.5) / css for b in range(int(css * LOW) - 1, int(css * HI) + 3)] + [w / ask for _, lo, hi in CLASSES[cid][1][rg] for ask in (CLASSES[cid][1][rg][0][0],) for w in GROUPS[g][1]] + ask_edges
            edges += [w / L for lo, hi, L in table.get(cid, {}).get(rg, []) + table.get('W' + cid, {}).get(g, []) for w in GROUPS[g][1]]
            before = after = strips = 0
            d = LOW
            while d <= HI + 1e-9:
                n = win_model(table, cid, g, d, banded=False)
                a = win_model(table, cid, g, d)
                if n is not None and n < TARGET: before += 1
                if a is not None and a < TARGET:
                    if min(abs(d - e) for e in edges) <= 2.5e-5: strips += 1
                    else: after += 1
                d = round(d + 0.00001, 6)
            print(f'# win class {cid} {g}: densities (step 0.00001) under {TARGET} dB: {before} before, {after} after, {strips} more in the strips at interval edges', file=sys.stderr)
            bad += after
    # every density that is a multiple of 0.01 (100, 125 and 150 percent scaling and browser zoom steps) must read 41 dB or better, on every class and group
    common = [k / 100 for k in range(int(round(LOW * 100)), int(round(HI * 100)) + 1)]
    low_common = []
    for cid, (css, groups) in CLASSES.items():
        for g, rules in groups.items():
            for d in common + ([k / 100 for k in range(int(round(HI * 100)) + 1, int(round(PT_HI * 100)) + 1)] if cid == 'P' else []):
                v = model(table, cid, g, d)
                if v is not None and v < TARGET:
                    low_common.append((cid, g, d, round(v, 1)))
    for cid in DESKTOP:
        for g in WIN_OF:
            for d in common:
                v = win_model(table, cid, g, d)
                if v is not None and v < TARGET:
                    low_common.append(('W' + cid, g, d, round(v, 1)))
    print(f'# densities that are multiples of 0.01 under {TARGET} dB after the bands: {len(low_common)} {low_common[:10]}', file=sys.stderr)
    bad += len(low_common)
    print(js(table))
    print(js_win(table))
    print(js_pt(table))
    if '--write' in sys.argv:   # queue 573 item 95: the three tables go into js/games/slots.js in place
        src = open(SLOTS).read()
        for name, text in (('REEL_BANDS', js(table)), ('WIN_BANDS', js_win(table)), ('PAYTABLE_BANDS', js_pt(table))):
            src, n = re.subn(r'const %s = \{.*?\n\};' % name, lambda m: text, src, count=1, flags=re.S)
            if n != 1:
                raise SystemExit(f'no {name} block in js/games/slots.js')
        open(SLOTS, 'w').write(src)
        print('wrote', SLOTS, file=sys.stderr)
    if '--check' in sys.argv:
        src = open(os.path.join(ROOT, 'js', 'games', 'slots.js')).read()
        m = re.search(r'const REEL_BANDS = \{.*?\n\};', src, re.S)
        if not m or m.group(0) != js(table):
            print('js/games/slots.js REEL_BANDS differs from the model', file=sys.stderr)
            sys.exit(1)
        mw = re.search(r'const WIN_BANDS = \{.*?\n\};', src, re.S)
        if not mw or mw.group(0) != js_win(table):
            print('js/games/slots.js WIN_BANDS differs from the model', file=sys.stderr)
            sys.exit(1)
        mp = re.search(r'const PAYTABLE_BANDS = \{.*?\n\};', src, re.S)
        if not mp or mp.group(0) != js_pt(table):
            print('js/games/slots.js PAYTABLE_BANDS differs from the model', file=sys.stderr)
            sys.exit(1)
        if bad:
            sys.exit(1)


if __name__ == '__main__':
    main()
