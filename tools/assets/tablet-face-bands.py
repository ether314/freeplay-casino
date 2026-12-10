#!/usr/bin/env python3
"""Density bands for the Gem Rush SPIN and BOOST faces and sheens on an upright tablet, 761 to 900 px wide (art lane, queue 573 item 61b), and for the Gem Rush logo from 601 to 900 (item 61d).

From 761 to 900 px wide, at any height of 501 px and up, the SPIN button is 138.25 by 74 CSS px (the same size as on a desktop window 901 px high and up; the box does not follow the
width: measured at 761 to 900 by 400 and by 1000) and its sheen (`.btn-spin::after`, 42 percent of the button wide, 160 percent as tall, rotated, blurred 2 CSS px) 58.05 by 118.375.
The cascade in css/scene.css picks one copy per density for those windows from rules written for phones and for 1x (`spin-gem-128` at 1x, `spin-gem-192` from 1.1x to 1.49x, `spin-gem-304-q95` and
`spin-gem-384-q95` above), and at 1.05x to 1.45x and at 2.05x and up they read 34.6 to 41 dB against the master. tools/assets/face-bands.py makes the picks for a window 901 px
wide and up, by the window's height; this tool makes them for the 761 to 900 px band, from the same functions (it imports that file): it evaluates the cascade at 800 by 1000 (and
asserts the same copies at 761 by 501 and 900 by 1000), scores each copy at the button's box (premultiplied Lanczos of copy and master at the box over the page colour; the sheens with
their CSS blur applied to copy and master alike), and for each density interval where the natural copy reads under 41 dB picks the smallest file that reads 41.5 dB or better at the box and
41 dB at the boxes one pixel either side. The result is a block of `@media (min-width: 761px) and (max-width: 900px) and (min-height: 501px)` rules in css/scene.css after the face bands
block. No copy is added. A window 601 to 760 px wide draws the SPIN as a bar, 0.87969 * width - 33.78 CSS px wide by 66 (its sheen 42 percent of that by 105.6), and takes the bar copies
that the landscape phone's rules name (css/scene.css, queue 573 item 61b took the height limit off those ten rules); `--check` also reads them at 601, 640, 680, 720 and 760 px
wide and every 0.05x from 0.5x to 3.99x (a full grid took over half an hour) and fails on a reading under 41 dB.

The logo (`.machine-gem-rush .logo` and the Boost logo, a CSS background `contain` in a 4:1 box) is the one picture whose box follows the width over the whole 601 to 900 band, at every
height from 501 px up: `min(0.30238 * width, 246.39)` by a quarter of that (181.73 by 45.42 at 601, 246.39 by 61.59 from 815). The cascade picks its copy by the window's height class (rules
written for a desktop window 601 px wide and up, whose box is fixed by the height), so on a tablet the copy was 3 to 25 percent off the box: 415 of 640 width and density pairs under 41 dB
at 600 px high, 287 at 780, 198 at 850 and 28 at 1000 px (the survey: 16 widths by 40 densities at four heights). The box is not one size, so this tool cuts the band at 680, 760 and 814 px wide
and, for each density on a grid of 0.01x where the natural pick reads under 41 dB at any sampled width (every 10 px) or height (501, 600, 741, 780, 801, 850, 901, 1000), picks the smallest file (within 1.5
times the narrowest box, else 2 times, else any) that reads 41.5 dB at the centre of the cell and 41 dB at its two ends at every sampled width. Rules end half a grid step off the grid, so none falls between
two; they hold at every height from 501 px up.

A window 761 to 900 px wide and 500 px high or less (a phone held sideways: 844 by 390, 896 by 414) has the same boxes (the button, its sheen and the logo are the same size at 320, 360, 414, 480,
500 and 1000 px high), but the cascade picks its copies by other rules there (`max-height: 500px`, queue 420 and 430), and the picks read under 41 dB (queue 573 item 71): a second class, `low`,
written the same way for those windows, with its own cascade probes (the picks must be the same at 800 by 390, 761 by 320, 900 by 500, 761 by 500, 900 by 320 and 844 by 414) and its own sampled
heights for the logo (320 to 500). The button kinds are for 761 to 900 only (a window 601 to 760 px wide draws the bar, whose rules lost their height limit in item 61b); the logo class also covers 601 to 760, where the hand-written rules read 41 dB or better except in the 0.005x between 2.495 and 2.5 (the 512 copy, 40.3 to 40.4 dB at 741 to 760 wide), so it gets a rule there and nowhere else.

Usage (from the repo root; needs Pillow and numpy):
    python3 tools/assets/tablet-face-bands.py            # prints the CSS block and the before/after summary
    python3 tools/assets/tablet-face-bands.py --write    # puts the block into css/scene.css after the face bands block (or replaces it)
    python3 tools/assets/tablet-face-bands.py --check    # exits 1 when css/scene.css differs from the block, or a reading is left under 41 dB
"""
import importlib.util
import os
import re
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
spec = importlib.util.spec_from_file_location('face_bands', os.path.join(ROOT, 'tools', 'assets', 'face-bands.py'))
fb = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fb)

