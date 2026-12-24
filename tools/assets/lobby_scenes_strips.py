# Lobby scenes for the puzzles whose board is a strip or a small grid (tools/assets/lobby_covers.py renders them; G is tools/assets/game-covers.py):
# a few large tiles, lamps and tokens that show the game's move, in place of a snapshot of a thin row in an empty sunburst.
import math

from lobby_common import arrow, block, mark, outline, pad, rod, slab, tile


def frame(G, w, d, body, at=(0, 0)):
    """A tray lying flat with a gold edge; its top is at z = 0.3."""
    G.box((w, d, 0.3), body, (at[0], at[1], 0.15), round_=0.2)
    G.tube([(x + at[0], y + at[1], 0.31) for x, y in G.rounded_rect(w - 0.12, d - 0.12, 0.3)], 0.07, G.gold(0.2), cyclic=True, smooth=False)


def glow(G, color, strength=1.6):
    return G.mat(color, 0.15, coat=1.0, emit=strength)


def bitflip(G):
    """Nine bulbs in a tray, the plus that one press lights."""
    G.studio(54, 9.0, (0, -0.1, 0.45))
    frame(G, 7.4, 5.7, G.lacquer("#241430", 0.25))
    for c in range(3):
        for r in range(3):
            x, y = (c - 1) * 2.25, (1 - r) * 1.76
            on = c == 1 or r == 1
            G.cyl(0.84, 0.24, G.gold(0.2), (x, y, 0.42), round_=0.08)
            G.sphere(0.68, glow(G, "#ffb414", 1.25) if on else G.lacquer("#4a4468", 0.08), (x, y, 0.56), (1, 1, 0.7))
    G.ring(0.92, 0.09, glow(G, "#ffffff", 1.2), (0, 0, 0.6))


def tileflip(G):
    """Face-down tiles and the three turned over: a pair of stars and a crown."""
    G.studio(54, 9.4, (0, -0.1, 0.45))
    frame(G, 9.0, 5.2, G.textured(G.mat("#14306a", 0.9, spec=0.1), 40, 0.25))
    crown = [(-0.55, -0.45), (0.55, -0.45), (0.66, 0.48), (0.28, 0.08), (0, 0.6), (-0.28, 0.08), (-0.66, 0.48)]
    up = {(0, 1): "star", (2, 0): "crown", (3, 1): "star"}
    for c in range(4):
        for r in range(2):
            x, y = (c - 1.5) * 2.12, (0.5 - r) * 2.4
            if (c, r) in up:
                G.box((1.8, 2.05, 0.3), G.lacquer("#fff6e0", 0.2), (x, y, 0.9), round_=0.16)
                pts = G.star_points(0.78, 0.35) if up[c, r] == "star" else crown
                G.prism(pts, 0.16, G.gold(0.2) if up[c, r] == "star" else G.lacquer("#e02878", 0.1), (x, y, 1.05), round_=0.04)
            else:
                G.box((1.8, 2.05, 0.3), G.lacquer("#6a38d0", 0.14), (x, y, 0.46), round_=0.16)
                G.tube([(px + x, py + y, 0.62) for px, py in G.rounded_rect(1.45, 1.7, 0.2)], 0.05, G.gold(0.2), cyclic=True, smooth=False)
                G.text("?", 1.15, G.lacquer("#ffe070", 0.2), (x, y, 0.63), depth=0.04)


def switchgrid(G):
    """A steel switchboard of square keys, the last few still lit."""
    G.studio(52, 9.0, (0, -0.1, 0.45))
    frame(G, 6.6, 6.0, G.steel(0.45))
    lit = {(1, 1), (1, 2), (2, 2), (3, 2), (2, 3)}
    for c in range(4):
        for r in range(4):
            x, y = (c - 1.5) * 1.5, (1.5 - r) * 1.38
            on = (c, r) in lit
            G.box((1.3, 1.2, 0.2), G.lacquer("#141220", 0.3), (x, y, 0.38), round_=0.08)
            G.box((1.08, 0.98, 0.5 if on else 0.34), glow(G, "#ff8a08", 1.35) if on else G.lacquer("#3a4a8a", 0.12), (x, y, 0.68 if on else 0.6), round_=0.18)
    for x in (-3.0, 3.0):
        for y in (-2.7, 2.7):
            G.sphere(0.17, G.gold(0.15), (x, y, 0.34))


