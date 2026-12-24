# Lobby scenes for the eight graph and machine puzzles (tools/assets/lobby_covers.py renders them; G is tools/assets/game-covers.py): thick beads,
# brass rods, meshed gears and a walnut maze as solid models, in place of a snapshot of each board's thin lines and small labels.
import math

from lobby_common import arrow, cone, pad, rod


def bead(G, at, r, color, label=None, ink="#ffffff", flat=False):
    """A glossy bead at `at`; its label faces the camera, or lies on top of it when the camera looks down (`flat`)."""
    G.sphere(r, G.lacquer(color, 0.05), at)
    if label is None:
        return
    x, y, z = at
    face = (x, y, z + r + 0.02) if flat else (x, y - r - 0.02, z)
    G.text(str(label), r * 1.15, G.mat(ink, 0.3, emit=0.35 if ink == "#ffffff" else 0.0), face, (0 if flat else 90, 0, 0), depth=0.03)


def mapcolors(G):
    """Six regions of a little relief map, no two neighbors in one color."""
    G.studio(48, 8.8, (0, -0.1, 0.4))
    G.box((8.0, 5.0, 0.3), G.walnut(), (0, 0, 0.15), round_=0.2)
    G.tube([(x, y, 0.31) for x, y in G.rounded_rect(7.85, 4.85, 0.3)], 0.07, G.brass(), cyclic=True, smooth=False)
    R = 1.28
    colors = ("#e8303c", "#2a7ae8", "#f4bc24")
    outline = [(R * math.cos(math.radians(30 + 60 * k)), R * math.sin(math.radians(30 + 60 * k))) for k in range(6)]
    wide = R * math.sqrt(3)
    for row in (0, 1):
        for col in range(3):
            x, y = (col - 1.25 + row * 0.5) * wide, (0.5 - row) * R * 1.5
            tone, h = (col + 2 * row) % 3, 0.35 + ((col * 2 + row) % 3) * 0.28
            G.prism([(a * 0.95, b * 0.95) for a, b in outline], h, G.lacquer(colors[tone], 0.14), (x, y, 0.3), round_=0.09)
            G.cyl(0.06, 0.9, G.steel(0.2), (x, y, 0.3 + h + 0.4), round_=0)
            G.sphere(0.2, G.gold(0.14), (x, y, 0.3 + h + 0.92))


def linkup(G):
    """Eight points on a ring, seven of them joined by brass links and one left on its own."""
    G.studio(56, 8.6, (0, -0.05, 0.3))
    G.cyl(3.0, 0.3, G.walnut(), (0, 0, 0.15), verts=128, round_=0.1)
    G.ring(2.9, 0.08, G.brass(), (0, 0, 0.3))
    at = [(2.3 * math.sin(2 * math.pi * i / 8), 2.3 * math.cos(2 * math.pi * i / 8), 0.8) for i in range(8)]
    for a, b in ((0, 3), (3, 6), (6, 2), (2, 5), (5, 0), (4, 0), (7, 3)):
        rod(G, at[a], at[b], 0.11, G.gold(0.18))
    for i, p in enumerate(at):
        bead(G, p, 0.52, "#e8384c" if i == 1 else "#1c9ce0")


def cup(G, loc, scale=1.0):
    g = G.gold(0.14)
    prof = [(0.0, 0.0), (0.62, 0.0), (0.62, 0.14), (0.2, 0.3), (0.14, 0.75), (0.42, 0.95), (0.8, 1.45), (0.86, 2.05), (0.74, 2.05), (0.68, 1.5), (0.0, 1.05)]
    o = G.lathe(prof, g, loc)
    o.scale = (scale, scale, scale)
    for side in (-1, 1):
        G.tube([(side * 0.8, 0, 1.85), (side * 1.25, 0, 1.75), (side * 1.15, 0, 1.3), (side * 0.66, 0, 1.2)], 0.07, g).parent = o


