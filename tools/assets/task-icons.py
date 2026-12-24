# Pictures for the daily tasks beside the chest (art lane, 2026-12-24): a gift box for the daily bonus, a die on a stack of chips for the table
# challenge and a joystick for the arcade pick. css/chestskin.css puts them by the rows' headings on "Your numbers".
#
#   blender -b -P tools/assets/task-icons.py -- --out DIR [--names bonus,table] [--samples 96]     (renders DIR/task-<name>.png, transparent)
#   python3 -I tools/assets/task-icons.py --web DIR                                              (writes assets/chest/task-<name>.webp)
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
SIZE = 120  # 3 device pixels to a CSS pixel of the 40 it fills
ICONS = ("bonus", "table", "arcade")


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


if "--web" in sys.argv:
    src = arg("--web", "")
    for n in ICONS:
        dst = os.path.join(ROOT, "assets", "chest", "task-%s.webp" % n)
        subprocess.run(["cwebp", "-q", "92", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", os.path.join(src, "task-%s.png" % n), "-o", dst], check=True)
        print(os.path.basename(dst), os.path.getsize(dst), "bytes")
    sys.exit(0)

import importlib.util  # noqa: E402

import bpy  # noqa: E402


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


G = load("game_covers", "game-covers.py")
OUT = arg("--out", "/tmp/task-icons")
G.SAMPLES = int(arg("--samples", "96"))
NAMES = [n for n in arg("--names", ",".join(ICONS)).split(",") if n]
os.makedirs(OUT, exist_ok=True)


def gold():
    return G.mat("#ffc445", 0.24, metal=1.0)


def bonus():
    box, lid = G.mat("#7a34c9", 0.3, spec=0.6), G.mat("#8c45dd", 0.28, spec=0.6)
    ribbon = gold()
    G.box((1.5, 1.5, 1.05), box, (0, 0, 0.53), round_=0.06)
    G.box((1.66, 1.66, 0.36), lid, (0, 0, 1.2), round_=0.07)
    for sx, sy in ((0.28, 1.53), (1.53, 0.28)):  # the ribbon crosses the box and the lid
        G.box((sx, sy, 1.06), ribbon, (0, 0, 0.535), round_=0.012)
        G.box((sx + (0.0 if sx < 1 else 0.17), sy + (0.0 if sy < 1 else 0.17), 0.38), ribbon, (0, 0, 1.2), round_=0.012)
    for side in (-1, 1):  # the bow: two loops and two tails
        arc = [math.pi * (1 - k / 12) for k in range(13)]
        pts = [(0, 0, 1.4)] + [(side * (0.34 - 0.3 * math.cos(a)), 0, 1.62 + 0.21 * math.sin(a)) for a in arc[::-1]] + [(side * 0.5, 0, 1.43), (0, 0, 1.4)]
        G.tube(pts, 0.085, ribbon)
        G.tube([(0, 0, 1.42), (side * 0.34, -0.45, 1.43), (side * 0.52, -0.86, 1.4)], 0.07, ribbon)
    G.sphere(0.17, ribbon, (0, 0, 1.45), (1, 1, 0.8))


def table():
    white = G.mat("#f6f2ea", 0.35)
    for k, colour in enumerate(("#1d57c4", "#178a4a", "#c8243a")):
        z = 0.14 + k * 0.29
        body = G.mat(colour, 0.34, spec=0.5)
        x, y = (0.05, -0.02, 0.03)[k], (0.0, 0.04, -0.02)[k]
        G.cyl(1.0, 0.27, body, (x, y, z), verts=80, round_=0.05)
        for i in range(8):  # the edge spots
            a = 2 * math.pi * (i + 0.3 * k) / 8
            G.box((0.07, 0.3, 0.25), white, (x + 0.985 * math.cos(a), y + 0.985 * math.sin(a), z), rot=(0, 0, math.degrees(a)), round_=0.012)
        G.ring(0.66, 0.025, gold(), (x, y, z + 0.14))
    die, pip = G.mat("#fbf7ee", 0.22, spec=0.6), G.mat("#2a1030", 0.4)
    ang, half, top = math.radians(24), 0.46, 1.33
    G.box((2 * half, 2 * half, 2 * half), die, (0.02, 0, top), rot=(0, 0, math.degrees(ang)), round_=0.14)

    def face(pips, normal, u, v):
        for a, b in pips:
            p = [(0.02, 0, top)[i] + half * normal[i] + a * u[i] + b * v[i] for i in range(3)]
            G.sphere(0.085, pip, tuple(p), tuple(0.35 if abs(normal[i]) > 0.7 else 1.0 for i in range(3)))

    c, s = math.cos(ang), math.sin(ang)
    face(((-0.2, -0.2), (0, 0), (0.2, 0.2)), (0, 0, 1), (c, s, 0), (-s, c, 0))
    face(((-0.2, -0.2), (-0.2, 0.2), (0.2, -0.2), (0.2, 0.2), (0, 0)), (s, -c, 0), (c, s, 0), (0, 0, 1))
    face(((-0.2, -0.2), (0.2, 0.2)), (c, s, 0), (-s, c, 0), (0, 0, 1))


def arcade():
    base = G.mat("#2b2240", 0.3, spec=0.6)
    G.box((2.1, 1.6, 0.48), base, (0, 0, 0.24), round_=0.16)
    G.box((2.16, 1.66, 0.09), gold(), (0, 0, 0.47), round_=0.04)
    G.box((1.96, 1.46, 0.08), base, (0, 0, 0.52), round_=0.03)
    G.lathe([(0.36, 0.56), (0.34, 0.66), (0.2, 0.74), (0.11, 0.76)], gold(), loc=(-0.42, 0.05, 0), steps=64)
    G.tube([(-0.42, 0.05, 0.7), (-0.52, 0.02, 1.62)], 0.1, G.mat("#d9dee8", 0.2, metal=1.0))
    G.sphere(0.4, G.mat("#e0243f", 0.14, spec=0.8), (-0.54, 0.02, 1.86))
    for x, y, colour in ((0.42, -0.24, "#ffc21f"), (0.74, 0.22, "#1f9bf0")):
        G.cyl(0.24, 0.1, gold(), (x, y, 0.57), verts=48, round_=0.02)
        G.sphere(0.19, G.mat(colour, 0.16, spec=0.8), (x, y, 0.62), (1, 1, 0.6))


BUILD = {"bonus": (bonus, (26, 3.0, (0, 0, 0.94))), "table": (table, (30, 2.75, (0, 0, 0.86))), "arcade": (arcade, (30, 2.9, (-0.04, 0, 1.0)))}

for name in NAMES:
    make, view = BUILD[name]
    G.studio(*view)
    for o in list(bpy.context.scene.collection.objects):
        if o.type == "MESH" and o.is_shadow_catcher:
            bpy.data.objects.remove(o)
    studio_things = set(bpy.context.scene.collection.objects)
    make()
    if name == "bonus":  # turned, so two sides of the box show
        holder = bpy.data.objects.new("turn", None)
        bpy.context.scene.collection.objects.link(holder)
        for o in set(bpy.context.scene.collection.objects) - studio_things - {holder}:
            if o.parent is None:
                o.parent = holder
        holder.rotation_euler = (0, 0, math.radians(-24))
    sc = bpy.context.scene
    sc.render.resolution_x = sc.render.resolution_y = SIZE * 2
    sc.render.filepath = os.path.join(OUT, "task-%s.png" % name)
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(sc.render.filepath)
    img.scale(SIZE, SIZE)
    img.filepath_raw = sc.render.filepath
    img.file_format = "PNG"
    img.save()
    print("rendered", name, flush=True)
