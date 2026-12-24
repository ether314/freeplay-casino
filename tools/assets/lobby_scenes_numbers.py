# Lobby scenes for the eight number-tile puzzles (tools/assets/lobby_covers.py renders them; G is tools/assets/game-covers.py). Large lacquered
# tiles arranged to show each game's idea, in place of a snapshot of its board with its small print.
import math

from lobby_common import arrow, cone, pad, rod, slab, tile


def stacksort(G):
    """Tiles still in the stack, and the ones already drawn out into order."""
    G.studio(14, 9.2, (0, 0, 1.9))
    pad(G, 8.9, 3.0, "#5a3a10")
    for x in (-3.95, -2.25):
        G.box((0.16, 0.7, 3.7), G.brass(), (x, 0, 2.05), round_=0.06)
    for i, n in enumerate((5, 4, 6)):
        tile(G, n, (-3.1, 0, 0.78 + i * 1.12), 1.5, 1.05, "#f3ead2")
    for i, n in enumerate((1, 2, 3)):
        tile(G, n, (-0.35 + i * 1.6, 0, 1.15), 1.42, 1.85, "#3fd08a")
    arrow(G, (-2.6, -0.2, 3.95), (-0.35, -0.2, 2.45), 0.14, G.gold(0.16), via=((-1.0, -0.2, 3.85),))


def tangle(G):
    """Five shuffled tiles, with a cord over every pair that stands the wrong way round."""
    G.studio(10, 8.8, (0, 0, 2.0))
    pad(G, 8.4, 2.8, "#142c5a")
    xs = [-3.2, -1.6, 0.0, 1.6, 3.2]
    for x, n in zip(xs, (2, 4, 1, 3, 5)):
        tile(G, n, (x, 0, 1.2), 1.38, 1.9, "#f3ead2")
    cords = (((0, 2), 3.5, "#ff5468"), ((1, 2), 2.8, "#ffc83a"), ((1, 3), 4.1, "#34c8ff"))
    for (a, b), top, color in cords:
        m = G.mat(color, 0.25, coat=0.8, emit=0.35)
        G.tube([(xs[a], 0, 2.15), (xs[a] + 0.35, -0.1, (2.15 + top) / 2 + 0.2), ((xs[a] + xs[b]) / 2, -0.1, top), (xs[b] - 0.35, -0.1, (2.15 + top) / 2 + 0.2),
                (xs[b], 0, 2.15)], 0.085, m)
        for i in (a, b):
            G.sphere(0.15, m, (xs[i], 0, 2.2))


def longestclimb(G):
    """A shuffled row where the longest climb is lifted out in gold, each step higher than the last."""
    G.studio(12, 9.4, (0, 0, 1.95))
    pad(G, 9.1, 2.8, "#14245a")
    lift = 0
    for i, (n, climbs) in enumerate(((2, True), (8, False), (4, True), (1, False), (5, True), (9, True))):
        x = (i - 2.5) * 1.48
        if climbs:
            h = 0.25 + lift * 0.6
            G.box((1.28, 0.9, h), G.walnut(), (x, 0, 0.2 + h / 2), round_=0.06)
            tile(G, n, (x, 0, 0.2 + h + 0.82), 1.3, 1.62, "#ffc83a")
            lift += 1
        else:
            tile(G, n, (x, 0, 1.0), 1.18, 1.5, "#8c9ac0")
    arrow(G, (-3.8, -0.4, 2.55), (2.3, -0.4, 4.25), 0.1, G.mat("#48e08a", 0.2, coat=1.0, emit=0.45))


def subsetsum(G):
    """Three tiles that add to the target on its gold medal."""
    G.studio(14, 9.4, (0, 0, 1.75))
    pad(G, 9.1, 3.0, "#0e5a48")
    for x, n, color in ((-3.55, 5, "#b888ff"), (-1.65, 1, "#ffc83a"), (0.25, 4, "#5ac8f0")):
        tile(G, n, (x, 0, 1.2), 1.3, 1.85, color)
    cream = G.lacquer("#fff6e0", 0.2)
    for x in (-2.6, -0.7):
        G.text("+", 0.95, cream, (x, -0.3, 1.25), (90, 0, 0), depth=0.08)
    G.text("=", 1.0, cream, (1.4, -0.3, 1.25), (90, 0, 0), depth=0.08)
    G.cyl(1.35, 0.35, G.gold(0.18), (3.15, 0, 1.75), (90, 0, 0), round_=0.08)
    G.ring(1.1, 0.07, G.brass(), (3.15, -0.2, 1.75), (90, 0, 0))
    G.text("10", 1.2, G.lacquer("#3a1c00"), (3.15, -0.24, 1.75), (90, 0, 0), depth=0.05)


