# Lobby scenes for the arcade and mini games (tools/assets/lobby_covers.py renders them; G is tools/assets/game-covers.py): each game's own gear in
# large pieces, in place of a snapshot of its arena.
import math
import random

from lobby_common import arrow, ball, mark, outline, pad, rod, tile


def penalty(G):
    """The ball on the spot, the goal behind it and the keeper's two gloves reaching."""
    G.studio(14, 9.8, (0, 0, 2.05))
    pad(G, 9.4, 4.2, "#1e8a34")
    post = G.lacquer("#ffffff", 0.15)
    for a, b in (((-4.2, 1.2, 0.2), (-4.2, 1.2, 4.3)), ((4.2, 1.2, 0.2), (4.2, 1.2, 4.3)), ((-4.2, 1.2, 4.3), (4.2, 1.2, 4.3))):
        rod(G, a, b, 0.17, post)
    for p in ((-4.2, 1.2, 4.3), (4.2, 1.2, 4.3)):
        G.sphere(0.17, post, p)
    net = G.mat("#dfe8f0", 0.5)
    for i in range(1, 14):
        rod(G, (-4.2 + i * 0.6, 1.9, 0.2), (-4.2 + i * 0.6, 1.9, 4.3), 0.018, net)
    for j in range(1, 8):
        rod(G, (-4.2, 1.9, 0.2 + j * 0.55), (4.2, 1.9, 0.2 + j * 0.55), 0.018, net)
    skin, cuff = G.lacquer("#ff3f9a", 0.3), G.lacquer("#ffd23a", 0.2)
    for side in (-1, 1):
        hand = G.link(G.bpy.data.objects.new("glove", None))
        G.box((1.15, 0.55, 1.0), skin, (0, 0, 0), round_=0.26).parent = hand
        for i in range(4):
            x = -0.42 + i * 0.28
            top = (x * 1.25, 0, 1.0 + (0.14 if i in (1, 2) else 0.0))
            rod(G, (x, 0, 0.35), top, 0.14, skin).parent = hand
            G.sphere(0.14, skin, top).parent = hand
        rod(G, (-side * 0.5, -0.05, -0.1), (-side * 0.98, -0.05, 0.45), 0.17, skin).parent = hand
        G.sphere(0.17, skin, (-side * 0.98, -0.05, 0.45)).parent = hand
        G.box((0.95, 0.62, 0.5), cuff, (0, 0, -0.68), round_=0.14).parent = hand
        G.prism(G.star_points(0.3, 0.13), 0.08, cuff, (0, -0.27, 0.02), (90, 0, 0)).parent = hand
        hand.location = (side * 2.55, 0.3, 2.65)
        hand.rotation_euler = (0, math.radians(side * 38), 0)
    at, r = (0.0, -0.9, 1.3), 1.08
    G.sphere(r, G.lacquer("#f8f6f0", 0.18), at)
    from mathutils import Vector

    black = G.lacquer("#16161c", 0.25)
    phi = (1 + 5 ** 0.5) / 2
    spots = [v for a in (-1, 1) for b in (-phi, phi) for v in ((0, a, b), (a, b, 0), (b, 0, a))]
    tip = Vector((0.25, -1.0, 0.3)).normalized().rotation_difference(Vector(spots[0]).normalized()).inverted()
    for v in spots:
        n = tip @ Vector(v).normalized()
        if n.z < -0.6:
            continue
        o = G.prism([(0.36 * math.cos(2 * math.pi * i / 5), 0.36 * math.sin(2 * math.pi * i / 5)) for i in range(5)], 0.06, black, tuple(Vector(at) + n * (r - 0.05)), round_=0.02)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = n.to_track_quat("Z", "Y")