# queue 573 item 75: the band's densities run to 3.99x here (face-bands.py stops at 2.49x for a desktop window): a phone held sideways is 844 by 390 at 3x, and the SPIN face read 37.0 to 40.9 dB,
# the coin stacks 38.4 to 40.9, over 2.5x to 3.99x on a window 601 to 900 px wide. The 901 px and wider windows are not changed (this tool's rules hold from 900 px down).
fb.HI = 3.99

START = '/* tablet face bands: generated by tools/assets/tablet-face-bands.py (art queue 573 item 61b), do not edit by hand */'
END = '/* end of tablet face bands */'
FACE_END = fb.END
W_LO, W_HI, H_LO = 761, 900, 501
COND = f'(min-width: {W_LO}px) and (max-width: {W_HI}px) and (min-height: {H_LO}px)'
# kind: (CSS width, CSS height, CSS blur); the button is the same box at every width of the band, the sheen is 42 percent of it by 160 percent
BOXES = {'spin': (138.25, 74.0, 0.0), 'boost': (138.25, 74.0, 0.0), 'sheen': (58.05, 118.375, 2.0), 'sheenboost': (58.05, 118.375, 2.0),
         'coin': (29.7414, 29.7414, 0.0), 'coin1': (29.7414, 29.7414, 0.0), 'coin5': (29.7414, 29.7414, 0.0)}
BAR_KINDS = ('spin', 'boost', 'sheen', 'sheenboost')
# the TOTAL BET coin stacks are the same 29.7414 px square on every window 601 to 900 px wide at every height (queue 573 item 75: 89 device px at 3x at 601 by 320, 601 by 1000 and 900 by 1000,
# the box of class C of face-bands.py), so their band starts at 601, not 761
KIND_WLO = {'coin': 601, 'coin1': 601, 'coin5': 601}
# the windows at which the cascade is evaluated: the picks must be the same at all of them (no rule of these kinds cuts the band)
PROBES = [(800, 1000), (W_LO, H_LO), (W_HI, 1000), (W_HI, H_LO), (W_LO, 1000)]