def roundrobin(G):
    """Five players who all meet each other, and the cup in the middle."""
    G.studio(40, 8.8, (0, -0.1, 0.8))
    G.cyl(3.3, 0.3, G.lacquer("#3a140a"), (0, 0, 0.15), verts=128, round_=0.1)
    G.ring(3.2, 0.08, G.brass(), (0, 0, 0.3))
    at = [(2.65 * math.sin(2 * math.pi * i / 5), 2.65 * math.cos(2 * math.pi * i / 5)) for i in range(5)]
    for i in range(5):
        for j in range(i + 1, 5):
            rod(G, (*at[i], 0.42), (*at[j], 0.42), 0.055, G.brass())
    for (x, y), color in zip(at, ("#f4bc24", "#2ab04a", "#2a6ae8", "#e8303c", "#9a48e0")):
        m = G.lacquer(color, 0.06)
        G.lathe([(0.0, 0.0), (0.55, 0.0), (0.55, 0.16), (0.24, 0.34), (0.18, 0.85), (0.34, 0.92), (0.0, 0.95)], m, (x, y, 0.3))
        G.sphere(0.34, m, (x, y, 1.45))
    cup(G, (0, 0, 0.3), 1.05)


def treeheight(G):
    """Seven keys grown into a search tree."""
    G.studio(5, 9.0, (0, 0, 2.3))
    at = {4: (0.0, 4.2), 2: (-2.0, 2.45), 6: (2.0, 2.45), 1: (-3.15, 0.75), 3: (-0.95, 0.75), 5: (0.95, 0.75), 7: (3.15, 0.75)}
    for a, b in ((4, 2), (4, 6), (2, 1), (2, 3), (6, 5), (6, 7)):
        rod(G, (at[a][0], 0, at[a][1]), (at[b][0], 0, at[b][1]), 0.13, G.brass())
    for key, (x, z) in at.items():
        bead(G, (x, 0, z), 0.68, "#f4bc24" if key == 4 else "#1c8ae0" if key in (2, 6) else "#12a870", key)


def heapswaps(G):
    """A min-heap of stacked blocks, and the two being swapped to put the smaller one on top."""
    G.studio(12, 9.0, (0, 0, 2.15))
    rows = (((0.0, 3),), ((-1.75, 1), (1.75, 2)), ((-2.85, 5), (-0.95, 6), (0.95, 4), (2.85, 7)))
    heights = (3.6, 2.1, 0.6)
    for level, row in enumerate(rows):
        for x, n in row:
            z = heights[level]
            color = "#ffc83a" if (level, n) in ((0, 3), (1, 1)) else "#8a6ae8"
            G.box((1.45, 0.8, 1.1), G.lacquer(color, 0.12), (x, 0, z), round_=0.18)
            G.text(str(n), 0.76, G.lacquer("#1c0c30" if color == "#ffc83a" else "#ffffff"), (x, -0.42, z), (90, 0, 0), depth=0.03)
    for x, z in ((-1.75, 2.1), (1.75, 2.1)):
        rod(G, (0, 0.2, 3.6), (x, 0.2, z), 0.1, G.brass())
    for x, z in ((-2.85, 0.6), (-0.95, 0.6)):
        rod(G, (-1.75, 0.2, 2.1), (x, 0.2, z), 0.1, G.brass())
    for x, z in ((0.95, 0.6), (2.85, 0.6)):
        rod(G, (1.75, 0.2, 2.1), (x, 0.2, z), 0.1, G.brass())
    green = G.mat("#3ce884", 0.2, coat=1.0, emit=0.55)
    arrow(G, (-2.55, -0.45, 2.65), (-0.85, -0.45, 3.95), 0.12, green, via=((-2.15, -0.45, 3.75),))
    arrow(G, (-0.25, -0.55, 3.0), (-1.05, -0.55, 2.3), 0.12, green, via=((-0.4, -0.55, 2.35),))