def strike(G):
    """The high striker: the puck flying up its board toward the brass bell, and the mallet that sent it."""
    G.studio(10, 10.0, (0, 0, 2.6))
    pad(G, 9.0, 3.2, "#5a1a8a")
    x = -1.9
    G.box((1.9, 0.4, 4.0), G.walnut(), (x, 0.3, 2.2), round_=0.14)
    for i, color in enumerate(("#2fbf5a", "#9ad83a", "#ffd23a", "#ff9a2a", "#ff4040")):
        G.box((1.5, 0.12, 0.68), G.lacquer(color, 0.14), (x, 0.08, 0.62 + i * 0.74), round_=0.04)
    rod(G, (x, -0.1, 0.3), (x, -0.1, 4.4), 0.06, G.steel())
    G.cyl(0.46, 0.42, G.lacquer("#1840c0", 0.12), (x, -0.2, 3.15), round_=0.12)
    bell = G.gold(0.14)
    G.lathe([(0.0, 0.92), (0.3, 0.88), (0.55, 0.66), (0.62, 0.3), (0.86, 0.04), (0.82, 0.0), (0.55, 0.12), (0.0, 0.16)], bell, (x, 0.0, 4.2))
    G.sphere(0.14, bell, (x, 0, 5.16))
    for a in (150, 115, 65, 30):
        d = (math.cos(math.radians(a)), math.sin(math.radians(a)))
        rod(G, (x + d[0] * 1.05, -0.2, 4.55 + d[1] * 0.75), (x + d[0] * 1.55, -0.2, 4.55 + d[1] * 1.12), 0.07, G.mat("#fff4c0", 0.3, emit=1.0))
    head, grain = (2.55, -0.7, 2.6), G.maple()
    holder = G.link(G.bpy.data.objects.new("mallet", None))
    G.cyl(0.82, 2.0, grain, (0, 0, 0), (0, 90, 0), round_=0.14).parent = holder
    for e in (-0.72, 0.72):
        G.cyl(0.86, 0.3, G.lacquer("#d01830", 0.14), (e, 0, 0), (0, 90, 0), round_=0.05).parent = holder
    rod(G, (0, 0, -0.7), (0, 0, -3.1), 0.2, G.walnut()).parent = holder
    G.sphere(0.27, G.brass(), (0, 0, -3.1)).parent = holder
    holder.location = head
    holder.rotation_euler = (0, math.radians(-34), 0)


def lockpick(G):
    """A brass padlock with its three code wheels, and the pick working in its keyway."""
    G.studio(14, 9.0, (0, 0, 2.25))
    pad(G, 8.8, 3.4, "#24305a")
    brass, steel = G.gold(0.26), G.steel(0.18)
    x = -0.9
    G.tube([(x - 1.25, 0, 2.6), (x - 1.25, 0, 3.6), (x - 0.82, 0, 4.25), (x, 0, 4.48), (x + 0.82, 0, 4.25), (x + 1.25, 0, 3.6), (x + 1.25, 0, 2.6)], 0.27, steel)
    G.box((4.3, 1.1, 3.0), brass, (x, 0, 1.7), round_=0.42)
    G.box((3.7, 0.2, 1.3), G.lacquer("#201408", 0.3), (x, -0.52, 2.15), round_=0.12)
    for i, n in enumerate((7, 3, 9)):
        tile(G, n, (x - 1.15 + i * 1.15, -0.72, 2.15), 0.98, 1.16, "#fff6e0", size=0.82, thick=0.2)
    black = G.lacquer("#0c0804", 0.6)
    G.cyl(0.26, 0.14, black, (x, -0.56, 0.95), (90, 0, 0))
    G.box((0.18, 0.14, 0.5), black, (x, -0.56, 0.7), round_=0.04)
    G.tube([(x, -0.6, 0.9), (x + 0.9, -1.2, 0.92), (x + 2.6, -1.3, 1.25), (x + 4.7, -1.3, 1.9)], 0.095, steel)
    rod(G, (x + 3.2, -1.3, 1.44), (x + 4.9, -1.3, 1.96), 0.27, G.lacquer("#d02848", 0.2))
    G.sphere(0.27, G.lacquer("#d02848", 0.2), (x + 4.9, -1.3, 1.96))
    rod(G, (x, -0.6, 0.66), (x + 0.6, -1.5, 0.45), 0.09, steel)
    rod(G, (x + 0.6, -1.5, 0.45), (x + 3.3, -1.7, 0.4), 0.09, steel)