def cyclecount(G):
    """Five tiles on a table and the loops they make: one of three, one of two."""
    G.studio(56, 9.0, (0, 0.05, 0.3))
    pad(G, 8.6, 5.0, "#6a1030")
    spots = {3: (-2.6, 1.25), 4: (-3.25, -1.15), 5: (-0.55, -0.55), 1: (2.0, 1.15), 2: (2.75, -1.1)}
    for n, (x, y) in spots.items():
        slab(G, n, (x, y, 0.45), 1.35, "#ffc83a" if n in (3, 4, 5) else "#5ac8f0")

    def link(a, b, color):
        (ax, ay), (bx, by) = spots[a], spots[b]
        dx, dy = bx - ax, by - ay
        far = math.hypot(dx, dy)
        ux, uy = dx / far, dy / far
        bow = 0.55
        arrow(G, (ax + ux * 0.8 - uy * 0.25, ay + uy * 0.8 + ux * 0.25, 0.75), (bx - ux * 0.85 - uy * 0.25, by - uy * 0.85 + ux * 0.25, 0.75), 0.11,
              G.mat(color, 0.25, coat=0.8, emit=0.35), via=(((ax + bx) / 2 - uy * bow, (ay + by) / 2 + ux * bow, 0.95),))

    for a, b in ((3, 5), (5, 4), (4, 3)):
        link(a, b, "#fff0b0")
    for a, b in ((1, 2), (2, 1)):
        link(a, b, "#c8f0ff")


def zigzag(G):
    """Six bars of different heights and the gold line that turns at their tops."""
    G.studio(10, 9.0, (0, 0, 2.35))
    pad(G, 8.6, 2.8, "#3c4a0c")
    bars = (3, 4, 6, 1, 2, 5)
    tops = []
    for i, n in enumerate(bars):
        x, h = (i - 2.5) * 1.38, 0.45 + n * 0.52
        turn = n in (6, 1)
        G.box((1.1, 0.9, h), G.lacquer("#ff5c9c" if turn else "#ffc83a", 0.12), (x, 0, 0.2 + h / 2), round_=0.14)
        G.text(str(n), 0.66, G.lacquer("#241406"), (x, -0.47, 0.2 + h - 0.45), (90, 0, 0), depth=0.03)
        tops.append((x, -0.1, 0.2 + h + 0.38))
    wire = G.mat("#fff4d0", 0.2, metal=0.6, emit=0.7)
    for a, b in zip(tops, tops[1:]):
        rod(G, a, b, 0.09, wire)
    for p in tops:
        G.sphere(0.23, G.gold(0.14), p)


def tilespiral(G):
    """A three by three board and the spiral it is read in, a gold path winding to the middle."""
    G.studio(58, 8.8, (0, -0.05, 0.35))
    G.box((5.3, 5.3, 0.3), G.walnut(), (0, 0, 0.15), round_=0.2)
    G.tube([(x, y, 0.31) for x, y in G.rounded_rect(5.2, 5.2, 0.3)], 0.06, G.brass(), cyclic=True, smooth=False)
    order = ((0, 0), (0, 1), (0, 2), (1, 2), (2, 2), (2, 1), (2, 0), (1, 0), (1, 1))
    values = (6, 7, 3, 9, 5, 1, 8, 2, 4)
    spots = []
    for (r, c), n in zip(order, values):
        x, y = (c - 1) * 1.68, (1 - r) * 1.68
        slab(G, n, (x, y, 0.55), 1.46, "#7ae0c8" if (r, c) != (1, 1) else "#ffc83a", size=0.88, dy=0.14)
        spots.append((x - 0.5, y - 0.5, 0.86))  # the tile's near left corner, clear of its number
    wire = G.mat("#ff7a3a", 0.25, coat=0.8, emit=0.6)
    for a, b in zip(spots, spots[1:]):
        rod(G, a, b, 0.085, wire)
    for p in spots[:-1]:
        G.sphere(0.13, wire, p)
    last = spots[-1]
    cone(G, (last[0] - 0.1, last[1], last[2]), (1, 0, 0), 0.27, 0.45, wire)


def magicsquare(G):
    """The magic square itself, one through nine, with its fifteen."""
    G.studio(52, 9.0, (0.6, -0.05, 0.4))
    G.box((5.3, 5.3, 0.4), G.walnut(), (-0.8, 0, 0.2), round_=0.2)
    G.tube([(x - 0.8, y, 0.42) for x, y in G.rounded_rect(5.2, 5.2, 0.3)], 0.07, G.gold(0.2), cyclic=True, smooth=False)
    for r, row in enumerate(((2, 7, 6), (9, 5, 1), (4, 3, 8))):
        for c, n in enumerate(row):
            slab(G, n, (-0.8 + (c - 1) * 1.68, (1 - r) * 1.68, 0.68), 1.48, "#ffc83a" if r == 1 else "#f3ead2", size=1.0)
    G.cyl(1.05, 0.5, G.gold(0.18), (3.45, -0.2, 0.3), round_=0.1)
    G.cyl(0.84, 0.08, G.lacquer("#fff6e0", 0.3), (3.45, -0.2, 0.57))
    G.text("15", 0.92, G.lacquer("#3a1c00"), (3.45, -0.2, 0.625), depth=0.02)


SCENES = {
    "stacksort": ("#d8a040", "#2e1c04", stacksort),
    "tangle": ("#4888d0", "#061a38", tangle),
    "longestclimb": ("#4870c8", "#08143a", longestclimb),
    "subsetsum": ("#40c0a0", "#032c24", subsetsum),
    "cyclecount": ("#d04860", "#32060e", cyclecount),
    "zigzag": ("#a0b838", "#1e2604", zigzag),
    "tilespiral": ("#d09048", "#2e1a04", tilespiral),
    "magicsquare": ("#70c040", "#102c04", magicsquare),
}