def symmetrygrid(G):
    """A grid that matches itself across the golden mirror."""
    G.studio(10, 9.6, (0, 0, 2.6))
    G.box((5.2, 0.4, 5.1), G.walnut(), (0, 0.35, 2.65), round_=0.16)
    on = {(0, 0), (2, 0), (1, 1), (0, 2), (1, 2), (2, 2)}
    for c in range(3):
        for r in range(3):
            x, z = (c - 1) * 1.6, 4.22 - r * 1.57
            G.box((1.4, 0.45, 1.38), glow(G, "#ffc01c", 0.9) if (c, r) in on else G.lacquer("#3a2a70", 0.12), (x, 0, z), round_=0.2)
    mirror = G.mat("#9ae8ff", 0.05, metal=0.4, emit=0.9)
    rod(G, (0, -0.55, 0.15), (0, -0.55, 5.45), 0.07, mirror)
    for z in (0.15, 5.45):
        G.sphere(0.17, G.gold(0.15), (0, -0.55, z))
    ink = G.lacquer("#ffffff", 0.2)
    for s in (-1, 1):
        arrow(G, (s * 3.0, -0.2, 3.6), (s * 3.0, -0.2, 1.7), 0.14, ink, via=((s * 3.95, -0.2, 2.65),))


def latincheck(G):
    """One, two and three in every row and column: a finished Latin square and its tick."""
    G.studio(52, 9.4, (0.45, -0.1, 0.45))
    frame(G, 5.9, 5.9, G.walnut(), (-0.9, 0))
    kinds = (("#ff6478", "circle"), ("#3cd088", "square"), ("#58a8ff", "triangle"))
    for r in range(3):
        for c in range(3):
            n = (r + c) % 3
            x, y = -0.9 + (c - 1) * 1.83, (1 - r) * 1.83
            G.box((1.62, 1.62, 0.5), G.lacquer(kinds[n][0], 0.12), (x, y, 0.55), round_=0.2)
            ink = G.lacquer("#181024", 0.3)
            G.prism(outline(kinds[n][1], 0.46), 0.06, ink, (x - 0.38, y + 0.4, 0.8), round_=0.02)
            G.text(str(n + 1), 1.0, ink, (x + 0.12, y - 0.16, 0.82), depth=0.03)
    G.cyl(1.0, 0.45, G.gold(0.18), (3.45, -0.4, 0.3), round_=0.12)
    G.tube([(2.9, -0.38, 0.66), (3.3, -0.8, 0.66), (4.05, 0.12, 0.66)], 0.15, G.lacquer("#0a8a40", 0.1), smooth=False)


def slidepuzzle(G):
    """Five numbered tiles in their tray, one sliding into the gap."""
    G.studio(52, 9.0, (0, -0.1, 0.45))
    frame(G, 7.7, 5.5, G.walnut())
    G.box((7.0, 4.8, 0.08), G.mat("#1c0e06", 0.7), (0, 0, 0.32), round_=0.02)
    for n, x, y, color in ((1, -2.32, 1.18, "#ffd060"), (2, 0.0, 1.18, "#58e0a0"), (3, 2.32, 1.18, "#68b0ff"), (4, -2.32, -1.18, "#ff7888"), (5, 0.72, -1.18, "#c898ff")):
        slab(G, n, (x, y, 0.64), 2.14, color, size=1.4)
    way = glow(G, "#fff0a0", 0.8)
    arrow(G, (1.95, -1.18, 0.6), (3.15, -1.18, 0.6), 0.17, way)