def dig(G):
    """A patch of packed earth, three squares of it dug out to their gems, and the pickaxe."""
    G.studio(56, 9.4, (0.25, -0.05, 0.4))
    G.box((6.9, 5.3, 0.3), G.walnut(), (-0.9, 0, 0.15), round_=0.2)
    earth = G.textured(G.mat("#8a5a2a", 0.95, spec=0.1), 7, 0.9, ("#5a3416", "#a87238"))
    hole = G.mat("#241206", 0.9, spec=0.1)
    found = {(1, 0): ("#e8203c", "octagon"), (3, 1): ("#20b4f0", "diamond"), (0, 2): ("#28d870", "hex")}
    for c in range(4):
        for r in range(3):
            x, y = -0.9 + (c - 1.5) * 1.62, (1 - r) * 1.62
            if (c, r) not in found:
                G.box((1.46, 1.46, 0.62), earth, (x, y, 0.55), round_=0.22)
                continue
            G.box((1.46, 1.46, 0.08), hole, (x, y, 0.33), round_=0.02)
            color, cut = found[(c, r)]
            shape = {"octagon": G.octagon(1.15, 1.15, 0.33), "diamond": outline("diamond", 1.3), "hex": [(0.66 * math.cos(math.pi * i / 3), 0.66 * math.sin(math.pi * i / 3)) for i in range(6)]}[cut]
            G.gem(shape, 0.42, color, (x, y, 0.5), facet=0.2)
    rnd = random.Random(4)
    for _ in range(26):
        G.sphere(rnd.uniform(0.07, 0.17), earth, (rnd.uniform(2.6, 4.2), rnd.uniform(-2.3, 0.2), 0.14), (1, 1, 0.7))
    rod(G, (3.9, -2.0, 0.55), (3.2, 1.6, 0.75), 0.17, G.maple())
    G.tube([(1.95, 0.95, 0.6), (2.6, 1.55, 0.82), (3.2, 1.72, 0.9), (3.85, 1.7, 0.82), (4.6, 1.3, 0.6)], 0.17, G.steel(0.25))


def pachinko(G):
    """The upright board: brass pins, steel balls dropping through them and the prize cups below."""
    G.studio(10, 9.6, (0, 0, 2.6))
    G.box((8.8, 0.3, 5.3), G.walnut(), (0, 0.45, 2.7), round_=0.14)
    G.box((8.2, 0.1, 4.7), G.lacquer("#1c2c8a", 0.3), (0, 0.27, 2.7), round_=0.03)
    G.tube([(x, 0.18, z + 2.7) for x, z in G.rounded_rect(8.4, 4.9, 0.35)], 0.11, G.gold(0.2), cyclic=True, smooth=False)
    pin = G.gold(0.14)
    for row in range(4):
        n = 7 if row % 2 else 8
        for i in range(n):
            x, z = (i - (n - 1) / 2) * 0.98, 4.35 - row * 0.74
            G.cyl(0.12, 0.45, pin, (x, 0.0, z), (90, 0, 0), round_=0.04)
    for i, color in enumerate(("#ff4868", "#ffb02a", "#38d878", "#ffe84a", "#38d878", "#ffb02a", "#ff4868")):
        x = (i - 3) * 1.14
        G.box((1.0, 0.6, 0.52), G.lacquer(color, 0.14), (x, -0.05, 0.62), round_=0.12)
        rod(G, (x - 0.57, -0.1, 0.35), (x - 0.57, -0.1, 1.35), 0.06, pin)
    rod(G, (3.99, -0.1, 0.35), (3.99, -0.1, 1.35), 0.06, pin)
    chrome = G.steel(0.06)
    for x, z in ((-1.95, 3.98), (0.49, 3.25), (-0.98, 2.5), (2.45, 1.75), (-2.3, 0.98)):
        G.sphere(0.36, chrome, (x, -0.3, z))
    G.sphere(0.36, G.gold(0.08), (0.95, -0.3, 4.75))