# the height classes of the button kinds (and the logo's heights and width segments): a window 501 px high and up (items 61b and 61d) and 500 px high or less (item 71)
CLASSES = [
    {'name': 'tall', 'cond': COND, 'h': f'(min-height: {H_LO}px)', 'probes': PROBES, 'logo_h': (501, 600, 741, 780, 801, 850, 901, 1000), 'logo_segs': [(601, 680), (681, 760), (761, 814), (815, 900)],
     'coin_segs': [(601, 900, [(601, 501), (601, 1000), (750, 700), (900, 501), (900, 1000), (700, 1180)])]},
    {'name': 'low', 'cond': f'(min-width: {W_LO}px) and (max-width: {W_HI}px) and (max-height: 500px)', 'h': '(max-height: 500px)',
     'probes': [(800, 390), (W_LO, 320), (W_HI, 500), (W_LO, 500), (W_HI, 320), (844, 414)], 'logo_h': (320, 360, 390, 414, 450, 500), 'logo_segs': [(601, 680), (681, 760), (761, 814), (815, 900)],
     'coin_segs': [(601, 760, [(601, 320), (601, 500), (700, 400), (760, 500), (760, 320)]), (761, 900, [(761, 320), (761, 500), (844, 414), (900, 320), (900, 500)])]},
]


def variants(kind, cls):
    """[(condition, cascade probes)] for a kind in a height class. The button kinds have one (761 to 900 wide). The coin stacks have one in the `tall` class (601 to 900) and two in the `low` class:
    the hand-written rules for a window 500 px high or less differ at 760 and 761 px wide, and the picks must be the same at every probe of a variant."""
    if kind not in KIND_WLO:
        return [(f"(min-width: {W_LO}px) and (max-width: {W_HI}px) and {cls['h']}", cls['probes'])]
    return [(f"(min-width: {a}px) and (max-width: {b}px) and {cls['h']}", pr) for a, b, pr in cls['coin_segs']]


def natural(rules, kind, d, probes=None):
    picks = {fb.effective(rules, kind, W, H, d) for W, H in (probes or PROBES)}
    assert len(picks) == 1, f'{kind} at {d}x: the cascade differs across the band: {picks}'
    return picks.pop()


def build(rules, cls=None):
    cls = cls or CLASSES[0]
    out, stats = {}, {}
    for kind, (cw, ch, bl_css) in BOXES.items():
        pts = fb.breakpoints(rules, kind, cw, ch)
        rule_edges, box_edges = fb.edge_sets(rules, kind, cw, ch)
        near = lambda x, S: any(abs(x - e) < 1e-9 for e in S)
        out[kind], npoor_all, lowest_all = [], 0, 99.0
        for cond, probes in variants(kind, cls):
            poor = []
            for a, c in zip(pts, pts[1:]):
                mid = (a + c) / 2
                copy = natural(rules, kind, mid, probes)
                box = fb.box_of(cw, ch, mid)
                bls = (bl_css * mid, bl_css * a, bl_css * c) if bl_css else 0.0
                v = fb.reading(kind, copy, box, bl_css * mid)
                if bl_css and v < fb.TARGET + 4.0:
                    v = min(fb.reading(kind, copy, box, b) for b in bls)
                if v < fb.TARGET:
                    lx = near(a, rule_edges) and not near(a, box_edges) and natural(rules, kind, a, probes) == copy
                    rx = near(c, rule_edges) and not near(c, box_edges) and natural(rules, kind, c, probes) == copy
                    poor.append([a, c, copy, v, fb.best_copy(kind, box, bls), lx, rx])
            merged = []
            for p in poor:
                if merged and merged[-1][4] == p[4] and abs(merged[-1][1] - p[0]) < 1e-9:
                    merged[-1][1] = p[1]
                    merged[-1][3] = min(merged[-1][3], p[3])
                    merged[-1][6] = p[6]
                else:
                    merged.append(p)
            npoor_all += len(poor)
            lowest_all = min([lowest_all] + [p[3] for p in merged])
            out[kind] += [(a if (a <= fb.LO or lx) else fb.r5(a + 1e-5, True), c if (c >= fb.HI or rx) else fb.r5(c - 1e-5, False), t, cond) for a, c, copy, v, t, lx, rx in merged]
        stats[kind] = (npoor_all, len(out[kind]), lowest_all)
    return out, stats


