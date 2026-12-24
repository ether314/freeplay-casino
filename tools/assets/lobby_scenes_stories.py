# Lobby scenes for the story puzzles, the ones about rooms, riders, jugs and the like (tools/assets/lobby_covers.py renders them; G is
# tools/assets/game-covers.py): each story acted out by a few large props, in place of a snapshot of its panel with its rows of text.
import math

from lobby_common import arrow, ball, block, mark, outline, pad, pawn, rod, rope, tile


def roombooking(G):
    """The desk clock and the day's bookings sorted into three rooms."""
    G.studio(14, 9.8, (0, 0, 2.3))
    pad(G, 9.4, 3.2, "#142858")
    G.box((6.0, 0.4, 4.0), G.walnut(), (1.55, 0.35, 2.3), round_=0.16)
    rooms = (((0.0, 0.42, "#2fd0a0"), (0.46, 0.54, "#ffc02a")), ((0.14, 0.5, "#ff6a88"), (0.68, 0.32, "#58b8ff")), ((0.3, 0.66, "#c080ff"),))
    for i, bars in enumerate(rooms):
        z = 3.5 - i * 1.18
        tile(G, i + 1, (-0.85, 0.02, z), 0.78, 0.94, "#fff6e0", thick=0.24)
        G.box((4.6, 0.1, 0.96), G.lacquer("#241838", 0.3), (2.05, 0.12, z), round_=0.05)
        for start, span, color in bars:
            w = 4.5 * span
            G.box((w - 0.08, 0.42, 0.8), G.lacquer(color, 0.12), (-0.2 + 4.5 * start + w / 2, -0.12, z), round_=0.2)
    at = (-3.15, -0.1, 2.35)
    G.cyl(1.42, 0.5, G.gold(0.2), at, (90, 0, 0), round_=0.16)
    G.cyl(1.18, 0.1, G.lacquer("#fffaf0", 0.2), (at[0], -0.36, at[2]), (90, 0, 0))
    ink = G.lacquer("#201838", 0.3)
    for i in range(12):
        a = math.radians(i * 30)
        G.sphere(0.09 if i % 3 else 0.14, ink, (at[0] + 0.94 * math.sin(a), -0.44, at[2] + 0.94 * math.cos(a)))
    rod(G, (at[0], -0.52, at[2]), (at[0] - 0.55, -0.52, at[2] + 0.36), 0.1, ink)
    rod(G, (at[0], -0.56, at[2]), (at[0] + 0.45, -0.56, at[2] + 0.76), 0.075, G.lacquer("#d01830", 0.2))
    G.sphere(0.16, G.gold(0.14), (at[0], -0.58, at[2]))
    for s in (-1, 1):
        G.sphere(0.42, G.gold(0.16), (at[0] + s * 0.95, 0, 3.75), (1, 1, 0.75), (0, s * 35, 0))


def stablematch(G):
    """Three and three, joined pair by pair with ribbons, under a heart."""
    G.studio(16, 9.6, (0, 0, 2.3))
    pad(G, 9.2, 3.4, "#7a1440")
    left = ((-3.55, "A", "#1878e8"), (-2.0, "B", "#14a8a0"), (-0.45, "C", "#2850c0"))
    right = ((0.45, "X", "#f0407a"), (2.0, "Y", "#e87820"), (3.55, "Z", "#a838d0"))
    for x, name, color in left + right:
        pawn(G, color, (x, -0.2, 0.2), 1.3)
        tile(G, name, (x, -1.25, 0.66), 0.9, 0.9, "#fff6e0", thick=0.2)
    silk = (G.mat("#ffd23a", 0.2, coat=1.0, emit=0.25), G.mat("#ffffff", 0.2, coat=1.0, emit=0.2), G.mat("#ff5a6a", 0.2, coat=1.0, emit=0.3))
    for (a, b, top), m in zip(((0, 2, 4.6), (1, 0, 3.55), (2, 1, 3.1)), silk):
        x0, x1 = left[a][0], right[b][0]
        G.tube([(x0, -0.2, 2.6), ((x0 * 3 + x1) / 4, -0.3, top - 0.2), ((x0 + x1) / 2, -0.3, top), ((x0 + x1 * 3) / 4, -0.3, top - 0.2), (x1, -0.2, 2.6)], 0.09, m)
    mark(G, "heart", (0, -0.45, 4.25), 1.5, G.lacquer("#e8183c", 0.08), depth=0.4)