def marbles(G):
    """Glass marbles racing down the zig-zag of wooden ramps to the checkered line."""
    G.studio(14, 9.4, (0, 0, 2.3))
    wood, brass = G.maple(), G.brass()
    runs = (((-4.3, 4.55), (2.6, 3.55)), ((4.3, 3.05), (-2.6, 1.9)), ((-4.3, 1.5), (2.3, 0.5)))
    for (ax, az), (bx, bz) in runs:
        rod(G, (ax, 0, az), (bx, 0, bz), 0.17, wood)
        rod(G, (ax, -0.45, az - 0.05), (bx, -0.45, bz - 0.05), 0.08, brass)
        for p in ((ax, az), (bx, bz)):
            G.sphere(0.2, brass, (p[0], 0, p[1]))

    def roll(run, t, color, r=0.52):
        (ax, az), (bx, bz) = runs[run]
        x, z = ax + (bx - ax) * t, az + (bz - az) * t + 0.17 + r
        G.sphere(r, G.mat(color, 0.02, coat=1.0, emit=0.12), (x, -0.2, z))
        G.tube([(x - r * 0.6, -0.2 - r * 0.8, z - r * 0.15), (x, -0.2 - r * 1.02, z + r * 0.12), (x + r * 0.6, -0.2 - r * 0.8, z - r * 0.02)], r * 0.09, G.lacquer("#ffffff", 0.1))

    roll(0, 0.14, "#e8203c")
    roll(0, 0.62, "#1878f0")
    roll(1, 0.34, "#ffb818")
    roll(2, 0.18, "#18c060")
    roll(2, 0.66, "#a040e8")
    for i in range(3):
        for j in range(6):
            G.box((0.36, 0.3, 0.36), G.lacquer("#141418" if (i + j) % 2 else "#ffffff", 0.2), (3.0 + i * 0.36, -0.1, 0.2 + j * 0.36), round_=0.02)


def scratch(G):
    """A scratch card half uncovered, three stars in a line, and the coin that did it."""
    G.studio(58, 9.4, (0.15, -0.1, 0.35))
    G.box((6.6, 5.0, 0.22), G.lacquer("#5a20a8", 0.16), (-1.0, 0, 0.12), round_=0.1)
    G.tube([(x - 1.0, y, 0.24) for x, y in G.rounded_rect(6.4, 4.8, 0.3)], 0.07, G.gold(0.2), cyclic=True, smooth=False)
    foil = G.textured(G.mat("#e8c468", 0.28, metal=1.0), 5, 0.7)
    shown = {(0, 1): "star", (1, 1): "star", (2, 1): "star", (1, 0): "diamond", (2, 2): "heart"}
    for c in range(3):
        for r in range(3):
            x, y = -1.0 + (c - 1) * 2.02, (1 - r) * 1.52
            if (c, r) not in shown:
                G.box((1.86, 1.36, 0.14), foil, (x, y, 0.3), round_=0.06)
                continue
            G.box((1.86, 1.36, 0.1), G.lacquer("#fff6e0", 0.3), (x, y, 0.27), round_=0.06)
            kind = shown[(c, r)]
            pts = G.star_points(0.66, 0.3) if kind == "star" else outline(kind, 1.05)
            G.prism(pts, 0.18, G.lacquer({"star": "#f08a00", "diamond": "#1878f0", "heart": "#e8203c"}[kind], 0.1), (x, y, 0.32), round_=0.04)
    G.coin(1.05, (3.45, -1.0, 0.9), (58, 24, 0), "*")
    rnd = random.Random(8)
    for _ in range(40):
        G.box((rnd.uniform(0.08, 0.26), 0.07, 0.04), foil, (rnd.uniform(2.4, 4.3), rnd.uniform(-2.3, 1.6), 0.05), (0, 0, rnd.uniform(0, 180)), round_=0.01)