def css_block(table):
    lines = [START]
    for kind, ents in table.items():
        for lo, hi, copy, cond in ents:
            lines.append(f"@media (min-resolution: {lo}dppx) and (max-resolution: {hi}dppx) and {cond} {{ {fb.KINDS[kind].get('gsel', fb.KINDS[kind]['sel'])} {{ background-image: url('../assets/machine/{copy}'); }} }}")
    lines.append(END)
    return '\n'.join(lines)


def worst_variant(rules, table, kind, d, cls=None, natural_only=False):
    """(the lowest reading over the kind's variants at density d, its copy): the table's rule where one holds (`natural_only` leaves the table out), else the cascade."""
    cls = cls or CLASSES[0]
    cw, ch, bl = BOXES[kind]
    box = fb.box_of(cw, ch, d)
    low = (99.0, None)
    for cond, probes in variants(kind, cls):
        copy = None
        if not natural_only:
            for lo, hi, c, ecnd in table[kind]:
                if ecnd == cond and lo <= d <= hi:
                    copy = c
                    break
        if copy is None:
            copy = natural(rules, kind, d, probes)
        low = min(low, (fb.reading(kind, copy, box, bl * d), copy), key=lambda x: x[0])
    return low


def model(rules, table, kind, d, cls=None, natural_only=False):
    return worst_variant(rules, table, kind, d, cls, natural_only)[0]


def is_limit(kind, d, copy):
    """The copy reads under 41 dB at the box and no copy of the kind reads more than 0.05 dB higher: the ladder (the master's own size and the copies' compression) is the limit, not the pick."""
    cw, ch, bl = BOXES[kind]
    box = fb.box_of(cw, ch, d)
    names = [f for f in os.listdir(fb.M) if fb.KINDS[kind]['copy'].match(f)]
    return fb.reading(kind, copy, box, bl * d) >= max(fb.reading(kind, f, box, bl * d) for f in names) - 0.05


GRID = [round(0.5 + 0.01 * i, 2) for i in range(200)]   # 0.5x to 2.49x
GEPS = 0.005
LOGO_RULES = []


def logo_css(W):
    w = min(0.30238 * W, 246.39)
    return w, w / 4


def seg_samples(wa, wb):
    return [wa] if wa >= 815 else sorted(set(range(wa, wb + 1, 10)) | {wb})


def logo_cond(wa, wb, cls):
    return f"(min-width: {wa}px) and (max-width: {wb}px) and {cls['h']}"


def top_extra(d):
    """The last cell's rule runs to 2.499, so the densities above its end sample (2.495 to 2.5) are read too."""
    return (2.4975, 2.499) if d >= 2.49 else ()


def logo_natural_ok(kind, wa, wb, d, cls):
    for W in seg_samples(wa, wb):
        for e in (d - GEPS, d, d + GEPS) + top_extra(d):
            box = fb.box_of(*logo_css(W), e)
            for H in cls['logo_h']:
                if fb.reading(kind, fb.effective(LOGO_RULES, kind, W, H, e), box) < fb.TARGET:
                    return False
    return True


def logo_names(kind):
    return sorted((f for f in os.listdir(fb.M) if fb.KINDS[kind]['copy'].match(f)), key=lambda f: (os.path.getsize(os.path.join(fb.M, f)), f))


def logo_ok(kind, wa, wb, d, f, lim):
    """The copy reads 41.5 dB at the centre of the cell and 41 dB at its two ends at every sampled width, and is within `lim` times the narrowest box (None: any)."""
    Ws = seg_samples(wa, wb)
    if lim is not None and fb.width_of(f) > lim * min(fb.box_of(*logo_css(W), d)[0] for W in Ws) + 1e-9:
        return False
    box = lambda W, e: fb.box_of(*logo_css(W), e)
    return all(fb.reading(kind, f, box(W, d)) >= fb.GOOD for W in Ws) and all(fb.reading(kind, f, box(W, e)) >= fb.TARGET for e in (d - GEPS, d + GEPS) + top_extra(d) for W in Ws)


