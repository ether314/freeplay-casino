# Lobby scenes for the ten dice and coin games whose cover was a few small pieces in a thin dark strip (tools/assets/lobby_covers.py renders them;
# G is tools/assets/game-covers.py). Each scene shows the rule that pays with large pieces on a felt.
import math

from lobby_common import arrow, pad, pips, show_die


def doublepick(G):
    """The chosen face on a brass easel, and both dice showing it."""
    G.studio(20, 8.6, (0, 0, 1.55))
    pad(G, 8.0, 3.8, "#14387a")
    G.box((2.3, 0.22, 2.3), G.gold(0.2), (0, 0.95, 2.05), round_=0.22)
    G.box((1.9, 0.1, 1.9), G.lacquer("#10204a"), (0, 0.82, 2.05), round_=0.18)
    for x, z in ((-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)):
        G.sphere(0.21, G.gold(0.14), (x * 0.5, 0.75, 2.05 + z * 0.5), (1, 0.45, 1))
    for x, yaw in ((-2.55, 12), (2.55, -12)):
        show_die(G, 5, 1.75, (x, -0.35, 1.38), yaw)


def exactlytwo(G):
    """Two gold heads standing, the one silver tail lying in front."""
    G.studio(20, 8.4, (0, 0, 1.4))
    pad(G, 8.0, 3.8, "#0e5a66")
    for x, yaw in ((-2.05, 14), (2.05, -14)):
        G.coin(1.45, (x, 0.35, 1.68), (90, 0, yaw), "H")
    G.coin(0.95, (0, -0.8, 0.62), (52, 0, 0), "T", G.steel(0.16), "#3a464e")


def triplepick(G):
    """Three red dice all showing the chosen face, under a gold star."""
    G.studio(20, 8.8, (0, 0, 1.6))
    pad(G, 8.2, 3.8, "#2a0f45")
    red = G.lacquer("#c8101c", 0.08)
    for x, y, z, yaw in ((-2.6, -0.3, 1.25, 12), (0.0, -0.55, 1.25, 0), (2.6, -0.3, 1.25, -12)):
        show_die(G, 6, 1.65, (x, y, z), yaw, red, G.ivory())
    G.prism(G.star_points(1.0, 0.45), 0.3, G.gold(0.14), (0, 0.9, 3.1), (90, 0, 0), round_=0.08)


def longestrun(G):
    """Three heads in a row on a lit brass bar, and the tail that breaks the run."""
    G.studio(20, 9.2, (0, 0, 1.2))
    pad(G, 8.9, 3.4, "#3a1c6a")
    G.box((6.3, 1.0, 0.3), G.mat("#ffc84a", 0.3, metal=1.0, emit=0.35), (-1.05, 0.25, 0.36), round_=0.12)
    for i in range(3):
        G.coin(1.0, (-3.1 + i * 2.05, 0.25, 1.5), (90, 0, 8), "H")
    G.coin(0.95, (3.2, -0.25, 1.15), (90, 0, -20), "T", G.steel(0.16), "#3a464e")


def evenoddsplit(G):
    """Six dice split by a brass rail: the even ones in ivory, the odd ones in red."""
    G.studio(36, 9.2, (0, 0, 0.8))
    pad(G, 4.2, 4.1, "#14606a")
    for o in list(G.bpy.data.objects):  # the two halves of the table
        if o.name.startswith(("prism", "tube")):
            o.location.x = -2.3
    pad(G, 4.2, 4.1, "#6a1430")
    for o in list(G.bpy.data.objects):
        if o.name.startswith(("prism", "tube")) and o.location.x == 0:
            o.location.x = 2.3
    G.box((0.18, 4.2, 0.9), G.brass(), (0, 0, 0.45), round_=0.08)
    red = G.lacquer("#c8101c", 0.08)
    spots = ((-0.9, 0.75), (0.75, 0.5), (-0.15, -0.95))
    for (dx, dy), value in zip(spots, (2, 4, 6)):
        show_die(G, value, 1.3, (-2.3 + dx, dy, 1.12), dx * -9, tilt=40)
    for (dx, dy), value in zip(spots, (1, 3, 5)):
        show_die(G, value, 1.3, (2.3 + dx, dy, 1.12), dx * -9, red, G.ivory(), tilt=40)


def ladderrungs(G):
    """A climb of five: each die one higher than the last, on its own brass-capped step."""
    G.studio(14, 9.0, (0, 0, 2.0))
    ivory_pips = pips(G)
    for i in range(5):
        x, h = (i - 2) * 1.62, 0.35 + i * 0.55
        G.box((1.55, 1.5, h), G.walnut(), (x, 0, h / 2), round_=0.08)
        G.box((1.58, 1.53, 0.14), G.brass(), (x, 0, h + 0.05), round_=0.05)
        show_die(G, i + 1, 1.22, (x, -0.1, h + 0.92), 0, G.ivory(), ivory_pips, tilt=68)


