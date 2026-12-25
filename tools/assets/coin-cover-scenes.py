# Lobby covers for the coin games: large gold (heads) and steel (tails) coins resting on felt (stacks, rows, a tossing arc) in the lit 3D table scene
# of the dice covers, with one prop that tells the game's rule (tools/assets/table_scene_kit.py builds the set and holds the three steps).
#
#   flock /tmp/hive-blender.lock blender -b -t 2 -P tools/assets/coin-cover-scenes.py -- --out DIR [--only rollflip,pickcoin] [--samples 24]
#   python3 -I tools/assets/coin-cover-scenes.py --finish DIR [--only a,b] [--sheet OUT.png]   (writes assets/coins/cover-<id>.webp, 510 by 312)
#   python3 -I tools/assets/coin-cover-scenes.py --record                                      (records their hashes: node tools/check-scene-covers.mjs)
import importlib.util
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def _kit():
    spec = importlib.util.spec_from_file_location("table_scene_kit", os.path.join(HERE, "table_scene_kit.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def standing(K, sides, r=1.25, y=0.0, gap=None, x0=0.0, yaws=(12, -3, -12)):
    """Coins on their rims, side by side, each on its own brass foot."""
    gap = gap or r * 2.15
    for i, side in enumerate(sides):
        x = x0 + (i - (len(sides) - 1) / 2) * gap
        K.coin(side, x, y, r, "stand", yaws[i % len(yaws)])
        K.G.box((r * 1.1, r * 0.6, 0.18), K.G.walnut(), (x, y, 0.07), round_=0.06)


# ------------------------------------------------------------------ the games
def rollflip(K):
    """A die sets the count: the four it shows, and four coins."""
    K.die(4, -3.0, -0.2, 2.0, 22, "red")
    K.arrow((-2.1, 0.5, 2.3), (0.2, 0.6, 2.25), 0.15, "#ffc830", via=((-1.0, 0.8, 3.0),))
    for i, (x, y) in enumerate(((-0.4, -0.7), (1.3, 0.55), (1.95, -1.05), (3.55, 0.15))):
        K.coin("H", x, y, 0.95, yaw=(-12, 8, -4, 14)[i])


def coinpusher(K):
    """The pusher's ledge heaped with gold, coins going over its edge."""
    G = K.G
    K.camera(9.8, 34, (0, 0.2, 0.9), (0, -0.2, 1.0))
    G.box((8.6, 2.7, 0.8), G.walnut(), (0, 0.9, 0.4), round_=0.1)
    G.box((8.6, 0.16, 0.16), G.gold(0.18), (0, -0.46, 0.79), round_=0.06)
    G.box((8.6, 0.9, 1.3), G.lacquer("#8a1420", 0.25), (0, 2.45, 0.65), round_=0.16)
    for x, y, n in ((-3.2, 1.0, 6), (-1.6, 1.35, 9), (0.2, 1.0, 5), (1.8, 1.3, 8), (3.3, 0.9, 4)):
        K.stack("H", x, y, n, 0.66, 0.8, 0.1)
    for i in range(14):
        K.coin("H", -3.6 + i * 0.55 + K.rnd.uniform(-0.15, 0.15), K.rnd.uniform(-0.25, 0.35), 0.55, yaw=K.rnd.uniform(-30, 30), z=0.85 + 0.09 * (i % 3))
    K.coin("H", -1.0, -0.8, 0.62, "lean", -14, z=0.6, lean=52)
    K.coin("H", 1.5, -1.0, 0.62, "lean", 18, z=0.35, lean=74)
    for x, y in ((-2.9, -1.3), (-0.1, -1.5), (3.0, -1.2)):
        K.coin("H", x, y, 0.62, yaw=K.rnd.uniform(-30, 30))


def coinstreak(K):
    """Five flips in a rising arc, a streak of light through them."""
    K.camera(10.0, 30, (0, 0.3, 1.6), (0, 0, 1.6))
    K.trail([(-4.6, 0.25, 0.2), (-2.0, 0.3, 1.9), (0.4, 0.35, 2.75), (3.2, 0.3, 3.0)], 0.13)
    for i, (x, z, lean) in enumerate(((-3.6, 0.85, 70), (-1.95, 1.65, 58), (-0.15, 2.2, 82), (1.75, 2.55, 66), (3.6, 2.55, 84))):
        K.coin("H", x, 0.0, 0.62 + 0.09 * i, "lean", -14 + 6 * i, z=z, lean=lean)
    for x, n in ((1.4, 3), (3.1, 7)):
        K.stack("H", x, -0.9, n, 0.6)


def headsrow(K):
    """Eight coins in a row, the run of heads underlined."""
    K.camera(9.9, 44, (0, 0.1, 0.5))
    for i, side in enumerate("THHHHTHT"):
        K.coin(side, -4.05 + i * 1.16, 0.45 if i % 2 == 0 else 0.2, 0.62, "stand", 0, z=0.62)
    K.line(-3.45, 1.15, -0.85, "#ffd34a", 3.0)
    for x in (-3.45, 1.15):
        K.bar((x, -0.85, 0.05), (x, -0.4, 0.05), 0.1)
    for side, x in (("H", -2.6), ("H", -0.7), ("T", 2.6)):
        K.coin(side, x, -1.75, 0.55)
    K.plaque("4", -1.6, 1.8, 1.3, 1.2, "#ffd04a", z=0.7)


def tripleheads(K):
    """Three heads standing, crowned."""
    standing(K, "HHH", 1.25, -0.2, 2.75)
    K.crown(0, 0.3, 2.85, 0.62)


def majoritycoins(K):
    """Two heads of three carry it: the two ringed, the odd one behind."""
    K.coin("H", -2.5, -0.35, 1.4, "stand", 14)
    K.coin("H", 0.35, -0.35, 1.4, "stand", -4)
    K.coin("T", 3.15, 0.85, 1.05, "stand", -18)
    G = K.G
    G.tube([(x - 1.08, y - 0.35, 0.07) for x, y in G.rounded_rect(5.9, 2.1, 1.0)], 0.09, K.glow_mat("#ffd34a", 2.4), cyclic=True, smooth=False)
    K.plaque("2+", 3.2, -1.0, 1.4, 1.05, "#ffd04a")


def doubleheads(K):
    """Two heads, big, side by side."""
    standing(K, "HH", 1.6, -0.1, 3.7)
    K.star(0, 0.6, 3.15, 0.75)
    K.stack("H", 0, -1.2, 4, 0.62)


def mixedcoins(K):
    """One gold, one steel."""
    standing(K, "HT", 1.55, -0.1, 4.6)
    K.plaque("+", 0, 0.3, 1.4, 1.4, "#ffd04a", z=0.7)
    K.arrow((-1.4, -1.45, 0.25), (1.4, -1.45, 0.25), 0.12, "#38b8ff")
    K.arrow((1.4, -1.45, 0.25), (-1.4, -1.45, 0.25), 0.12, "#38b8ff")


def quadheads(K):
    """All four heads: four gold coins squared up in a brass-rimmed tray."""
    K.camera(9.4, 47, (0, 0.2, 0.4))
    K.tray(0, 0.0, 5.4, 3.7, "#4a1204", 0.3)
    for x, y, yaw in ((-1.35, 0.95, -10), (1.35, 0.95, 8), (-1.35, -0.95, 6), (1.35, -0.95, -6)):
        K.coin("H", x, y, 0.94, yaw=yaw, z=0.19)
    K.plaque("4", -4.0, -0.3, 1.25, 1.5, "#ffd04a")
    K.stack("H", 3.95, 0.2, 7, 0.62)


def pickcoin(K):
    """Three cups, one lifted: the winning coin under it."""
    K.camera(10.0, 30, (0, 0.3, 1.4), (0, -0.2, 0.8))
    G = K.G
    for x, z, tip in ((-3.0, 0.0, 0), (0.0, 1.9, 1), (3.0, 0.0, 0)):
        holder = K.cup(x, 0.1, "#5a1468", 1.05, z=z)
        holder.location = (x, 0.1 + (0.5 if tip else 0), z + 2.15)
        holder.rotation_euler = (math.radians(180 - 14 * tip), 0, 0)
    K.coin("H", 0.0, -0.45, 1.05, "lean", 0, z=0.55, lean=34)
    K.mark(0, -0.45, 1.4, strength=3.0)
    K.star(1.45, -0.6, 1.5, 0.35)
    K.star(-1.5, -0.2, 0.9, 0.25)
    G.sphere(0.01, G.gold(0.2), (0, 0, -1))


def headshigh(K):
    """Heads, and a high die."""
    K.coin("H", -2.0, -0.1, 1.55, "stand", 14)
    K.die(5, 1.0, -0.55, 1.9, -16, "red")
    K.arrow((3.4, 0.4, 0.35), (3.4, 0.4, 3.0), 0.22)
    K.plaque("4–6", 1.3, 1.45, 2.0, 1.1, "#ffd04a", z=1.4)


def headsred(K):
    """Heads, and a red card."""
    K.coin("H", -1.85, -0.3, 1.55, "stand", 14)
    K.card(2.0, 0.2, "heart", "A", 2.0, lean=-18, yaw=-12)
    K.chips(3.9, -0.7, 4, "#c8101c")
    K.stack("H", -4.0, 0.4, 5, 0.6)


def tailseven(K):
    """Tails, and an even die."""
    K.coin("T", -2.0, -0.1, 1.55, "stand", 14)
    K.die(4, 1.0, -0.55, 1.9, -16)
    K.plaque("2·4·6", 2.7, 1.1, 2.8, 1.2, "#8ac8ff", "#06163a", z=0.9)


def coinmatch3(K):
    """Three alike in a row, framed like a winning line."""
    standing(K, "TTT", 1.2, 0.0, 2.7, yaws=(8, 0, -8))
    G = K.G
    gold = G.gold(0.18)
    for z in (0.02, 2.75):
        K.bar((-4.25, -0.45, z + 0.06), (4.25, -0.45, z + 0.06), 0.11, gold)
    for x in (-4.25, -1.35, 1.35, 4.25):
        K.bar((x, -0.45, 0), (x, -0.45, 2.81), 0.11, gold)
    K.line(-4.2, 4.2, -1.35, "#40d8ff", 2.4)


def coinpattern(K):
    """A pattern in order: heads, tails, heads, on places one, two, three."""
    for i, (side, x) in enumerate(zip("HTH", (-2.85, 0.0, 2.85))):
        K.coin(side, x, 0.35, 1.2, "stand", (10, 0, -10)[i])
        K.token(str(i + 1), x, -1.35, 0.52, "#c8101c")
    for x in (-1.42, 1.42):
        K.arrow((x - 0.3, -1.35, 0.25), (x + 0.4, -1.35, 0.25), 0.09, "#ffc830")


def firsttail(K):
    """Heads, heads, heads, and then the first tail, raised and lit."""
    for i, x in enumerate((-3.6, -2.0, -0.4)):
        K.coin("H", x, -0.45, 0.76, yaw=(-8, 6, -4)[i])
        K.token(str(i + 1), x, -1.75, 0.34, "#1650c8")
    G = K.G
    G.cyl(1.4, 0.45, G.lacquer("#0a1640", 0.2), (2.4, 0.3, 0.22), round_=0.08)
    G.ring(1.4, 0.09, G.gold(0.18), (2.4, 0.3, 0.45))
    K.coin("T", 2.4, 0.2, 1.4, "stand", -10, z=1.85)
    K.mark(2.4, 0.3, 1.75, "#40d8ff", 2.6)
    K.arrow((-3.4, 1.0, 1.7), (0.55, 0.9, 2.0), 0.14, "#ffc830", via=((-1.4, 1.15, 2.4),))


def cointowers(K):
    """Six coins dealt into the 3-2-1 piles, as tall gold towers."""
    K.camera(9.8, 31, (0, 0.3, 1.2))
    for x, n, tag in ((-2.7, 12, "3"), (0.1, 8, "2"), (2.9, 4, "1")):
        K.stack("H", x, 0.2, n, 1.05, 0.0, 0.07)
        K.token(tag, x, -1.55, 0.52, "#3a6a10")


SCENES = {
    "rollflip": ("#11604a", rollflip),
    "coinpusher": ("#8a3410", coinpusher),
    "coinstreak": ("#44206e", coinstreak),
    "headsrow": ("#12508c", headsrow),
    "tripleheads": ("#741836", tripleheads),
    "majoritycoins": ("#106a4a", majoritycoins),
    "doubleheads": ("#80600e", doubleheads),
    "mixedcoins": ("#1c3a8e", mixedcoins),
    "quadheads": ("#9a3a10", quadheads),
    "pickcoin": ("#4a1a66", pickcoin),
    "headshigh": ("#0e6682", headshigh),
    "headsred": ("#7e1c40", headsred),
    "tailseven": ("#2c2478", tailseven),
    "coinmatch3": ("#0d5e5e", coinmatch3),
    "coinpattern": ("#86620e", coinpattern),
    "firsttail": ("#154690", firsttail),
    "cointowers": ("#435c14", cointowers),
}


if __name__ == "__main__":
    _kit().main(SCENES, os.path.join("assets", "coins"), "coin-cover-scenes.json")