def car(G, color, x, y, yaw=0.0):
    """A toy car seen from above and ahead, its nose toward -y."""
    holder = G.link(G.bpy.data.objects.new("car", None))
    paint, black, glass = G.lacquer(color, 0.08), G.mat("#141418", 0.5), G.mat("#8fd8ff", 0.05, coat=1.0, emit=0.12)
    G.box((1.34, 2.3, 0.52), paint, (0, 0, 0.55), round_=0.24).parent = holder
    G.box((1.12, 1.15, 0.5), glass, (0, 0.18, 0.98), round_=0.22).parent = holder
    G.box((1.16, 0.82, 0.14), paint, (0, 0.22, 1.28), round_=0.07).parent = holder
    for sx in (-1, 1):
        for sy in (-0.72, 0.72):
            G.cyl(0.36, 0.28, black, (sx * 0.68, sy, 0.36), (0, 90, 0), round_=0.08).parent = holder
            G.cyl(0.15, 0.3, G.steel(), (sx * 0.69, sy, 0.36), (0, 90, 0)).parent = holder
        G.sphere(0.13, G.mat("#fff4b0", 0.2, emit=1.2), (sx * 0.42, -1.14, 0.6)).parent = holder
    holder.location = (x, y, 0.1)
    holder.rotation_euler = (0, 0, math.radians(yaw))


def parkinglot(G):
    """Four cars in their spots, the fifth still driving along the street to the free one."""
    G.studio(48, 10.0, (0, -0.35, 0.5))
    G.box((9.6, 6.2, 0.12), G.mat("#2c3040", 0.85, spec=0.2), (0, -0.15, 0.04), round_=0.03)
    line = G.mat("#f8f8f0", 0.5, emit=0.3)
    for i in range(6):
        G.box((0.1, 2.9, 0.05), line, (-4.55 + i * 1.82, 1.25, 0.12), round_=0)
    for i in range(5):
        G.box((0.9, 0.12, 0.05), G.mat("#ffc830", 0.5, emit=0.4), (-3.7 + i * 1.85, -2.0, 0.12), round_=0)
    for i, color in ((0, "#20b060"), (1, "#a040e0"), (3, "#f08018"), (4, "#1878f0")):
        x = -3.64 + i * 1.82
        car(G, color, x, 1.3)
    car(G, "#e8203c", -2.0, -1.55, -100)
    G.text("P", 1.5, line, (0, 1.2, 0.13), depth=0.02)
    arrow(G, (-0.45, -1.55, 0.35), (-0.05, -0.1, 0.35), 0.13, G.mat("#ffe060", 0.3, emit=0.8), via=((-0.1, -1.1, 0.35),))


def seatingchart(G):
    """Four guests on their chairs, the couple that landed side by side lit gold under a heart."""
    G.studio(15, 9.6, (0, 0, 2.25))
    pad(G, 9.3, 3.2, "#0e5a3a")
    wood = G.walnut()
    for i, (color, name) in enumerate((("#1878e8", "D"), ("#ffb818", "A"), ("#ffb818", "A"), ("#e8407a", "E"))):
        x = (i - 1.5) * 2.2
        G.box((1.6, 1.3, 0.2), wood, (x, 0, 1.1), round_=0.08)
        for sx in (-0.65, 0.65):
            rod(G, (x + sx, -0.5, 0.2), (x + sx, -0.5, 1.05), 0.1, wood)
            rod(G, (x + sx, 0.55, 0.2), (x + sx, 0.55, 3.0), 0.1, wood)
        G.box((1.55, 0.16, 0.62), G.lacquer("#a81830", 0.3), (x, 0.55, 2.7), round_=0.1)
        pawn(G, color, (x, -0.1, 1.2), 1.15)
        tile(G, name, (x, -0.82, 0.75), 0.82, 0.82, "#fff6e0" if name != "A" else "#ffd860", thick=0.18)
    G.tube([(x, y - 0.1, 0.24) for x, y in G.rounded_rect(3.9, 2.1, 0.7)], 0.09, G.mat("#ffe070", 0.2, metal=0.4, emit=1.0), cyclic=True, smooth=False)
    mark(G, "heart", (0, -0.3, 3.85), 1.35, G.lacquer("#e8183c", 0.08), depth=0.35)