def mirrormaze(G):
    """A walnut maze of three by three cells, its standing mirrors, and the beam that bounces its way through."""
    G.studio(55, 8.8, (0, -0.15, 0.35))
    s = 1.55
    G.box((3 * s + 0.6, 3 * s + 0.6, 0.3), G.walnut(), (0, 0, 0.15), round_=0.2)

    def at(c, r, z=0.62):
        return ((c - 1) * s, (1 - r) * s, z)

    for r in range(3):
        for c in range(3):
            G.box((s - 0.1, s - 0.1, 0.1), G.lacquer("#142a44", 0.25), at(c, r, 0.32), round_=0.04)
    silver = G.mat("#e8f4ff", 0.08, metal=1.0, emit=0.12)
    for c, r, slash in ((0, 1, None), (1, 1, "/"), (1, 0, "/"), (2, 0, "\\"), (2, 2, "/"), (1, 2, "\\")):
        if slash:
            turn = 45 if slash == "/" else -45
            G.box((s * 0.94, 0.16, 0.62), silver, at(c, r, 0.66), (0, 0, turn), round_=0.04)
            G.box((s * 0.98, 0.24, 0.1), G.gold(0.2), at(c, r, 1.0), (0, 0, turn), round_=0.04)
    path = [(-1.1, 1), (1, 1), (1, 0), (2, 0), (2, 2), (1, 2), (1, 1), (2, 1), (3.0, 1)]
    beam = G.mat("#ff3a2a", 0.3, emit=3.4)
    pts = [at(c, r, 1.12) for c, r in path]
    for a, b in zip(pts, pts[1:]):
        rod(G, a, b, 0.075, beam)
    for p in pts[1:-1]:
        G.sphere(0.13, G.mat("#ffd0a0", 0.3, emit=4.0), p)
    G.cyl(0.32, 0.7, G.brass(), (pts[0][0] - 0.2, pts[0][1], 1.12), (0, 90, 0), round_=0.06)
    cone(G, (pts[-1][0] + 0.1, pts[-1][1], 1.12), (1, 0, 0), 0.26, 0.5, beam)


def gear(G, teeth, x, z, phase, m, hub):
    """A spur gear facing the camera, `phase` degrees being the angle of one tooth's middle."""
    pitch = 0.27 * teeth / 2
    top, root = pitch + 0.24, pitch - 0.28
    outline = []
    step = 2 * math.pi / teeth
    for i in range(teeth):
        a = math.radians(phase) + i * step
        for da, rr in ((-0.34, root), (-0.17, top), (0.17, top), (0.34, root)):
            outline.append((rr * math.cos(a + da * step), rr * math.sin(a + da * step)))
    G.prism(outline, 0.55, m, (x, 0.25, z), (90, 0, 0), round_=0.05)
    G.ring(root * 0.72, 0.08, m, (x, -0.33, z), (90, 0, 0))
    G.cyl(root * 0.34, 0.3, hub, (x, -0.4, z), (90, 0, 0), round_=0.05)
    G.sphere(0.19, G.mat("#ff2838", 0.2, coat=1.0, emit=1.2), (x, -0.42, z + root * 0.72))
    return pitch


def geartrain(G):
    """Three meshed gears of 12, 8 and 10 teeth, each with its mark at the top."""
    G.studio(10, 9.5, (0, 0, 2.3))
    r1, r2, r3 = (0.27 * n / 2 for n in (12, 8, 10))
    x2 = 0.27
    z = 2.35
    brass = G.brass()
    gear(G, 12, x2 - r1 - r2, z, 0.0, G.gold(0.22), brass)
    gear(G, 8, x2, z, 180 + 180 / 8, G.steel(0.24), brass)
    gear(G, 10, x2 + r2 + r3, z, 180.0, G.mat("#e0784a", 0.24, metal=1.0), brass)


def hailstone(G):
    """The hailstone path: a number leaping up and falling until it lands on one."""
    G.studio(5, 9.2, (0, 0, 2.35))
    values = (3, 10, 5, 16, 8, 4, 2, 1)  # the whole path from 3, every step by the game's rule
    at = [((i - 3.5) * 1.1, 0.0, 0.7 + math.log2(v) / 4 * 3.4) for i, v in enumerate(values)]  # by doublings, so 4, 2, 1 stay apart
    wire = G.mat("#fff2b0", 0.2, metal=0.5, emit=0.9)
    for a, b in zip(at, at[1:]):
        rod(G, a, b, 0.09, wire)
    for p, v in zip(at, values):
        bead(G, p, 0.52, "#ffc01c" if v == 1 else "#d8f2ff", v, ink="#241406" if v == 1 else "#10305a")


SCENES = {
    "mapcolors": ("#88c040", "#14300a", mapcolors),
    "linkup": ("#38b048", "#05280c", linkup),
    "roundrobin": ("#d07040", "#321004", roundrobin),
    "treeheight": ("#38b0b0", "#042a2c", treeheight),
    "heapswaps": ("#7848d0", "#14063a", heapswaps),
    "mirrormaze": ("#40b868", "#052814", mirrormaze),
    "geartrain": ("#48a0c0", "#052230", geartrain),
    "hailstone": ("#c838a0", "#2e0424", hailstone),
}
