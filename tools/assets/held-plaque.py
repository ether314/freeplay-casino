# Video Poker's HELD mark as a struck brass nameplate (art lane, 2026-12-24): a polished rim, a darker field, the word raised in bright gold and a screw at
# each end. css/vpheldskin.css shows it over a held card.
#
#   blender -b -P tools/assets/held-plaque.py -- --out DIR [--samples 96]     (renders DIR/held.png, transparent)
#   python3 -I tools/assets/held-plaque.py --web DIR                          (writes assets/table/vp-held.webp)
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
W, H = 174, 66  # 3 device pixels to a CSS pixel of the 58 by 22 it fills


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


if "--web" in sys.argv:
    dst = os.path.join(ROOT, "assets", "table", "vp-held.webp")
    subprocess.run(["cwebp", "-q", "90", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", os.path.join(arg("--web", ""), "held.png"), "-o", dst], check=True)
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
OUT = arg("--out", "/tmp/held-plaque")
G.SAMPLES = int(arg("--samples", "96"))
os.makedirs(OUT, exist_ok=True)

G.studio(90, 3.0, (0, 0, 0))
sc = bpy.context.scene
for o in list(sc.collection.objects):
    if o.type == "MESH" and o.is_shadow_catcher:
        bpy.data.objects.remove(o)
cam = sc.camera
cam.data.type, cam.data.ortho_scale = "ORTHO", 2.98


def rounded(w, h, r, n=12):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


rim = G.textured(G.mat("#ffcf5e", 0.2, metal=1.0), 26, 0.02)
field = G.textured(G.mat("#4a2e06", 0.42, metal=1.0), 40, 0.1)
bright = G.mat("#fff6d2", 0.3, emit=0.75)
dark = G.mat("#2a1a02", 0.5, metal=1.0)
G.prism(rounded(2.92, 1.06, 0.3), 0.16, rim, (0, 0, 0), round_=0.07)
G.prism(rounded(2.68, 0.82, 0.2), 0.04, field, (0, 0, 0.15), round_=0.012)
# the word: bright letters on a dark shoulder, so it reads at eleven pixels
for i in range(8):
    a = math.pi * i / 4
    t = B.lettering(G, "HELD", 0.74, dark, extrude=0.012, bevel=0.0)
    G.place(t, (0.034 * math.cos(a), 0.034 * math.sin(a), 0.205))
t = B.lettering(G, "HELD", 0.74, bright, extrude=0.06, bevel=0.01)
G.place(t, (0, 0, 0.21))
for x in (-1.21, 1.21):  # a slotted screw at each end
    G.sphere(0.1, rim, (x, 0, 0.17), (1, 1, 0.55))
    G.box((0.15, 0.03, 0.03), dark, (x, 0, 0.228), (0, 0, 35 if x < 0 else -20), round_=0.004)

sc.render.resolution_x, sc.render.resolution_y = W * 2, H * 2
sc.render.filepath = os.path.join(OUT, "held.png")
bpy.ops.render.render(write_still=True)
img = bpy.data.images.load(sc.render.filepath)
img.scale(W, H)
img.filepath_raw = sc.render.filepath
img.file_format = "PNG"
img.save()
print("rendered held", flush=True)