def elevatorstops(G):
    """The brass elevator, its doors open on the riders, and the floor buttons they pressed."""
    G.studio(10, 9.4, (0, 0, 2.45))
    pad(G, 9.0, 3.0, "#3a1420")
    x = -1.35
    gold = G.gold(0.22)
    G.box((5.4, 0.3, 4.5), G.walnut(), (x, 0.9, 2.4), round_=0.1)
    G.box((4.0, 0.1, 3.5), G.lacquer("#5a2030", 0.4), (x, 0.7, 2.0), round_=0.02)
    for sx in (-2.3, 2.3):
        G.box((0.5, 0.7, 4.0), gold, (x + sx, 0.25, 2.2), round_=0.08)
    G.box((5.2, 0.7, 0.6), gold, (x, 0.25, 4.35), round_=0.1)
    for sx in (-1, 1):
        G.box((0.6, 0.18, 3.55), G.steel(0.22), (x + sx * 1.72, 0.2, 1.98), round_=0.04)
    G.text("▲", 0.5, G.mat("#ff5a40", 0.3, emit=1.4), (x, -0.12, 4.35), (90, 0, 0), depth=0.03)
    for dx, y, color, k in ((-0.9, 0.35, "#1c8cf0", 1.3), (0.9, 0.35, "#20b868", 1.22), (0.0, -0.35, "#ffb818", 1.42)):
        pawn(G, color, (x + dx, y, 0.2), k)
    G.box((2.2, 0.4, 4.3), G.lacquer("#201830", 0.2), (3.15, 0.2, 2.35), round_=0.2)
    for n in range(8):
        px, pz = 3.15 + (-0.48 if n % 2 == 0 else 0.48), 0.85 + (n // 2) * 1.0
        lit = n + 1 in (2, 5, 7)
        G.cyl(0.43, 0.24, G.mat("#ffc420", 0.15, coat=1.0, emit=0.75) if lit else G.lacquer("#d8d4e4", 0.2), (px, -0.1, pz), (90, 0, 0), round_=0.08)
        G.text(str(n + 1), 0.52, G.lacquer("#241406"), (px, -0.245, pz), (90, 0, 0), depth=0.02)


def tophat(G, color, band, loc, k=1.0, lean=0.0):
    holder = G.link(G.bpy.data.objects.new("hat", None))
    felt = G.mat(color, 0.35, coat=0.4)
    G.lathe([(0.0, 0.0), (1.02, 0.0), (1.08, 0.09), (1.0, 0.15), (0.66, 0.16), (0.6, 0.3), (0.68, 1.35), (0.6, 1.42), (0.0, 1.44)], felt, (0, 0, 0)).parent = holder
    G.lathe([(0.625, 0.24), (0.668, 0.3), (0.695, 0.62), (0.652, 0.62)], G.lacquer(band, 0.2), (0, 0, 0)).parent = holder
    holder.location = loc
    holder.scale = (k, k, k)
    holder.rotation_euler = (math.radians(8), math.radians(lean), 0)


def hatcheck(G):
    """Three hats on the check counter with their tickets, the middle one back with its owner."""
    G.studio(18, 9.4, (0, 0, 1.95))
    G.box((9.2, 2.6, 0.55), G.walnut(), (0, 0, 0.28), round_=0.12)
    G.tube([(-4.55, -1.28, 0.55), (4.55, -1.28, 0.55)], 0.08, G.brass(), smooth=False)
    tophat(G, "#2038a0", "#ff4a68", (-3.0, 0.1, 0.56), 1.35, -10)
    tophat(G, "#18141c", "#ffc830", (0.0, 0.0, 1.15), 1.6)
    tophat(G, "#8a1438", "#48d8a0", (3.0, 0.1, 0.56), 1.35, 10)
    G.cyl(1.15, 0.6, G.gold(0.2), (0, 0, 0.84), round_=0.12)
    for x, name, color in ((-3.0, "A", "#fff6e0"), (0.0, "B", "#ffd860"), (3.0, "C", "#fff6e0")):
        tile(G, name, (x, -1.6, 0.62), 1.05, 1.05, color, rot=(-12, 0, 0), thick=0.14)
    for x, z, q in ((-1.3, 3.75, 0.34), (1.35, 3.9, 0.42), (0.1, 4.3, 0.26)):
        G.prism(G.star_points(q, q * 0.45), 0.14, G.gold(0.16), (x, 0, z), (90, 0, 0), round_=0.02)


def envelope(G, loc, w, rot=(0, 0, 0), seal="#d01830"):
    h = w * 0.64
    holder = G.link(G.bpy.data.objects.new("letter", None))
    paper, fold = G.lacquer("#fff8e8", 0.35), G.mat("#c8b894", 0.6)
    G.box((w, 0.12, h), paper, (0, 0, 0), round_=0.04).parent = holder
    G.tube([(-w / 2, -0.07, h / 2), (0, -0.09, -h * 0.06), (w / 2, -0.07, h / 2)], 0.028, fold, smooth=False).parent = holder
    G.cyl(w * 0.11, 0.1, G.lacquer(seal, 0.15), (0, -0.1, -h * 0.06), (90, 0, 0), round_=0.03).parent = holder
    holder.location = loc
    holder.rotation_euler = tuple(math.radians(v) for v in rot)


def mailboxmix(G):
    """Three rounded mailboxes and the letters shuffled between them."""
    G.studio(16, 9.6, (0, 0, 2.3))
    pad(G, 9.3, 3.0, "#1c5a20")
    arch = [(-1.05, 0.0), (1.05, 0.0)] + [(1.05 * math.cos(math.pi * i / 20), 0.95 + 1.05 * math.sin(math.pi * i / 20)) for i in range(21)]
    for x, color, name in ((-3.0, "#1c6ee8", "A"), (0.0, "#e02840", "B"), (3.0, "#f09018", "C")):
        rod(G, (x, 0.3, 0.2), (x, 0.3, 0.9), 0.22, G.walnut())
        G.prism(arch, 1.2, G.lacquer(color, 0.12), (x, 0.9, 0.85), (90, 0, 0), round_=0.1)
        G.box((1.35, 0.12, 0.24), G.lacquer("#141018", 0.4), (x, -0.34, 2.05), round_=0.05)
        G.text(name, 0.86, G.lacquer("#fff6e0", 0.2), (x, -0.34, 1.38), (90, 0, 0), depth=0.05)
        rod(G, (x + 1.12, -0.1, 1.5), (x + 1.12, -0.1, 2.75), 0.07, G.brass())
        G.box((0.55, 0.1, 0.38), G.lacquer("#ffd420", 0.15), (x + 0.86, -0.1, 2.58), round_=0.05)
    envelope(G, (-2.6, -0.6, 3.75), 1.6, (0, -16, 0))
    envelope(G, (0.2, -0.6, 3.95), 1.6, (0, 10, 0), "#1c6ee8")
    envelope(G, (2.85, -0.6, 3.7), 1.6, (0, 20, 0), "#f09018")
    envelope(G, (0.0, -0.55, 2.3), 1.15, (0, -6, 0))


def waterjugs(G):
    """The five-unit jug pouring into the three-unit one."""
    G.studio(14, 10.0, (0, 0, 2.4))
    pad(G, 9.0, 3.0, "#24145a")
    water = G.mat("#1ca8f8", 0.03, coat=1.0, trans=0.35, ior=1.33, emit=0.3)

    def jug(label, color, loc, r, h, lean):
        holder = G.link(G.bpy.data.objects.new("jug", None))
        enamel, rim = G.lacquer(color, 0.1), G.gold(0.18)
        G.lathe([(0.0, 0.0), (r * 0.92, 0.0), (r, 0.12), (r * 0.94, h), (r * 0.86, h), (r * 0.9, 0.2), (0.0, 0.2)], enamel, (0, 0, 0)).parent = holder
        G.cyl(r * 0.88, 0.08, water, (0, 0, h * 0.8)).parent = holder
        for z, R in ((0.1, r), (h, r * 0.91)):
            G.ring(R, 0.09, rim, (0, 0, z)).parent = holder
        G.tube([(-r * 0.93, 0, h * 0.84), (-r * 1.55, 0, h * 0.72), (-r * 1.55, 0, h * 0.34), (-r * 0.95, 0, h * 0.2)], 0.15, rim).parent = holder
        G.cyl(r * 0.6, 0.12, G.lacquer("#fff6e0", 0.3), (0, -r * 0.93, h * 0.46), (90, 0, 0), round_=0.03).parent = holder
        G.text(label, r * 0.92, G.lacquer("#201040"), (0, -r * 1.02, h * 0.46), (90, 0, 0), depth=0.04).parent = holder
        holder.location = loc
        holder.rotation_euler = (0, math.radians(lean), 0)

    jug("5", "#e0344c", (-2.45, 0, 2.05), 1.12, 2.4, 52)
    jug("3", "#12a890", (1.75, 0, 0.2), 1.25, 2.1, 0)
    G.tube([(-0.35, -0.05, 3.7), (0.45, -0.05, 3.72), (1.1, -0.05, 3.25), (1.35, -0.05, 2.45), (1.4, -0.05, 1.9)], 0.2, water)
    for x, z, q in ((0.75, 2.7, 0.16), (2.15, 2.75, 0.2), (2.45, 3.2, 0.13), (0.45, 3.0, 0.1)):
        G.sphere(q, water, (x, -0.4, z))


def weighingscale(G):
    """The brass balance, tipped by the heavier pan of numbered weights."""
    G.studio(14, 9.6, (0, 0, 2.3))
    pad(G, 9.3, 3.0, "#4a1030")
    gold, brass = G.gold(0.2), G.brass()
    G.cyl(0.9, 0.35, gold, (0, 0.2, 0.36), round_=0.12)
    G.cyl(0.2, 3.8, gold, (0, 0.2, 2.3))
    G.sphere(0.32, gold, (0, 0.2, 4.35))
    lx, lz, rx, rz = -2.75, 3.25, 2.75, 4.35
    rod(G, (lx, 0.0, lz), (rx, 0.0, rz), 0.16, gold)
    G.cyl(0.34, 0.6, gold, (0, -0.05, 3.8), (90, 0, 0), round_=0.08)
    for x, z, drop, weights in ((lx, lz, 2.3, ((-0.78, "#e8203c", 9, 1.15), (0.08, "#1878f0", 4, 0.85), (0.86, "#18b060", 6, 0.98))),
                                (rx, rz, 2.1, ((-0.5, "#a040e0", 2, 0.8), (0.55, "#f08018", 3, 0.86)))):
        G.sphere(0.2, gold, (x, 0, z))
        base = z - drop
        for sx in (-1.35, 1.35):
            rod(G, (x, 0, z), (x + sx, 0, base + 0.1), 0.04, brass)
        G.lathe([(0.0, 0.0), (1.2, 0.02), (1.5, 0.22), (1.42, 0.26), (1.15, 0.14), (0.0, 0.12)], gold, (x, 0, base - 0.05))
        for dx, color, n, h in weights:
            G.cyl(0.4, h, G.lacquer(color, 0.12), (x + dx, -0.25, base + 0.1 + h / 2), round_=0.12)
            G.sphere(0.15, gold, (x + dx, -0.25, base + 0.16 + h))
            G.text(str(n), 0.56, G.lacquer("#ffffff", 0.2), (x + dx, -0.68, base + 0.08 + h / 2), (90, 0, 0), depth=0.03)


def tugofwar(G):
    """Red and Blue hauling on the rope, the flag already over to Red's side."""
    G.studio(20, 10.9, (0, 0, 1.75))
    pad(G, 9.6, 3.6, "#2a5a14")
    G.box((0.16, 3.2, 0.05), G.mat("#ffffff", 0.4, emit=0.4), (0, 0, 0.22), round_=0)
    for x, color, lean in ((-4.0, "#e8203c", -22), (-2.55, "#e8203c", -18), (2.55, "#1868e8", 18), (4.0, "#1868e8", 22)):
        pawn(G, color, (x, 0.15, 0.2), 1.4, lean)
    rope(G, [(-4.5, -0.45, 1.55), (-2.6, -0.45, 1.75), (-0.6, -0.45, 1.6), (0.9, -0.45, 1.62), (2.6, -0.45, 1.75), (4.5, -0.45, 1.55)], 0.21)
    x = -0.85
    rod(G, (x, -0.45, 1.6), (x, -0.45, 3.85), 0.07, G.brass())
    G.sphere(0.16, G.gold(0.15), (x, -0.45, 3.85))
    G.prism([(0, 0), (1.5, -0.45), (0, -0.95)], 0.1, G.lacquer("#ff2a48", 0.2), (x + 0.06, -0.4, 3.75), (90, 0, 0), round_=0.02)
    pips = G.lacquer("#ffffff", 0.2)
    for value, dx, color in ((5, -2.3, "#c81830"), (2, 2.3, "#1450c0")):
        G.die(value, 0.95, G.lacquer(color, 0.14), pips, (dx, -1.4, 0.7), 14 if dx < 0 else -14)


def tightrope(G):
    """The walker with a balancing pole out on the rope, the net below."""
    G.studio(14, 9.6, (0, 0, 2.35))
    pad(G, 9.3, 3.0, "#141c5a")
    wood, gold = G.walnut(), G.gold(0.18)
    for s in (-1, 1):
        G.cyl(0.26, 2.5, wood, (s * 4.15, 0, 1.45), round_=0.06)
        G.box((1.2, 1.0, 0.24), gold, (s * 4.15, 0, 2.72), round_=0.08)
        G.sphere(0.22, gold, (s * 4.15, 0, 3.0))
    rope(G, [(-4.0, -0.1, 2.75), (-1.8, -0.1, 2.52), (0.25, -0.1, 2.28), (2.2, -0.1, 2.53), (4.0, -0.1, 2.75)], 0.16)
    net = G.mat("#8fe0ff", 0.4, emit=0.35)
    for i in range(10):
        G.tube([(-3.8 + i * 0.84, -1.0, 0.95), (-3.8 + i * 0.84, 0.6, 0.95)], 0.025, net, smooth=False)
    for y in (-1.0, -0.6, -0.2, 0.2, 0.6):
        rod(G, (-3.95, y, 0.95), (3.95, y, 0.95), 0.025, net)
    pawn(G, "#ff3a6a", (0.25, -0.15, 2.36), 1.25, 7)
    rod(G, (-2.2, -0.72, 3.72), (2.75, -0.72, 3.15), 0.085, G.maple())
    for p in ((-2.2, -0.72, 3.72), (2.75, -0.72, 3.15)):
        G.sphere(0.2, gold, p)
    for i, n in enumerate((-3, -2, -1, 0, 1, 2, 3)):
        tile(G, f"+{n}" if n > 0 else n, ((i - 3) * 0.98, -1.35, 0.6), 0.86, 0.78, "#ffd23a" if n == 0 else "#ff7a7a" if abs(n) == 3 else "#f3ead2",
             thick=0.14, size=0.46)


def codebreaker(G):
    """The hidden code behind its brass cover, the guess below it and the black and white marks."""
    G.studio(15, 9.4, (0, 0, 2.3))
    pad(G, 9.1, 3.2, "#1a1a52")
    G.box((5.7, 0.9, 1.75), G.walnut(), (-1.35, 0.55, 3.45), round_=0.18)
    for i in range(3):
        x = -3.15 + i * 1.8
        G.box((1.45, 0.25, 1.4), G.gold(0.22), (x, 0.02, 3.45), round_=0.2)
        G.text("?", 1.05, G.lacquer("#3a1c00"), (x, -0.13, 3.45), (90, 0, 0), depth=0.04)
    for i, (color, kind, n) in enumerate((("#ffc02a", "diamond", 4), ("#2fc878", "square", 3), ("#ff5a70", "circle", 1))):
        block(G, (-3.15 + i * 1.8, -0.35, 1.25), 1.6, 2.0, color, kind, n)
    G.box((2.4, 0.3, 2.3), G.walnut(), (3.1, 0.1, 1.4), round_=0.16)
    black, white, hole = G.lacquer("#101014", 0.05), G.lacquer("#ffffff", 0.05), G.mat("#1c0e06", 0.8)
    for x, z, m in ((2.55, 1.95, black), (3.65, 1.95, white), (2.55, 0.85, white), (3.65, 0.85, None)):
        G.cyl(0.42, 0.1, hole, (x, -0.08, z), (90, 0, 0))
        if m:
            G.sphere(0.4, m, (x, -0.2, z))


def nimheaps(G):
    """Three heaps of big matchsticks, one stick on its way out."""
    G.studio(14, 9.6, (0, 0, 2.2))
    pad(G, 9.3, 3.0, "#3a2a0c")
    stick = G.maple()

    def match(x, z, head, lean=0.0, y=0.0):
        a = math.radians(lean)
        top = (x + 2.45 * math.sin(a), y, z + 2.45 * math.cos(a))
        rod(G, (x, y, z), top, 0.115, stick)
        G.sphere(0.25, G.lacquer(head, 0.2), top, (1, 1, 1.45), (0, lean, 0))

    for heap, (x, n, color) in enumerate(((-3.3, 3, "#ffc020"), (0.0, 5, "#22c070"), (3.25, 4, "#2a90f0"))):
        width = (n - 1) * 0.52
        G.box((width + 0.9, 0.9, 0.34), G.walnut(), (x, 0, 0.36), round_=0.1)
        for i in range(n):
            if not (heap == 1 and i == 4):
                match(x - width / 2 + i * 0.52, 0.55, color)
        tile(G, "ABC"[heap], (x, -0.95, 0.66), 0.95, 0.85, "#fff6e0", thick=0.18)
    match(1.15, 2.15, "#22c070", 28, -0.3)


def ropeknots(G):
    """Two loops of thick rope linked through each other and a loose rope still to be tied."""
    G.studio(52, 9.4, (0, -0.05, 0.45))
    G.box((9.0, 5.4, 0.2), G.textured(G.mat("#10405a", 0.9, spec=0.1), 40, 0.25), (0, 0, 0.1), round_=0.08)
    G.tube([(x, y, 0.22) for x, y in G.rounded_rect(8.8, 5.2, 0.5)], 0.08, G.brass(), cyclic=True, smooth=False)

    def loop(cx, cy, r, color, color2, lift):
        pts = []
        for i in range(17):
            a = 2 * math.pi * i / 16
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a), 0.55 + lift * math.sin(2 * a)))
        rope(G, pts, 0.28, color, color2, 0.9)

    loop(-2.15, 0.45, 1.6, "#ff5468", "#c01838", 0.22)
    loop(-0.25, 0.45, 1.6, "#ffc83a", "#d88a10", -0.22)
    rope(G, [(1.3, -1.9, 0.55), (2.6, -1.0, 0.55), (3.6, -1.35, 0.55), (3.9, -0.1, 0.55), (2.8, 0.5, 0.6), (2.5, 1.4, 0.55), (3.6, 1.9, 0.55)], 0.28, "#38d0a0", "#108a68", 0.9)
    for p in ((1.3, -1.9, 0.55), (3.6, 1.9, 0.55)):
        G.sphere(0.34, G.gold(0.18), p)


