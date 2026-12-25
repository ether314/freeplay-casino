# Lobby covers for the dice games: large casino dice on felt in a lit 3D table scene, with a cup, a tray or one prop that tells the game's rule
# (tools/assets/table_scene_kit.py builds the set and holds the three steps: render under the hive Blender lock, --finish, --record).
#
#   flock /tmp/hive-blender.lock blender -b -t 2 -P tools/assets/dice-cover-scenes.py -- --out DIR [--only craps,sicbo] [--samples 24]
#   python3 -I tools/assets/dice-cover-scenes.py --finish DIR [--only a,b] [--sheet OUT.png]   (writes assets/dice/cover-<id>.webp, 510 by 312)
#   python3 -I tools/assets/dice-cover-scenes.py --record                                      (records their hashes: node tools/check-scene-covers.mjs)
#
# The lobby's badge sits over a cover's top left corner, so the piece that tells the rule stands clear of it.
import importlib.util
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def _kit():
    spec = importlib.util.spec_from_file_location("table_scene_kit", os.path.join(HERE, "table_scene_kit.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def row(K, values, y=-0.3, s=1.7, gap=None, color="ivory", x0=0.0, yaws=(14, -9, 6, -13, 10, -6)):
    """Dice side by side, centred on x0; `color` may be one name or one for each die."""
    gap = gap or s * 1.18
    for i, v in enumerate(values):
        c = color if isinstance(color, str) else color[i]
        K.die(v, x0 + (i - (len(values) - 1) / 2) * gap, y + (0.14 if i % 2 else -0.08), s, yaws[i % len(yaws)], c)


def pair(K, a, b, y=-0.35, s=2.1, color="ivory", x0=0.0, gap=2.7):
    colors = (color, color) if isinstance(color, str) else color
    K.die(a, x0 - gap / 2, y, s, 17, colors[0])
    K.die(b, x0 + gap / 2, y + 0.2, s, -13, colors[1])


# ------------------------------------------------------------------ the games
def boostdice(K):
    """The player-favored dice: a gold arrow going up over a pair of reds and a heap of gold."""
    pair(K, 6, 5, -0.5, 1.95, "red", -1.3, 2.45)
    K.arrow((2.6, 0.9, 0.3), (3.5, 0.9, 3.0), 0.24, "#ffc830")
    K.stack("H", 1.95, -0.5, 6, 0.65)
    K.stack("H", 3.3, -0.2, 9, 0.65)


def craps(K):
    """A throw off the back wall: two reds, one still in the air, and the puck turned to ON."""
    G = K.G
    for i in range(-8, 9):  # the diamond rubber of a craps table's back wall
        G.cyl(0.33, 0.62, G.lacquer("#0e4a2a", 0.45), (i * 0.62, 2.85, 0.33), (0, 0, 45), verts=4, round_=0.02, r2=0.02)
    K.die(3, -1.5, -0.6, 2.0, 24, "red")
    K.die(4, 0.95, 0.1, 2.0, -20, "red", z=1.9, tip=(16, -20))
    G.cyl(0.95, 0.26, G.lacquer("#f6f2ea", 0.2), (3.0, -0.55, 0.13), round_=0.05)
    G.ring(0.72, 0.05, G.lacquer("#111116", 0.3), (3.0, -0.55, 0.27))
    G.text("ON", 0.66, G.lacquer("#111116", 0.3), (3.0, -0.55, 0.3), depth=0.02)
    K.chips(-3.6, 0.6, 5, "#c8101c")


def sicbo(K):
    """The shaker: three dice on its brass plate, the glass dome lifted behind them."""
    G = K.G
    G.cyl(2.55, 0.34, G.walnut(), (0, 0, 0.17), round_=0.1)
    G.cyl(2.3, 0.1, G.lacquer("#8a0e14", 0.35), (0, 0, 0.38), round_=0.02)
    G.ring(2.42, 0.11, G.gold(0.16), (0, 0, 0.38))
    for v, x, y, yaw in ((4, -1.2, 0.0, 18), (5, 0.15, -0.65, -8), (6, 1.25, 0.25, -24)):
        K.die(v, x, y, 1.3, yaw, z=1.08)
    glass = K.clear_glass()
    R = 1.6
    dome = [(R * math.cos(math.radians(a)), R * math.sin(math.radians(a))) for a in range(0, 91, 6)]
    G.lathe(dome + [(0.001, R - 0.03)], glass, (3.05, 1.2, 0.6), (0, 40, 0))
    G.ring(R, 0.08, G.gold(0.18), (3.05, 1.2, 0.6), (0, 40, 0))
    G.sphere(0.26, G.gold(0.14), (3.05 + R * 0.66, 1.2, 0.6 + R * 0.79))
    K.chips(-3.6, -0.2, 6, "#1650c8")
    K.chips(-3.0, 0.9, 3, "#108040")


def chuckaluck(K):
    """The birdcage: three dice tumbling in a brass hourglass on its axle."""
    G = K.G
    brass = G.gold(0.2)
    K.camera(10.0, 27, (0, 0.3, 1.9), (0, -0.4, 1.9))
    zc = 2.15
    for x, rr in ((-2.5, 1.75), (0.0, 1.15), (2.5, 1.75)):
        G.ring(rr, 0.09, brass, (x, 0, zc), (0, 90, 0))
    for i in range(9):
        a = math.tau * (i + 0.5) / 9
        c, sn = math.cos(a), math.sin(a)
        K.bar((-2.5, 1.75 * c, zc + 1.75 * sn), (0, 1.15 * c, zc + 1.15 * sn), 0.035, brass)
        K.bar((0, 1.15 * c, zc + 1.15 * sn), (2.5, 1.75 * c, zc + 1.75 * sn), 0.035, brass)
    for x in (-3.0, 3.0):
        K.bar((x, 0, 0), (x, 0, zc), 0.15, brass)
        G.cyl(0.6, 0.2, G.walnut(), (x, 0, 0.1), round_=0.06)
        G.sphere(0.25, brass, (x, 0, zc))
    K.bar((-3.0, 0, zc), (-2.5, 0, zc), 0.08, brass)
    K.bar((2.5, 0, zc), (3.0, 0, zc), 0.08, brass)
    K.die(5, -1.55, 0.0, 1.45, 25, "red", z=1.55, tip=(14, 22))
    K.die(3, 0.05, -0.2, 1.15, -12, "red", z=2.3, tip=(-18, 10))
    K.die(6, 1.55, 0.0, 1.45, -28, "red", z=1.85, tip=(8, -18))


def dice(K):
    """Pick your odds: a die on a brass slider that runs from 1 to 100."""
    K.die(4, -0.2, 0.45, 2.3, 24)
    K.bar((-2.9, -1.35, 0.18), (2.9, -1.35, 0.18), 0.17, K.G.walnut())
    K.line(-2.9, 0.9, -1.35, "#ffb428", 2.0, 0.36)
    K.G.sphere(0.4, K.G.gold(0.14), (0.9, -1.35, 0.42))
    K.plaque("1", -3.6, -0.6, 1.2, 1.15)
    K.plaque("100", 3.45, -0.6, 1.75, 1.15)


def twodice(K):
    """Name the total: a pair and the sum they make, beside the cup that threw them."""
    pair(K, 3, 4, -0.55, 1.95, "ivory", -0.7, 2.45)
    K.plaque("7", 3.15, 0.3, 1.6, 1.8, "#ffd04a")
    K.cup(-3.35, 1.25, tip=64, yaw=-18, s=1.05)


def bigdie(K):
    """One big die: a five or a six wins."""
    K.die(6, -0.5, -0.2, 2.9, 20, front=5)
    K.plaque("5 · 6", 2.9, 0.1, 2.3, 1.35, "#ffd04a")
    K.arrow((-3.4, 0.6, 0.4), (-3.4, 0.6, 2.9), 0.2)


def odddie(K):
    """One die under the reading glass, and the three odd faces that win."""
    K.die(3, -1.5, -0.1, 2.4, 20)
    K.magnifier(-1.25, -0.75, 2.7, 1.3, (-1.0, -0.2), 40)
    for i, n in enumerate("135"):
        K.plaque(n, 1.15 + i * 1.22, 0.3 - i * 0.2, 0.95, 1.25)


def topdie(K):
    """Three dice and the highest of them, raised and crowned."""
    K.die(2, -2.9, -0.4, 1.55, 16)
    K.die(4, -1.1, -0.7, 1.55, -10)
    K.G.cyl(1.3, 0.75, K.G.lacquer("#3a0a10"), (1.75, 0.25, 0.375), round_=0.08)
    K.G.ring(1.3, 0.09, K.G.gold(0.18), (1.75, 0.25, 0.75))
    K.die(6, 1.75, 0.2, 1.75, -18, "red", z=1.66)
    K.crown(1.75, 0.6, 2.85, 0.72)


def repeatroll(K):
    """The same face again: two alike, with a loop arrow from one to the other."""
    pair(K, 2, 2, -0.55, 2.0, "green", 0.0, 3.3)
    K.arrow((-1.9, 0.5, 2.15), (1.9, 0.4, 2.25), 0.2, "#ffc830", via=((-1.0, 0.9, 3.3), (0.9, 0.9, 3.35)))


def dicerace(K):
    """Two lanes to the checkered flag."""
    for x in range(-4, 5):
        K.G.box((0.06, 2.9, 0.03), K.G.ivory(), (x * 0.95, -0.05, 0.015), round_=0)
    K.line(-4.4, 3.3, -0.05, "#ffe070", 1.2)
    K.die(5, 1.2, -0.85, 1.5, 15, "green")
    K.die(2, -1.7, 0.85, 1.5, -15, "red")
    K.flag(2.95, 0.6, 3.1, 0.4)


def diceclimb(K):
    """A climb of steps, one die higher each time."""
    K.camera(10.2, 30, (0, 0.3, 1.6))
    K.steps((-2.7, -0.9, 0.9, 2.7), (0.3, 0.85, 1.4, 1.95))
    for x, h, v in ((-2.7, 0.3, 3), (-0.9, 0.85, 4), (0.9, 1.4, 5)):
        K.die(v, x, 0.4, 1.2, 12, "green", z=h + 0.69)
    K.flag(2.95, 0.5, 4.1, 0.34, 4, 3)


def dicehands(K):
    """Five dice ranked like a poker hand: a full house laid out in the tray, under a crown."""
    K.tray(0, -0.3, 8.3, 2.4, "#4a0c22")
    for i, (v, yaw) in enumerate(((3, 10), (3, -7), (3, 6), (5, -9), (5, 8))):
        K.die(v, (i - 2) * 1.58 + (0.28 if i > 2 else -0.1), -0.3, 1.38, yaw, z=0.8)
    K.crown(-1.6, 1.75, 0.55, 0.8)
    K.cup(3.0, 2.0, "#101010", s=0.9)


def coupondice(K):
    """Four dice all one face, and the coupon for it: the rule, never a payout (the Boost wears this cover and pays differently)."""
    for v, x, y, yaw in ((4, -3.2, -0.5, 14), (4, -1.55, -0.95, -8), (4, -2.35, 0.95, 4), (4, -0.55, 0.45, -18)):
        K.die(v, x, y, 1.45, yaw, "red")
    K.ticket("1 FACE", 2.3, -0.1, 3.2, 1.85, yaw=-8)


def diceduel(K):
    """Two cups face to face: your red dice against the house's ivory."""
    K.cup(-3.6, 1.6, "#7a1010", 1.1, 52, -12)
    K.cup(3.6, 1.6, "#14141a", 1.1, -52, 12)
    for v, x, y, yaw, c in ((6, -3.0, -0.75, 22, "red"), (5, -1.65, 0.0, -8, "red"), (3, 1.65, 0.0, 12, "ivory"), (4, 3.0, -0.75, -20, "ivory")):
        K.die(v, x, y, 1.3, yaw, c)
    K.G.cyl(0.55, 0.9, K.G.walnut(), (0, 0.7, 0.45), round_=0.08)
    K.plaque("VS", 0, 0.7, 1.7, 1.35, "#ffd04a", z=0.9)


def sumtoten(K):
    """Roll until ten: the rolls and the target."""
    row(K, (4, 3, 3), -0.6, 1.6, 1.82, "ivory", -1.15)
    K.plaque("10", 3.05, 0.15, 2.0, 1.75, "#ffd04a")
    K.arrow((-2.6, 1.25, 1.7), (2.0, 1.1, 1.9), 0.13, "#ffc830", via=((-0.3, 1.45, 2.75),))


def sixagain(K):
    """A six rolls again: the six, the loop, and the die it sends back."""
    K.die(6, -1.55, -0.45, 2.25, 18, "red")
    K.die(2, 1.95, 0.35, 1.65, -20)
    K.mark(-1.55, -0.45, 1.75)
    K.arrow((-1.2, 0.5, 2.55), (2.0, 0.5, 2.0), 0.19, "#22d060", via=((0.3, 0.8, 3.35),))


def sixsymbols(K):
    """Three dice wearing the six symbols: each face a cherry, a bell, a seven or a diamond."""
    G = K.G

    def symbol(kind, s):
        holder = G.link(K.bpy.data.objects.new("symbol", None))
        if kind == "diamond":
            G.prism([(0, -0.34 * s), (0.25 * s, 0), (0, 0.34 * s), (-0.25 * s, 0)], 0.04, G.lacquer("#1470e8", 0.05), round_=0.01).parent = holder
        elif kind == "seven":
            G.text("7", 0.72 * s, G.lacquer("#d8101c", 0.1), (0, 0, 0.03), depth=0.03).parent = holder
        elif kind == "cherry":
            red = G.lacquer("#d00c20", 0.05)
            for dx in (-0.15, 0.15):
                G.sphere(0.14 * s, red, (dx * s, -0.12 * s, 0.03), (1, 1, 0.5)).parent = holder
                K.bar((dx * s, -0.04 * s, 0.05), (0.04 * s, 0.27 * s, 0.05), 0.025 * s, G.lacquer("#1a7a20")).parent = holder
        else:  # the bell
            pts = [(-0.28, -0.14), (0.28, -0.14), (0.2, -0.05), (0.16, 0.16), (0.08, 0.26), (-0.08, 0.26), (-0.16, 0.16), (-0.2, -0.05)]
            gold = G.lacquer("#f0a800", 0.12)
            G.prism([(x * s, y * s) for x, y in pts], 0.06, gold, round_=0.02).parent = holder
            G.sphere(0.07 * s, gold, (0, -0.2 * s, 0.04)).parent = holder
        return holder

    s = 2.15
    for x, y, yaw, top, front in ((-2.7, -0.2, 14, "cherry", "bell"), (0.0, -0.55, -4, "seven", "cherry"), (2.7, -0.1, -16, "bell", "diamond")):
        cube = G.link(K.bpy.data.objects.new("symbol-die", None))
        G.box((s, s, s), G.ivory(), (0, 0, 0), round_=s * 0.12).parent = cube
        face = symbol(top, s * 0.98)
        face.parent, face.location = cube, (0, 0, s / 2 + 0.005)
        face = symbol(front, s * 0.98)
        face.parent, face.location, face.rotation_euler = cube, (0, -s / 2 - 0.005, 0), (math.radians(90), 0, 0)
        cube.location = (x, y, s / 2)
        cube.rotation_euler = (0, 0, math.radians(yaw))


def sixcount(K):
    """Four dice, the sixes ringed and counted."""
    for x, v, yaw in ((-3.45, 6, 12), (-1.55, 2, -8), (0.35, 6, -5)):
        K.die(v, x, -0.45, 1.55, yaw)
        if v == 6:
            K.mark(x, -0.45, 1.2)
    K.die(3, -1.0, 1.55, 1.4, 20)
    K.plaque("2 × 6", 2.95, 0.0, 2.4, 1.5, "#ffd04a")


def doubles(K):
    """A matching pair, ringed as one."""
    pair(K, 4, 4, -0.35, 2.2, ("ivory", "red"), 0.0, 3.9)
    for z in (0.95, 1.65):
        K.bar((-0.45, -0.3, z), (0.45, -0.3, z), 0.16)
    K.star(0, 0.8, 3.05, 0.75)


def lowdice(K):
    """A total of four or less: two low faces and the way down."""
    pair(K, 1, 2, -0.45, 2.0, "ivory", -1.15, 2.6)
    K.plaque("≤ 4", 2.55, 0.35, 2.1, 1.5)
    K.arrow((3.9, -0.4, 3.0), (3.9, -0.4, 0.3), 0.19, "#38b8ff")


def smalldoubles(K):
    """Small doubles only: a pair of twos, and the three faces that count."""
    pair(K, 2, 2, -0.6, 1.8, ("ivory", "red"), -1.85, 2.2)
    for i, n in enumerate("123"):
        K.plaque(n, 1.1 + i * 1.3, -0.25 + i * 0.25, 1.0, 1.35, "#ffd04a")


def nosix(K):
    """Three dice with no six among them, and the six struck out."""
    row(K, (1, 2, 5), -0.65, 1.65, 1.95, "ivory", -0.9, (12, -8, 7))
    K.die(6, 2.95, 1.05, 1.25, -12, "red", z=1.3, front=4)
    K.nope(2.95, 0.3, 1.45, 1.15)


def sevenoreleven(K):
    """A seven on the felt, and the two totals that pay."""
    pair(K, 3, 4, -0.85, 1.95, ("ivory", "red"), 0.0, 2.55)
    K.plaque("7", -3.45, 0.2, 1.6, 1.7, "#ffd04a")
    K.plaque("11", 3.45, 0.2, 1.8, 1.7, "#ffd04a")


def dicerun(K):
    """Three in a row: 3, 4, 5 up a brass rail."""
    K.steps((-2.4, 0.0, 2.4), (0.18, 0.6, 1.02), 0.1, 2.2, 2.2)
    for x, h, v in ((-2.4, 0.18, 3), (0.0, 0.6, 4), (2.4, 1.02, 5)):
        K.die(v, x, 0.0, 1.6, 10, z=h + 0.89)
    K.arrow((-3.4, -1.45, 0.35), (3.5, -1.45, 0.35), 0.15, "#ffc830")


def fourdice(K):
    """Four of a kind: four red fives in the tray, crowned."""
    K.tray(0, -0.4, 8.0, 2.3, "#2a1a04")
    for i, yaw in enumerate((12, -8, 7, -13)):
        K.die(5, (i - 1.5) * 1.95, -0.4, 1.55, yaw, "red", z=0.88)
    K.crown(0, 1.6, 0.9, 0.95)


def rollingdie(K):
    """One die rolled from square to square, its path lit, the total beside it."""
    G = K.G
    for i in range(-3, 4):
        for j in range(-1, 2):
            G.box((1.14, 1.14, 0.08), G.lacquer("#5a1a46" if (i + j) % 2 else "#7a2a60", 0.4), (i * 1.18 - 0.6, j * 1.18, 0.04), round_=0.03)
    for n, (i, j) in enumerate(((-3, -1), (-2, -1), (-2, 0), (-1, 0))):  # the squares it has rolled over, the latest brightest
        G.box((1.0, 1.0, 0.04), K.glow_mat("#ffc040", 0.35 + 0.4 * n), (i * 1.18 - 0.6, j * 1.18, 0.1), round_=0.02)
    K.die(4, -0.55, -0.1, 2.1, 30, "red", z=1.75, tip=(-10, 18))
    K.plaque("21", 3.2, 0.2, 1.9, 1.7, "#ffd04a")


def rundice(K):
    """Five dice in a row, the run of one face underlined."""
    for i, (v, yaw) in enumerate(((2, 8), (2, -6), (2, 5), (5, -8), (1, 10))):
        K.die(v, (i - 2) * 1.75, 0.0, 1.45, yaw)
    K.line(-4.2, 0.72, -1.2, "#ffd34a", 3.0)
    for x in (-4.2, 0.72):
        K.bar((x, -1.2, 0.05), (x, -0.75, 0.05), 0.1)
    K.star(-1.75, 1.3, 2.6, 0.7)


def mirrordice(K):
    """Three dice before a standing mirror, which gives back their match."""
    K.camera(10.0, 30, (0, 0.3, 1.2), (0, -0.4, 1.0))
    K.mirror(0, 1.35, 7.6, 2.9)
    for v, x, yaw, c in ((2, -2.4, 16, "red"), (5, 0.0, -6, "ivory"), (3, 2.4, -16, "red")):
        K.die(v, x, -0.25, 1.6, yaw, c)


def sumedge(K):
    """The farther from the middle the more it pays: the two ends of the scale lit, 3 and 18."""
    row(K, (6, 6, 5), 0.05, 1.6, 1.8, "ivory", 0.0, (14, -6, -15))
    for i in range(16):
        x = -3.75 + i * 0.5
        edge = abs(i - 7.5) / 7.5
        K.G.box((0.3, 0.3, 0.12 + edge * edge * 0.75), K.glow_mat("#ffb020", 0.25 + 2.0 * edge * edge), (x, -1.6, (0.12 + edge * edge * 0.75) / 2), round_=0.03)
    K.plaque("3", -3.85, 0.15, 1.2, 1.3)
    K.plaque("18", 3.85, 0.15, 1.45, 1.3)


def gapdice(K):
    """Four dice in order and the widest gap among them measured."""
    for v, x, yaw in ((1, -3.6, 12), (2, -2.0, -8), (3, -0.4, 8), (6, 3.0, -14)):
        K.die(v, x, -0.3, 1.4, yaw, "red" if v == 6 else "ivory")
    brass = K.G.gold(0.18)
    for x in (0.5, 2.1):
        K.bar((x, -0.3, 0.05), (x, -0.3, 2.35), 0.09, brass)
    K.arrow((1.3, -0.3, 1.9), (2.02, -0.3, 1.9), 0.09, "#ffc830")
    K.arrow((1.3, -0.3, 1.9), (0.58, -0.3, 1.9), 0.09, "#ffc830")
    K.plaque("GAP", 1.3, 1.1, 1.9, 1.15, "#ffd04a", z=1.5)


def spreaddice(K):
    """Lowest to highest: a brass rule laid from the one to the six."""
    for v, x, y, yaw, c in ((1, -3.2, -0.25, 14, "ivory"), (3, -1.05, 0.55, -8, "ivory"), (4, 1.05, 0.55, 10, "ivory"), (6, 3.2, -0.25, -14, "red")):
        K.die(v, x, y, 1.5, yaw, c)
    G = K.G
    G.box((7.0, 0.55, 0.14), G.gold(0.3), (0, -1.55, 0.07), round_=0.03)
    for i in range(21):
        G.box((0.05, 0.3 if i % 4 == 0 else 0.17, 0.02), G.lacquer("#2a1600"), (-3.3 + i * 0.33, -1.45 if i % 4 == 0 else -1.39, 0.15), round_=0)
    for x in (-3.2, 3.2):
        K.bar((x, -1.55, 0.14), (x, -1.55, 0.8), 0.1)
        G.sphere(0.17, G.gold(0.14), (x, -1.55, 0.85))


def dicedifference(K):
    """The scales tip by the difference between a five and a two."""
    K.camera(10.4, 24, (0, 0.3, 1.75), (0, 0.0, 1.6))
    left, right = K.balance(0, 0.0, 0.55, 2.75, 3.1)
    K.die(5, left[0], 0.0, 1.35, 18, "red", z=left[2] + 0.68)
    K.die(2, right[0], 0.0, 1.35, -18, z=right[2] + 0.68)
    K.plaque("5 − 2", 0, -1.3, 2.1, 1.05, "#ffd04a")


def diceorder(K):
    """Three dice in order, numbered first, second, third."""
    for i, (v, x, c) in enumerate(((2, -2.6, "ivory"), (3, 0.0, "ivory"), (4, 2.6, "red"))):
        K.die(v, x, 0.25, 1.65, (13, -5, -14)[i], c)
        K.token(str(i + 1), x, -1.45, 0.5, "#1650c8")
    K.arrow((-2.9, 1.0, 2.35), (3.0, 1.0, 3.05), 0.16, "#22d060")


def neighbour(K):
    """Faces one apart, linked."""
    pair(K, 3, 4, -0.35, 2.15, ("ivory", "red"), 0.0, 4.6)
    K.chain((-1.3, -0.3, 1.1), (1.3, -0.15, 1.1), 5, 0.3)


def hightotal(K):
    """A tall total: fifteen or more, under the crown."""
    row(K, (6, 5, 4), -0.65, 1.65, 1.9, "red", -1.0)
    K.plaque("15+", 3.0, 0.35, 2.1, 1.6, "#ffd04a")
    K.crown(3.0, 0.55, 1.95, 0.7)


def oddtotal(K):
    """Three and four make seven: odd."""
    pair(K, 3, 4, -0.55, 2.0, "ivory", -1.2, 2.55)
    K.plaque("ODD", 2.85, 0.45, 2.3, 1.5, "#ffd04a")
    K.token("7", 3.0, -1.2, 0.72, "#c8101c")


def anypair(K):
    """A pair among three: the two alike ringed together."""
    K.die(4, -2.85, -0.35, 1.75, 16, "red")
    K.die(4, -0.8, -0.15, 1.75, -9, "red")
    K.die(1, 2.7, 0.55, 1.4, -18)
    G = K.G
    G.tube([(x - 1.82, y - 0.25, 0.06) for x, y in G.rounded_rect(4.5, 2.6, 1.25)], 0.09, K.glow_mat("#ffd34a", 2.2), cyclic=True, smooth=False)


def dicethirteen(K):
    """Exactly thirteen."""
    row(K, (6, 4, 3), -0.65, 1.6, 1.82, "ivory", -1.2)
    K.plaque("13", 3.0, 0.3, 2.1, 1.85, "#1a1014", "#ffd04a")
    K.cup(-2.9, 1.7, "#0c3a20", 0.95, 66, -14)


def samehalf(K):
    """A brass rail parts the low faces from the high; both dice on the high side."""
    G = K.G
    K.bar((0, -2.0, 0.22), (0, 2.6, 0.22), 0.2)
    G.box((4.6, 4.2, 0.04), G.textured(G.mat("#0c1a4a", 0.9, spec=0.08), 55, 0.3), (-2.4, 0.2, 0.02), round_=0)
    pair(K, 5, 6, -0.55, 1.65, "ivory", 2.4, 2.1)
    K.plaque("1–3", -2.4, 0.5, 2.0, 1.2, "#8a96c8", "#10163a")
    G.cyl(0.5, 1.3, G.walnut(), (2.4, 1.3, 0.65), round_=0.08)
    K.plaque("4–6", 2.4, 1.3, 2.3, 1.3, "#ffd04a", z=1.3)


def lowthree(K):
    """One, two, three: seven or less."""
    row(K, (1, 2, 3), -0.65, 1.6, 1.82, "red", -1.2)
    K.plaque("≤ 7", 2.9, 0.4, 2.0, 1.5)
    K.arrow((0.9, 1.6, 3.2), (-1.9, 1.6, 0.9), 0.17, "#38b8ff")


def facepick(K):
    """Your face comes up: the five you called on its brass stand, and the die showing it."""
    K.die(5, 1.2, -0.45, 2.25, -18, "red")
    K.plaque("", -2.3, 0.55, 2.2, 2.2)
    G = K.G
    for x, z in ((-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)):
        G.sphere(0.21, G.lacquer("#8a0e14"), (-2.3 + x * 0.6, 0.38 - z * 0.19, 1.2 + z * 0.56), (1, 0.5, 1))
    K.mark(-2.3, 0.45, 1.7)
    K.chips(-0.75, -1.35, 3, "#c8101c", 0.5)
    K.chips(3.5, 0.2, 5, "#1650c8")


def faces(K, held, color):
    """One die, and the faces the player holds: a chip each, lit ones in play."""
    K.die(held[-1], -2.75, -0.15, 2.15, 20, color)
    n = 6
    for i in range(n):
        x, y = 0.15 + (i % 3) * 1.72, -1.1 + (i // 3) * 1.85
        if i + 1 in held:
            K.token(str(i + 1), x, y, 0.82, "#d8980c", "#ffffff")
        else:
            K.token(str(i + 1), x, y, 0.82, "#2a2a34", "#6a6a78")


def twofaces(K):
    faces(K, (2, 5), "ivory")


def threefaces(K):
    faces(K, (1, 3, 5), "red")


def fourfaces(K):
    faces(K, (1, 2, 4, 6), "green")


def fivefaces(K):
    faces(K, (1, 2, 3, 4, 6), "ivory")


def pairingdice(K):
    """Six dice gone into pairs, each pair on its own tray."""
    for x, y, v, c in ((-2.9, -0.55, 2, "ivory"), (2.9, -0.55, 5, "red"), (0.0, 1.45, 3, "green")):
        K.tray(x, y, 2.5, 1.3, "#2a0a18", 0.22)
        K.die(v, x - 0.6, y, 1.05, 10, c, z=0.63)
        K.die(v, x + 0.6, y, 1.05, -10, c, z=0.63)
    K.plaque("3 PAIRS", 0, -1.2, 3.0, 1.15, "#ffd04a")


def luckypairs(K):
    """Three pairs, each adding to seven or eleven."""
    for x, y, a, b in ((-2.9, -0.55, 3, 4), (2.9, -0.55, 5, 6), (0.0, 1.45, 1, 6)):
        K.tray(x, y, 2.5, 1.3, "#062a3a", 0.22)
        K.die(a, x - 0.6, y, 1.05, 10, z=0.63)
        K.die(b, x + 0.6, y, 1.05, -10, "red", z=0.63)
    K.plaque("7·11", 0, -1.2, 2.3, 1.15, "#ffd04a")


def overunder(K):
    """Over or under seven: the two ways either side of the number that takes both."""
    pair(K, 5, 4, -0.95, 1.6, ("ivory", "red"), 0.0, 2.0)
    K.plaque("7", 0, 1.05, 1.5, 1.6, "#ffd04a")
    K.arrow((-3.0, 0.4, 2.9), (-3.0, 0.4, 0.4), 0.3, "#38b8ff")
    K.arrow((3.0, 0.4, 0.4), (3.0, 0.4, 2.9), 0.3, "#22d060")


def alldiff(K):
    """Three colors, three faces, no two alike."""
    for v, x, y, yaw, c, chip in ((2, -2.8, -0.2, 18, "ivory", "#1650c8"), (5, 0.0, -0.6, -6, "red", "#108040"), (6, 2.8, -0.1, -18, "green", "#c8101c")):
        K.G.cyl(1.25, 0.2, K.G.lacquer(chip), (x, y, 0.1), round_=0.05)
        K.G.ring(1.12, 0.06, K.G.gold(0.18), (x, y, 0.21))
        K.die(v, x, y, 1.65, yaw, c, z=1.03)
    for x in (-1.4, 1.4):
        K.plaque("≠", x, 1.4, 1.1, 1.1, "#ffd04a")


def allsame(K):
    """Three alike: three red fours, crowned."""
    row(K, (4, 4, 4), -0.55, 1.95, 2.25, "red", 0.0, (13, -3, -15))
    K.crown(0, 1.35, 1.9, 1.05)
    K.mark(0, -0.55, 1.45)


def bothbig(K):
    """Both high: a five and a six, each with its arrow up."""
    pair(K, 5, 6, -0.45, 2.1, "ivory", 0.0, 3.0)
    for x in (-3.65, 3.65):
        K.arrow((x, 0.5, 0.35), (x, 0.5, 3.0), 0.21)
    K.plaque("5·6", 0, 1.6, 2.0, 1.2, "#ffd04a", z=0.9)


def eitherbig(K):
    """One high die is enough: the six lit, the other any face."""
    K.die(6, -1.55, -0.45, 2.3, 17, "red")
    K.die(2, 1.8, 0.35, 1.65, -18)
    K.mark(-1.55, -0.45, 1.8, strength=3.0)
    K.star(-1.55, 0.9, 3.25, 0.7)
    K.plaque("≥ 1", 3.45, -0.85, 1.7, 1.1, "#ffd04a")


def justonebig(K):
    """Exactly one high die."""
    K.die(5, -2.2, -0.35, 2.05, 16, "red")
    K.die(2, 0.45, -0.1, 2.05, -14)
    K.mark(-2.2, -0.35, 1.6, strength=3.0)
    K.plaque("1", 3.15, 0.15, 1.6, 1.9, "#ffd04a")
    K.star(-2.2, 1.0, 2.9, 0.6)


def loneone(K):
    """A single one among three, under its own light."""
    K.die(4, -2.95, 0.05, 1.6, 15)
    K.die(1, 0.0, -0.55, 2.1, -6, "red")
    K.die(6, 2.95, 0.05, 1.6, -15)
    K.mark(0, -0.55, 1.7, strength=3.0)
    K.plaque("just 1", 0, 1.7, 2.7, 1.05, "#ffd04a", z=1.3)


SCENES = {
    "boostdice": ("#7a5410", boostdice),
    "craps": ("#11663c", craps),
    "sicbo": ("#3a145c", sicbo),
    "chuckaluck": ("#7a420e", chuckaluck),
    "dice": ("#33207a", dice),
    "twodice": ("#2e1c70", twodice),
    "bigdie": ("#3c1d74", bigdie),
    "odddie": ("#0d5670", odddie),
    "topdie": ("#8a2c14", topdie),
    "repeatroll": ("#202e84", repeatroll),
    "dicerace": ("#7c4816", dicerace),
    "diceclimb": ("#154296", diceclimb),
    "dicehands": ("#701630", dicehands),
    "coupondice": ("#86640e", coupondice),
    "diceduel": ("#40185a", diceduel),
    "sumtoten": ("#76540c", sumtoten),
    "sixagain": ("#80161e", sixagain),
    "sixsymbols": ("#0e6056", sixsymbols),
    "sixcount": ("#155484", sixcount),
    "doubles": ("#9a3610", doubles),
    "lowdice": ("#154090", lowdice),
    "smalldoubles": ("#481a66", smalldoubles),
    "nosix": ("#176432", nosix),
    "sevenoreleven": ("#741832", sevenoreleven),
    "dicerun": ("#1a3a8e", dicerun),
    "fourdice": ("#7e5610", fourdice),
    "rollingdie": ("#4a1638", rollingdie),
    "rundice": ("#14306a", rundice),
    "mirrordice": ("#2c2070", mirrordice),
    "sumedge": ("#0f5642", sumedge),
    "gapdice": ("#56660c", gapdice),
    "spreaddice": ("#0e6e8c", spreaddice),
    "dicedifference": ("#8a2046", dicedifference),
    "diceorder": ("#435c14", diceorder),
    "neighbour": ("#10684c", neighbour),
    "hightotal": ("#801a1e", hightotal),
    "oddtotal": ("#155488", oddtotal),
    "anypair": ("#4a1c68", anypair),
    "dicethirteen": ("#84600c", dicethirteen),
    "samehalf": ("#1c3a8c", samehalf),
    "lowthree": ("#0d5e5e", lowthree),
    "facepick": ("#801640", facepick),
    "twofaces": ("#372078", twofaces),
    "threefaces": ("#154a8c", threefaces),
    "fourfaces": ("#8a3214", fourfaces),
    "fivefaces": ("#0f5640", fivefaces),
    "pairingdice": ("#701834", pairingdice),
    "luckypairs": ("#0e6682", luckypairs),
    "overunder": ("#7a5a0e", overunder),
    "alldiff": ("#14568a", alldiff),
    "allsame": ("#861820", allsame),
    "bothbig": ("#382080", bothbig),
    "eitherbig": ("#0e5e54", eitherbig),
    "justonebig": ("#983a10", justonebig),
    "loneone": ("#175e30", loneone),
}


if __name__ == "__main__":
    _kit().main(SCENES, os.path.join("assets", "dice"), "dice-cover-scenes.json")
