# The pieces drawn inside the games, rendered head on in the studio of tools/assets/game-covers.py (art lane, 2026-12-22): boards, doors, balloons,
# balls, tiles, wheels, horses, foil, drums, a dial, a frog, coins and the hands of Rock Paper Scissors (SIZES lists every one).
#
#   blender -b -P tools/assets/game-pieces.py -- --out DIR [--only dart] [--samples 96]     (renders DIR/<name>.png, transparent)
#   python3 -I tools/assets/game-pieces.py --web DIR [--only a,b]                                      (writes assets/pieces/<name>.webp)
import math
import os
import random
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))

# name: (width, height) in pixels, three device pixels to a CSS pixel of the box it fills
SIZES = {"dart": (300, 300), "door-closed": (300, 435), "door-empty": (300, 435), "door-prize": (300, 435),
         "balloon-red": (312, 360), "balloon-gold": (312, 360), "balloon-popped": (312, 360),
         "ball-red": (168, 168), "ball-blue": (168, 168), "ball-gold": (168, 168), "tile": (192, 240), "tile-lit": (192, 240), "tile-back": (192, 240),
         "wheel-red": (384, 384), "wheel-blue": (384, 384), **{"horse-%d" % i: (276, 204) for i in range(1, 7)},
         "frog": (144, 144), "lilypad": (144, 112), "foil-silver": (240, 160), "foil-gold": (240, 160),
         "drum": (168, 138), "drum-hit": (168, 138), "drum-miss": (168, 138), "dial": (600, 600),
         "rps-rock": (216, 216), "rps-paper": (216, 216), "rps-scissors": (216, 216),
         "gloss-tile": (192, 192), "gloss-disc": (128, 128), "gloss-bar": (360, 96), "gloss-stick": (96, 168),
         "lantern-lit": (78, 117), "lantern-dark": (78, 117),
         "gift-closed": (300, 300), "gift-win": (300, 300), "gift-empty": (300, 300),
         "lamp-lit": (150, 150), "lamp-off": (150, 150), "plk-peg": (48, 48), "plk-ball": (96, 96), "pusher-coin": (192, 192), "pusher-plate": (48, 192), "pusher-shelf": (960, 72), "mb-rail": (750, 36), "scale-pan": (510, 276), "pancake": (660, 90), "tug-rope": (990, 54), "tug-flag": (90, 102), "compass-needle": (72, 288), "coin-face-gold": (384, 384), "coin-face-silver": (384, 384), "chair-1": (96, 144), "chair-2": (96, 144), "chair-3": (96, 144), "chair-4": (96, 144), "chair-5": (96, 144), "chair-empty": (96, 144), "coil-1": (96, 96), "coil-2": (96, 96), "coil-3": (96, 96), "coil-4": (96, 96), "coil-5": (96, 96), "coil-6": (96, 96), "coil-7": (96, 96), "rope-knot": (156, 66), "medal-a": (96, 96), "medal-b": (96, 96), "medal-c": (96, 96), "medal-d": (96, 96), "medal-e": (96, 96), "medal-lead": (96, 96), "medal-f": (96, 96), "medal-g": (96, 96), "medal-h": (96, 96), "medal-w": (96, 96), "medal-n": (96, 96), "pearl-a": (96, 96), "pearl-b": (96, 96), "tile-1": (168, 168), "tile-2": (168, 168), "tile-3": (168, 168), "tile-4": (168, 168), "tile-hid": (168, 168), "mark-black": (72, 72), "mark-white": (72, 72), "match-0": (78, 138), "match-1": (78, 138), "match-2": (78, 138), "match-lit": (78, 138), "match-spent": (78, 138), "disk-0": (128, 76), "disk-1": (192, 76), "disk-2": (256, 76), "disk-3": (320, 76), "floor-shut": (114, 194), "floor-hit": (114, 194), "floor-open": (114, 194), "hat-0": (144, 120), "hat-1": (144, 120), "hat-2": (144, 120), "hat-3": (144, 120), "hat-4": (144, 120), "hat-5": (144, 120), "hat-6": (144, 120), "hat-empty": (144, 120), "dolly": (96, 144), "bead-a": (60, 60), "bead-b": (60, 60), "cup": (480, 320), "wand": (408, 36), "bingo-ball": (276, 276), "bingo-chip": (144, 144), "bingo-free": (144, 144), "mbx-empty": (114, 194), "mbx-0": (114, 194), "mbx-1": (114, 194), "mbx-2": (114, 194), "mbx-3": (114, 194), "mbx-4": (114, 194), "mbx-5": (114, 194), "pk-pin": (48, 48), "urn": (208, 208), "rsl-links": (840, 104), "rsw-face": (528, 528), "jug-3": (288, 234), "jug-5": (288, 354), "gem-ruby": (80, 80), "gem-emerald": (80, 80), "run-turtle": (112, 88), "run-fox": (112, 88), "run-falcon": (112, 88), "blp-pump": (520, 240), "qd-domes": (1536, 384), "gem-diamond": (144, 144), "gem-gold": (144, 144), "car-1": (132, 220), "car-2": (132, 220), "car-3": (132, 220), "car-4": (132, 220), "car-5": (132, 220), "car-6": (132, 220), "rung-wood": (1020, 138), "rung-lit": (1020, 138), "rail-brass": (36, 720), "lotto-white": (168, 168), "lotto-gold": (168, 168), "lotto-red": (216, 216),
         "vault-off": (264, 312), "vault-on": (264, 312), "vault-open": (264, 312), "vk-key": (204, 276), "vk-lock": (204, 276),
         "domino": (222, 438), "domino-pip": (48, 48), **{"plaque-" + n: (360, 450) for n in ("ivory", "gold", "rose", "pewter")},
         "dice-rail": (900, 78), "dice-pointer": (66, 90),
         "pick-coin": (252, 252), "pick-coin-star": (252, 252), "pick-coin-blank": (252, 252), "pick-star": (192, 192), "pick-coin-h": (252, 252), "pick-coin-t": (252, 252)}


def wanted():
    a = sys.argv
    return a[a.index("--only") + 1].split(",") if "--only" in a else list(SIZES)