def towermoves(G):
    """The three pegs, the tower half moved and one disk in the air."""
    G.studio(20, 9.6, (0, 0, 1.95))
    G.box((9.4, 3.0, 0.45), G.walnut(), (0, 0, 0.22), round_=0.14)
    gold = G.gold(0.18)
    for x in (-3.0, 0.0, 3.0):
        G.cyl(0.17, 3.2, gold, (x, 0, 2.0), round_=0.05)
        G.sphere(0.24, gold, (x, 0, 3.6))

    def disk(r, color, x, z):
        h = 0.56
        G.lathe([(0.2, 0.0), (r - 0.2, 0.0), (r, 0.14), (r, h - 0.14), (r - 0.2, h), (0.2, h)], G.lacquer(color, 0.1), (x, 0, z))

    disk(1.48, "#e8284a", -3.0, 0.45)
    disk(1.18, "#2a78f0", -3.0, 1.01)
    disk(0.9, "#22b868", 3.0, 0.45)
    disk(0.66, "#ffc020", 0.0, 3.85)
    arrow(G, (0.75, -0.4, 4.3), (2.95, -0.4, 4.1), 0.11, G.mat("#fff0a0", 0.3, emit=0.7), via=((2.0, -0.4, 4.6),))


def pancakesort(G):
    """A stack of pancakes out of order, the spatula sliding in to flip the top of it."""
    G.studio(20, 10.2, (0, -0.2, 1.55))
    G.lathe([(0.0, 0.0), (2.7, 0.0), (3.35, 0.24), (3.22, 0.3), (2.6, 0.14), (0.0, 0.14)], G.lacquer("#f4f8ff", 0.1), (-0.7, 0, 0.0))
    G.ring(3.3, 0.06, G.gold(0.2), (-0.7, 0, 0.28))
    crust = G.textured(G.mat("#d88a28", 0.45, coat=0.3), 6, 0.2, ("#b8661a", "#eaa038"))
    edge = G.mat("#f8d488", 0.6)
    z = 0.14
    for i, r in enumerate((2.45, 1.75, 2.15, 1.3, 1.9, 1.5)):
        h = 0.46
        x = -0.7 + (0.1 if i % 2 else -0.1)
        if i == 3:
            z += 0.3
        G.lathe([(0.0, 0.0), (r - 0.22, 0.0), (r, 0.14), (r - 0.02, 0.2)], crust, (x, 0, z))
        G.lathe([(r - 0.02, 0.2), (r, 0.26)], edge, (x, 0, z))
        G.lathe([(r, 0.26), (r - 0.06, 0.34), (r - 0.24, h), (0.0, h + 0.04)], crust, (x, 0, z))
        z += h
    syrup = G.mat("#a84808", 0.04, coat=1.0, trans=0.25, emit=0.08)
    G.lathe([(0.0, 0.1), (0.9, 0.08), (1.15, 0.02), (1.0, 0.0)], syrup, (-0.6, 0, z))
    for a, d in ((200, 0.55), (262, 0.85), (325, 0.4)):
        px, py = -0.6 + 1.3 * math.cos(math.radians(a)), 1.3 * math.sin(math.radians(a))
        G.tube([(-0.6 + 0.8 * math.cos(math.radians(a)), 0.8 * math.sin(math.radians(a)), z + 0.08), (px, py, z + 0.05), (px * 1.04, py * 1.04, z - d)], 0.11, syrup)
        G.sphere(0.15, syrup, (px * 1.04, py * 1.04, z - d))
    G.box((0.85, 0.85, 0.34), G.lacquer("#ffe458", 0.2), (-0.55, 0, z + 0.24), (0, 0, 22), round_=0.1)
    zz = 0.14 + 3 * 0.46 + 0.15
    G.box((2.0, 1.7, 0.1), G.steel(0.18), (1.55, -0.4, zz), round_=0.04)
    rod(G, (2.4, -0.4, zz), (3.3, -0.4, zz + 0.45), 0.12, G.steel(0.2))
    rod(G, (3.2, -0.4, zz + 0.4), (4.4, -0.4, zz + 1.0), 0.24, G.walnut())


SCENES = {
    "roombooking": ("#4878e0", "#08143a", roombooking),
    "stablematch": ("#e85a8a", "#3a0820", stablematch),
    "parkinglot": ("#e06048", "#360c06", parkinglot),
    "seatingchart": ("#48b858", "#06280e", seatingchart),
    "elevatorstops": ("#30a890", "#032820", elevatorstops),
    "hatcheck": ("#28b8a0", "#042c28", hatcheck),
    "mailboxmix": ("#90c830", "#1c2c04", mailboxmix),
    "waterjugs": ("#8858d0", "#1a0a38", waterjugs),
    "weighingscale": ("#d05888", "#320a20", weighingscale),
    "tugofwar": ("#a860d0", "#220a34", tugofwar),
    "tightrope": ("#c8b030", "#2c2204", tightrope),
    "codebreaker": ("#6060d8", "#0e0c3a", codebreaker),
    "nimheaps": ("#a8b838", "#202404", nimheaps),
    "ropeknots": ("#80b840", "#162c06", ropeknots),
    "towermoves": ("#d85878", "#360a18", towermoves),
    "pancakesort": ("#4890c8", "#06203a", pancakesort),
}