def bingo(G):
    """Five called balls, one under each letter, before a daubed card."""
    G.studio(20, 9.6, (0, 0, 1.95))
    pad(G, 9.2, 4.0, "#8a1446")
    G.box((4.6, 0.25, 4.0), G.lacquer("#fff6e0", 0.3), (0, 1.35, 2.55), round_=0.12)
    ink = G.lacquer("#2a1050", 0.3)
    for i, c in enumerate("BINGO"):
        G.text(c, 0.74, ink, ((i - 2) * 0.86, 1.2, 4.05), (90, 0, 0), depth=0.04)
    for i in range(5):
        for j in range(3):
            x, z = (i - 2) * 0.86, 3.25 - j * 0.78
            G.box((0.74, 0.1, 0.68), G.lacquer("#e4d8f8", 0.3), (x, 1.2, z), round_=0.08)
            if (i, j) in ((0, 0), (1, 1), (2, 2), (3, 1), (4, 0)):
                G.cyl(0.3, 0.14, G.lacquer("#f0a010", 0.14), (x, 1.1, z), (90, 0, 0), round_=0.05)
    for (n, color), (x, y, z) in zip(((7, "#1878f0"), (22, "#e8203c"), (41, "#f4f0e8"), (53, "#18b858"), (68, "#f0a010")),
                                     ((-3.55, 0.0, 1.15), (-1.8, -0.8, 1.15), (0.0, -1.3, 1.15), (1.8, -0.8, 1.15), (3.55, 0.0, 1.15))):
        ball(G, (x, y, z), 0.95, color, n)


def pickbox(G):
    """Three wrapped boxes, the middle one opened on a burst of coins."""
    G.studio(20, 9.4, (0, 0, 2.05))
    pad(G, 9.0, 3.6, "#14486a")
    gold = G.gold(0.18)

    def gift(x, color, w, h, open_):
        paper = G.lacquer(color, 0.16)
        G.box((w, w * 0.8, h), paper, (x, 0, 0.2 + h / 2), round_=0.08)
        G.box((0.36, w * 0.8 + 0.06, h + 0.02), gold, (x, 0, 0.21 + h / 2), round_=0.03)
        lid = G.link(G.bpy.data.objects.new("lid", None))
        G.box((w * 1.1, w * 0.9, 0.42), paper, (0, 0, 0), round_=0.08).parent = lid
        G.box((0.38, w * 0.9 + 0.06, 0.45), gold, (0, 0, 0), round_=0.03).parent = lid
        for s in (-1, 1):
            G.tube([(0, 0, 0.24), (s * 0.42, 0, 0.72), (s * 0.82, 0, 0.5), (s * 0.56, 0, 0.26), (0, 0, 0.24)], 0.11, gold).parent = lid
        G.sphere(0.18, gold, (0, 0, 0.3)).parent = lid
        lid.location = (x + 0.55, 0.3, 0.2 + h + 2.15) if open_ else (x, 0, 0.2 + h + 0.2)
        lid.rotation_euler = (0, math.radians(20 if open_ else 0), 0)

    gift(-3.05, "#e0284a", 2.0, 1.7, False)
    gift(0.0, "#7a38d8", 2.4, 1.7, True)
    gift(3.05, "#14a870", 2.0, 1.7, False)
    for x, z, yaw, lean in ((-0.55, 2.35, -30, 70), (0.55, 2.55, 25, 80), (0.0, 3.0, 5, 92), (-1.05, 3.15, -40, 100), (1.3, 3.2, 42, 75)):
        G.coin(0.5, (x, -0.35, z), (lean, 0, yaw), "*")


def ringecho(G):
    """The twelve-part ring: the landed segment lifted in gold, its two neighbors echoing it."""
    G.studio(52, 9.4, (0, -0.05, 0.35))
    G.cyl(3.55, 0.35, G.walnut(), (0, 0, 0.18), round_=0.1)
    G.ring(3.5, 0.11, G.gold(0.2), (0, 0, 0.37))
    values = ("0.1", "0", "0.3", "0", "0.6", "0", "0.3", "0", "0.1", "0", "4.36", "0")
    hit = 10
    for i, v in enumerate(values):
        mid = math.radians(90 - (i - hit) * 30 - 180)  # the landed segment sits at the front
        near = (i - hit) % 12 in (1, 11)
        color, up = ("#ffb818", 0.55) if i == hit else ("#ffe08a", 0.34) if near else (("#8a3ae0", "#3a58d8")[i % 2], 0.12)
        arc = [mid + math.radians(k) for k in (-13.6, -6.8, 0, 6.8, 13.6)]
        pts = [(3.3 * math.cos(a), 3.3 * math.sin(a)) for a in arc] + [(1.35 * math.cos(a), 1.35 * math.sin(a)) for a in reversed(arc)]
        G.prism(pts, up, G.lacquer(color, 0.12), (0, 0, 0.35), round_=0.05)
        G.text(v, 0.66 if i == hit else 0.56, G.lacquer("#241406" if i == hit or near else "#ffffff", 0.3), (2.45 * math.cos(mid), 2.45 * math.sin(mid), 0.37 + up), depth=0.04)
    G.cyl(1.2, 0.5, G.gold(0.16), (0, 0, 0.6), round_=0.18)
    G.sphere(0.45, G.lacquer("#e8203c", 0.08), (0, 0, 0.95))
    arrow(G, (0, -0.3, 0.98), (0, -1.55, 0.98), 0.16, G.lacquer("#e8203c", 0.12))