def lowdrop(G):
    """Five dice dropping, and the lowest of them, a one, landed on its gold disc."""
    G.studio(18, 9.0, (0, 0, 1.9))
    pad(G, 8.4, 3.6, "#6a1458")
    G.cyl(1.35, 0.2, G.gold(0.2), (0, -0.3, 0.3))
    show_die(G, 1, 1.55, (0, -0.4, 1.3), 0, tilt=58)
    for value, x, z, yaw, size in ((5, -3.35, 2.65, 22, 1.2), (3, -1.75, 3.25, -16, 1.15), (6, 1.75, 3.3, 14, 1.15), (4, 3.35, 2.55, -24, 1.2)):
        show_die(G, value, size, (x, 0.1, z), yaw, tilt=56)
        for dx in (-0.32, 0.32):
            G.tube([(x + dx, 0.1, z + 0.95), (x + dx, 0.1, z + 1.6)], 0.035, G.mat("#ffe6f6", 0.4, emit=1.4), smooth=False)


def newhigh(G):
    """Three dice, and then the fourth that beats them, raised on a gold stand."""
    G.studio(20, 9.0, (0, 0, 1.75))
    pad(G, 8.5, 3.8, "#6a3210")
    for value, x, yaw in ((3, -3.2, 14), (4, -1.6, -8), (2, 0.0, 10)):
        show_die(G, value, 1.25, (x, -0.35, 1.05), yaw)
    G.cyl(1.05, 1.1, G.gold(0.2), (2.55, 0.2, 0.75))
    show_die(G, 6, 1.7, (2.55, 0.1, 2.3), -10, G.lacquer("#c8101c", 0.08), G.ivory())
    arrow(G, (0.85, 0.3, 2.0), (0.85, 0.3, 3.7), 0.17, G.mat("#28d868", 0.2, coat=1.0, emit=0.5))


def oddone(G):
    """Two pairs in ivory, and the face that shows only once in gold."""
    G.studio(24, 9.2, (0, 0, 1.3))
    pad(G, 8.9, 3.8, "#7a1c14")
    for value, x, y, yaw in ((3, -3.5, -0.2, 14), (3, -2.1, -0.6, -6), (5, 2.1, -0.6, 8), (5, 3.5, -0.2, -14)):
        show_die(G, value, 1.2, (x, y, 1.02), yaw, tilt=48)
    G.cyl(1.1, 0.6, G.lacquer("#2a0c10"), (0, 0.1, 0.5))
    G.ring(1.1, 0.07, G.brass(), (0, 0.1, 0.8))
    show_die(G, 2, 1.75, (0, 0, 2.08), 0, G.gold(0.2), G.lacquer("#3a1c00", 0.2), tilt=52)


def secondhigh(G):
    """A winners' stand: the second place is the one lit, and the one that pays."""
    G.studio(14, 9.2, (0, 0, 1.95))
    steps = ((-2.3, 1.3, "2", G.mat("#dce4f0", 0.24, metal=0.9, emit=0.2)), (0.0, 1.9, "1", G.walnut()), (2.3, 0.85, "3", G.walnut()))
    for x, h, label, m in steps:
        G.box((2.2, 1.6, h), m, (x, 0, h / 2), round_=0.08)
        G.text(label, 0.72, G.lacquer("#1c1408") if label == "2" else G.gold(0.2), (x, -0.83, h * 0.5), (90, 0, 0), depth=0.03)
    for value, x, z, size, yaw in ((5, -2.3, 2.12, 1.35, 8), (6, 0.0, 2.62, 1.15, 0), (3, 2.3, 1.55, 1.1, -10), (2, 4.0, 0.75, 1.0, -18)):
        show_die(G, value, size, (x, -0.1, z), yaw, tilt=64)


SCENES = {
    "doublepick": ("#38b060", "#06280f", doublepick),
    "exactlytwo": ("#38a8c8", "#042430", exactlytwo),
    "triplepick": ("#d84840", "#340806", triplepick),
    "longestrun": ("#9048c8", "#1e0838", longestrun),
    "evenoddsplit": ("#38b8b0", "#042e2c", evenoddsplit),
    "ladderrungs": ("#4860d8", "#080e38", ladderrungs),
    "lowdrop": ("#c83890", "#300622", lowdrop),
    "newhigh": ("#d88038", "#331604", newhigh),
    "oddone": ("#d05038", "#320a04", oddone),
    "secondhigh": ("#d8b038", "#302204", secondhigh),
}
