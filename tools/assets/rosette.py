# Prize rosettes for the weekly challenges (art lane, 2026-12-24): a pleated silk ribbon with two swallowtail ends round one of the mint's struck coins
# (tools/assets/bullion.py), one colour and emblem for each kind of challenge. css/chestskin.css puts them on the rows of "This week's challenges".
#
#   blender -b -P tools/assets/rosette.py -- --out DIR [--names rounds,games] [--samples 96]     (renders DIR/rosette-<kind>.png, transparent)
#   python3 -I tools/assets/rosette.py --web DIR                                                (writes assets/chest/rosette-<kind>.webp)
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
W, H = 144, 192  # 3 device pixels to a CSS pixel of the 48 by 64 it fills
# kind (the challenge's `key` in js/features/weekly.js): ribbon, ribbon's back layer, coin metal, coin emblem
KINDS = {
    "rounds": ("#16a06a", "#0b6a45", "silver", "star"),
    "payouts": ("#d62f4d", "#8f1731", "gold", "crown"),
    "wagered": ("#8a3fdc", "#56209a", "gold", "B"),
    "games": ("#2292e6", "#1261a6", "gold", "star"),
}


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


if "--web" in sys.argv:
    src = arg("--web", "")
    for kind in KINDS:
        png = os.path.join(src, "rosette-%s.png" % kind)
        dst = os.path.join(ROOT, "assets", "chest", "rosette-%s.webp" % kind)
        subprocess.run(["cwebp", "-q", "90", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", png, "-o", dst], check=True)
        print(os.path.basename(dst), os.path.getsize(dst), "bytes")
    sys.exit(0)

import importlib.util  # noqa: E402

import bmesh  # noqa: E402
import bpy  # noqa: E402


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


G = load("game_covers", "game-covers.py")
B = load("bullion", "bullion.py")
OUT = arg("--out", "/tmp/rosette")
G.SAMPLES = int(arg("--samples", "96"))
NAMES = [n for n in arg("--names", ",".join(KINDS)).split(",") if n]
os.makedirs(OUT, exist_ok=True)


def pleats(material, inner, outer, z, high, count, name):
    """A ring of pressed pleats: the ribbon rises and falls `count` times round, its outer edge notched at each fold."""
    steps = count * 4
    bm = bmesh.new()
    rings = [[], [], []]
    for i in range(steps):
        a = 2 * math.pi * i / steps
        rise = (0.0, 0.5, 1.0, 0.5)[i % 4]
        edge = outer * (0.925 if i % 4 == 0 else 1.0)
        for ring, r, lift in zip(rings, (inner, (inner + outer) / 2, edge), (0.3, 0.75, 1.0)):
            ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z + high * rise * lift)))
    for k in range(2):
        for i in range(steps):
            j = (i + 1) % steps
            bm.faces.new((rings[k][i], rings[k + 1][i], rings[k + 1][j], rings[k][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return G.obj_from_bm(bm, name, material, angle=30)


def tail(material, stitch, lean, z):
    """One ribbon end hanging from under the rosette, with a gentle wave, a swallowtail cut and a gold thread down each side."""
    rows, half = 24, 0.34
    ang = math.radians(lean)

    def at(u, v):  # u across (-1..1), v along (0..1)
        length = 2.3 - 0.34 * (1 - abs(u))  # the middle is cut short: a swallowtail
        x, y = u * half * (1 + 0.12 * v), -v * length
        wave = 0.07 * math.sin(3.6 * math.pi * v + lean) + 0.03 * u * v
        return (x * math.cos(ang) - y * math.sin(ang), x * math.sin(ang) + y * math.cos(ang), z + wave)

    bm = bmesh.new()
    cols = [-1.0, -0.5, 0.0, 0.5, 1.0]
    grid = [[bm.verts.new(at(u, k / rows)) for u in cols] for k in range(rows + 1)]
    for k in range(rows):
        for i in range(len(cols) - 1):
            bm.faces.new((grid[k][i], grid[k + 1][i], grid[k + 1][i + 1], grid[k][i + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    G.obj_from_bm(bm, "tail", material, angle=60)
    for u in (-0.76, 0.76):
        pts = [at(u, k / rows) for k in range(rows + 1)]
        G.tube([(p[0], p[1], p[2] + 0.02) for p in pts], 0.018, stitch)


for kind in NAMES:
    front, back, metal, motif = KINDS[kind]
    G.studio(90, 3.6, (0, -0.55, 0))
    for o in list(bpy.context.scene.collection.objects):
        if o.type == "MESH" and o.is_shadow_catcher:
            bpy.data.objects.remove(o)
    cam = bpy.context.scene.camera
    cam.data.type, cam.data.ortho_scale = "ORTHO", 3.6
    silk, silk_back = G.mat(front, 0.36, metal=0.3, spec=0.6), G.mat(back, 0.42, metal=0.3)
    gold = G.mat("#ffc84c", 0.26, metal=1.0)
    for lean in (-19, 19):
        tail(silk if lean > 0 else silk_back, gold, lean, -0.2 if lean > 0 else -0.26)
    pleats(silk_back, 0.6, 1.24, -0.06, 0.17, 22, "back")
    pleats(silk, 0.55, 0.99, 0.1, 0.16, 20, "front")
    G.ring(0.8, 0.045, gold, (0, 0, 0.2))
    B.token(G, metal, motif, ("", ""), loc=(0, 0, 0.3), radius=0.75)
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = W * 2, H * 2
    sc.render.filepath = os.path.join(OUT, "rosette-%s.png" % kind)
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(sc.render.filepath)
    img.scale(W, H)
    img.filepath_raw = sc.render.filepath
    img.file_format = "PNG"
    img.save()
    print("rendered", kind, flush=True)