def chainreact(G):
    """A run of three popping out of the row, the cells either side about to close up."""
    G.studio(10, 9.8, (0, 0, 2.3))
    pad(G, 9.5, 2.8, "#4a2a06")
    for x, color, kind in ((-3.85, "#48d8a0", "square"), (3.85, "#ff7090", "circle")):
        block(G, (x, 0, 1.15), 1.45, 1.8, color, kind)
    blue = G.lacquer("#38a8ff", 0.08)
    for x, z, lean in ((-1.85, 2.45, -16), (0.0, 3.2, 0), (1.85, 2.45, 16)):
        holder = G.link(G.bpy.data.objects.new("popped", None))
        G.box((1.5, 0.5, 1.75), blue, (0, 0, 0), round_=0.22).parent = holder
        mark(G, "triangle", (0, -0.25, 0), 0.95, G.lacquer("#0a1c48", 0.3)).parent = holder
        holder.location = (x, -0.2, z)
        holder.rotation_euler = (0, math.radians(lean), 0)
    spark = glow(G, "#ffe878", 1.1)
    for x, z, q in ((-2.9, 4.0, 0.46), (2.9, 3.95, 0.4), (-1.15, 4.45, 0.28), (1.3, 4.5, 0.34), (-0.95, 1.25, 0.5), (0.9, 1.1, 0.4), (0.0, 0.7, 0.28)):
        G.prism(G.star_points(q, q * 0.4), 0.12, spark, (x, -0.3, z), (90, 0, 0), round_=0.02)
    for s in (-1, 1):
        arrow(G, (s * 3.85, -0.4, 2.65), (s * 2.95, -0.4, 1.2), 0.13, G.lacquer("#ffffff", 0.2), via=((s * 3.45, -0.4, 2.2),))


def cheapestroute(G):
    """A grid of tolls and the cheapest way drawn from one corner to the other."""
    G.studio(56, 9.0, (0, -0.1, 0.45))
    frame(G, 6.2, 5.9, G.textured(G.mat("#1a4a1a", 0.9, spec=0.1), 40, 0.25))
    tolls = ((1, 1, 3), (3, 1, 2), (2, 1, 1))
    route = ((0, 0), (0, 1), (1, 1), (2, 1), (2, 2))  # (row, column)
    for r in range(3):
        for c in range(3):
            x, y = (c - 1) * 1.88, (1 - r) * 1.8
            slab(G, tolls[r][c], (x, y, 0.5), 1.6, "#ffd24a" if (r, c) in route else "#f3ead2", size=0.95)
    spots = [((c - 1) * 1.88 - 0.55, (1 - r) * 1.8 - 0.5, 0.82) for r, c in route]  # each tile's near left corner, clear of its number
    red = glow(G, "#ff2a40", 0.5)
    for a, b in zip(spots, spots[1:]):
        rod(G, a, b, 0.12, red)
    for p in spots:
        G.sphere(0.19, red, p)
    for x, y, n in ((-3.85, 1.0, 5), (3.85, -0.9, 3)):
        for i in range(n):
            G.cyl(0.55, 0.17, G.gold(0.18), (x, y, 0.1 + i * 0.19), round_=0.04)


def domino(G, x, z, left, right, lean):
    kinds = {"A": ("#ff6478", "circle"), "B": ("#48b8ff", "triangle"), "C": ("#58d878", "square")}
    holder = G.link(G.bpy.data.objects.new("domino", None))
    G.box((2.35, 0.42, 1.55), G.ivory(), (0, 0, 0), round_=0.18).parent = holder
    G.box((0.07, 0.04, 1.3), G.brass(), (0, -0.22, 0), round_=0.01).parent = holder
    for s, name in ((-1, left), (1, right)):
        color, kind = kinds[name]
        G.box((0.96, 0.14, 1.24), G.lacquer(color, 0.12), (s * 0.57, -0.2, 0), round_=0.12).parent = holder
        mark(G, kind, (s * 0.57, -0.27, 0), 0.62, G.lacquer("#181024", 0.3), depth=0.06).parent = holder
    holder.location = (x, 0, z)
    holder.rotation_euler = (0, math.radians(lean), 0)


