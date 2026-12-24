# A velvet drawstring coin pouch for the Add button (art lane, 2026-12-24): folded violet velvet, a gold cord with two weighted ends, a struck coin set on
# its front and coins spilled at its foot (tools/assets/bullion.py). css/chestskin.css shows it on the lobby's daily card and the out-of-tokens dialog.
#
#   blender -b -P tools/assets/coin-pouch.py -- --out DIR [--samples 96]     (renders DIR/pouch.png, transparent)
#   python3 -I tools/assets/coin-pouch.py --web DIR                          (writes assets/chest/pouch.webp)
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
W, H = 168, 144  # 3 device pixels to a CSS pixel of the 56 by 48 it fills


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


if "--web" in sys.argv:
    import numpy as np
    from PIL import Image

    src = os.path.join(arg("--web", ""), "pouch.png")
    px = np.array(Image.open(src).convert("RGBA")).astype(np.float32)
    a = px[..., 3]
    # the floor's shadow would be a grey box on a white button: thin its faint part and fade it out toward the sides and the foot (see-through pixels only)
    h, w = a.shape
    x, y = np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)
    ramp = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    window = ramp((h - 1 - y) / (0.14 * h))[:, None] * (ramp(x / (0.2 * w)) * ramp((w - 1 - x) / (0.2 * w)))[None, :]
    faint = a < 200
    a[faint] = (np.clip(a - 24, 0, None) * window)[faint]
    cut = src.replace(".png", "-cut.png")
    Image.fromarray(np.clip(px + 0.5, 0, 255).astype(np.uint8), "RGBA").save(cut)
    dst = os.path.join(ROOT, "assets", "chest", "pouch.webp")
    subprocess.run(["cwebp", "-q", "90", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", cut, "-o", dst], check=True)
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
OUT = arg("--out", "/tmp/coin-pouch")
G.SAMPLES = int(arg("--samples", "96"))
os.makedirs(OUT, exist_ok=True)

G.studio(20, 3.7, (0.08, 0, 0.82))
velvet = G.textured(G.mat("#5a1f86", 0.62, spec=0.3), 36, 0.3, ("#4c1874", "#6b279a"))
inner = G.mat("#240a38", 0.8)
gold = G.textured(G.mat("#ffc84c", 0.24, metal=1.0), 30, 0.03)

# (height, radius) up the sack: a slack round belly, a cinched neck and the ruffle above the cord
PROFILE = [(0.0, 0.02), (0.02, 0.55), (0.1, 0.82), (0.28, 1.0), (0.52, 1.07), (0.78, 1.0), (1.02, 0.8), (1.22, 0.55), (1.36, 0.38), (1.46, 0.33),
           (1.56, 0.4), (1.72, 0.56), (1.88, 0.68)]


def sack(material, shrink=0.0, name="sack"):
    steps = 144
    bm = bmesh.new()
    rings = []
    for k, (z, r) in enumerate(PROFILE):
        ring = []
        gather = max(0.0, min(1.0, (z - 0.6) / 0.8))  # the folds deepen toward the neck and fan out again above it
        for i in range(steps):
            a = 2 * math.pi * i / steps
            fold = 0.085 * gather * math.sin(11 * a + 1.3 * math.sin(3 * a)) + 0.028 * (1 - gather) * math.sin(5 * a + 2.0)
            rr = max(0.01, r * (1 + fold) - shrink)
            lift = 0.09 * math.sin(11 * a + 1.3 * math.sin(3 * a)) if z > 1.8 else 0.0  # a wavy mouth
            ring.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a) * 0.82, z + lift)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(steps):
            j = (i + 1) % steps
            bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return G.obj_from_bm(bm, name, material, angle=60)


sack(velvet)
sack(inner, 0.04, "lining")
# the cord: two turns round the neck, a bow knot and two ends with gold beads
for z, r in ((1.42, 0.375), (1.5, 0.385)):
    G.tube([(r * math.cos(2 * math.pi * i / 72), r * 0.82 * math.sin(2 * math.pi * i / 72), z) for i in range(72)], 0.045, gold, cyclic=True)
G.sphere(0.09, gold, (0.06, -0.33, 1.46))
for side, reach in ((-1, 0.5), (1, 0.66)):
    pts = [(0.06, -0.36, 1.46), (0.06 + side * 0.2, -0.56, 1.36), (0.06 + side * reach * 0.8, -0.82, 1.08), (0.06 + side * reach, -0.98, 0.78)]
    G.tube(pts, 0.035, gold)
    G.sphere(0.085, gold, (pts[-1][0], pts[-1][1], pts[-1][2] - 0.05), (1, 1, 1.3))
B.token(G, "gold", "crown", loc=(-0.04, -0.9, 0.62), rot=(84, 0, -2), radius=0.36)  # set into the belly
# coins at its foot
for kind, motif, x, y, z, rx, ry, rz, r in (("gold", "B", -0.95, -0.85, 0.05, 0, 0, 10, 0.42), ("gold", "B", -0.9, -0.88, 0.13, 3, -4, 60, 0.4),
                                             ("silver", "star", 1.2, -0.35, 0.05, 0, 0, -20, 0.38), ("gold", "B", 1.14, -0.8, 0.28, 66, 0, -34, 0.33),
                                             ("gold", "B", -0.32, -1.3, 0.04, 0, 0, 30, 0.3)):
    B.token(G, kind, motif, loc=(x, y, z), rot=(rx, ry, rz), radius=r)

sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = W * 2, H * 2
sc.render.filepath = os.path.join(OUT, "pouch.png")
bpy.ops.render.render(write_still=True)
img = bpy.data.images.load(sc.render.filepath)
img.scale(W, H)
img.filepath_raw = sc.render.filepath
img.file_format = "PNG"
img.save()
print("rendered pouch", flush=True)