def logo_choose(kind, wa, wb, d):
    for lim in (1.5, 2.0, None):
        for f in logo_names(kind):
            if logo_ok(kind, wa, wb, d, f, lim):
                return f
    Ws = seg_samples(wa, wb)
    return max(logo_names(kind), key=lambda f: min(fb.reading(kind, f, fb.box_of(*logo_css(W), d)) for W in Ws))


def logo_seq(a):
    """One kind and width segment, the grid walked upward: a copy stays while it is acceptable (so a run is one rule), and a cell whose natural pick reads well everywhere
    and whose current copy no longer fits gets no rule. -> [(d, copy or None, the copy's lowest reading at the cell's centre)]"""
    kind, ci, si = a
    wa, wb = CLASSES[ci]['logo_segs'][si]
    cur, out = None, []
    for d in GRID:
        natural_ok = logo_natural_ok(kind, wa, wb, d, CLASSES[ci])
        if cur and logo_ok(kind, wa, wb, d, cur, 1.5):
            pass
        elif natural_ok:
            cur = None
        else:
            cur = logo_choose(kind, wa, wb, d)
        out.append((d, cur, min(fb.reading(kind, cur, fb.box_of(*logo_css(W), d)) for W in seg_samples(wa, wb)) if cur else 99.0))
    return kind, ci, si, out


def logo_build(rules):
    """-> ({kind: [(lo, hi, copy, cond)]}, lowest reading the chosen copies leave at the grid, number of cells that get a rule)"""
    from multiprocessing import Pool
    global LOGO_RULES
    LOGO_RULES = rules
    with Pool(int(os.environ.get("FB_WORKERS", "4"))) as p:
        res = p.map(logo_seq, [(k, ci, si) for k in ('logo', 'logoboost') for ci, c in enumerate(CLASSES) for si in range(len(c['logo_segs']))], chunksize=1)
    out = {'logo': [], 'logoboost': []}
    lowest, cells = 99.0, 0
    for kind, ci, si, rows in res:
        wa, wb = CLASSES[ci]['logo_segs'][si]
        cur = None
        for d, f, v in rows:
            if f is None:
                cur = None
                continue
            cells += 1
            lowest = min(lowest, v)
            if cur and cur[2] == f and abs(cur[1] - d) < 0.0101:
                cur[1] = d
            else:
                cur = [d, d, f, logo_cond(wa, wb, CLASSES[ci])]
                out[kind].append(cur)
    for kind in out:
        out[kind] = [(fb.LO if lo <= fb.LO else round(lo - GEPS, 4), 2.499 if hi >= 2.49 else round(hi + GEPS, 4), f, c) for lo, hi, f, c in out[kind]]
    return out, lowest, cells


def logo_model(rules, table, kind, W, H, d):
    box = fb.box_of(*logo_css(W), d)
    for lo, hi, copy, cond in table[kind]:
        m = re.match(r'\(min-width: (\d+)px\) and \(max-width: (\d+)px\) and \((m[ai][nx])-height: (\d+)px\)', cond)
        h_ok = H >= int(m.group(4)) if m.group(3) == 'min' else H <= int(m.group(4))
        if lo <= d <= hi and int(m.group(1)) <= W <= int(m.group(2)) and h_ok:
            return fb.reading(kind, copy, box)
    return fb.reading(kind, fb.effective(rules, kind, W, H, d), box)


def logo_pair(a):
    kind, W = a
    low, n, lowest_at = 0, 0, (99.0, None)
    for H in (320, 390, 414, 500, 501, 740, 800, 900, 1000):
        for i in range(200 * 4):
            d = round(0.5 + 0.0025 * i, 4)
            v = logo_model(LOGO_RULES, LOGO_TABLE, kind, W, H, d)
            n += 1
            if v < fb.TARGET:
                low += 1
            if v < lowest_at[0]:
                lowest_at = (v, (W, H, d))
    return kind, W, low, n, lowest_at


LOGO_TABLE = {}