def dominolinks(G):
    """Three dominoes whose ends match, chained with gold links."""
    G.studio(12, 9.6, (0, 0, 2.25))
    pad(G, 9.3, 2.8, "#241458")
    domino(G, -3.1, 1.75, "C", "A", -10)
    domino(G, 0.0, 3.05, "A", "B", 0)
    domino(G, 3.1, 1.75, "B", "C", 10)
    gold = G.gold(0.14)
    for s in (-1, 1):
        for t, turn in ((0.18, 90), (0.5, 20), (0.82, 90)):
            x, z = s * (2.35 - 1.3 * t), 2.74 + t
            G.ring(0.28, 0.09, gold, (x, -0.45, z), (turn, -s * 38, 0))
    for x in (-3.1, 0.0, 3.1):
        G.cyl(0.45, 0.85 if x else 2.1, G.walnut(), (x, 0.1, 0.6 if x else 1.22), round_=0.08)


def lantern(G, x, z, color, lit, k=1.0):
    body = glow(G, color, 0.95) if lit else G.lacquer("#40345a", 0.3)
    G.sphere(0.78 * k, body, (x, 0, z), (1, 1, 1.08))
    gold = G.gold(0.2)
    for dz, R in ((-0.42, 0.66), (0.0, 0.775), (0.42, 0.66)):
        G.ring(R * k, 0.028 * k, gold, (x, 0, z + dz * k))
    for s in (-1, 1):
        G.cyl(0.4 * k, 0.24 * k, gold, (x, 0, z + s * 0.9 * k), round_=0.06)
    rod(G, (x, 0, z - 1.0 * k), (x, 0, z - 1.4 * k), 0.05 * k, gold)
    G.cyl(0.17 * k, 0.45 * k, G.mat("#e82840" if lit else "#6a5a80", 0.5), (x, 0, z - 1.55 * k), round_=0.04, r2=0.07 * k)


def lanternrow(G):
    """Lanterns on their cord, some lit, and the dark gap framed."""
    G.studio(8, 9.6, (0, 0, 2.55))
    cord = [(-4.9, 0, 4.85), (-2.4, 0, 4.4), (0.0, 0, 4.25), (2.4, 0, 4.4), (4.9, 0, 4.85)]
    G.tube(cord, 0.06, G.brass())
    drop = (4.45, 4.3, 4.25, 4.3, 4.45)
    for i, (lit, color) in enumerate(((True, "#ff3418"), (False, ""), (False, ""), (True, "#ffaa10"), (True, "#ff2070"))):
        x = (i - 2) * 1.86
        rod(G, (x, 0, drop[i]), (x, 0, 3.45), 0.035, G.brass())
        lantern(G, x, 2.5, color, lit)
    G.tube([(x - 0.93, -0.3, z + 2.45) for x, z in G.rounded_rect(3.6, 3.0, 0.5)], 0.075, glow(G, "#58c8ff", 1.2), cyclic=True, smooth=False)


def mirrorrun(G):
    """A row that reads the same both ways, lit gold either side of its middle."""
    G.studio(14, 9.8, (0, 0, 2.15))
    pad(G, 9.5, 2.8, "#5a0c38")
    cells = (("#58d878", "square"), ("#ffc02a", "circle"), ("#ffc02a", "triangle"), ("#ffc02a", "circle"), ("#ff7aa0", "diamond"))
    for i, (color, kind) in enumerate(cells):
        x = (i - 2) * 1.83
        run = 1 <= i <= 3
        z = 1.75 if run else 1.15
        if run:
            G.box((1.5, 0.8, 0.55), G.walnut(), (x, 0, 0.45), round_=0.08)
        block(G, (x, 0, z), 1.55, 1.9, color, kind)
    mirror = G.mat("#c8f4ff", 0.05, metal=0.5, emit=0.9)
    rod(G, (0, -0.45, 2.85), (0, -0.45, 4.55), 0.07, mirror)
    for s in (-1, 1):
        arrow(G, (s * 0.25, -0.4, 3.85), (s * 2.35, -0.4, 3.05), 0.13, G.gold(0.14), via=((s * 1.45, -0.4, 3.95),))


