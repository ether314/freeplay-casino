# Tide Pools' blocks in stone and water (art lane, 2026-12-24): a weathered sandstone block and a glass-clear pool tile, seen from above.
# js/gloss-skin.js lays them over the game's flat squares.
#
#   blender -b -P tools/assets/tide-pieces.py -- --out DIR [--samples 64]     (renders DIR/tide-rock.png and tide-water.png)
#   python3 -I tools/assets/tide-pieces.py --web DIR                          (writes assets/pieces/tide-rock.webp and tide-water.webp)
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
NAMES = ("tide-rock", "tide-water")
PX = 144


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


if "--web" in sys.argv:
    src = arg("--web", "")
    for name in NAMES:
        dst = os.path.join(ROOT, "assets", "pieces", name + ".webp")
        subprocess.run(["cwebp", "-q", "84", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", os.path.join(src, name + ".png"), "-o", dst], check=True)
        print(os.path.basename(dst), os.path.getsize(dst), "bytes")
    sys.exit(0)

import importlib.util  # noqa: E402

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector, noise  # noqa: E402

_spec = importlib.util.spec_from_file_location("game_covers", os.path.join(HERE, "game-covers.py"))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
OUT = arg("--out", "/tmp/tide-pieces")
G.SAMPLES = int(arg("--samples", "64"))
os.makedirs(OUT, exist_ok=True)


def slab(half, height, corner, material, rough=0.0, seed=1.0):
    """A square slab with rounded corners, its top face a fine grid so it can be pitted or rippled."""
    n = 96
    bm = bmesh.new()

    def outline(i, j):  # a grid point pulled inside the rounded square
        x, y = -half + 2 * half * i / n, -half + 2 * half * j / n
        cx, cy = max(abs(x) - (half - corner), 0), max(abs(y) - (half - corner), 0)
        d = math.hypot(cx, cy)
        if d > corner:
            x = math.copysign(half - corner + cx * corner / d, x)
            y = math.copysign(half - corner + cy * corner / d, y)
        return x, y

    top = []
    for j in range(n + 1):
        row = []
        for i in range(n + 1):
            x, y = outline(i, j)
            edge = min(half - abs(x), half - abs(y))
            z = height - (0.2 * (1 - min(1.0, max(0.0, edge) / 0.22)) ** 2)  # the edges roll off
            if rough:
                p = Vector((x * 1.7 + seed, y * 1.7, seed))
                z += rough * (noise.fractal(p, 0.7, 2.1, 6) - 0.25) - rough * 1.6 * max(0.0, 0.5 - noise.noise(p * 3.1)) ** 3
            row.append(bm.verts.new((x, y, z)))
        top.append(row)
    for j in range(n):
        for i in range(n):
            bm.faces.new((top[j][i], top[j][i + 1], top[j + 1][i + 1], top[j + 1][i]))
    ring = [top[0][i] for i in range(n)] + [top[j][n] for j in range(n)] + [top[n][n - i] for i in range(n)] + [top[n - j][0] for j in range(n)]
    low = [bm.verts.new((v.co.x, v.co.y, 0)) for v in ring]
    for k in range(len(ring)):
        a, b = k, (k + 1) % len(ring)
        bm.faces.new((ring[a], low[a], low[b], ring[b]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return G.obj_from_bm(bm, "slab", material, angle=50)


def render(name):
    G.studio(90, 9.0, (0, 0, 0))
    sc = bpy.context.scene
    sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure = "Standard", "None", -0.05
    for o in list(sc.collection.objects):
        if o.type == "MESH" and o.is_shadow_catcher:
            bpy.data.objects.remove(o)
    cam = sc.camera
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 2.0
    cam.location = (0, 0, 30)
    cam.rotation_euler = (0, 0, 0)
    sc.render.resolution_x = sc.render.resolution_y = PX * 2
    sun = G.link(bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")))  # a low sun from the upper left shows the grain and the ripples
    sun.data.energy, sun.data.angle, sun.data.color = 2.2, 0.08, (1.0, 0.93, 0.82)
    sun.rotation_euler = (math.radians(-44), math.radians(-40), 0)
    if name == "tide-rock":
        stone = G.textured(G.mat("#cf9a52", 0.82, spec=0.25), 3.2, 0.6, ("#b27a38", "#e6bd78"), detail=9)
        slab(0.985, 0.42, 0.26, stone, rough=0.11, seed=3.7)
    else:
        water = G.textured(G.mat("#2489d8", 0.04, coat=1.0, emit=0.16), 2.4, 0.0, ("#1666b4", "#3fb4e8"), detail=2)
        o = slab(0.985, 0.3, 0.26, water)
        for v in o.data.vertices:
            if v.co.z > 0.12:
                x, y = v.co.x, v.co.y
                v.co.z += 0.042 * math.sin(7.5 * x + 3.0 * y + 2.6 * noise.noise(Vector((x * 2, y * 2, 0)))) + 0.028 * math.sin(6.0 * y - 4.5 * x)
    sc.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(sc.render.filepath)
    img.scale(PX, PX)
    img.filepath_raw = sc.render.filepath
    img.file_format = "PNG"
    img.save()
    print("rendered", name, flush=True)


for n in NAMES:
    render(n)