def logo_check(rules, table):
    """Every kind, every 7 px of width from 601 to 900, nine heights (320 to 1000), every 0.0025x from 0.5x to 2.4975x: (readings, under 41 dB, lowest and where)."""
    from multiprocessing import Pool
    global LOGO_RULES, LOGO_TABLE
    LOGO_RULES, LOGO_TABLE = rules, table
    jobs = [(k, W) for k in ('logo', 'logoboost') for W in list(range(601, 901, 7)) + [900]]
    with Pool(int(os.environ.get("FB_WORKERS", "4"))) as p:
        res = p.map(logo_pair, jobs)
    return sum(r[3] for r in res), sum(r[2] for r in res), min(r[4] for r in res)


def bar_box(kind, W, d):
    cw, ch = 0.87969 * W - 33.78, 66.0
    if kind in ('sheen', 'sheenboost'):
        return fb.box_of(0.42 * cw, 1.6 * ch, d), 2.0 * d
    return fb.box_of(cw, ch, d), 0.0


def bar_pair(args):
    kind, W, d = args
    copy = fb.effective(BAR_RULES, kind, W, 1000, d)
    box, bl = bar_box(kind, W, d)
    return kind, W, d, copy, box, fb.reading(kind, copy, box, bl)


BAR_RULES = []


def bar_check(rules):
    """The bar (601 to 760 px wide): every kind, widths 601, 640, 680, 720 and 760, every 0.05x from 0.5x to 3.99x: [(reading, kind, width, density, copy, box)] under the bar's reading."""
    from multiprocessing import Pool
    global BAR_RULES
    BAR_RULES = rules
    jobs = [(k, W, round(d / 100, 2)) for k in BAR_KINDS for W in (601, 640, 680, 720, 760) for d in range(50, 400, 5)]
    # densities inside the strips and holes queue 573 item 74 found between the hand-written bar rules (1.04x read 40.6 dB; a density between 1.09 and 1.1, 1.24 and 1.25, 1.49 and 1.5,
    # 2.19 and 2.2, 2.49 and 2.5, 2.999 and 3 or 3.49 and 3.5 matched no bar rule)
    jobs += [(k, W, d) for k in BAR_KINDS for W in (601, 680, 760) for d in BAR_EXTRA]
    with Pool(int(os.environ.get("FB_WORKERS", "4"))) as p:
        res = p.map(bar_pair, jobs, chunksize=64)
    return len(res), sorted((r[5], r[0], r[1], r[2], r[3], r[4]) for r in res if r[5] < fb.TARGET), min(r[5] for r in res)


BAR_EXTRA = [1.0375, 1.04, 1.045, 1.0499, 1.0905, 1.0995, 1.2405, 1.2495, 1.4905, 1.4995, 2.1905, 2.1995, 2.4905, 2.4995, 2.9995, 3.4905, 3.4995]


def bar_holes(rules):
    """Densities from 0.5x to 3.99x (every 0.0005x) at which the bar's picked copy is not a bar copy (`-bar-`, or `-sbar-` for the sideways windows), at widths 601, 680 and 760 and heights 320, 501 and 1000: the count."""
    n = 0
    for kind in ('spin', 'boost'):
        for W in (601, 680, 760):
            for H in (320, 501, 1000):
                for i in range(6980):
                    c = fb.effective(rules, kind, W, H, round(0.5 + 0.0005 * i, 4))
                    if '-bar-' not in c and '-sbar-' not in c:   # the sideways bar copies of queue 573 item 129 are named spin-gem-sbar-<width>
                        n += 1
    return n