def gapfill(G):
    """Three numbers standing on the line and the gaps between them spanned."""
    G.studio(14, 9.6, (0, 0, 2.15))
    pad(G, 9.3, 2.8, "#1c1460")
    G.box((8.8, 0.9, 0.5), G.maple(), (0, 0, 0.45), round_=0.1)
    ink = G.lacquer("#2a1204", 0.3)
    for i in range(9):
        x = (i - 4) * 1.02
        G.box((0.08, 0.06, 0.22), ink, (x, -0.46, 0.56), round_=0)
        G.text(str(i + 1), 0.34, ink, (x, -0.47, 0.34), (90, 0, 0), depth=0.015)
    places = ((-3.06, 2, "#e8284a"), (0.0, 5, "#ffc020"), (3.06, 8, "#18a8f0"))
    for x, n, color in places:
        rod(G, (x, 0, 0.6), (x, 0, 1.6), 0.11, G.steel())
        G.cyl(0.86, 0.45, G.lacquer(color, 0.1), (x, 0, 2.2), (90, 0, 0), round_=0.14)
        G.text(str(n), 1.05, G.lacquer("#ffffff" if n != 5 else "#2a1204", 0.2), (x, -0.25, 2.2), (90, 0, 0), depth=0.05)
    for a in (-3.06, 0.0):
        G.tube([(a + 0.15, -0.2, 3.15), (a + 0.8, -0.2, 3.8), (a + 1.53, -0.2, 3.98), (a + 2.26, -0.2, 3.8), (a + 2.91, -0.2, 3.15)], 0.08, glow(G, "#7af0c0", 0.8))
        tile(G, 3, (a + 1.53, -0.3, 3.98), 0.82, 0.82, "#fff6e0", thick=0.2)


def multiplierduo(G):
    """The prize card times the multiplier card."""
    G.studio(14, 9.4, (0, 0, 2.3))
    pad(G, 9.1, 3.0, "#141460")
    for x, label, color, turn in ((-2.55, "×2.4", "#ffc83a", -7), (2.55, "×10", "#fff6e0", 7)):
        G.box((3.0, 0.35, 3.9), G.gold(0.2), (x, 0.08, 2.35), (0, turn, 0), round_=0.3)
        tile(G, label, (x, -0.1, 2.35), 2.7, 3.6, color, rot=(0, turn, 0), thick=0.3, size=1.55)
    cross = G.lacquer("#ff3458", 0.08)
    for turn in (45, -45):
        G.box((0.42, 0.45, 1.85), cross, (0, -0.5, 2.3), (0, turn, 0), round_=0.16)
    for x, z, q in ((0.0, 4.1, 0.42), (0.0, 0.75, 0.3)):
        G.prism(G.star_points(q, q * 0.45), 0.14, G.gold(0.16), (x, -0.3, z), (90, 0, 0), round_=0.02)


def ladder(G):
    """A wooden ladder leaning up through its rising multipliers, a coin two rungs up."""
    G.studio(12, 10.0, (0, 0, 2.75))
    pad(G, 9.5, 3.0, "#24186a")
    wood, gold = G.maple(), G.gold(0.18)
    lo, hi = (-3.3, 0.35), (1.95, 5.1)
    for dx, y in ((-0.62, -0.55), (0.62, 0.55)):
        rod(G, (lo[0] + dx, y, lo[1]), (hi[0] + dx, y, hi[1]), 0.15, wood)
        G.sphere(0.2, gold, (hi[0] + dx, y, hi[1]))
    for i, label in enumerate(("1.2×", "1.5×", "1.8×", "2.3×", "2.9×")):
        t = 0.1 + i * 0.2
        x, z = lo[0] + (hi[0] - lo[0]) * t, lo[1] + (hi[1] - lo[1]) * t
        rod(G, (x - 0.62, -0.55, z), (x + 0.62, 0.55, z), 0.13, G.walnut() if i > 1 else gold)
        tile(G, label, (x + 2.55, -0.3, z), 1.55, 0.82, "#ffc83a" if i < 2 else "#f3ead2", thick=0.18, size=0.5)
    G.coin(0.78, (-1.7, -0.75, 2.55), (90, 0, 0), "*")