def compasspick(G):
    """The brass compass with its eight points and the two-colored needle swinging."""
    G.studio(52, 9.0, (0, -0.1, 0.45))
    G.cyl(3.45, 0.55, G.gold(0.2), (0, 0, 0.28), round_=0.18)
    G.cyl(3.0, 0.1, G.lacquer("#fff4dc", 0.3), (0, 0, 0.57))
    G.ring(3.05, 0.14, G.brass(), (0, 0, 0.62))
    ink = G.lacquer("#241c50", 0.3)
    for i in range(8):
        a = math.radians(90 - i * 45)
        c, s = math.cos(a), math.sin(a)
        if i % 2 == 0:
            G.text("NESW"[i // 2], 1.0, G.lacquer("#c01830", 0.2) if i == 0 else ink, (c * 2.3, s * 2.3, 0.66), depth=0.05)
        else:
            G.prism(outline("diamond", 0.75), 0.1, ink, (c * 2.3, s * 2.3, 0.6), (0, 0, math.degrees(a) - 90), round_=0.02)
    turn = -52
    for color, pts in (("#e8203c", [(-0.46, 0), (0.46, 0), (0, 2.75)]), ("#2a48c0", [(0.46, 0), (-0.46, 0), (0, -2.75)])):
        G.prism(pts, 0.2, G.lacquer(color, 0.08), (0, 0, 0.82), (0, 0, turn), round_=0.05)
    G.cyl(0.42, 0.4, G.gold(0.12), (0, 0, 1.05), round_=0.14)


def vaultkey(G):
    """The great key held before the vault's round door."""
    G.studio(10, 9.2, (0, 0, 2.35))
    pad(G, 9.0, 3.0, "#3a2408")
    steel, dark = G.steel(0.28), G.steel(0.42)
    x = 1.55
    G.cyl(2.3, 0.6, dark, (x, 0.8, 2.45), (90, 0, 0), round_=0.12)
    G.cyl(1.92, 0.3, steel, (x, 0.45, 2.45), (90, 0, 0), round_=0.08)
    for i in range(12):
        a = 2 * math.pi * i / 12
        G.sphere(0.15, G.gold(0.2), (x + 2.1 * math.cos(a), 0.45, 2.45 + 2.1 * math.sin(a)))
    for i in range(3):
        a = math.pi * i / 3 + 0.25
        d = (math.cos(a) * 1.45, math.sin(a) * 1.45)
        rod(G, (x - d[0], 0.1, 2.45 - d[1]), (x + d[0], 0.1, 2.45 + d[1]), 0.12, steel)
        for s in (-1, 1):
            G.sphere(0.24, G.gold(0.14), (x + s * d[0], 0.1, 2.45 + s * d[1]))
    G.cyl(0.55, 0.45, G.gold(0.16), (x, 0.05, 2.45), (90, 0, 0), round_=0.14)
    gold = G.gold(0.14)
    G.ring(0.82, 0.27, gold, (-3.3, -0.9, 2.75), (90, 0, 0))
    mark(G, "diamond", (-3.3, -0.85, 2.75), 0.72, G.lacquer("#e8203c", 0.08), depth=0.2)
    rod(G, (-2.45, -0.9, 2.45), (0.6, -0.9, 1.4), 0.25, gold)
    for t, h in ((0.99, 0.95), (0.78, 0.65)):
        px, pz = -2.45 + 3.05 * t, 2.45 - 1.05 * t
        G.box((0.36, 0.28, h), gold, (px - h * 0.16, -0.9, pz - h * 0.48), (0, 19, 0), round_=0.06)
    G.sphere(0.27, gold, (0.6, -0.9, 1.4))


def colorruns(G):
    """Seven cut gems in a row, each run of one color underlined in gold."""
    G.studio(8, 9.6, (0, 0, 2.1))
    pad(G, 9.4, 2.6, "#10283a")
    reds = ("#e8203c", G.octagon(1.14, 2.1, 0.4))
    blues = ("#1c7cf0", [(-0.6, -0.7), (0, -1.15), (0.6, -0.7), (0, 1.15)])
    greens = ("#18c060", G.octagon(1.14, 1.7, 0.2))
    row = (reds, reds, reds, blues, blues, greens, greens)
    for i, (color, shape) in enumerate(row):
        G.gem(shape, 0.5, color, ((i - 3) * 1.27, 0, 2.55 + (0.3 if i % 2 else 0.0)), (90, 0, 0), facet=0.24)
    bar = G.gold(0.16)
    for a, b in ((0, 2), (3, 4), (5, 6)):
        rod(G, ((a - 3) * 1.27 - 0.38, -0.1, 0.72), ((b - 3) * 1.27 + 0.38, -0.1, 0.72), 0.19, bar)
        for p in (((a - 3) * 1.27 - 0.38, -0.1, 0.72), ((b - 3) * 1.27 + 0.38, -0.1, 0.72)):
            G.sphere(0.19, bar, p)


def orbitmatch(G):
    """Two rings of symbols, one inside the other, with the matching pair lined up under gold."""
    G.studio(56, 9.0, (0, -0.15, 0.4))
    G.cyl(3.55, 0.3, G.lacquer("#141040", 0.2), (0, 0, 0.15), round_=0.1)
    for R in (3.5, 2.05):
        G.ring(R, 0.08, G.gold(0.2), (0, 0, 0.32))
    kinds = {"star": ("#f0a000", G.star_points(0.5, 0.23)), "gem": ("#18b4f0", outline("diamond", 0.95)), "coin": ("#20c060", outline("circle", 0.78)),
             "crown": ("#e8307a", [(-0.42, -0.34), (0.42, -0.34), (0.48, 0.36), (0.2, 0.06), (0, 0.44), (-0.2, 0.06), (-0.48, 0.36)])}

    def token(kind, a, R, big):
        x, y = R * math.cos(a), R * math.sin(a)
        color, pts = kinds[kind]
        G.cyl(big, 0.26, G.lacquer("#fff6e0", 0.2), (x, y, 0.45), round_=0.08)
        G.prism([(px * big / 0.6, py * big / 0.6) for px, py in pts], 0.14, G.lacquer(color, 0.1), (x, y, 0.56), round_=0.03)

    outer, inner = ("star", "gem", "crown", "coin", "star", "gem"), ("star", "crown", "gem", "coin", "crown", "star")
    for i in range(6):
        a = math.radians(-90 + i * 60)
        token(outer[i], a, 2.78, 0.62)
        token(inner[i], a, 1.34, 0.5)
    for y in (-2.78, -1.34):
        G.ring(0.74 if y < -2 else 0.62, 0.09, G.mat("#ffe070", 0.2, metal=0.5, emit=0.9), (0, y, 0.62))


SCENES = {
    "penalty": ("#4ab848", "#06300c", penalty),
    "strike": ("#d84860", "#340612", strike),
    "lockpick": ("#8a68d0", "#1a0c38", lockpick),
    "dig": ("#30b0a0", "#032a2a", dig),
    "pachinko": ("#e07828", "#381404", pachinko),
    "marbles": ("#48a0e0", "#051e40", marbles),
    "scratch": ("#38b848", "#06280c", scratch),
    "bingo": ("#e05088", "#380824", bingo),
    "pickbox": ("#e08848", "#3a1606", pickbox),
    "ringecho": ("#78c838", "#143004", ringecho),
    "compasspick": ("#a848c8", "#240830", compasspick),
    "vaultkey": ("#c0a030", "#2a2004", vaultkey),
    "colorruns": ("#30c0a8", "#032e2c", colorruns),
    "orbitmatch": ("#d07838", "#301204", orbitmatch),
}