def main():
    path = os.path.join(ROOT, 'css', 'scene.css')
    css = open(path).read()
    block_re = re.compile(re.escape(START) + r'.*?' + re.escape(END), re.S)
    # the cascade without this block and without the face bands block (its rules hold from 901 px up, so none reaches this band, and its density edges would only cut the intervals)
    rules = fb.parse(re.sub(re.escape(fb.START) + r'.*?' + re.escape(fb.END), '', block_re.sub('', css), flags=re.S))
    table, runs = {k: [] for k in BOXES}, []
    for cls in CLASSES:
        ctable, cstats = build(rules, cls)
        for k, ents in ctable.items():
            table[k] += ents
        runs.append((cls, cstats))
    ltable, llowest, lcells = logo_build(rules)
    table.update(ltable)
    print(f'# logo: {lcells} grid cells (0.01x, per width segment) need a rule, {len(ltable["logo"])} and {len(ltable["logoboost"])} rules; the chosen copies read {llowest:.1f} dB or better at the grid', file=sys.stderr)
    bad = 0
    for cls, stats in runs:
      for kind, (n, m, v) in stats.items():
        label = f"{kind} ({cls['name']})"
        print(f'# {label}: {n} natural intervals under {fb.TARGET:g} dB (lowest {v:.1f}), {m} rules', file=sys.stderr)
        cw, ch, bl = BOXES[kind]
        edges = fb.breakpoints(rules, kind, cw, ch)
        before = after = strips = limits = 0
        limit_low = 99.0
        d = fb.LO
        while d <= fb.HI + 1e-9:
            if model(rules, table, kind, d, cls, natural_only=True) < fb.TARGET:
                before += 1
            v, vcopy = worst_variant(rules, table, kind, d, cls)
            if v < fb.TARGET:
                if min(abs(d - e) for e in edges) <= 2.5e-5:
                    strips += 1
                elif is_limit(kind, d, vcopy):
                    limits += 1
                    limit_low = min(limit_low, v)
                else:
                    after += 1
            d = round(d + 0.0001, 6)
        print(f'# {label}: densities (step 0.0001) under {fb.TARGET:g} dB: {before} before, {after} after, {strips} more at interval edges, {limits} ladder limit (best copy, lowest {limit_low:.1f})', file=sys.stderr)
        bad += after
        for d in fb.COMMON:
            if model(rules, table, kind, d, cls) < fb.TARGET:
                print(f'# {label} reads under {fb.TARGET:g} dB at the common density {d}', file=sys.stderr)
                bad += 1
    if '--check' in sys.argv:
        n, low, lowest = bar_check(rules)
        print(f'# bar, 601 to 760 px wide: {n} readings, {len(low)} under {fb.TARGET:g} dB (lowest {lowest:.1f})', file=sys.stderr)
        for r in low[:10]:
            print(f'# bar reads {r[0]:.1f} dB: {r[1]} at width {r[2]}, {r[3]}x, {r[4]} at {r[5]}', file=sys.stderr)
        bad += len(low)
        holes = bar_holes(rules)
        print(f'# bar, 601 to 760 px wide: {holes} densities (every 0.0005x from 0.5x to 3.99x, three widths, three heights) draw a copy that is not a bar copy', file=sys.stderr)
        bad += holes
        n, under, (lv, at) = logo_check(rules, table)
        print(f'# logo, 601 to 900 px wide: {n} readings (every 7 px, nine heights, 0.0025x), {under} under {fb.TARGET:g} dB (lowest {lv:.1f} at {at})', file=sys.stderr)
        bad += under
    block = css_block(table)
    if '--write' in sys.argv:
        if START in css:
            css = block_re.sub(lambda m: block, css)
        else:
            assert css.count(FACE_END) == 1, 'face bands end marker not found'
            css = css.replace(FACE_END, FACE_END + '\n' + block)
        open(path, 'w').write(css)
        print('wrote css/scene.css', file=sys.stderr)
    else:
        print(block)
    if '--check' in sys.argv:
        m = block_re.search(css)
        if not m or m.group(0) != block:
            print('css/scene.css differs from the generated block', file=sys.stderr)
            sys.exit(1)
        if bad:
            sys.exit(1)


if __name__ == '__main__':
    main()