def ladderclimb(G):
    """Five rails, the rungs between them and the gold walk down to where it ends."""
    G.studio(8, 9.6, (0, 0, 2.55))
    G.box((9.2, 0.35, 5.1), G.lacquer("#0c3a44", 0.3), (0, 0.4, 2.7), round_=0.16)
    brass = G.brass()
    xs = [(i - 2) * 1.95 for i in range(5)]
    for x in xs:
        rod(G, (x, 0, 1.15), (x, 0, 4.85), 0.11, brass)
        G.sphere(0.2, G.gold(0.14), (x, 0, 4.85))
    rungs = ((0, 4.35), (2, 4.0), (1, 3.35), (3, 3.05), (2, 2.45), (0, 2.1), (3, 1.7))
    for i, z in rungs:
        rod(G, (xs[i], 0, z), (xs[i + 1], 0, z), 0.09, brass)
    path = [(0, 4.85), (0, 4.35), (1, 4.35), (1, 3.35), (2, 3.35), (2, 2.45), (3, 2.45), (3, 1.7), (4, 1.7), (4, 1.15)]
    walk = glow(G, "#ffc010", 1.0)
    pts = [(xs[i], -0.22, z) for i, z in path]
    for a, b in zip(pts, pts[1:]):
        rod(G, a, b, 0.13, walk)
        G.sphere(0.13, walk, b)
    G.sphere(0.36, G.lacquer("#ff3458", 0.08), (xs[0], -0.3, 4.85))
    for i, (label, color) in enumerate((("0.3×", "#f3ead2"), ("0.6×", "#f3ead2"), ("1.2×", "#7ae0c8"), ("3.2×", "#7ae0c8"), ("4.9×", "#ffc83a"))):
        tile(G, label, (xs[i], -0.3, 0.6), 1.6, 0.85, color, thick=0.2, size=0.5)


def beadstring(G):
    """A necklace of twelve two-colored beads in a repeating pattern."""
    G.studio(48, 10.2, (0, -0.2, 0.5))
    G.cyl(4.0, 0.2, G.textured(G.mat("#0c2c3a", 0.9, spec=0.1), 40, 0.25), (0, 0, 0.1), verts=96, round_=0.06)
    G.ring(3.95, 0.09, G.gold(0.2), (0, 0, 0.22))
    R = 2.85
    G.ring(R, 0.09, G.gold(0.16), (0, 0, 0.85))
    pink, teal = G.lacquer("#ff5a8a", 0.05), G.lacquer("#20d0d8", 0.05)
    for i in range(12):
        a = math.radians(90 + i * 30)
        G.sphere(0.68, teal if i % 4 == 0 else pink, (R * math.cos(a), R * math.sin(a), 0.86))
    G.prism(G.star_points(1.3, 0.58), 0.35, G.gold(0.2), (0, 0, 0.2), round_=0.08)


SCENES = {
    "bitflip": ("#d86048", "#340c06", bitflip),
    "tileflip": ("#4868d8", "#0a1040", tileflip),
    "switchgrid": ("#d84878", "#340618", switchgrid),
    "symmetrygrid": ("#a060d0", "#200a38", symmetrygrid),
    "latincheck": ("#38b880", "#042a1c", latincheck),
    "slidepuzzle": ("#c050c0", "#2c082e", slidepuzzle),
    "chainreact": ("#d8a030", "#2e1c02", chainreact),
    "cheapestroute": ("#b0b838", "#222404", cheapestroute),
    "dominolinks": ("#7058d8", "#140a38", dominolinks),
    "lanternrow": ("#b03898", "#24042a", lanternrow),
    "mirrorrun": ("#d85088", "#360820", mirrorrun),
    "gapfill": ("#6050c8", "#0e0a34", gapfill),
    "multiplierduo": ("#5868d8", "#0c0e3a", multiplierduo),
    "ladder": ("#7060d0", "#120c36", ladder),
    "ladderclimb": ("#38a8b0", "#04262c", ladderclimb),
    "beadstring": ("#3898b0", "#04222c", beadstring),
}
