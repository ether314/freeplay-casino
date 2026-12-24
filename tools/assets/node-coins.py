# Struck coins and small plates for the puzzle boards' numbered nodes (art lane, 2026-12-24): a rolled rim, a ring of beads and a smooth satin field that
# the game's own number sits on. Tree Height's and Heap Swaps' keys are coins (silver; electrum for the one just added or being compared; gold on the
# winning path); Pairing Up's jobs are square plates. js/gloss-skin.js lays each over the game's own shape.
#
#   blender -b -P tools/assets/node-coins.py -- --out DIR [--samples 96]     (renders DIR/<name>.png, transparent)
#   python3 -I tools/assets/node-coins.py --web DIR                          (writes assets/pieces/<name>.webp)
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
SIZE = 96
# name: metal (tools/assets/bullion.py), field colour
COINS = {"node-silver": ("silver", "#e7ebf2"), "node-electrum": ("gold", "#fff0b8"), "node-gold": ("gold", "#ffd04d")}
PLAQUES = {"plaque-silver": ("silver", "#e7ebf2"), "plaque-gold": ("gold", "#ffd04d")}


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


if "--web" in sys.argv:
    src = arg("--web", "")
    for name in list(COINS) + list(PLAQUES):
        dst = os.path.join(ROOT, "assets", "pieces", name + ".webp")
        subprocess.run(["cwebp", "-q", "92", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", os.path.join(src, name + ".png"), "-o", dst], check=True)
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
B = load("bullion", "bullion.py")
OUT = arg("--out", "/tmp/node-coins")
G.SAMPLES = int(arg("--samples", "96"))
os.makedirs(OUT, exist_ok=True)


def stage():
    G.studio(90, 2.1, (0, 0, 0))
    for o in list(bpy.context.scene.collection.objects):
        if o.type == "MESH" and o.is_shadow_catcher:
            bpy.data.objects.remove(o)
    cam = bpy.context.scene.camera
    cam.data.type, cam.data.ortho_scale = "ORTHO", 2.06


def coin(kind, field):
    bright = B.metal(G, kind, 0, 0.18)
    face = G.mat(field, 0.46, metal=0.75)
    G.cyl(0.99, 0.18, bright, verts=96, round_=0.03)
    G.cyl(0.8, 0.02, face, (0, 0, 0.092), verts=96, round_=0.006)
    G.lathe([(0.83, 0.088), (0.86, 0.15), (0.92, 0.17), (0.975, 0.14), (0.995, 0.086)], bright, steps=96)
    for i in range(40):  # beading inside the rim
        a = 2 * math.pi * i / 40
        G.sphere(0.035, bright, (0.77 * math.cos(a), 0.77 * math.sin(a), 0.1), (1, 1, 0.8))


def plaque(kind, field):
    bright = B.metal(G, kind, 0, 0.18)
    face = G.mat(field, 0.46, metal=0.75)
    G.box((1.96, 1.96, 0.2), bright, (0, 0, 0), round_=0.26)
    G.box((1.56, 1.56, 0.06), face, (0, 0, 0.1), round_=0.16)
    for x, y in ((-1, -1), (-1, 1), (1, -1), (1, 1)):  # a pin in each corner
        G.sphere(0.07, bright, (x * 0.66, y * 0.66, 0.15), (1, 1, 0.7))


for name, (kind, field) in list(COINS.items()) + list(PLAQUES.items()):
    stage()
    (coin if name in COINS else plaque)(kind, field)
    sc = bpy.context.scene
    sc.render.resolution_x = sc.render.resolution_y = SIZE * 3
    sc.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(sc.render.filepath)
    img.scale(SIZE, SIZE)
    img.filepath_raw = sc.render.filepath
    img.file_format = "PNG"
    img.save()
    print("rendered", name, flush=True)
