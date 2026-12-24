# Lobby scenes for Yacht, Shut the Box, Fan-Tan and Andar Bahar (tools/assets/lobby_covers.py renders them; G is tools/assets/game-covers.py).
import math
import os
import random

from lobby_common import pad


def yacht(G):
    """Five dice of a kind spilled from a leather cup: the Yacht."""
    G.studio(46, 9.0, (0, 0.15, 0.55))
    pad(G, 8.5, 4.6, "#12508a")
    leather = G.textured(G.mat("#8a1c14", 0.45, coat=0.3), 22, 0.35)
    cup = G.lathe([(0.0, 0.0), (0.84, 0.0), (0.9, 0.1), (1.04, 1.9), (0.94, 1.92), (0.82, 0.2), (0.0, 0.18)], leather, (-2.95, 1.05, 1.22), (0, 108, -14))
    for z, r in ((0.12, 0.92), (1.84, 1.045)):
        G.ring(r, 0.065, G.gold(0.2), (0, 0, z)).parent = cup
    pips = G.lacquer("#141418", 0.2)
    for x, y, yaw in ((-2.75, -0.95, -16), (-1.35, -0.45, 12), (0.1, -1.0, -7), (1.55, -0.35, 18), (2.9, -0.9, -12)):
        G.die(6, 1.22, G.ivory(), pips, (x, y, 0.82), yaw)
    for x, y, q in ((0.4, 1.35, 0.34), (1.6, 1.1, 0.24), (2.7, 1.4, 0.3)):
        G.prism(G.star_points(q, q * 0.45), 0.14, G.gold(0.16), (x, y, 0.22), round_=0.02)


def shutbox(G):
    """The wooden box with its nine tiles, two of them shut, and the roll that shut them."""
    G.studio(40, 8.8, (0, 0.05, 0.7))
    wood, felt = G.walnut(), G.textured(G.mat("#0f6a40", 0.9, spec=0.1), 40, 0.25)
    G.box((8.0, 3.9, 0.3), wood, (0, 0, 0.15), round_=0.08)
    G.box((7.5, 3.4, 0.08), felt, (0, 0, 0.32), round_=0.01)
    for x, y, w, d, h in ((0, 1.87, 8.0, 0.24, 1.0), (0, -1.87, 8.0, 0.24, 0.55), (-3.92, 0, 0.24, 3.9, 0.7), (3.92, 0, 0.24, 3.9, 0.7)):
        G.box((w, d, h), wood, (x, y, h / 2), round_=0.08)
    G.tube([(-3.8, 0.95, 0.55), (3.8, 0.95, 0.55)], 0.07, G.brass(), smooth=False)
    ink = G.lacquer("#2a1204")
    for i in range(9):
        x, n = (i - 4) * 0.8, i + 1
        if n in (2, 5):  # shut: lying forward on the felt, its plain back up
            G.box((0.72, 1.3, 0.18), G.walnut(), (x, 0.3, 0.46), round_=0.05)
            continue
        G.box((0.72, 0.18, 1.55), G.maple(), (x, 0.95, 1.28), (-8, 0, 0), round_=0.07)
        G.text(str(n), 0.68, ink, (x, 0.83, 1.33), (82, 0, 0), depth=0.02)
    for value, x, yaw in ((5, -0.85, 14), (2, 0.85, -18)):
        G.die(value, 1.05, G.ivory(), G.lacquer("#141418", 0.2), (x, -0.85, 0.89), yaw)


def fantan(G):
    """The croupier's bowl lifted off a heap of porcelain beads, four of them raked aside with the wand."""
    G.studio(50, 8.8, (0.1, 0.1, 0.4))
    pad(G, 8.4, 4.9, "#8a1020")
    bead, jade = G.lacquer("#f6f0e4", 0.08), G.lacquer("#14a878", 0.06)
    rnd = random.Random(11)
    spots = []
    while len(spots) < 46:
        x, y = rnd.uniform(-2.9, 0.5), rnd.uniform(-1.6, 0.9)
        if (x + 1.2) ** 2 / 2.9 + (y + 0.35) ** 2 / 1.6 < 1 and all((x - a) ** 2 + (y - b) ** 2 > 0.16 for a, b in spots):
            spots.append((x, y))
        elif rnd.random() < 0.002:
            break
    for x, y in spots:
        G.sphere(0.22, bead, (x, y, 0.33), (1, 1, 0.62))
    for i in range(4):
        x, y = 1.35 + i * 0.72, -1.25 + i * 0.05
        G.sphere(0.32, jade, (x, y, 0.4), (1, 1, 0.62))
        G.ring(0.33, 0.035, G.gold(0.18), (x, y, 0.4))
    bowl = G.lathe([(0.0, 1.05), (0.5, 1.0), (0.95, 0.72), (1.22, 0.3), (1.32, 0.0), (1.18, 0.0), (1.06, 0.3), (0.82, 0.62), (0.45, 0.86), (0.0, 0.9)],
                   G.lacquer("#1c2a7a", 0.08), (2.2, 0.85, 0.95), (34, -18, 0))
    for z, r in ((0.02, 1.32), (0.55, 1.06)):
        G.ring(r, 0.055, G.gold(0.18), (0, 0, z)).parent = bowl
    G.sphere(0.2, G.gold(0.14), (0, 0, 1.18)).parent = bowl
    G.tube([(0.55, -0.85, 0.42), (3.7, -0.35, 0.55)], 0.085, G.maple(), smooth=False)
    G.sphere(0.14, G.brass(), (3.72, -0.35, 0.55))


def andarbahar(G):
    """The joker on its stand, the Andar cards to one side and the Bahar cards to the other, where its match has landed."""
    G.studio(24, 9.2, (0, 0, 1.45))
    face = lambda name: os.path.join(G.FACES, name + ".png")
    pad(G, 8.9, 4.0, "#0e6a44")
    G.box((2.0, 0.9, 0.5), G.walnut(), (0, 0.55, 0.45), round_=0.1)
    G.card(face("9h"), 1.62, 2.26, (0, 0.55, 1.85), (80, 0, 0))
    for i, name in enumerate(("Kc", "4d")):
        G.card(face(name), 1.32, 1.84, (-3.35 + i * 0.85, -0.25 - i * 0.12, 1.3), (74, -8 + i * 9, 0))
    G.card(face("Qs"), 1.32, 1.84, (2.3, -0.2, 1.3), (74, -6, 0))
    G.box((1.62, 0.08, 2.18), G.mat("#ffd24a", 0.3, emit=2.6), (3.3, -0.22, 1.38), (-16, 6, 0), round_=0.02)
    G.card(face("9s"), 1.42, 1.98, (3.3, -0.42, 1.38), (74, 6, 0))
    for label, x in (("ANDAR", -2.95), ("BAHAR", 2.95)):
        G.text(label, 0.56, G.gold(0.22), (x, -1.45, 0.25), (0, 0, 0), depth=0.04)


SCENES = {
    "yacht": ("#d8a040", "#2e1c04", yacht),
    "shutbox": ("#2ab0a0", "#032a28", shutbox),
    "fantan": ("#8ac838", "#1c2e04", fantan),
    "andarbahar": ("#c038a8", "#2c0626", andarbahar),
}