def relight(path):
    """A grey render becomes a lighting layer for any color: white where the light lifts it above the middle of the face, black where it falls
    below, clear where it is the same. Laid over a flat tile it gives that tile the studio's highlights and shading."""
    from PIL import Image

    im = Image.open(path).convert("RGBA")
    px = im.load()
    w, h = im.size
    mid = sorted(px[x, y][1] for x in range(w * 3 // 8, w * 5 // 8) for y in range(h * 3 // 8, h * 5 // 8))
    ref = mid[len(mid) // 2]
    out = Image.new("RGBA", im.size)
    op = out.load()
    for y in range(h):
        for x in range(w):
            g, a = px[x, y][1], px[x, y][3]
            if g >= ref:
                op[x, y] = (255, 255, 255, round(min(1.0, 0.95 * (g - ref) / max(1, 255 - ref)) * a))
            else:
                op[x, y] = (0, 0, 0, round(min(1.0, 0.8 * (ref - g) / max(1, ref)) * a))
    out.save(path.replace(".png", "-layer.png"))


if "--web" in sys.argv:
    src = sys.argv[sys.argv.index("--web") + 1]
    out = os.path.join(ROOT, "assets", "pieces")
    os.makedirs(out, exist_ok=True)
    for name in wanted():
        dst = os.path.join(out, name + ".webp")
        if name.startswith("gloss-"):
            relight(os.path.join(src, name + ".png"))
        subprocess.run(["cwebp", "-q", "90", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", os.path.join(src, name + ("-layer.png" if name.startswith("gloss-") else ".png")), "-o", dst], check=True)
        print(name + ".webp", os.path.getsize(dst), "bytes")
    sys.exit(0)

import importlib.util  # noqa: E402

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Matrix, Vector, noise  # noqa: E402

_spec = importlib.util.spec_from_file_location("game_covers", os.path.join(HERE, "game-covers.py"))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/game-pieces")
G.SAMPLES = int(opt("--samples", "96"))


def front(name, width, zc, true_color=False):
    """The studio looking straight ahead: orthographic, `width` units across, centred on height zc."""
    G.studio(0, 9.0, (0, 0, zc))
    sc = bpy.context.scene
    if true_color:  # Filmic washes out a saturated ball or a cream tile
        sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure = "Standard", "None", -0.15
    for o in list(sc.collection.objects):
        if o.type == "MESH" and o.is_shadow_catcher:
            bpy.data.objects.remove(o)
    cam = sc.camera
    w, h = SIZES[name]
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = width if w >= h else width * h / w
    cam.location = (0, -30, zc)
    cam.rotation_euler = (math.radians(90), 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = w * 2, h * 2  # rendered double and shrunk: there is no denoiser


def bullion():
    """tools/assets/bullion.py: the floor's gold ingot and its struck gold and silver coins, for the piles behind the vault and the prize door."""
    spec = importlib.util.spec_from_file_location("bullion", os.path.join(HERE, "bullion.py"))
    B = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(B)
    return B


def gold_bar(B, loc, width, tilt=24, yaw=0):
    """One of the ingots, a little taller than cast so it reads at a button's size, `width` wide with its foot at `loc`, leaned back to show its top."""
    e = B.ingot(G, loc, (tilt, 0, yaw), stamps=False)
    k = width / 3.0
    e.scale = (k, k * 1.25, k * 1.9)
    return e


# the dartboard is tools/assets/sisal-board.py


def p_dart():
    front("dart", 5.0, 5.0)
    # no baked shadow (a catcher greyed the whole square): the game's style drops one
    d = Vector((0.6, -0.62, 0.5)).normalized()
    tip = Vector((0.0, 0.0, 5.0))
    q = d.to_track_quat("Z", "Y")

    def along(o):
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = q
        o.location = tip
        o.scale = (1.3, 1.3, 1.0)

    along(G.lathe([(0.0, -0.05), (0.035, 0.12), (0.045, 0.6), (0.0, 0.61)], G.steel(0.1)))
    along(G.lathe([(0.045, 0.55), (0.14, 0.68), (0.165, 0.76)] + [(0.165 if i % 2 else 0.135, 0.76 + i * 0.07) for i in range(1, 13)] + [(0.165, 1.66), (0.08, 1.82), (0.0, 1.83)], G.brass()))
    along(G.lathe([(0.0, 1.75), (0.06, 1.78), (0.055, 2.45), (0.0, 2.46)], G.lacquer("#141018")))
    flight = G.lacquer("#19d8b0", 0.18)
    for a in (35, 125, 215, 305):
        fl = G.prism([(0.03, 1.95), (0.62, 2.42), (0.62, 3.05), (0.03, 2.65)], 0.025, flight, round_=0.005)
        fl.matrix_world = Matrix.Translation(tip) @ q.to_matrix().to_4x4() @ Matrix.Rotation(math.radians(a), 4, "Z") @ Matrix.Rotation(math.radians(90), 4, "X")


# ---------------- the doors: 2 units wide, 2.9 tall, one for each state the games show
def woods():
    wood = G.textured(G.mat("#7a4018", 0.32, coat=0.6), 3.0, 0.06, ("#5a2a0e", "#9a5426"), (2.4, 2.4, 0.25))
    panel = G.textured(G.mat("#8a4a20", 0.3, coat=0.6), 3.0, 0.05, ("#6a3414", "#aa622e"), (2.4, 2.4, 0.25))
    frame = G.textured(G.mat("#4a2410", 0.3, coat=0.6), 3.0, 0.05, ("#2e1408", "#6a3818"), (2.4, 2.4, 0.25))
    return wood, panel, frame


def doorframe(frame):
    for sx in (-1, 1):
        G.box((0.17, 0.5, 2.92), frame, (sx * 0.915, 0, 1.45), round_=0.05)
    G.box((2.0, 0.52, 0.17), frame, (0, 0, 2.815), round_=0.05)
    G.box((2.0, 0.52, 0.09), G.brass(), (0, 0, 0.045), round_=0.02)


def p_door_closed():
    front("door-closed", 2.0, 1.45)
    wood, panel, frame = woods()
    doorframe(frame)
    G.box((1.68, 0.2, 2.66), wood, (0, 0.05, 1.4), round_=0.02)
    for z, h in ((2.38, 0.46), (0.52, 0.62)):
        G.box((1.26, 0.12, h), panel, (0, -0.07, z), round_=0.07)
    # the brass plate the game writes the number and its state on
    G.box((1.34, 0.09, 1.22), G.brass(), (0, -0.1, 1.5), round_=0.04)
    G.box((1.24, 0.06, 1.12), G.mat("#f2e2b8", 0.4, metal=0.2, coat=0.3, emit=0.06), (0, -0.145, 1.5), round_=0.02)
    for sx in (-1, 1):
        for sz in (-1, 1):
            G.sphere(0.028, G.steel(0.2), (sx * 0.63, -0.16, 1.5 + sz * 0.57))
    G.sphere(0.11, G.gold(0.14), (0.62, -0.2, 0.93))
    G.cyl(0.045, 0.14, G.brass(), (0.62, -0.1, 0.93), (90, 0, 0), round_=0)


def p_door_empty():
    front("door-empty", 2.0, 1.45)
    wood, panel, frame = woods()
    doorframe(frame)
    G.box((1.7, 0.1, 2.68), G.mat("#1a1420", 0.9, spec=0.1), (0, 0.55, 1.4), round_=0)
    for sx in (-1, 1):  # the reveal: the inside of the doorway going back
        G.box((0.08, 0.5, 2.68), G.mat("#2a1c24", 0.7), (sx * 0.8, 0.3, 1.4), round_=0)
    G.box((1.68, 0.5, 0.05), G.mat("#2c2230", 0.7), (0, 0.3, 0.11), round_=0)
    # the leaf, swung out toward the room on its left hinge, so its lit face shows
    a = math.radians(-70)
    cx, cy = -0.82 + math.cos(a) * 0.82, math.sin(a) * 0.82 - 0.2
    G.box((1.64, 0.12, 2.62), wood, (cx, cy, 1.4), (0, 0, -70), round_=0.03)
    G.sphere(0.09, G.gold(0.14), (-0.82 + math.cos(a) * 1.46 + 0.1, math.sin(a) * 1.46 - 0.2, 1.3))


def p_door_prize():
    front("door-prize", 2.0, 1.45)
    _, _, frame = woods()
    doorframe(frame)
    # a warm room, brightest behind the words
    glow = G.mat("#ffe9a0", 0.5, emit=1.0)
    nt = glow.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.1
    ramp.color_ramp.elements[0].color = G.lin("#fff6c8")
    ramp.color_ramp.elements[1].position = 1.5
    ramp.color_ramp.elements[1].color = G.lin("#d88a10")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Max"].default_value = 1.5
    ramp.color_ramp.elements[1].position = 1.0
    nt.links.new(tc.outputs["Object"], ln.inputs[0])
    nt.links.new(ln.outputs["Value"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Emission Color"])
    nt.links.new(ramp.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    G.box((1.7, 0.1, 2.68), glow, (0, 0.5, 1.4), round_=0)
    # gold bars at the back, and a heap of the floor's gold and silver coins in front of them
    B = bullion()
    for x, z, yaw in ((-0.48, 0.42, -6), (0.0, 0.42, 0), (0.48, 0.42, 6), (-0.24, 0.62, 3), (0.24, 0.62, -3), (0.0, 0.82, 0)):
        gold_bar(B, (x, 0.3, z), 0.46, yaw=yaw)
    rnd = random.Random(6)
    gold = B.token(G, "gold", "B", loc=(-0.55, -0.12, 0.27), rot=(74, 0, -12), radius=0.19)
    silver = B.token(G, "silver", "star", loc=(0.56, -0.14, 0.26), rot=(70, 0, 14), radius=0.17)
    for i in range(70):
        x = rnd.uniform(-0.72, 0.72)
        top = 0.58 - abs(x) * 0.32
        B.copy_of(G, silver if i % 4 == 1 else gold, (x, rnd.uniform(-0.05, 0.2), rnd.uniform(0.14, max(0.15, top))), (rnd.uniform(25, 85), rnd.uniform(-35, 35), rnd.uniform(-90, 90)), rnd.uniform(0.13, 0.17))
    G.stone(0.2, "#e8183c", (-0.34, -0.22, 0.5), (20, 30, 0))
    G.stone(0.17, "#18a8ff", (0.4, -0.2, 0.42), (40, 0, 20))
    G.stone(0.14, "#10c060", (0.05, -0.24, 0.66), (0, 25, 40))
    for x, z, r in ((-0.55, 2.35, 0.17), (0.56, 2.05, 0.12), (0.5, 0.82, 0.1)):
        G.prism(G.star_points(r, r * 0.22, 4), 0.02, G.mat("#ffffff", 0.3, emit=3.0), (x, -0.25, z), (90, 0, 0), round_=0)


# ---------------- the balloon: the game's box is 104 by 120 and it grows from the bottom
def balloon(name, color, trans, rough, metal):
    front(name, 2.6, 1.5)
    latex = G.mat(color, rough, metal=metal, coat=1.0, trans=trans, ior=1.2)
    b = G.sphere(1.23, latex, (0, 0, 1.72), (1.0, 1.0, 1.0))
    for v in b.data.vertices:  # drawn down toward the neck
        t = max(0.0, -v.co.z / 1.23)
        v.co.x *= 1 - 0.36 * t ** 2
        v.co.y *= 1 - 0.36 * t ** 2
        v.co.z *= 1 + 0.08 * t ** 3
    G.cyl(0.12, 0.26, latex, (0, 0, 0.36), r2=0.06)
    G.cyl(0.16, 0.14, latex, (0, 0, 0.19), r2=0.09, round_=0.02)
    G.ring(0.12, 0.05, latex, (0, 0, 0.29))


def p_balloon_red():
    balloon("balloon-red", "#d80c30", 0.1, 0.1, 0.0)


def p_balloon_gold():
    balloon("balloon-gold", "#f4b824", 0.0, 0.16, 0.75)


def p_balloon_popped():
    front("balloon-popped", 2.6, 1.5)
    latex = G.mat("#b00a28", 0.2, coat=0.9)
    rnd = random.Random(21)
    for i in range(16):  # shreds flung outward, ragged and curled
        a = 2 * math.pi * i / 16 + rnd.uniform(-0.14, 0.14)
        d = rnd.uniform(0.62, 1.08)
        n = rnd.randint(4, 6)
        pts = [(rnd.uniform(0.09, 0.34) * math.cos(2 * math.pi * k / n) * 1.3, rnd.uniform(0.06, 0.2) * math.sin(2 * math.pi * k / n)) for k in range(n)]
        o = G.prism(pts, 0.025, latex, (d * math.cos(a), rnd.uniform(-0.2, 0.2), 1.55 + d * math.sin(a) * 1.05), round_=0.008)
        o.rotation_euler = (math.radians(90 + rnd.uniform(-50, 50)), math.radians(-math.degrees(a) + rnd.uniform(-30, 30)), math.radians(rnd.uniform(-30, 30)))
    G.cyl(0.12, 0.26, latex, (0, 0, 0.36), r2=0.06)
    G.cyl(0.16, 0.14, latex, (0, 0, 0.19), r2=0.09, round_=0.02)


# ---------------- draw balls (Urn Draw, Bucket Pick, Track Pick) and the ivory tile (Tile Match and the card-like squares)
def ball(name, make):  # the material is made after the studio, which empties the file
    front(name, 2.1, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.35
    G.sphere(1.0, make(), (0, 0, 1.0))


def p_ball_red():
    ball("ball-red", lambda: G.mat("#c4101c", 0.08, coat=1.0))


def p_ball_blue():
    ball("ball-blue", lambda: G.mat("#1c50d0", 0.08, coat=1.0))


def p_ball_gold():
    ball("ball-gold", lambda: G.mat("#ffcc33", 0.14, metal=0.65, coat=1.0, emit=0.12))


def tile(name, color):
    front(name, 2.0, 1.25, True)
    body = G.textured(G.mat(color, 0.24, coat=0.7, emit=0.14), 2.0, 0.015, detail=4)
    nt = body.node_tree
    nt.nodes["Principled BSDF"].inputs["Emission Color"].default_value = G.lin(color)
    G.box((1.9, 0.5, 2.4), body, (0, 0.2, 1.25), round_=0.2)


def p_tile():
    tile("tile", "#fffaee")


def p_tile_lit():
    tile("tile-lit", "#ffd454")


def p_tile_back():
    tile("tile-back", "#5c43a4")


# ---------------- Domino Chain: an ivory tile with its groove and brass spinner, and one drilled pip; the game's own grid places the pips
def p_domino():
    front("domino", 1.48, 1.46, True)
    bpy.context.scene.view_settings.exposure = 0.22
    ivory = G.textured(G.mat("#f8eed4", 0.24, coat=0.7, emit=0.1), 2.0, 0.012, detail=4)
    G.box((1.47, 0.4, 2.91), ivory, (0, 0.22, 1.46), round_=0.2)
    G.box((1.22, 0.05, 0.05), G.mat("#5c5040", 0.5), (0, 0.03, 1.46), round_=0.02)
    G.sphere(0.1, G.gold(0.2), (0, 0.01, 1.46), scale=(1, 0.55, 1))


def p_domino_pip():
    front("domino-pip", 1.0, 1.0, True)
    G.sphere(0.48, G.mat("#0b0716", 0.2, coat=0.7, spec=0.25), (0, 0, 1.0), scale=(1, 0.42, 1))


# ---------------- Multiplier Duo: casino plaques (the big-money chips), enamel with a gold wire inlay; the game writes the words
def rounded_rect(hw, hh, r, zc, y):
    pts = []
    for cx, cz, a0 in ((hw - r, hh - r, 0), (r - hw, hh - r, 90), (r - hw, r - hh, 180), (hw - r, r - hh, 270)):
        pts += [(cx + r * math.cos(math.radians(a0 + k * 10)), y, zc + cz + r * math.sin(math.radians(a0 + k * 10))) for k in range(10)]
    return pts


def plaque(name, color, rough, metal, wire, emit):
    front(name, 2.4, 1.5, True)
    bpy.context.scene.view_settings.exposure = 0.2
    body = G.textured(G.mat(color, rough, metal=metal, coat=0.6, emit=emit), 2.0, 0.012, detail=4)
    G.box((2.39, 0.4, 2.99), body, (0, 0.22, 1.5), round_=0.2)
    inlay = G.gold(0.2) if wire == "gold" else G.steel(0.22)
    G.tube(rounded_rect(1.04, 1.34, 0.18, 1.5, 0.0), 0.034, inlay, cyclic=True, smooth=False)
    G.tube(rounded_rect(0.95, 1.25, 0.11, 1.5, 0.01), 0.012, inlay, cyclic=True, smooth=False)
    for z in (2.43, 0.57):
        for x, k in ((0.0, 1.0), (-0.22, 0.55), (0.22, 0.55)):
            G.prism([(0.1 * k, 0), (0, 0.1 * k), (-0.1 * k, 0), (0, -0.1 * k)], 0.06, inlay, (x, 0.0, z), (90, 0, 0), round_=0.012)


def p_plaque_ivory():
    plaque("plaque-ivory", "#f8efd8", 0.24, 0.0, "gold", 0.1)


def p_plaque_gold():
    plaque("plaque-gold", "#ffd96e", 0.36, 0.55, "gold", 0.28)


def p_plaque_rose():
    plaque("plaque-rose", "#ff9cc8", 0.26, 0.0, "gold", 0.16)


def p_plaque_pewter():
    plaque("plaque-pewter", "#c3bfcc", 0.34, 0.3, "steel", 0.08)


# ---------------- Dice Roll: the 1 to 100 rail (brass rim, velvet channel; its round ends are cut off as CSS end caps) and the gold pointer
def stadium(hw, r, zc, y):
    pts = [(hw - r + r * math.cos(math.radians(a)), y, zc + r * math.sin(math.radians(a))) for a in range(-90, 91, 10)]
    return pts + [(r - hw + r * math.cos(math.radians(a)), y, zc + r * math.sin(math.radians(a))) for a in range(90, 271, 10)]


def p_dice_rail():
    front("dice-rail", 9.0, 0.5, True)
    bpy.context.scene.view_settings.exposure = 0.15
    velvet = G.textured(G.mat("#2a1650", 0.85, spec=0.15, emit=0.06), 9, 0.05, detail=6)
    G.prism([(x, z - 0.5) for x, _, z in stadium(4.46, 0.36, 0.5, 0)], 0.1, velvet, (0, 0.22, 0.5), (90, 0, 0), round_=0.02)
    G.tube(stadium(4.43, 0.32, 0.5, 0.05), 0.068, G.gold(0.24), cyclic=True, smooth=False)
    G.tube(stadium(4.33, 0.22, 0.5, 0.1), 0.014, G.gold(0.3), cyclic=True, smooth=False)


def p_dice_pointer():
    front("dice-pointer", 0.66, 0.45, True)
    bpy.context.scene.view_settings.exposure = 0.2
    head = [(0.0, -0.43)] + [(0.29 * math.cos(math.radians(a)), 0.13 + 0.29 * math.sin(math.radians(a))) for a in range(-25, 206, 10)]
    G.prism(head, 0.2, G.mat("#ffd35a", 0.3, metal=1.0, emit=0.22), (0, 0.1, 0.45), (90, 0, 0), round_=0.07)
    G.sphere(0.155, G.mat("#d3123c", 0.12, coat=1.0, emit=0.12), (0, -0.11, 0.58), scale=(1, 0.6, 1))


# ---------------- Twin Wheels: a wheel of n equal sectors, numbered so each number reads upright under the pointer at the top
def wheel(name, n, shades):
    front(name, 10.0, 5.0, True)
    bpy.context.scene.view_settings.exposure = 0.1
    zc = 5.0
    G.cyl(4.96, 0.5, G.walnut(), (0, 0.35, zc), (90, 0, 0), round_=0.14)
    G.ring(4.72, 0.22, G.gold(0.2), (0, 0.05, zc), (90, 0, 0))
    on, dim = G.mat("#fff2c0", 0.3, emit=2.6), G.mat("#ffc454", 0.3, emit=0.8)  # the rim lamps of the other wheels (Lucky, Money, Respin)
    for k in range(24):
        a = math.radians(k * 15 + 7.5)
        G.sphere(0.17, on if k % 2 == 0 else dim, (4.72 * math.sin(a), -0.17, zc + 4.72 * math.cos(a)))
    for k in range(n):
        mid = k * 360 / n
        pts = [(4.5 * math.cos(math.radians(mid - 90 - 180 / n + j * 360 / n / 24)), -4.5 * math.sin(math.radians(mid - 90 - 180 / n + j * 360 / n / 24))) for j in range(25)]
        G.prism([(0.0, 0.0)] + pts, 0.08, G.mat(shades[k % len(shades)], 0.22, coat=1.0), (0, 0.1, zc), (90, 0, 0), round_=0)
        edge = math.radians(mid + 180 / n)
        G.tube([(0, -0.02, zc), (4.5 * math.sin(edge), -0.02, zc + 4.5 * math.cos(edge))], 0.06, G.gold(0.16), smooth=False)
        G.sphere(0.17, G.steel(0.12), (4.55 * math.sin(edge), -0.12, zc + 4.55 * math.cos(edge)))
        a = math.radians(mid)
        G.text(str(k + 1), 2.3, G.mat("#fffaf0", 0.3, emit=0.5), (2.9 * math.sin(a), -0.08, zc + 2.9 * math.cos(a)), (90, mid, 0), depth=0.05)
    G.cyl(1.05, 0.3, G.gold(0.16), (0, -0.05, zc), (90, 0, 0), round_=0.12)
    G.sphere(0.45, G.gold(0.1), (0, -0.25, zc))


def p_wheel_red():
    wheel("wheel-red", 3, ["#d2222c", "#9c1220", "#ee4a3c"])


def p_wheel_blue():
    wheel("wheel-blue", 4, ["#2460d8", "#12389a", "#3c86f0", "#1a4cb8"])


# ---------------- Horse Race: the toy racehorse of the lobby card, one coat and one silk per lane (the silks are the game's lane colors)
HORSES = [("#8a4a18", "#ff5d6c"), ("#4a2a12", "#ffd24a"), ("#8d9299", "#22d283"), ("#17121a", "#7be8ff"), ("#b8793a", "#b07aff"), ("#e8e2d8", "#ff9ac8")]


def horse_piece(i):
    front("horse-%d" % i, 2.12, 0.95, True)
    bpy.context.scene.view_settings.exposure = 0.3
    coat, silks = HORSES[i - 1]
    G.horse(0.02, 0.0, coat, silks)


for _i in range(1, 7):
    globals()["p_horse_%d" % _i] = lambda i=_i: horse_piece(i)


# ---------------- Frog Pond
def p_frog():
    G.SAMPLES = max(G.SAMPLES, 1)
    G.studio(30, 2.12, (0, -0.15, 0.76))
    for o in list(bpy.context.scene.collection.objects):
        if o.type == "MESH" and o.is_shadow_catcher:
            bpy.data.objects.remove(o)
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = 288, 288
    G.frog(0.0, 0.0)


def p_lilypad():
    front("lilypad", 2.1, 1.0, True)
    leaf = G.textured(G.mat("#2c9038", 0.32, coat=0.6), 5, 0.3, ("#1f7a2c", "#46b04a"))
    pts = [(0, 0)] + [(0.99 * math.cos(math.radians(a)), 0.76 * math.sin(math.radians(a))) for a in range(104, 437, 6)]
    G.prism(pts, 0.16, leaf, (0, 0.1, 1.0), (90, 0, 0), round_=0.06)
    vein = G.mat("#7ac860", 0.4)
    for a in (150, 195, 240, 285, 330, 20, 65):
        G.tube([(0, -0.08, 1.0), (0.8 * math.cos(math.radians(a)), -0.08, 1.0 + 0.6 * math.sin(math.radians(a)))], 0.012, vein, smooth=False)


# ---------------- scratch foil: a crumpled metal plate
def foil(name, color, figure):
    """Crumpled leaf: a grid with jittered heights, flat shaded, so every facet catches the light differently."""
    front(name, 3.0, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.0
    rnd = random.Random(31 if "gold" in name else 17)
    nx, ny = 11, 8
    verts, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            edge = i in (0, nx) or j in (0, ny)
            x = -1.48 + 2.96 * i / nx + (0 if edge else rnd.uniform(-0.09, 0.09))
            z = 0.02 + 1.96 * j / ny + (0 if edge else rnd.uniform(-0.08, 0.08))
            verts.append((x, 0.1 + (0 if edge else rnd.uniform(-0.045, 0.045)), z))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            quad = (a, a + 1, a + nx + 2, a + nx + 1)
            faces += [(quad[0], quad[1], quad[2]), (quad[0], quad[2], quad[3])]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    shades = []
    for c in (figure[0], color, figure[1]):
        m = G.mat(c, 0.28, metal=0.7, coat=0.5, emit=0.16)
        m.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = G.lin(c)
        me.materials.append(m)
        shades.append(m)
    for p in me.polygons:
        p.material_index = rnd.choice((0, 1, 1, 1, 2))
        p.use_smooth = False
    G.link(bpy.data.objects.new(name, me))


def p_foil_silver():
    foil("foil-silver", "#cdd2de", ("#9aa0b0", "#f6f8ff"))


def p_foil_gold():
    foil("foil-gold", "#f2c04a", ("#c08a1c", "#ffe9a0"))


# ---------------- Combo Lock: a brass window on an ivory drum, the game's digit sits on top
def drum(name, color, emit):
    front(name, 2.0, 0.82, True)
    body = G.mat(color, 0.3, coat=0.6, emit=emit)
    body.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = G.lin(color)
    G.cyl(0.9, 1.56, body, (0, 0.55, 0.82), (0, 90, 0), round_=0.03)  # the drum's curve catches the light in a band
    brass = G.gold(0.22)
    for z in (0.09, 1.55):
        G.box((1.96, 0.3, 0.11), brass, (0, -0.4, z), round_=0.05)
    for x in (-0.9, 0.9):
        G.box((0.18, 0.3, 1.6), brass, (x, -0.4, 0.82), round_=0.07)
        for z in (0.2, 1.44):
            G.sphere(0.05, G.steel(0.15), (x, -0.58, z))


def p_drum():
    drum("drum", "#fdf7e6", 0.34)


def p_drum_hit():
    drum("drum-hit", "#72e39c", 0.34)


def p_drum_miss():
    drum("drum-miss", "#3a3244", 0.05)


# ---------------- Dial Window: a walnut dial with a brass rim and a gold pin where the game marks its center
def p_dial():
    front("dial", 10.0, 5.0, True)
    bpy.context.scene.view_settings.exposure = 0.0
    G.cyl(4.94, 0.4, G.walnut(), (0, 0.4, 5.0), (90, 0, 0), round_=0.14)
    G.ring(4.8, 0.17, G.gold(0.2), (0, 0.16, 5.0), (90, 0, 0))
    G.ring(2.45, 0.08, G.gold(0.2), (0, 0.16, 5.0), (90, 0, 0))
    for i in range(12):
        a = math.radians(i * 30 + 15)
        G.tube([(2.6 * math.sin(a), 0.18, 5.0 + 2.6 * math.cos(a)), (4.6 * math.sin(a), 0.18, 5.0 + 4.6 * math.cos(a))], 0.03, G.gold(0.2), smooth=False)
    G.cyl(0.55, 0.2, G.gold(0.16), (0, 0.1, 5.0), (90, 0, 0), round_=0.08)
    G.sphere(0.24, G.gold(0.1), (0, -0.05, 5.0))


def p_rps_rock():
    front("rps-rock", 2.3, 1.0)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    rnd = random.Random(5)
    for v in bm.verts:
        v.co *= 0.9 + 0.3 * noise.noise(v.co * 1.7 + Vector((3.1, 0.4, 7.7))) + rnd.uniform(-0.035, 0.035)
        v.co.x *= 1.14
        v.co.z *= 0.84
    me = bpy.data.meshes.new("rock")
    bm.to_mesh(me)
    bm.free()
    me.materials.append(G.textured(G.mat("#8d8c94", 0.62, spec=0.35), 3.2, 0.5, ("#5f5d68", "#b9b6bd")))
    o = G.link(bpy.data.objects.new("rock", me))
    o.location = (0, 0, 1.0)
    o.rotation_euler = (math.radians(8), math.radians(-6), math.radians(20))


def paper_y(x, z):
    """The curl of the sheet: a slow wave across it and the top right corner lifting toward the camera."""
    lift = max(0.0, (x + z - 0.55)) ** 2
    return 0.11 * math.sin(x * 2.3) - 0.55 * lift


def p_rps_paper():
    front("rps-paper", 2.3, 1.0)
    bpy.context.scene.view_settings.exposure = -0.05
    nx, nz = 24, 30
    w, h = 1.42, 1.86
    verts = [(-w / 2 + w * i / nx, paper_y(-w / 2 + w * i / nx, -h / 2 + h * j / nz), -h / 2 + h * j / nz) for j in range(nz + 1) for i in range(nx + 1)]
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)]
    me = bpy.data.meshes.new("paper")
    me.from_pydata(verts, [], faces)
    me.materials.append(G.textured(G.mat("#f6f3ea", 0.55, emit=0.04), 26, 0.06))
    for poly in me.polygons:
        poly.use_smooth = True
    sheet = G.link(bpy.data.objects.new("paper", me))
    parts = [sheet]
    ink = G.mat("#7b93c4", 0.6)
    for k in range(6):
        z = 0.48 - 0.22 * k
        xs = [-0.55 + (1.1 if k < 5 else 0.66) * i / 20 for i in range(21)]
        parts.append(G.tube([(x, paper_y(x, z) - 0.012, z) for x in xs], 0.014, ink))
    holder = G.link(bpy.data.objects.new("sheet", None))
    for o in parts:
        o.parent = holder
    holder.location = (0, 0, 1.0)
    holder.rotation_euler = (0, math.radians(-9), math.radians(-14))


def p_rps_scissors():
    front("rps-scissors", 2.3, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.0
    steel, red = G.steel(0.18), G.lacquer("#d4202c", 0.16)
    blade = [(-0.015, -0.12), (0.19, -0.06), (0.12, 0.45), (0.015, 1.08), (-0.015, 1.08)]
    for side, y in ((-1, -0.04), (1, 0.04)):
        a = math.radians(21 * side)  # positive turns the blade toward -x
        arm = G.link(bpy.data.objects.new("arm%d" % side, None))
        pts = [(x * -side, z) for x, z in blade]
        if side > 0:
            pts.reverse()
        G.prism(pts, 0.07, steel, (0, 0, 0), (90, 0, 0), round_=0.02).parent = arm
        # the shank runs down from the pivot to its ring, on the other side of the blade
        G.tube([(0.02 * side, 0, -0.05), (0.1 * side, 0, -0.34), (0.2 * side, 0, -0.56)], 0.075, red).parent = arm
        r = G.ring(0.25, 0.09, red, (0.29 * side, 0, -0.79), (90, 0, 0))
        r.parent = arm
        arm.location = (0, y, 1.04)
        arm.rotation_euler = (0, -a, 0)
    G.cyl(0.085, 0.24, G.brass(), (0, 0, 1.04), (90, 0, 0), round_=0.02)


def pick_coin(name, letter, metal=None):
    front(name, 2.16, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.35
    holder = G.coin(1.0, (0, 0, 1.0), (90, 0, 0), letter)
    if metal:
        m = metal()
        for o in holder.children_recursive:
            if o.data and hasattr(o.data, "materials"):
                o.data.materials.clear()
                o.data.materials.append(m)
    holder.rotation_euler = (math.radians(82), 0, math.radians(10))


def p_pick_coin():
    pick_coin("pick-coin", "?")


def p_pick_coin_star():
    pick_coin("pick-coin-star", "*")


def p_pick_coin_blank():
    pick_coin("pick-coin-blank", " ", lambda: G.steel(0.3))


# Press Your Win's two sides: the same gold coin as its lobby picture for heads, a silver one for tails
def p_pick_coin_h():
    pick_coin("pick-coin-h", "H")


def p_pick_coin_t():
    front("pick-coin-t", 2.16, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.35
    holder = G.coin(1.0, (0, 0, 1.0), (90, 0, 0), "T")
    silver, dark = G.steel(0.3), G.mat("#4a5260", 0.35, metal=1.0)
    for o in holder.children_recursive:
        if o.data and hasattr(o.data, "materials"):
            letter = o.type == "FONT"
            o.data.materials.clear()
            o.data.materials.append(dark if letter else silver)
    holder.rotation_euler = (math.radians(82), 0, math.radians(10))


def p_pick_star():
    front("pick-star", 2.2, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.55
    o = G.prism(G.star_points(1.06, 0.48), 0.3, G.gold(0.16), (0, 0, 0.94), (90, 0, 0), round_=0.11)
    o.rotation_euler = (math.radians(96), 0, math.radians(8))


def gloss(name, hw, hh, p, q, edge, dome, depth, m=None, view=None):
    """A grey moulded shape seen head on: a superellipse outline (p, q set how square each side is), rounded at the rim and a little domed."""
    front(name, view or 2 * hw, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.0
    n_t, n_r = 144, 40
    verts, faces = [(0.0, -(depth + dome), 1.0)], []
    for j in range(1, n_r + 1):
        r = math.sin(math.pi / 2 * j / n_r)  # rings crowd toward the rim, where the surface turns
        for i in range(n_t):
            t = 2 * math.pi * i / n_t
            c, s = math.cos(t), math.sin(t)
            x = hw * r * math.copysign(abs(c) ** (2 / p), c)
            z = hh * r * math.copysign(abs(s) ** (2 / q), s)
            y = depth * max(0.0, 1 - r ** edge) ** 0.5 + dome * (1 - r * r)
            verts.append((x, -y, 1.0 + z))
    for i in range(n_t):
        faces.append((0, 1 + i, 1 + (i + 1) % n_t))
    for j in range(n_r - 1):
        a, b = 1 + j * n_t, 1 + (j + 1) * n_t
        for i in range(n_t):
            faces.append((a + i, b + i, b + (i + 1) % n_t, a + (i + 1) % n_t))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(m() if m else G.mat("#7d7d7d", 0.22, coat=0.6))  # `m` makes the material after the studio, which empties the file
    for poly in me.polygons:
        poly.use_smooth = True
    G.link(bpy.data.objects.new(name, me))


def p_gloss_tile():
    gloss("gloss-tile", 1.0, 1.0, 9, 9, 7, 0.05, 0.2)


def p_gloss_disc():
    gloss("gloss-disc", 1.0, 1.0, 2, 2, 2.4, 0.12, 0.42)


def p_gloss_bar():
    gloss("gloss-bar", 1.8, 0.48, 7, 3, 3, 0.04, 0.34)


def p_gloss_stick():
    gloss("gloss-stick", 0.6, 1.05, 3, 7, 3, 0.04, 0.34)


def lantern(name, lit):
    """A ribbed paper lantern between two brass caps, with a tassel; lit, it glows from inside."""
    front(name, 1.5, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.0
    n_a, n_z = 96, 60
    verts = []
    for j in range(n_z + 1):
        t = -1 + 2 * j / n_z
        r = 0.66 * math.sqrt(max(0.0, 1 - (t * 0.88) ** 2)) * (1 + 0.028 * math.cos(t * math.pi * 7))
        verts += [(r * math.cos(2 * math.pi * i / n_a), r * math.sin(2 * math.pi * i / n_a), 1.12 + 0.62 * t) for i in range(n_a)]
    faces = [(j * n_a + i, j * n_a + (i + 1) % n_a, (j + 1) * n_a + (i + 1) % n_a, (j + 1) * n_a + i) for j in range(n_z) for i in range(n_a)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    m = G.mat("#ff9a1e" if lit else "#5a3440", 0.45, coat=0.4, emit=0.75 if lit else 0.0)
    if lit:
        m.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = G.lin("#ffb43c")
    me.materials.append(m)
    for poly in me.polygons:
        poly.use_smooth = True
    G.link(bpy.data.objects.new(name, me))
    brass = G.brass()
    for z, r in ((1.76, 0.34), (0.48, 0.34)):
        G.cyl(r, 0.14, brass, (0, 0, z), round_=0.03)
    G.tube([(0, 0, 1.8), (0, 0, 2.02)], 0.035, brass)
    G.sphere(0.075, brass, (0, 0, 0.34))
    G.cyl(0.1, 0.3, G.mat("#c8202c" if lit else "#6a2a34", 0.6), (0, 0, 0.14), r2=0.05, round_=0)


def p_lantern_lit():
    lantern("lantern-lit", True)


def p_lantern_dark():
    lantern("lantern-dark", False)


# ---------------- Pick a Box: a wrapped box, the same box open over a heap of coins, and open and empty (the game writes the prize over the bottom)
def ribbon_strip(points, width, m, parent):
    """A flat ribbon along `points` (x, z), `width` deep in y, smoothed with a Catmull-Rom spline."""
    pts = [points[0]] + points + [points[-1]]
    line = []
    for i in range(1, len(pts) - 2):
        for k in range(10):
            t = k / 10
            line.append(tuple(0.5 * (2 * pts[i][j] + (pts[i + 1][j] - pts[i - 1][j]) * t + (2 * pts[i - 1][j] - 5 * pts[i][j] + 4 * pts[i + 1][j] - pts[i + 2][j]) * t * t
                                     + (3 * pts[i][j] - pts[i - 1][j] - 3 * pts[i + 1][j] + pts[i + 2][j]) * t ** 3) for j in (0, 1)))
    line.append(points[-1])
    verts, faces = [], []
    for x, z in line:
        verts += [(x, -width / 2, z), (x, width / 2, z)]
    for i in range(len(line) - 1):
        faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me = bpy.data.meshes.new("ribbon")
    me.from_pydata(verts, [], faces)
    for poly in me.polygons:
        poly.use_smooth = True
    me.materials.append(m)
    o = G.link(bpy.data.objects.new("ribbon", me))
    o.modifiers.new("thick", "SOLIDIFY").thickness = 0.035
    o.parent = parent
    return o


def giftbox(name, state):
    front(name, 3.5, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.1
    tilt, turn = G.link(bpy.data.objects.new("tilt", None)), G.link(bpy.data.objects.new("turn", None))
    tilt.rotation_euler = (math.radians(25 if state == "closed" else 33), 0, 0)  # an open box is tipped further, to look into it
    turn.rotation_euler = (0, 0, math.radians(28))
    turn.parent = tilt

    def put(o, parent=turn):
        o.parent = parent
        return o

    red, deep = G.lacquer("#d8142c", 0.2), G.lacquer("#ac0c22", 0.22)
    band = G.mat("#ffcc52", 0.3, metal=0.75, coat=0.5, emit=0.07)  # a little light of its own: pure gold read olive on the shaded sides
    if state == "closed":
        put(G.box((1.8, 1.8, 1.3), red, (0, 0, 0.65), round_=0.09))
    else:
        for size, loc in (((1.8, 0.1, 1.3), (0, -0.85, 0.65)), ((1.8, 0.1, 1.3), (0, 0.85, 0.65)), ((0.1, 1.8, 1.3), (-0.85, 0, 0.65)), ((0.1, 1.8, 1.3), (0.85, 0, 0.65))):
            put(G.box(size, red, loc, round_=0.035))
        lining = G.mat("#4a0a1c", 0.85, spec=0.1)
        put(G.box((1.62, 1.62, 0.06), lining, (0, 0, 0.14), round_=0))
        put(G.box((1.6, 0.02, 1.1), lining, (0, 0.79, 0.74), round_=0))
        for sx in (-0.79, 0.79):
            put(G.box((0.02, 1.6, 1.1), lining, (sx, 0, 0.74), round_=0))
    for size, loc in (((0.3, 0.025, 1.3), (0, -0.905, 0.65)), ((0.025, 0.3, 1.3), (0.905, 0, 0.65)), ((0.025, 0.3, 1.3), (-0.905, 0, 0.65))):
        put(G.box(size, band, loc, round_=0.008))

    lid = G.link(bpy.data.objects.new("lid", None))
    lid.parent = turn
    put(G.box((1.98, 1.98, 0.34), deep, (0, 0, 0), round_=0.08), lid)
    for size in ((0.32, 2.0, 0.03), (2.0, 0.32, 0.03)):
        put(G.box(size, band, (0, 0, 0.175), round_=0.01), lid)
    for sx, sy in ((0.995, 0), (-0.995, 0), (0, 0.995), (0, -0.995)):
        put(G.box((0.02 if sx else 0.32, 0.02 if sy else 0.32, 0.34), band, (sx, sy, 0), round_=0.005), lid)
    bow = G.link(bpy.data.objects.new("bow", None))
    bow.parent = lid
    bow.location = (0, 0, 0.19)
    bow.rotation_euler = (0, 0, math.radians(-28))
    for side in (-1, 1):
        ribbon_strip([(0, 0.04), (side * 0.3, 0.42), (side * 0.66, 0.46), (side * 0.72, 0.2), (side * 0.42, 0.06), (0, 0.06)], 0.36, band, bow)
        ribbon_strip([(0, 0.06), (side * 0.4, 0.09), (side * 0.66, 0.03), (side * 0.86, 0.05)], 0.22, band, bow)
    put(G.sphere(0.17, band, (0, 0, 0.12), scale=(1, 1, 0.85)), bow)

    if state == "closed":
        lid.location = (0, 0, 1.38)
    elif state == "win":
        lid.location, lid.rotation_euler = (0.35, 1.0, 1.55), (math.radians(68), math.radians(14), math.radians(-6))
        lid.scale = (0.72, 0.72, 0.72)
        rnd = random.Random(11)
        g = G.gold(0.17)
        for _ in range(150):
            x, y = rnd.uniform(-0.68, 0.68), rnd.uniform(-0.68, 0.68)
            top = 1.55 - 0.6 * max(abs(x), abs(y))
            put(G.cyl(0.2, 0.05, g, (x, y, rnd.uniform(max(0.3, top - 0.45), top)), (rnd.uniform(-40, 40), rnd.uniform(-40, 40), rnd.uniform(0, 180)), verts=32, round_=0.012))
        for x, y, z, rx, ry in ((-0.3, -0.45, 1.34, 62, -12), (0.35, -0.3, 1.47, 54, 18), (0.02, 0.1, 1.66, 40, 0)):
            put(G.coin(0.3, (x, y, z), (rx, ry, 0), "*"))
        G.stone(0.17, "#18a8ff", (-0.62, -0.75, 1.25), (20, 30, 0))
        for x, z, r in ((-1.25, 2.05, 0.2), (-0.7, 2.45, 0.12), (1.45, 0.95, 0.13)):
            G.prism(G.star_points(r, r * 0.22, 4), 0.02, G.mat("#ffe9a0", 0.3, emit=3.0), (x, -0.8, z), (90, 0, 0), round_=0)
    else:
        lid.location, lid.rotation_euler = (1.0, 0.75, 0.95), (math.radians(16), math.radians(72), 0)
        lid.scale = (0.78, 0.78, 0.78)


def p_gift_closed():
    giftbox("gift-closed", "closed")


def p_gift_win():
    giftbox("gift-win", "win")


def p_gift_empty():
    giftbox("gift-empty", "empty")


# ---------------- Switch Grid's lights: a domed square glass in a brass bezel, lit from inside or dark
def lamp(name, lit):
    def glass():
        if not lit:
            return G.mat("#3b2c5c", 0.1, coat=1.0, spec=0.8)
        m = G.mat("#ffcf4a", 0.14, coat=1.0, emit=0.8)
        nt = m.node_tree
        tc, dist = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeVectorMath")
        dist.operation = "DISTANCE"
        dist.inputs[1].default_value = (-0.1, -0.55, 1.12)
        mr, ramp = nt.nodes.new("ShaderNodeMapRange"), nt.nodes.new("ShaderNodeValToRGB")
        mr.inputs["From Max"].default_value = 1.0
        ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.05, G.lin("#fffbe0")
        ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.95, G.lin("#e8960a")
        nt.links.new(tc.outputs["Object"], dist.inputs[0])
        nt.links.new(dist.outputs["Value"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
        for socket in ("Emission Color", "Base Color"):
            nt.links.new(ramp.outputs["Color"], nt.nodes["Principled BSDF"].inputs[socket])
        return m

    gloss(name, 0.8, 0.8, 7, 7, 5, 0.1, 0.4, m=glass, view=2.0)
    hw, p = 0.86, 7
    outline = []
    for i in range(96):
        c, s = math.cos(2 * math.pi * i / 96), math.sin(2 * math.pi * i / 96)
        outline.append((hw * math.copysign(abs(c) ** (2 / p), c), -0.08, 1.0 + hw * math.copysign(abs(s) ** (2 / p), s)))
    G.tube(outline, 0.11, G.brass() if lit else G.mat("#8a7450", 0.3, metal=1.0), cyclic=True, smooth=False)


def p_lamp_lit():
    lamp("lamp-lit", True)


def p_lamp_off():
    lamp("lamp-off", False)


# ---------------- Vault Key: a steel vault door (shut, shut and waiting to be picked, open on its gold), the key and the padlock of the four cards
def vault(name, state):
    front(name, 2.2, 1.3, True)
    bpy.context.scene.view_settings.exposure = -0.3 if state == "off" else 0.05
    wall = G.textured(G.mat("#3c3a56", 0.45, metal=0.7), 26, 0.05)
    steel = G.textured(G.mat("#b9c0cc", 0.3, metal=1.0), 60, 0.03, stretch=(1, 1, 8))
    dark, gold = G.steel(0.35), G.gold(0.18)
    for size, loc in (((0.22, 0.5, 1.92), (-0.99, 0, 1.3)), ((0.22, 0.5, 1.92), (0.99, 0, 1.3)), ((2.2, 0.5, 0.34), (0, 0, 2.43)), ((2.2, 0.5, 0.34), (0, 0, 0.17))):
        G.box(size, wall, loc, round_=0.05)
    G.box((1.8, 0.1, 2.0), G.mat("#140f1c", 0.9, spec=0.1), (0, 0.6, 1.3), round_=0)
    cz = 1.3
    G.ring(0.89, 0.075, dark, (0, -0.2, cz), (90, 0, 0))
    door = G.link(bpy.data.objects.new("door", None))
    door.location = (-0.84, -0.2, cz)

    def on_door(o):  # parts are placed around the door's middle, which sits 0.84 to the right of its hinge
        o.location.x += 0.84
        o.location.y += 0.2
        o.location.z -= cz
        o.parent = door
        return o

    on_door(G.cyl(0.84, 0.24, steel, (0, -0.2, cz), (90, 0, 0), verts=96, round_=0.05))
    for r, m in ((0.66, dark), (0.4, steel)):
        on_door(G.ring(r, 0.035, m, (0, -0.33, cz), (90, 0, 0)))
    for i in range(12):
        a = 2 * math.pi * i / 12
        on_door(G.sphere(0.055, G.steel(0.16), (0.755 * math.cos(a), -0.32, cz + 0.755 * math.sin(a))))
    wheel = gold if state != "off" else G.mat("#9a7c44", 0.35, metal=1.0)
    on_door(G.ring(0.34, 0.05, wheel, (0, -0.47, cz), (90, 0, 0)))
    for i in range(3):
        a = math.pi * i / 3 + math.pi / 6
        dx, dz = 0.44 * math.cos(a), 0.44 * math.sin(a)
        on_door(G.tube([(-dx, -0.47, cz - dz), (dx, -0.47, cz + dz)], 0.038, wheel, smooth=False))
        for s in (-1, 1):
            on_door(G.sphere(0.07, wheel, (s * dx, -0.47, cz + s * dz)))
    on_door(G.cyl(0.13, 0.26, wheel, (0, -0.4, cz), (90, 0, 0), round_=0.04))
    for z in (cz - 0.45, cz + 0.45):
        G.cyl(0.07, 0.3, dark, (-0.89, -0.27, z), round_=0.02)
    if state == "on":
        G.ring(0.9, 0.03, G.mat("#ffd65a", 0.3, emit=3.0), (0, -0.3, cz), (90, 0, 0))
    if state == "open":
        door.rotation_euler = (0, 0, math.radians(-100))
        # the strong room's gold on a shelf, high enough to clear the door's frame: a pyramid of bars, a column of silver coins and one
        # of gold beside it, and two coins standing against the bars
        B = bullion()
        lamp_data = bpy.data.lights.new("strongroom", "AREA")  # a lamp under the strong room's ceiling, so the gold is not a dark hole
        lamp_data.energy, lamp_data.size, lamp_data.color = 9.0, 0.9, (1.0, 0.9, 0.72)
        G.place(G.link(bpy.data.objects.new("strongroom", lamp_data)), (0, -0.08, 1.85), (18, 0, 0))
        G.box((1.66, 0.46, 0.05), dark, (0, 0.27, 0.66), round_=0.012)
        for row, n in enumerate((3, 2, 1)):
            for i in range(n):
                gold_bar(B, ((i - (n - 1) / 2) * 0.45, 0.3, 0.69 + row * 0.215), 0.44)
        rnd = random.Random(4)
        gold = B.token(G, "gold", "B", loc=(-0.15, -0.02, 0.87), rot=(78, 0, 8), radius=0.19)
        silver = B.token(G, "silver", "star", loc=(0.25, -0.04, 0.84), rot=(76, 0, -14), radius=0.155)
        for x, proto, n in ((-0.57, silver, 8), (0.59, gold, 11)):  # flat, edge on: the reeded rims read as a stack
            for i in range(n):
                B.copy_of(G, proto, (x + rnd.uniform(-0.01, 0.01), 0.08, 0.69 + (i + 0.5) * 0.17 * 0.195), (3, 0, rnd.uniform(0, 360)), 0.195)
        for x, proto in ((-0.43, gold), (0.46, silver), (0.04, gold)):
            B.copy_of(G, proto, (x, -0.08 + abs(x) * 0.1, 0.705), (16, 0, rnd.uniform(-40, 40)), 0.135)
        for x, z, r in ((-0.35, 1.75, 0.15), (0.5, 1.45, 0.11), (0.2, 2.02, 0.08)):
            G.prism(G.star_points(r, r * 0.22, 4), 0.02, G.mat("#ffe9a0", 0.3, emit=3.0), (x, -0.2, z), (90, 0, 0), round_=0)


def p_vault_off():
    vault("vault-off", "off")


def p_vault_on():
    vault("vault-on", "on")


def p_vault_open():
    vault("vault-open", "open")


def p_vk_key():
    front("vk-key", 2.0, 1.35, True)
    bpy.context.scene.view_settings.exposure = 0.0
    g = G.gold(0.2)
    holder = G.link(bpy.data.objects.new("key", None))
    holder.location, holder.rotation_euler = (0, 0, 1.35), (0, math.radians(32), 0)

    def add(o):
        o.parent = holder
        return o

    add(G.ring(0.36, 0.12, g, (0, 0, 0.58), (90, 0, 0)))
    add(G.ring(0.19, 0.045, g, (0, 0, 0.58), (90, 0, 0)))
    add(G.cyl(0.12, 1.3, g, (0, 0, -0.4), round_=0.04))
    add(G.cyl(0.18, 0.12, g, (0, 0, 0.14), round_=0.035))
    for z, w in ((-0.98, 0.4), (-0.74, 0.28)):
        add(G.box((w, 0.16, 0.15), g, (w / 2, 0, z), round_=0.035))


def p_vk_lock():
    front("vk-lock", 2.0, 1.35, True)
    bpy.context.scene.view_settings.exposure = 0.0
    steel, brass = G.steel(0.16), G.textured(G.mat("#c99a3c", 0.28, metal=1.0), 50, 0.02, stretch=(1, 1, 7))
    G.tube([(-0.38, 0, 1.25)] + [(0.38 * math.cos(math.pi - math.pi * i / 12), 0, 1.75 + 0.38 * math.sin(math.pi * i / 12)) for i in range(13)] + [(0.38, 0, 1.25)], 0.11, steel, smooth=False)
    G.box((1.3, 0.5, 1.02), brass, (0, 0, 0.82), round_=0.16)
    hole = G.mat("#1c1208", 0.5)
    G.cyl(0.13, 0.04, hole, (0, -0.26, 0.93), (90, 0, 0), round_=0)
    G.box((0.1, 0.04, 0.3), hole, (0, -0.26, 0.74), round_=0.02)
    for sx in (-1, 1):
        for sz in (-1, 1):
            G.sphere(0.05, G.steel(0.2), (sx * 0.5, -0.24, 0.82 + sz * 0.36))


# ---------------- lottery balls with a white face for the game's number (Pick Three of Ten)
def lotto(name, color):
    front(name, 2.08, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.0
    m = G.mat(color, 0.1, coat=1.0, spec=0.7)
    nt = m.node_tree
    tc, xyz, cut, mix = (nt.nodes.new(t) for t in ("ShaderNodeTexCoord", "ShaderNodeSeparateXYZ", "ShaderNodeMath", "ShaderNodeMixRGB"))
    cut.operation = "LESS_THAN"
    cut.inputs[1].default_value = -0.77  # the cap facing the camera
    mix.inputs["Color1"].default_value, mix.inputs["Color2"].default_value = G.lin(color), G.lin("#fbf8f0")
    nt.links.new(tc.outputs["Object"], xyz.inputs[0])
    nt.links.new(xyz.outputs["Y"], cut.inputs[0])
    nt.links.new(cut.outputs[0], mix.inputs["Fac"])
    nt.links.new(mix.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    G.sphere(1.0, m, (0, 0, 1.0))
    G.ring(0.64, 0.02, G.gold(0.2), (0, -0.775, 1.0), (90, 0, 0))


def p_lotto_white():
    lotto("lotto-white", "#d9d2e8")


def p_lotto_gold():
    lotto("lotto-gold", "#f0a814")


def p_lotto_red():
    lotto("lotto-red", "#c81430")


# ---------------- Ladder: a wooden rung in brass collars (walnut, or honey oak once climbed) and the brass rail they sit on
def rung(name, lit):
    front(name, 10.2, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.0
    colors = ("#b5701f", "#f2c46a") if lit else ("#2b1409", "#6b3a1a")
    wood = G.textured(G.mat(colors[1], 0.28, coat=0.7, emit=0.12 if lit else 0.0), 2.2, 0.05, colors, (0.22, 3.0, 3.6), detail=8)
    G.box((9.5, 0.55, 1.1), wood, (0, 0, 1.0), round_=0.27)
    brass = G.textured(G.mat("#e0b04c" if lit else "#b88c3c", 0.24, metal=1.0), 30, 0.02, stretch=(8, 1, 1))
    for sx in (-4.56, 4.56):
        G.box((0.62, 0.68, 1.26), brass, (sx, -0.02, 1.0), round_=0.16)
        G.sphere(0.15, G.steel(0.18), (sx, -0.4, 1.0), scale=(1, 0.5, 1))


def p_rung_wood():
    rung("rung-wood", False)


def p_rung_lit():
    rung("rung-lit", True)


def p_rail_brass():
    front("rail-brass", 0.5, 5.0, True)
    bpy.context.scene.view_settings.exposure = 0.0
    G.cyl(0.21, 10.4, G.mat("#c79a44", 0.22, metal=1.0), (0, 0, 5.0), round_=0.05)


# ---------------- Plinko's peg and ball, drawn on the game's canvas (js/games/plinko.js casts their shadows itself)
def bead(name, color, rough, emit):
    front(name, 2.06, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.0
    G.sphere(1.0, G.mat(color, rough, coat=1.0, spec=0.8, emit=emit), (0, 0, 1.0))


def p_plk_peg():
    bead("plk-peg", "#f7f9ff", 0.12, 0.32)


def p_plk_ball():
    bead("plk-ball", "#ff0a37", 0.08, 0.16)


# ---------------- Coin Pusher: the coin seen from above (tools/assets/pusher-coin-finish.py writes it), the chrome paddle and the brass shelf
def p_pusher_coin():
    # struck in relief: a raised lip and a dished field, a ring of beads, and a star cut in ten facets that alternate light and dark. The coin turns in play, so
    # everything is the same all the way round: the depth is in the shape and the two golds, not in a lamp from one side
    front("pusher-coin", 2.06, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.35
    _cards()
    gold, field = G.mat("#f2b52c", 0.2, metal=1.0, emit=0.16), G.mat("#d8961a", 0.34, metal=1.0, emit=0.13)
    bright, deep = G.mat("#ffe08a", 0.16, metal=1.0, emit=0.42), G.mat("#96600a", 0.26, metal=1.0, emit=0.08)

    def facing(o):  # made flat on the floor, stood up to face the camera
        o.rotation_euler = (math.radians(90), 0, 0)
        return o

    facing(G.cyl(1.0, 0.2, gold, (0, 0.1, 1.0), verts=128, round_=0.035))
    for i in range(96):  # the reeded edge
        a = 2 * math.pi * i / 96
        G.sphere(0.02, gold, (0.99 * math.cos(a), 0.02, 1.0 + 0.99 * math.sin(a)))
    G.lathe([(0.0, 0.0), (0.4, 0.004), (0.66, 0.016), (0.8, 0.05), (0.84, 0.1), (0.89, 0.105), (0.93, 0.07), (0.935, 0.0)], field, loc=(0, 0.01, 1.0), rot=(90, 0, 0))
    G.ring(0.865, 0.042, bright, (0, -0.1, 1.0), (90, 0, 0))
    for i in range(30):
        a = 2 * math.pi * i / 30
        G.sphere(0.036, bright, (0.72 * math.cos(a), -0.05, 1.0 + 0.72 * math.sin(a)))
    star = G.star_points(0.56, 0.235)
    n = len(star)
    verts = [(x, -0.04, 1.0 + z) for x, z in star] + [(0.0, -0.23, 1.0)]
    me = bpy.data.meshes.new("facets")
    me.from_pydata(verts, [], [(i, (i + 1) % n, n) for i in range(n)])
    me.materials.append(bright)
    me.materials.append(deep)
    for i, poly in enumerate(me.polygons):
        poly.material_index = i % 2
    o = bpy.data.objects.new("star", me)
    bpy.context.collection.objects.link(o)
    G.tube([(x, -0.045, 1.0 + z) for x, z in star], 0.016, deep, cyclic=True, smooth=False)


def p_pusher_plate():
    front("pusher-plate", 1.0, 2.0, True)
    bpy.context.scene.view_settings.exposure = 0.0
    chrome = G.textured(G.mat("#d9deea", 0.16, metal=1.0), 30, 0.015, stretch=(1, 1, 8))
    G.box((0.94, 0.5, 3.94), chrome, (0, 0, 2.0), round_=0.3)
    G.box((0.22, 0.1, 3.0), G.mat("#c81f4e", 0.14, coat=1.0, emit=0.08), (0, -0.27, 2.0), round_=0.08)
    for z in (0.3, 3.7):
        G.sphere(0.17, G.gold(0.2), (0, -0.28, z), scale=(1, 0.5, 1))


def p_pusher_shelf():
    front("pusher-shelf", 13.34, 0.5, True)
    bpy.context.scene.view_settings.exposure = 0.7
    brass = G.textured(G.mat("#d8a53c", 0.26, metal=1.0), 24, 0.02, stretch=(10, 1, 1))
    G.box((13.32, 0.6, 0.98), brass, (0, 0, 0.5), round_=0.2)
    for x in (-6.2, -3.1, 0.0, 3.1, 6.2):
        G.sphere(0.17, G.steel(0.2), (x, -0.32, 0.46), scale=(1, 0.45, 1))


# ---------------- Marble Race's ramp: a polished brass rail with steel end caps, drawn along each ramp (250 by 12 canvas px)
def p_mb_rail():
    front("mb-rail", 25.0, 1.0, True)
    bpy.context.scene.view_settings.exposure = 0.9
    brass = G.mat("#f0bc48", 0.2, metal=1.0, coat=0.4)
    G.cyl(0.56, 24.2, brass, (0, 0, 1.0), (0, 90, 0), verts=48, round_=0.05)
    for x in (-12.0, 12.0):
        G.cyl(0.6, 0.9, G.steel(0.18), (x, 0, 1.0), (0, 90, 0), verts=48, round_=0.25)
    for x in (-6.0, 0.0, 6.0):
        G.cyl(0.59, 0.35, G.gold(0.16), (x, 0, 1.0), (0, 90, 0), verts=48, round_=0.05)


# ---------------- Weighing Scale: a hanging brass pan (a shallow dish on two bead chains)
def p_scale_pan():
    front("scale-pan", 5.6, 1.515, True)
    bpy.context.scene.view_settings.exposure = 0.8
    brass = G.textured(G.mat("#d9a83e", 0.24, metal=1.0), 26, 0.02, stretch=(6, 1, 1))
    dish = [(2.6 * math.cos(a), 0.92 - 0.82 * abs(math.sin(a)) ** 0.8) for a in (math.pi + i * math.pi / 24 for i in range(25))]
    G.prism(dish, 0.6, brass, (0, 0.3, 0), (90, 0, 0), round_=0.08)
    G.box((5.36, 0.72, 0.16), G.gold(0.18), (0, -0.02, 0.95), round_=0.07)
    link = G.gold(0.2)
    for side in (-1, 1):
        for i in range(17):
            t = i / 16
            G.sphere(0.075 if i % 2 else 0.055, link, (side * 2.46 * (1 - t), -0.05, 1.04 + 1.9 * t))
    G.ring(0.11, 0.045, link, (0, -0.05, 2.92), (90, 0, 0))


# ---------------- Pancake Sort: one pancake seen a little from above, stretched by the game to each pancake's width
def p_pancake():
    front("pancake", 7.5, 0.52, True)
    bpy.context.scene.view_settings.exposure = 0.5
    dough = G.textured(G.mat("#f3cd7e", 0.55, spec=0.3), 9, 0.5, ("#e9b865", "#f8dc98"), (1, 1, 3), detail=6)
    crust = G.textured(G.mat("#c47a26", 0.34, coat=0.5), 2.6, 0.35, ("#a9621a", "#dd9838"), (0.6, 1, 1), detail=7)
    G.cyl(3.72, 0.72, dough, (0, 0, 0.44), verts=96, round_=0.34)
    G.cyl(3.5, 0.16, crust, (0, 0, 0.8), verts=96, round_=0.08)
    for o in list(bpy.context.scene.collection.all_objects):
        if o.type == "MESH" and abs(o.location.z - 0.44) < 0.4 and not o.is_shadow_catcher:
            o.rotation_euler.x = math.radians(7)


# ---------------- Tug of War: a three-strand hemp rope, and the red flag on it (its pole is the middle of the picture)
def p_tug_rope():
    front("tug-rope", 18.34, 0.5, True)
    bpy.context.scene.view_settings.exposure = 0.55
    hemp = G.textured(G.mat("#c49556", 0.85, spec=0.15), 9, 0.9, ("#a9793c", "#d9ae70"), (3, 1, 1), detail=8)
    for k in range(3):
        pts = []
        for i in range(381):
            x = -9.5 + i * 0.05
            a = 2 * math.pi * (x / 1.25 + k / 3)
            pts.append((x, 0.19 * math.cos(a), 0.5 + 0.19 * math.sin(a)))
        G.tube(pts, 0.25, hemp, smooth=False)


def p_tug_flag():
    front("tug-flag", 3.0, 1.7, True)
    bpy.context.scene.view_settings.exposure = 0.45
    G.cyl(0.085, 3.0, G.gold(0.18), (0, 0, 1.6), verts=24)
    G.sphere(0.17, G.gold(0.16), (0, 0, 3.15))
    G.prism([(0.05, 3.0), (1.4, 2.55), (0.05, 1.95)], 0.1, G.mat("#d51f38", 0.4, coat=0.4, emit=0.08), (0, 0.05, 0), (90, 0, 0), round_=0.03)


# ---------------- Compass Pick: a faceted pointer, tip up, its two halves lit and shaded like a real needle
def p_compass_needle():
    front("compass-needle", 1.2, 2.4, True)
    bpy.context.scene.view_settings.exposure = 0.25
    tip, left, right, ridge = (0, 0, 4.75), (-0.55, 0, 0.1), (0.55, 0, 0.1), (0, -0.4, 0.75)
    for tri, color in (((tip, left, ridge), "#ff4a5c"), ((tip, ridge, right), "#b0142a"), ((left, right, ridge), "#8a0f21")):
        me = bpy.data.meshes.new("facet")
        me.from_pydata(tri, [], [(0, 1, 2)])
        ob = bpy.data.objects.new("facet", me)
        me.materials.append(G.mat(color, 0.22, coat=0.6, metal=0.45, emit=0.06))
        bpy.context.scene.collection.objects.link(ob)


# ---------------- the coin games' two faces: a struck coin seen straight on, with a reeded edge, a raised rim, a ring of beads, a domed field and a letter
def coin_face(name, letter, metal, shade, field):
    front(name, 2.1, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.18

    def card(loc, wd, ht, strength, color):  # a light the metal mirrors and the camera never sees
        o = G.box((wd, 0.02, ht), G.mat(color, 1.0, emit=strength), loc, round_=0)
        o.rotation_euler = (-math.atan2(loc[2], -loc[1]), 0, math.atan2(loc[0], -loc[1]))
        o.visible_camera = o.visible_shadow = o.visible_diffuse = False

    card((-6.0, -7.0, 5.0), 5.0, 4.0, 2.6, "#ffffff")
    card((7.0, -8.0, -1.0), 2.5, 7.0, 1.1, "#ffe9c4")
    card((0.0, -9.0, -6.0), 9.0, 2.0, 0.6, "#c9d8ff")
    card((-2.6, -9.0, 2.4), 3.6, 3.0, 1.5, "#fff7e6")  # the broad soft light the field mirrors, upper left
    body = G.mat(metal, 0.24, metal=1.0)
    face = (90, 0, 0)
    G.cyl(0.985, 0.12, body, (0, 0, 0), face, verts=128, round_=0.012)
    for i in range(120):  # the reeded edge
        a = 2 * math.pi * i / 120
        G.cyl(0.017, 0.12, body, (0.99 * math.cos(a), 0, 0.99 * math.sin(a)), face, verts=10, round_=0)
    G.ring(0.925, 0.055, G.mat(metal, 0.14, metal=1.0), (0, -0.065, 0), face)
    for i in range(64):  # beads
        a = 2 * math.pi * (i + 0.5) / 64
        G.sphere(0.028, G.mat(metal, 0.16, metal=1.0), (0.83 * math.cos(a), -0.065, 0.83 * math.sin(a)))
    G.sphere(0.79, G.textured(G.mat(field, 0.3, metal=1.0), 55, 0.06), (0, -0.035, 0), scale=(1, 0.13, 1))
    G.ring(0.72, 0.014, G.mat(metal, 0.18, metal=1.0), (0, -0.085, 0), face)
    dark = G.mat(shade, 0.3, metal=1.0)
    for side in (-1, 1):  # a small star each side of the letter
        G.prism([(0.075 * math.sin(math.pi * k / 5) * (1 if k % 2 == 0 else 0.45), 0.075 * math.cos(math.pi * k / 5) * (1 if k % 2 == 0 else 0.45)) for k in range(10)],
                0.04, dark, (0.55 * side, -0.11, 0), face, round_=0.006)
    # the letter: a bright struck edge around a darker top, so it reads at 40 px and still catches the light
    G.text(letter, 1.08, G.mat(metal, 0.16, metal=1.0), (0, -0.115, -0.005), face, depth=0.035)
    G.text(letter, 1.0, dark, (0, -0.16, -0.005), face, depth=0.012)


def p_coin_face_gold():
    coin_face("coin-face-gold", "H", "#ffc54a", "#6e4304", "#f2b63a")


def p_coin_face_silver():
    coin_face("coin-face-silver", "T", "#d6e4ea", "#17414f", "#b4d2dc")


# ---------------- Parking Lot: the six cars from above, nose up, one in each of the game's car colors (js/games/parkinglot.js)
def car(name, color):
    front(name, 2.05, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.38

    def card(loc, wd, ht, strength, tint):  # a light the paint and glass mirror and the camera never sees
        o = G.box((wd, 0.02, ht), G.mat(tint, 1.0, emit=strength), loc, round_=0)
        o.rotation_euler = (-math.atan2(loc[2], -loc[1]), 0, math.atan2(loc[0], -loc[1]))
        o.visible_camera = o.visible_shadow = o.visible_diffuse = False

    card((-5.0, -7.0, 3.0), 3.0, 7.0, 1.8, "#ffffff")
    card((6.0, -7.0, -2.0), 1.2, 6.0, 0.9, "#ffeacb")
    paint = G.mat(color, 0.16, coat=1.0, metal=0.35)
    glass = G.mat("#4a678f", 0.03, coat=1.0, metal=0.75)
    trim = G.mat("#15161a", 0.45)
    face = (90, 0, 0)

    def plate(points, depth, m, y, round_):
        G.prism(points, depth, m, (0, y, 0), face, round_=round_)

    for x in (-0.74, 0.74):
        for z in (-0.95, 0.98):
            G.box((0.2, 0.34, 0.6), trim, (x, 0.12, z), round_=0.09)
        G.box((0.22, 0.12, 0.16), paint, (x * 1.14, -0.3, 0.55), rot=(0, 14 if x < 0 else -14, 0), round_=0.05)  # mirrors
    body = [(0.5, 1.55), (0.7, 1.4), (0.79, 0.98), (0.73, 0.35), (0.75, -0.5), (0.8, -1.02), (0.72, -1.42), (0.54, -1.55)]
    plate(body + [(-x, z) for x, z in reversed(body)], 0.42, paint, 0.14, 0.17)
    hood = [(0.36, 1.42), (0.56, 0.82), (-0.56, 0.82), (-0.36, 1.42)]
    plate(hood, 0.07, paint, -0.27, 0.035)
    plate([(-0.66, 0.78), (0.66, 0.78), (0.6, -1.12), (-0.6, -1.12)], 0.1, trim, -0.27, 0.05)  # the glasshouse's frame
    plate([(-0.6, 0.72), (0.6, 0.72), (0.49, 0.25), (-0.49, 0.25)], 0.06, glass, -0.37, 0.025)  # windshield
    plate([(-0.5, -0.74), (0.5, -0.74), (0.55, -1.05), (-0.55, -1.05)], 0.06, glass, -0.37, 0.025)  # rear window
    for side in (-1, 1):
        plate([(side * 0.55, 0.2), (side * 0.615, 0.5), (side * 0.575, -0.95), (side * 0.53, -0.7)], 0.05, glass, -0.37, 0.012)
    plate([(-0.5, 0.22), (0.5, 0.22), (0.5, -0.71), (-0.5, -0.71)], 0.13, paint, -0.37, 0.07)  # roof
    for x in (-0.33, 0.33):  # creases along the roof
        G.box((0.035, 0.04, 0.72), paint, (x, -0.505, -0.245), round_=0.015)
    for x in (-0.5, 0.5):
        G.box((0.3, 0.08, 0.11), G.mat("#fff6da", 0.15, emit=1.3), (x, -0.3, 1.36), rot=(0, -24 if x > 0 else 24, 0), round_=0.04)
        G.box((0.32, 0.08, 0.09), G.mat("#e0182e", 0.2, emit=0.8), (x, -0.3, -1.45), round_=0.03)
    G.box((0.5, 0.06, 0.05), trim, (0, -0.3, 1.47), round_=0.02)  # grille


def p_car_1():
    car("car-1", "#ffc93f")


def p_car_2():
    car("car-2", "#2fbf78")


def p_car_3():
    car("car-3", "#3f8ff0")


def p_car_4():
    car("car-4", "#ee4453")


def p_car_5():
    car("car-5", "#b654c4")


def p_car_6():
    car("car-6", "#f4823c")


# ---------------- Seating Chart: a velvet chair with a gilt frame, seen from the front, one color per couple
def chair(name, velvet, lit=True):
    front(name, 2.0, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.1

    def card(loc, wd, ht, strength, tint):  # a light the gilt mirrors and the camera never sees
        o = G.box((wd, 0.02, ht), G.mat(tint, 1.0, emit=strength), loc, round_=0)
        o.rotation_euler = (-math.atan2(loc[2], -loc[1]), 0, math.atan2(loc[0], -loc[1]))
        o.visible_camera = o.visible_shadow = o.visible_diffuse = False

    card((-5.0, -7.0, 3.0), 3.0, 7.0, 1.6, "#ffffff")
    card((6.0, -7.0, -2.0), 1.2, 6.0, 0.9, "#ffeacb")
    gilt = G.gold(0.24) if lit else G.mat("#6a6470", 0.4, metal=0.8)
    pile = G.textured(G.mat(velvet, 0.82, spec=0.2), 46, 0.35, detail=6)
    face = (90, 0, 0)

    def arch(w, bottom, shoulder, top):  # the outline of a chair back: straight sides under a rounded head
        head = [(w * math.cos(math.radians(a)), shoulder + (top - shoulder) * math.sin(math.radians(a))) for a in range(0, 181, 15)]
        return [(-w, bottom), (w, bottom)] + head

    G.prism(arch(0.86, -0.42, 0.88, 1.42), 0.22, gilt, (0, 0.3, 0), face, round_=0.09)
    G.prism(arch(0.7, -0.34, 0.86, 1.26), 0.3, pile, (0, 0.12, 0), face, round_=0.14)
    G.sphere(0.09, gilt, (0, 0.2, 1.42))  # the crest
    for x, z in ((-0.62, -1.02), (0.62, -1.02)):  # the back legs, thinner and in the seat's shade
        G.box((0.13, 0.13, 0.8), gilt, (x, 0.45, z), round_=0.05)
    G.box((1.86, 0.8, 0.34), pile, (0, -0.12, -0.52), round_=0.15)  # the cushion
    G.box((1.9, 0.84, 0.13), gilt, (0, -0.12, -0.74), round_=0.05)  # the seat rail under it
    for x in (-0.78, 0.78):  # the front legs: a tapered stem on a ball foot
        G.box((0.18, 0.18, 0.62), gilt, (x, -0.42, -1.09), round_=0.07)
        G.sphere(0.12, gilt, (x, -0.42, -1.39))


def p_chair_1():
    chair("chair-1", "#f27d95")


def p_chair_2():
    chair("chair-2", "#f6b04a")


def p_chair_3():
    chair("chair-3", "#d8cc3a")


def p_chair_4():
    chair("chair-4", "#3fbf96")


def p_chair_5():
    chair("chair-5", "#5f8ff0")


def p_chair_empty():
    chair("chair-empty", "#ece2f8")  # lilac-ivory velvet, lit gilt: an empty seat reads as waiting, not dimmed


# ---------------- Rope Knots: a coil of dyed rope for each numbered end, and an overhand knot in hemp (rope-knot: no page shows it now; the deck's knots are
# knot.webp, made by rope-knot.py)
def twisted(path, strand, offset, pitch, m):
    """Three strands laid around `path` (a list of points, about 0.04 units apart)."""
    from mathutils import Vector
    pts = [Vector(q) for q in path]
    lanes, s = ([], [], []), 0.0
    for i, q in enumerate(pts):
        if i:
            s += (q - pts[i - 1]).length
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        n = t.cross(Vector((0, 1, 0)))
        n = (n if n.length > 1e-3 else t.cross(Vector((1, 0, 0)))).normalized()
        b = t.cross(n)
        for k in range(3):
            a = 2 * math.pi * (s / pitch + k / 3)
            lanes[k].append(tuple(q + offset * (math.cos(a) * n + math.sin(a) * b)))
    for lane in lanes:
        G.tube(lane, strand, m, smooth=False)


def coil(name, color):
    front(name, 3.0, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.4
    dyed = G.textured(G.mat(color, 0.8, spec=0.2), 12, 0.7, detail=7)
    path = []
    for i in range(801):  # two turns and a bit, winding outwards, each lying a hair over the last
        u = i / 800
        a, r = math.pi / 2 - u * 2.25 * 2 * math.pi, 0.66 + 0.6 * u
        path.append((r * math.cos(a), -0.12 * u, r * math.sin(a)))
    twisted(path, 0.085, 0.07, 0.5, dyed)
    G.cyl(0.6, 0.14, G.mat("#fff3da", 0.4, coat=0.5), (0, 0.05, 0), (90, 0, 0), verts=64, round_=0.04)  # the tag the number sits on
    G.ring(0.6, 0.045, G.gold(0.2), (0, -0.04, 0), (90, 0, 0))


def p_coil_1():
    coil("coil-1", "#e8b43c")


def p_coil_2():
    coil("coil-2", "#35b877")


def p_coil_3():
    coil("coil-3", "#4d8fe8")


def p_coil_4():
    coil("coil-4", "#e8525f")


def p_coil_5():
    coil("coil-5", "#b564b8")


def p_coil_6():
    coil("coil-6", "#ee8c4a")


def p_coil_7():
    coil("coil-7", "#4cbcb0")


def p_rope_knot():
    front("rope-knot", 14.4, -0.33, True)
    bpy.context.scene.view_settings.exposure = 0.5
    hemp = G.textured(G.mat("#c49556", 0.85, spec=0.15), 9, 0.9, ("#a9793c", "#d9ae70"), (1, 1, 1), detail=8)

    def knot(t):  # a trefoil, cut at its foot, so it is an overhand knot with two tails
        return (math.sin(t) + 2 * math.sin(2 * t), -0.85 * math.sin(3 * t), math.cos(t) - 2 * math.cos(2 * t))

    t0, t1 = math.pi + 0.12, 3 * math.pi - 0.12
    loop = [knot(t0 + (t1 - t0) * i / 500) for i in range(501)]
    head, tail = loop[0], loop[-1]
    ease = lambda u: u * u * (3 - 2 * u)  # noqa: E731
    left = [(-7.2 + (head[0] + 7.2) * i / 180, head[1] * ease(i / 180), -2.6 + (head[2] + 2.6) * ease(i / 180)) for i in range(180)]
    right = [(tail[0] + (7.2 - tail[0]) * i / 180, tail[1] * (1 - ease(i / 180)), tail[2] + (-2.6 - tail[2]) * ease(i / 180)) for i in range(1, 181)]
    twisted(left + loop + right, 0.34, 0.27, 1.6, hemp)


# ---------------- Round Robin: an enamel medallion with a gilt rim for each player, and a gold one for the leader
def medal(name, enamel, lead=False):
    front(name, 2.02, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.32

    def card(loc, wd, ht, strength, tint):  # a light the gilt and enamel mirror and the camera never sees
        o = G.box((wd, 0.02, ht), G.mat(tint, 1.0, emit=strength), loc, round_=0)
        o.rotation_euler = (-math.atan2(loc[2], -loc[1]), 0, math.atan2(loc[0], -loc[1]))
        o.visible_camera = o.visible_shadow = o.visible_diffuse = False

    card((-4.0, -6.0, 4.0), 4.0, 2.5, 1.7, "#ffffff")
    card((5.0, -6.0, -3.5), 3.0, 1.2, 1.0, "#ffeacb")
    card((-2.3, -8.0, 2.7), 1.7, 1.1, 2.2, "#ffffff")  # near the camera: the glint on the dome
    gilt = G.gold(0.2)
    face = G.mat("#ffd96a", 0.22, metal=0.55, coat=1.0, emit=0.16) if lead else G.mat(enamel, 0.1, coat=1.0, emit=0.12)
    G.ring(0.9, 0.1, gilt, (0, 0, 0), (90, 0, 0))
    G.sphere(0.84, face, (0, 0.08, 0), scale=(1, 0.27, 1))  # the gently domed face
    for i in range(32):  # a ring of beads inside the rim
        t = 2 * math.pi * i / 32
        G.sphere(0.045, gilt, (0.75 * math.cos(t), -0.07, 0.75 * math.sin(t)))
    if lead:
        G.ring(0.63, 0.028, G.mat("#fff6da", 0.2, emit=0.9), (0, -0.1, 0), (90, 0, 0))


def p_medal_a():
    medal("medal-a", "#ffcd55")


def p_medal_b():
    medal("medal-b", "#4fd892")


def p_medal_c():
    medal("medal-c", "#62a6ff")


def p_medal_d():
    medal("medal-d", "#ff6c7c")


def p_medal_e():
    medal("medal-e", "#b183ff")


def p_medal_lead():
    medal("medal-lead", "#f2c75c", True)


def p_medal_f():  # the extra colors for Map Colors and Link Up: orange, teal, lime, ivory and a dark one for "no color yet"
    medal("medal-f", "#ff9a5e")


def p_medal_g():
    medal("medal-g", "#45c7b8")


def p_medal_h():
    medal("medal-h", "#a5e06a")


def p_medal_w():
    medal("medal-w", "#f4eee0")


def p_medal_n():
    medal("medal-n", "#443466")


# ---------------- Bead String: a pearly bead with a soft swirl, pink or aqua, seen face-on
def pearl(name, light, deep):
    front(name, 2.04, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.3

    def card(loc, wd, ht, strength, tint):  # a light the glaze mirrors and the camera never sees
        o = G.box((wd, 0.02, ht), G.mat(tint, 1.0, emit=strength), loc, round_=0)
        o.rotation_euler = (-math.atan2(loc[2], -loc[1]), 0, math.atan2(loc[0], -loc[1]))
        o.visible_camera = o.visible_shadow = o.visible_diffuse = False

    card((-3.6, -5.0, 3.6), 2.4, 1.6, 2.6, "#ffffff")
    card((4.6, -3.0, -3.2), 3.2, 1.0, 1.4, "#fff0d8")
    glaze = G.textured(G.mat(light, 0.12, coat=1.0, metal=0.18, emit=0.07), 1.6, 0.05, (deep, light), (1, 2.6, 1), detail=3)
    G.sphere(1.0, glaze, (0, 0, 0))


def p_pearl_a():
    pearl("pearl-a", "#ffc4cf", "#f58ba2")


def p_pearl_b():
    pearl("pearl-b", "#a9ecf6", "#4fbfd6")


# ---------------- Code Breaker: a glazed ceramic block for each color (and one for a hidden peg), and a domed peg for each mark
def _cards():  # lights the glaze mirrors and the camera never sees
    for loc, wd, ht, strength, tint in (((-3.6, -5.0, 3.6), 3.0, 1.6, 2.2, "#ffffff"), ((4.6, -3.0, -3.2), 3.2, 1.0, 1.3, "#fff0d8"), ((-2.0, -8.0, 2.4), 1.4, 0.9, 1.4, "#ffffff")):
        o = G.box((wd, 0.02, ht), G.mat(tint, 1.0, emit=strength), loc, round_=0)
        o.rotation_euler = (-math.atan2(loc[2], -loc[1]), 0, math.atan2(loc[0], -loc[1]))
        o.visible_camera = o.visible_shadow = o.visible_diffuse = False


def block(name, color, emit=0.12):
    front(name, 2.02, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.12
    _cards()
    glaze = G.textured(G.mat(color, 0.14, coat=1.0, emit=emit), 9, 0.06, detail=4)
    G.box((2.0, 0.7, 2.0), glaze, (0, 0.2, 0), round_=0.34, seg=8)
    G.box((1.56, 0.2, 1.56), glaze, (0, -0.16, 0), round_=0.24, seg=8)  # the raised face the number sits on


def p_tile_1():
    block("tile-1", "#ff7d8a")


def p_tile_2():
    block("tile-2", "#74b0ff")


def p_tile_3():
    block("tile-3", "#69da98")


def p_tile_4():
    block("tile-4", "#ffcf58")


def p_tile_hid():
    block("tile-hid", "#4a3d70", 0.03)


def mark(name, color, rim, emit):
    front(name, 2.04, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.15
    _cards()
    G.ring(0.84, 0.16, rim(), (0, 0, 0), (90, 0, 0))  # made here: front() starts a fresh scene
    G.sphere(0.8, G.mat(color, 0.08, coat=1.0, emit=emit), (0, 0.1, 0), scale=(1, 0.55, 1))


def p_mark_black():
    mark("mark-black", "#14111c", lambda: G.steel(0.2), 0.0)


def p_mark_white():
    mark("mark-white", "#f2eee4", lambda: G.gold(0.2), 0.18)


# ---------------- Nim Heaps: matchsticks, one head color per heap; the winning move's matches burn, a lost hand's are spent
def flame(z, radius, height, color, strength, y=-0.5):
    """A teardrop of light, fading to nothing at its edge (emission mixed with transparency by the angle of the surface)."""
    m = bpy.data.materials.new("flame")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    out = nt.nodes["Material Output"]
    see, glow, mix, edge = (nt.nodes.new(k) for k in ("ShaderNodeBsdfTransparent", "ShaderNodeEmission", "ShaderNodeMixShader", "ShaderNodeLayerWeight"))
    curve = nt.nodes.new("ShaderNodeMath")
    curve.operation, curve.inputs[1].default_value = "POWER", 0.55
    edge.inputs["Blend"].default_value = 0.5
    glow.inputs["Color"].default_value = G.lin(color)
    glow.inputs["Strength"].default_value = strength
    nt.links.new(edge.outputs["Facing"], curve.inputs[0])
    nt.links.new(curve.outputs[0], mix.inputs["Fac"])
    nt.links.new(glow.outputs[0], mix.inputs[1])
    nt.links.new(see.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    o = G.sphere(radius, m, (0, y, z))
    for v in o.data.vertices:
        if v.co.z > 0:
            u = min(1.0, v.co.z / radius)
            v.co.x *= 1 - 0.9 * u ** 1.5
            v.co.y *= 1 - 0.9 * u ** 1.5
            v.co.z *= height
    return o


def match(name, head, state="new"):
    front(name, 2.1, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.3
    _cards()
    wood = G.textured(G.mat("#e3bd84", 0.6, spec=0.3), 3.0, 0.35, ("#cfa263", "#efd0a0"), (6, 6, 0.6), detail=6)
    top = -0.12 if state == "lit" else 1.12  # a lit match sits lower, to leave the flame its room
    G.box((0.46, 0.46, top + 1.82), wood, (0, 0, (top - 1.82) / 2), round_=0.07)
    if state == "spent":
        char = G.textured(G.mat("#2c2322", 0.85, spec=0.25), 12, 1.0, ("#171213", "#453633"), detail=7)
        G.box((0.47, 0.47, 0.75), char, (0, 0, top - 0.32), round_=0.1)
        G.sphere(0.34, char, (0.07, 0, top + 0.14), scale=(1, 1, 1.22))  # the head, shrunk and bent
        G.sphere(0.055, G.mat("#ff6a3d", 0.6, emit=2.0), (0.1, -0.3, top - 0.04))  # a last ember
        return
    G.sphere(0.45, G.mat(head, 0.3, coat=0.7, emit=0.45 if state == "lit" else 0.12), (0, 0, top + 0.12), scale=(1, 1, 1.38))
    if state == "lit":
        flame(top + 0.75, 0.64, 1.75, "#ff7a14", 1.5, -0.55)
        flame(top + 0.66, 0.4, 1.7, "#ffd23c", 2.2, -0.75)
        flame(top + 0.55, 0.2, 1.6, "#fff6d0", 2.6, -0.95)
        flame(top + 0.35, 0.3, 0.8, "#5aa0ff", 0.8, -0.65)  # the blue at the flame's foot


def p_match_0():
    match("match-0", "#f5b42c")


def p_match_1():
    match("match-1", "#2fbf6f")


def p_match_2():
    match("match-2", "#3f8ff0")


def p_match_lit():
    match("match-lit", "#fff2cf", "lit")


def p_match_spent():
    match("match-spent", "#2a2020", "spent")


# ---------------- Tower Moves: four lacquered disks turned on a lathe, one per size, seen from the side
def lathe(profile, m, loc=(0, 0, 0), steps=160):
    """A solid of revolution around the vertical axis from `profile`, a list of (radius, height) from bottom to top."""
    verts, faces = [], []
    for i in range(steps):
        a = 2 * math.pi * i / steps
        verts.extend((r * math.cos(a), r * math.sin(a), z) for r, z in profile)
    n = len(profile)
    for i in range(steps):
        j = (i + 1) % steps
        faces.extend((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1))
    faces.append(tuple(i * n for i in range(steps))[::-1])
    faces.append(tuple(i * n + n - 1 for i in range(steps)))
    me = bpy.data.meshes.new("lathe")
    me.from_pydata(verts, [], faces)
    for poly in me.polygons:
        poly.use_smooth = True
    o = bpy.data.objects.new("lathe", me)
    me.materials.append(m)
    bpy.context.collection.objects.link(o)
    o.location = loc
    return o


def disk(name, color, width):
    front(name, width, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.3
    _cards()
    lacquer = G.textured(G.mat(color, 0.16, coat=1.0, emit=0.08), 1.4, 0.04, detail=4)
    R, h = width / 2 - 0.02, 1.16  # half height, in the same units
    prof = []

    def arc(cr, cz, rad, a0, a1, n=10):  # a rounded corner of the profile
        for i in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * i / n)
            prof.append((cr + rad * math.cos(a), cz + rad * math.sin(a)))

    arc(R - 0.5, -h + 0.5, 0.5, -90, 0)
    prof.extend([(R, -0.2), (R - 0.13, -0.07), (R - 0.13, 0.07), (R, 0.2)])  # a turned groove round the middle
    arc(R - 0.5, h - 0.5, 0.5, 0, 90)
    lathe(prof, lacquer)


def p_disk_0():
    disk("disk-0", "#ffcf58", 4.0)


def p_disk_1():
    disk("disk-1", "#5fd695", 6.0)


def p_disk_2():
    disk("disk-2", "#6aaaff", 8.0)


def p_disk_3():
    disk("disk-3", "#ff7482", 10.0)


# ---------------- Elevator Stops: a lift door in a brass frame, shut, shut with a rider's lamp, and open on a lit car
def lift(name, state):
    front(name, 2.0, 0.0, True)  # 2 units wide, 3.4 tall
    bpy.context.scene.view_settings.exposure = 0.2
    _cards()
    opened = state == "open"
    brass = G.gold(0.26)
    G.box((2.0, 0.3, 3.4), brass, (0, 0.3, 0), round_=0.12)
    plate = G.mat("#fff0c4", 0.35, emit=0.62) if opened else G.mat("#183a2d" if state == "hit" else "#1c1826", 0.55)
    G.box((1.78, 0.14, 0.8), plate, (0, 0.14, 1.23), round_=0.06)  # the header: the floor number sits on it
    G.box((1.78, 0.14, 0.98), plate, (0, 0.14, -1.14), round_=0.06)  # the sill: the riders' dots sit on it
    G.box((1.78, 0.06, 1.42), G.mat("#c98f3e", 0.5, emit=0.18) if opened else G.mat("#0d0b12", 0.6), (0, 0.18, 0.09), round_=0.02)  # the car or the shaft
    steel = G.textured(G.mat("#b9a888", 0.3, metal=0.9), 5.0, 0.12, stretch=(14, 14, 0.5), detail=5)
    if opened:
        light = bpy.data.lights.new("car", "AREA")  # warm light from the car's ceiling, falling down the back wall
        light.size, light.energy, light.color = 0.9, 5, (1.0, 0.86, 0.6)
        lamp = bpy.data.objects.new("car", light)
        bpy.context.collection.objects.link(lamp)
        lamp.location = (0, -0.45, 0.78)
        lamp.rotation_euler = (math.radians(35), 0, 0)
        for x in (-0.52, -0.17, 0.17, 0.52):
            G.box((0.028, 0.04, 1.42), brass, (x, 0.13, 0.09), round_=0.008)  # the panelling's brass strips
        G.box((1.5, 0.3, 0.2), G.mat("#4a2f1c", 0.35, coat=0.6), (0, 0.02, -0.55), round_=0.03)  # the car's floor
        G.cyl(0.045, 1.5, brass, (0, 0.05, -0.12), (0, 90, 0), verts=24)  # the handrail
        G.sphere(0.1, G.mat("#fffbe8", 0.4, emit=2.6), (0, 0.04, 0.7), scale=(2.8, 0.5, 0.5))  # the car's lamp
        for x in (-0.82, 0.82):
            G.box((0.14, 0.16, 1.44), steel, (x, -0.02, 0.09), round_=0.03)
    else:
        for x in (-0.445, 0.445):
            G.box((0.87, 0.16, 1.44), steel, (x, -0.02, 0.09), round_=0.035)
            G.box((0.5, 0.05, 1.05), steel, (x, -0.1, 0.09), round_=0.02)  # a raised panel on each leaf
    if state == "hit":
        G.sphere(0.11, G.mat("#62f0a8", 0.3, emit=2.2), (0, -0.05, 0.82))  # the call lamp over the door


def p_floor_shut():
    lift("floor-shut", "shut")


def p_floor_hit():
    lift("floor-hit", "hit")


def p_floor_open():
    lift("floor-open", "open")


# ---------------- Hat Check: a felt top hat per color, tipped a little toward us, with a silk band
def tophat(name, color):
    front(name, 2.16, 0.62, True)
    bpy.context.scene.view_settings.exposure = 0.3
    _cards()
    felt = G.textured(G.mat(color, 0.72, spec=0.25, coat=0.15), 42, 0.25, detail=6)
    band = G.mat("#1d1726", 0.28, coat=0.9)
    parts = [
        lathe([(0.02, 0.0), (0.9, 0.0), (1.0, 0.04), (1.02, 0.11), (0.97, 0.15), (0.9, 0.11), (0.66, 0.1), (0.02, 0.1)], felt),  # the brim, its edge rolled up
        lathe([(0.64, 0.08), (0.6, 0.35), (0.62, 0.85), (0.68, 1.2), (0.66, 1.3), (0.55, 1.34), (0.02, 1.36)], felt),  # the crown, flaring to the top
        lathe([(0.655, 0.14), (0.648, 0.17), (0.627, 0.42), (0.617, 0.43)], band),
        G.box((0.2, 0.06, 0.2), G.gold(0.2), (0, -0.665, 0.28), round_=0.02),  # the buckle
    ]
    pivot = bpy.data.objects.new("pivot", None)
    bpy.context.collection.objects.link(pivot)
    for o in parts:
        o.parent = pivot
    pivot.rotation_euler = (math.radians(13), 0, 0)


def p_hat_0():
    tophat("hat-0", "#ee5f86")


def p_hat_1():
    tophat("hat-1", "#f59a2e")


def p_hat_2():
    tophat("hat-2", "#e8c92a")


def p_hat_3():
    tophat("hat-3", "#66c23c")


def p_hat_4():
    tophat("hat-4", "#17b396")


def p_hat_5():
    tophat("hat-5", "#3d7ef0")


def p_hat_6():
    tophat("hat-6", "#9a5ce0")


def p_hat_empty():
    tophat("hat-empty", "#e4dbf3")  # pale lilac felt: a hat not dealt yet, still lit like the coloured ones


# ---------------- Roulette: the dolly, the clear marker a croupier sets on the winning number
def p_dolly():
    front("dolly", 1.56, 0.98, True)
    bpy.context.scene.view_settings.exposure = 0.35
    bpy.context.scene.cycles.film_transparent_glass = True  # the felt shows through the glass
    _cards()
    brass = G.gold(0.18)
    glass = G.mat("#eef6ff", 0.02, trans=0.96, coat=1.0, emit=0.05)
    parts = [
        lathe([(0.02, 0.0), (0.68, 0.0), (0.72, 0.07), (0.7, 0.16), (0.6, 0.22), (0.02, 0.22)], brass),  # the foot
        lathe([(0.02, 0.22), (0.54, 0.22), (0.56, 0.34), (0.4, 0.56), (0.28, 0.86), (0.3, 1.1), (0.44, 1.3), (0.5, 1.5), (0.42, 1.66), (0.02, 1.7)], glass),  # the body
        lathe([(0.02, 1.66), (0.3, 1.66), (0.32, 1.74), (0.22, 1.82), (0.02, 1.83)], brass),  # the collar
        G.sphere(0.19, G.mat("#e3193f", 0.05, coat=1.0, emit=0.5), (0, 0, 1.96)),  # the ruby on top
    ]
    pivot = bpy.data.objects.new("pivot", None)
    bpy.context.collection.objects.link(pivot)
    for o in parts:
        o.parent = pivot
    pivot.rotation_euler = (math.radians(14), 0, 0)


# ---------------- Fan-Tan: porcelain buttons seen from above, the upturned brass cup that covers the heap, and the croupier's bamboo wand
def button(name, color, ring):
    front(name, 2.04, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.3
    _cards()
    glaze = G.textured(G.mat(color, 0.08, coat=1.0, emit=0.1), 2.2, 0.03, detail=3)
    o = lathe([(0.02, -0.2), (0.86, -0.2), (0.99, -0.02), (0.97, 0.14), (0.86, 0.3), (0.7, 0.3), (0.56, 0.18), (0.3, 0.16), (0.02, 0.17)], glaze)
    o.rotation_euler = (math.radians(90), 0, 0)  # the lathe's axis turned toward the camera
    G.ring(0.62, 0.035, G.mat(ring, 0.1, coat=1.0, emit=0.15), (0, -0.22, 0), (90, 0, 0))
    for x in (-0.17, 0.17):
        G.sphere(0.085, G.mat("#3b3348", 0.5), (x, -0.17, 0), scale=(1, 0.4, 1))  # the two thread holes


def p_bead_a():
    button("bead-a", "#f6efe0", "#2f5fb3")


def p_bead_b():
    button("bead-b", "#eef3f2", "#b3383f")


def p_cup():
    front("cup", 2.2, 0.09, True)
    bpy.context.scene.view_settings.exposure = 0.1
    _cards()
    brass = G.gold(0.2)
    bright = G.gold(0.1)
    parts = [
        lathe([(0.02, 0.0), (0.98, 0.0), (1.02, 0.04), (1.0, 0.1), (0.93, 0.11), (0.9, 0.2), (0.82, 0.36), (0.66, 0.5), (0.44, 0.59), (0.2, 0.63), (0.02, 0.64)], brass),  # the cup, upside down
        lathe([(0.02, 0.62), (0.13, 0.62), (0.1, 0.68), (0.09, 0.73), (0.19, 0.8), (0.18, 0.89), (0.08, 0.95), (0.02, 0.96)], bright),  # its knob
    ]
    parts.append(G.ring(0.905, 0.022, bright, (0, 0, 0.2), (0, 0, 0)))
    parts.append(G.ring(0.52, 0.016, bright, (0, 0, 0.562), (0, 0, 0)))
    pivot = bpy.data.objects.new("pivot", None)
    bpy.context.collection.objects.link(pivot)
    for o in parts:
        o.parent = pivot
    pivot.rotation_euler = (math.radians(38), 0, 0)


def p_wand():
    front("wand", 10.5, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.2
    _cards()
    bamboo = G.textured(G.mat("#d8ab5c", 0.22, coat=0.8, emit=0.06), 3.0, 0.1, stretch=(0.3, 14, 14), detail=4)
    node = G.mat("#8a6128", 0.3, coat=0.8)
    G.cyl(0.19, 8.6, bamboo, (0.5, 0, 0), (0, 90, 0), verts=32)
    for x in (-1.9, 1.4, 4.1):
        G.ring(0.19, 0.045, node, (x, 0, 0), (0, 90, 0))  # the bamboo's joints
    G.cyl(0.27, 1.5, G.mat("#8c1622", 0.35, coat=0.7), (-4.0, 0, 0), (0, 90, 0), verts=32)  # the lacquered grip
    for x in (-4.75, -3.25):
        G.ring(0.27, 0.06, G.gold(0.2), (x, 0, 0), (0, 90, 0))
    G.sphere(0.24, G.gold(0.2), (-4.9, 0, 0))
    G.sphere(0.19, G.mat("#f2ead8", 0.2, coat=1.0), (4.85, 0, 0), scale=(1.6, 1, 1))  # the ivory tip


# ---------------- Bingo: the lacquered ball the caller holds up, and the glossy marker chips set on called squares
def p_bingo_ball():
    lotto("bingo-ball", "#3b62d8")


def marker(name, color, deep):
    front(name, 2.06, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.3
    _cards()
    plastic = G.mat(color, 0.1, coat=1.0, spec=0.6, emit=0.2)
    o = lathe([(0.02, -0.14), (0.92, -0.14), (1.0, -0.04), (0.98, 0.1), (0.9, 0.2), (0.8, 0.2), (0.74, 0.1), (0.7, 0.1), (0.64, 0.16), (0.58, 0.1), (0.02, 0.13)], plastic)
    o.rotation_euler = (math.radians(90), 0, 0)
    G.ring(0.86, 0.022, G.mat(deep, 0.15, coat=1.0), (0, -0.21, 0), (90, 0, 0))
    for i in range(24):  # the milled edge
        a = 2 * math.pi * i / 24
        G.sphere(0.04, G.mat(deep, 0.2, coat=1.0), (0.945 * math.cos(a), -0.16, 0.945 * math.sin(a)))


def p_bingo_chip():
    marker("bingo-chip", "#ffbe2e", "#c07a08")


def p_bingo_free():
    marker("bingo-free", "#35d98b", "#11854f")


# ---------------- Mailbox Mix: a brass post-office box door with its name plate and slot, empty or with a colored envelope tucked into it
def mailbox(name, paper):
    front(name, 2.0, 0.0, True)  # 2 units wide, 3.4 tall
    bpy.context.scene.view_settings.exposure = 0.15
    _cards()
    brass = G.gold(0.28)
    brushed = G.textured(G.mat("#b8892e", 0.34, metal=0.9), 5.0, 0.1, stretch=(14, 14, 0.5), detail=5)
    G.box((2.0, 0.3, 3.4), brass, (0, 0.3, 0), round_=0.14)
    G.box((1.74, 0.14, 0.72), G.mat("#1c1826", 0.55), (0, 0.14, 1.22), round_=0.08)  # the name plate
    G.box((1.74, 0.14, 2.28), brushed, (0, 0.14, -0.45), round_=0.08)  # the door
    G.box((1.34, 0.08, 0.2), G.mat("#0d0b12", 0.6), (0, 0.06, 0.45), round_=0.05)  # the slot
    G.box((1.46, 0.06, 0.07), brass, (0, 0.02, 0.6), round_=0.025)  # its brass lip
    G.cyl(0.15, 0.1, brass, (0, 0.03, -1.32), (90, 0, 0), verts=40)  # the lock
    G.box((0.05, 0.05, 0.14), G.mat("#0d0b12", 0.6), (0, -0.04, -1.32), round_=0.015)
    for x in (-0.72, 0.72):
        for z in (0.82, -1.44):
            G.sphere(0.065, brass, (x, 0.05, z), scale=(1, 0.5, 1))  # screws
    if paper:
        sheet = G.mat(paper, 0.62, spec=0.2, emit=0.22)
        crease = G.mat(paper, 0.7, spec=0.2, emit=0.04)
        G.box((1.48, 0.07, 1.34), sheet, (0, -0.05, -0.28), round_=0.02)  # the envelope, standing out of the slot
        for a, b in (((-0.72, 0.36), (0, -0.1)), ((0, -0.1), (0.72, 0.36))):  # the flap's fold
            G.tube([(a[0], -0.11, a[1]), (b[0], -0.11, b[1])], 0.018, crease)


def p_mbx_empty():
    mailbox("mbx-empty", None)


def p_mbx_0():
    mailbox("mbx-0", "#ffb3c0")


def p_mbx_1():
    mailbox("mbx-1", "#ffd9a0")


def p_mbx_2():
    mailbox("mbx-2", "#ece48a")


def p_mbx_3():
    mailbox("mbx-3", "#b8e6a0")


def p_mbx_4():
    mailbox("mbx-4", "#9fe0c9")


def p_mbx_5():
    mailbox("mbx-5", "#a9c4ff")


# ---------------- Pachinko: a brass nail head, domed, on its collar, seen head on
def p_pk_pin():
    front("pk-pin", 2.06, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.45
    _cards()
    collar = G.mat("#f2bd47", 0.28, metal=1.0, emit=0.12)
    o = lathe([(0.02, -0.12), (0.96, -0.12), (1.0, 0.0), (0.92, 0.12), (0.72, 0.14), (0.02, 0.14)], collar)
    o.rotation_euler = (math.radians(90), 0, 0)
    G.sphere(0.68, G.mat("#ffd978", 0.14, metal=1.0, emit=0.28), (0, -0.14, 0), scale=(1, 0.8, 1))
    G.sphere(0.17, G.mat("#ffffff", 0.3, emit=2.4), (-0.22, -0.66, 0.26), scale=(1.3, 0.4, 0.9))  # the glint, so a pin this small still shines


# ---------------- the mini-games' gem (the cut itself is game-covers.py's brilliant(), which the lobby pictures use too)
def brilliant(name, shades):
    front(name, 2.16, -0.3, True)
    bpy.context.scene.view_settings.exposure = 0.3
    _cards()
    G.brilliant(shades, rot=(12, 0, 8))


def p_gem_diamond():
    brilliant("gem-diamond", G.DIAMOND_SHADES)


def p_gem_gold():
    brilliant("gem-gold", G.GOLD_SHADES)


# ---------------- Urn Draw: the urn the balls come from, a little tipped toward the player so the rim and the six balls show
def p_urn():
    front("urn", 4.36, 1.86, True)
    bpy.context.scene.cycles.film_transparent_glass = True
    bpy.context.scene.view_settings.exposure = 0.2
    _cards()
    before = set(bpy.context.scene.collection.all_objects)
    G.urn_with_balls(0.0)
    new = [o for o in bpy.context.scene.collection.all_objects if o not in before and o.parent is None]
    hub = bpy.data.objects.new("tip", None)
    bpy.context.scene.collection.objects.link(hub)
    hub.location = (0, 0, 1.8)
    bpy.context.view_layer.update()
    for o in new:
        o.parent = hub
        o.matrix_parent_inverse = hub.matrix_world.inverted()
    hub.rotation_euler = (math.radians(14), 0, 0)


# ---------------- Quick Draw: the arcade dome button seen head on, in its four states side by side (waiting, too early, go, hit): one picture, so
# the turn to green is instant
def p_qd_domes():
    front("qd-domes", 8.4, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.1
    _cards()
    for i, (color, emit) in enumerate((("#4b2492", 0.1), ("#a61616", 0.1), ("#27cf74", 0.42), ("#e9ad2c", 0.2))):
        x = (i - 1.5) * 2.1
        G.cyl(1.048, 0.16, G.mat("#d8dde8", 0.16, metal=1.0, emit=0.16), (x, 0.3, 0), (90, 0, 0), round_=0.05)  # out to the edge, where the pad's shadow begins
        G.ring(0.93, 0.08, G.mat("#f4f7ff", 0.08, metal=1.0, emit=0.1), (x, 0.16, 0), (90, 0, 0))
        G.ring(0.835, 0.028, G.gold(0.16), (x, 0.12, 0), (90, 0, 0))
        G.sphere(0.82, G.mat(color, 0.07, coat=1.0, spec=0.8, emit=emit), (x, 0.2, 0), scale=(1, 0.46, 1))


# ---------------- Balloon Pump: a brass-footed floor pump with its hose running to the balloon's knot, in two frames side by side (handle up, handle down)
def p_blp_pump():
    front("blp-pump", 10.4, 2.4, True)
    bpy.context.scene.view_settings.exposure = 0.15
    _cards()
    barrel = G.brass()  # the lobby picture's pump: a brass barrel and a maple grip
    brass = G.gold(0.22)
    steel = G.steel(0.16)
    rubber = G.mat("#26222e", 0.38, coat=0.4)
    wood = G.maple()
    for x0, grip in ((-2.6, 4.3), (2.6, 3.35)):
        x = x0 - 1.35
        G.box((1.7, 0.8, 0.26), brass, (x, 0, 0.13), round_=0.1)
        G.cyl(0.46, 2.3, barrel, (x, 0, 1.4), round_=0.06)
        for z, r, t in ((0.36, 0.56, 0.24), (2.58, 0.53, 0.22)):
            G.cyl(r, t, brass, (x, 0, z), round_=0.06)
        G.cyl(0.1, grip - 2.6, steel, (x, 0, (grip + 2.6) / 2), round_=0.01)
        G.cyl(0.19, 1.5, wood, (x, 0, grip), (0, 90, 0), round_=0.08)
        for d in (-0.82, 0.82):
            G.sphere(0.23, brass, (x + d, 0, grip))
        G.tube([(x + 0.42, -0.1, 0.72), (x + 0.95, -0.2, 0.7), (x + 1.45, -0.3, 0.2), (x0 + 0.4, -0.3, 0.16), (x0 + 1.5, -0.2, 0.22), (x0 + 2.35, -0.1, 0.26)], 0.12, rubber, smooth=True)
        G.cyl(0.17, 0.36, brass, (x0 + 2.38, -0.1, 0.26), (0, 90, 0), round_=0.04)


# ---------------- Track Pick: the three runners (built in game-covers.py, whose lobby picture races the same figures), seen from the side
def _runner(name, width, zc, build):
    front(name, width, zc, True)
    bpy.context.scene.view_settings.exposure = 0.2
    _cards()
    build()


def p_run_turtle():
    _runner("run-turtle", 4.2, 0.9, G.run_turtle)


def p_run_fox():
    _runner("run-fox", 3.9, 1.05, G.run_fox)


def p_run_falcon():
    _runner("run-falcon", 3.9, 1.1, G.run_falcon)


def p_gem_ruby():
    brilliant("gem-ruby", G.RUBY_SHADES)


def p_gem_emerald():
    brilliant("gem-emerald", G.EMERALD_SHADES)


# ---------------- Ropes and Slides: the four jumps, drawn in the gap between the track's two rows (squares 7 to 12 on top, 0 to 6 below). One unit across is one
# of the track's seven columns (x = column - 3); z runs from the lower row's edge to the upper row's
def p_rsl_links():
    front("rsl-links", 7.0, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.3
    _cards()
    hemp, hemp2 = G.mat("#e8c27c", 0.6, emit=0.16), G.mat("#b8863f", 0.6, emit=0.12)
    chute, rail, brass = G.lacquer("#e02a3c", 0.1), G.lacquer("#ffd27a", 0.14), G.gold(0.2)
    top, bot = 0.43, -0.43

    def path(x0, z0, x1, z1, wave, n=48):
        dx, dz = x1 - x0, z1 - z0
        ln = math.hypot(dx, dz)
        nx, nz = -dz / ln, dx / ln
        return [(x0 + dx * i / n + nx * wave * math.sin(2 * math.pi * i / n), z0 + dz * i / n + nz * wave * math.sin(2 * math.pi * i / n), nx, nz) for i in range(n + 1)]

    def slide(x0, x1, wave):  # from the upper row down to the lower one
        pts = path(x0, top, x1, bot, wave)
        half = 0.11
        verts, faces = [], []
        for i, (x, z, nx, nz) in enumerate(pts):
            w = half * (1.0 + 0.5 * max(0.0, (i / len(pts) - 0.72) / 0.28))  # it flares at the run-out
            verts += [(x - nx * w, 0.08, z - nz * w), (x + nx * w, 0.08, z + nz * w)]
            if i:
                faces.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
        me = bpy.data.meshes.new("chute")
        me.from_pydata(verts, [], faces)
        me.materials.append(chute)
        bpy.context.collection.objects.link(bpy.data.objects.new("chute", me))
        for side in (0, 1):
            G.tube([verts[2 * i + side] for i in range(len(pts))], 0.032, rail, smooth=False)
        G.tube([(x, 0.02, z) for x, z, _, _ in pts], 0.016, G.mat("#ff8f98", 0.2, emit=0.3), smooth=False)

    def rope(x0, x1):  # from the lower row up to the upper one: two strands twisted, knotted at both ends
        pts = path(x0, bot, x1, top, 0.0, 160)
        ln = math.hypot(x1 - x0, top - bot)
        for strand, m in ((0.0, hemp), (math.pi, hemp2)):
            line = []
            for i, (x, z, nx, nz) in enumerate(pts):
                a = strand + 2 * math.pi * (i / 160) * ln / 0.2
                line.append((x + nx * 0.028 * math.cos(a), -0.12 + 0.028 * math.sin(a), z + nz * 0.028 * math.cos(a)))
            G.tube(line, 0.032, m, smooth=False)
        for x, z in ((x0, bot + 0.05), (x1, top - 0.05)):
            G.sphere(0.075, hemp2, (x, -0.14, z), (1.0, 0.8, 0.9))
            G.ring(0.082, 0.02, brass, (x, -0.2, z), (90, 0, 0))

    slide(-3.0, -1.0, 0.1)   # 7 down to 2
    slide(1.06, 1.06, 0.17)  # 11 down to 4
    rope(0.0, -2.0)          # 3 up to 8
    rope(2.0, 0.0)           # 5 up to 10


# ---------------- Water Jugs: the two glass pitchers the water rises in, drawn to the game's own scale (one unit here is 20 of its picture's 140-tall box:
# the inside is 3.2 wide and the capacity line stands `cap` above the floor). Clear glass over a see-through background, so the water shows through
def _jug(name, cap):
    top, bottom = cap + 0.65, -0.25
    front(name, 4.8, (top + bottom) / 2, True)
    bpy.context.scene.cycles.film_transparent_glass = True
    bpy.context.scene.view_settings.exposure = 0.25
    _cards()
    glass = G.mat("#eef8ff", 0.02, trans=1.0, ior=1.22)
    edge = G.mat("#dff2ff", 0.05, metal=0.55, emit=0.22)
    r, h = 1.64, cap + 0.28
    G.lathe([(0.0, 0.0), (r - 0.14, 0.0), (r, 0.14), (r, h - 0.06), (r + 0.07, h), (r - 0.03, h + 0.03), (r - 0.1, h - 0.08), (r - 0.1, 0.26), (r - 0.22, 0.17), (0.0, 0.17)], glass)
    G.ring(r + 0.01, 0.045, edge, (0, 0, h + 0.01))
    G.ring(r - 0.07, 0.035, edge, (0, 0, 0.06))
    G.tube([(r - 0.04, 0, h - 0.3), (r + 0.46, 0, h - 0.42), (r + 0.58, 0, h * 0.55), (r + 0.42, 0, 0.62), (r - 0.04, 0, 0.46)], 0.12, glass, smooth=True)
    G.tube([(r + 0.0, -0.04, h - 0.22), (r + 0.49, -0.12, h - 0.36), (r + 0.63, -0.12, h * 0.55)], 0.022, edge, smooth=True)
    G.prism([(-r + 0.12, h - 0.02), (-r - 0.34, h + 0.2), (-r - 0.02, h - 0.34)], 0.7, glass, (0, 0.35, 0), (90, 0, 0), round_=0.04)
    G.tube([(-r + 0.05, -0.36, h + 0.0), (-r - 0.33, -0.36, h + 0.2), (-r - 0.01, -0.36, h - 0.33)], 0.026, edge, smooth=False)
    for x in (-r + 0.2, r - 0.34):  # the two long glints down the sides
        G.tube([(x, -r * 0.93, 0.45), (x, -r * 0.93, h - 0.45)], 0.022 if x < 0 else 0.013, G.mat("#ffffff", 0.3, emit=0.7), smooth=False)


def p_jug_3():
    _jug("jug-3", 3)


def p_jug_5():
    _jug("jug-5", 5)


# ---------------- Respin Wheel: its face of twelve lacquered wedges, to the game's own order (twelve from the top, clockwise; the fourth and tenth are respins)
def p_rsw_face():
    front("rsw-face", 2.0, 0.0, True)
    bpy.context.scene.view_settings.exposure = 0.05
    _cards()
    dark, light, green = G.lacquer("#3f2476", 0.16), G.lacquer("#6239a8", 0.16), G.lacquer("#127a3e", 0.16)
    brass = G.gold(0.2)
    for k in range(12):
        a0, a1 = math.pi / 2 - k * math.pi / 6, math.pi / 2 - (k + 1) * math.pi / 6  # x to the right, z up: clockwise from the top
        pts = [(0.0, 0.0)] + [(math.cos(a0 + (a1 - a0) * j / 16) * 0.99, math.sin(a0 + (a1 - a0) * j / 16) * 0.99) for j in range(17)]
        G.prism(pts, 0.05, green if k in (3, 9) else (light if k % 2 else dark), (0, 0.0, 0), (90, 0, 0), round_=0.012)
        c, sn = math.cos(a0), math.sin(a0)
        G.tube([(c * 0.08, -0.065, sn * 0.08), (c * 0.97, -0.065, sn * 0.97)], 0.011, brass, smooth=False)
        G.sphere(0.034, brass, (c * 0.93, -0.085, sn * 0.93))
    G.ring(0.975, 0.02, brass, (0, -0.045, 0), (90, 0, 0))


def main():
    os.makedirs(OUT, exist_ok=True)
    for name in opt("--only", ",".join(SIZES)).split(","):
        globals()["p_" + name.replace("-", "_")]()
        path = os.path.join(OUT, name + ".png")
        bpy.context.scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(path)
        img.scale(*SIZES[name])
        img.filepath_raw = path
        img.file_format = "PNG"
        img.save()
        print("RENDERED", name, flush=True)


main()
