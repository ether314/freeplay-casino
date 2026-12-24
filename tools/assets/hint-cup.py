# Hint Shop's dice cup (art lane, 2026-12-24): a cognac leather cup with two gold bands, stitching and a struck gold coin (tools/assets/bullion.py) set into
# its front. One picture with the cup standing over the die, and one for each face with the cup lifted off it (the die is tools/assets/casino-die.py's).
#
#   blender -b -P tools/assets/hint-cup.py -- --out DIR [--names closed,lifted-3] [--samples 96]     (renders DIR/<name>.png, transparent)
#   python3 -I tools/assets/hint-cup.py --web DIR [--names a,b]                                      (writes assets/hintshop/cup-<name>.webp)
import math
import os
import subprocess
import sys
import types

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
NAMES = ["closed"] + ["lifted-%d" % n for n in range(1, 7)]
W, H = 420, 340  # 2.8 device pixels to a CSS pixel of the 150 by 121 box it fills


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


names = arg("--names", ",".join(NAMES)).split(",")


def feather(src, dst):
    """The floor's faint shadow reaches the picture's edges and reads as a grey rectangle on a dark page: cut its faintest part and feather the rest
    to nothing at the edges (only see-through pixels). The size stays, so every picture fills the same box."""
    import numpy as np
    from PIL import Image

    px = np.array(Image.open(src).convert("RGBA")).astype(np.float32)
    h, w = px.shape[:2]
    a = px[..., 3]
    x, y = np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)
    ramp = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    window = (ramp(y / (0.08 * h)) * ramp((h - 1 - y) / (0.14 * h)))[:, None] * (ramp(x / (0.12 * w)) * ramp((w - 1 - x) / (0.12 * w)))[None, :]
    faint = a < 235
    a[faint] = (np.clip(a - 14, 0, None) * 255 / 241 * window)[faint]
    Image.fromarray(np.clip(px + 0.5, 0, 255).astype(np.uint8), "RGBA").save(dst)
    return dst

if "--web" in sys.argv:
    src = arg("--web", "")
    out = os.path.join(ROOT, "assets", "hintshop")
    os.makedirs(out, exist_ok=True)
    for name in names:
        dst = os.path.join(out, "cup-" + name + ".webp")
        png = feather(os.path.join(src, name + ".png"), os.path.join(src, name + "-faded.png"))
        subprocess.run(["cwebp", "-q", "88", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", png, "-o", dst], check=True)
        print(os.path.basename(dst), os.path.getsize(dst), "bytes")
    sys.exit(0)

import importlib.util  # noqa: E402

import bpy  # noqa: E402
from mathutils import Euler, Vector  # noqa: E402


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


G = load("game_covers", "game-covers.py")
B = load("bullion", "bullion.py")
OUT = arg("--out", "/tmp/hint-cup")
G.SAMPLES = int(arg("--samples", "96"))
os.makedirs(OUT, exist_ok=True)


def die_tools():
    """casino-die.py's die, without its own renders: the file ends by calling main(), so its source is run up to that call."""
    path = os.path.join(HERE, "casino-die.py")
    mod = types.ModuleType("casino_die")
    mod.__file__ = path
    keep, sys.argv = sys.argv, [sys.argv[0], "--", "--out", OUT, "--color", "ivory"]
    try:
        exec(compile(open(path).read().rsplit("\nmain()", 1)[0], path, "exec"), mod.__dict__)
    finally:
        sys.argv = keep
    return mod


def cup(loc=(0, 0, 0), rot=(0, 0, 0)):
    """The cup, mouth down at z = 0, 2.3 tall, built about the origin and then moved as one piece."""
    before = set(bpy.context.scene.collection.objects)
    leather = G.textured(G.mat("#7a3812", 0.46, coat=0.2), 30, 0.4, ("#6f300e", "#854016"))
    felt = G.textured(G.mat("#1c0a2a", 0.85, spec=0.2), 60, 0.3)
    brass = G.brass()
    thread = G.mat("#f0dcae", 0.55)
    G.lathe([(1.47, 0.0), (1.57, 0.04), (1.58, 0.16), (1.52, 0.26), (1.33, 1.86), (1.25, 2.08), (1.08, 2.22), (0.82, 2.3), (0.0, 2.31)], leather)
    G.lathe([(1.47, 0.0), (1.38, 0.05), (1.14, 1.82), (0.86, 2.08), (0.0, 2.12)], felt)

    def radius(z):  # the leather's radius between the lip and the shoulder
        return 1.52 + (1.33 - 1.52) * (z - 0.26) / (1.86 - 0.26)

    for z, r in ((0.34, 0.052), (1.78, 0.048)):
        G.ring(radius(z) + 0.006, r, brass, (0, 0, z))
    for z in (0.47, 1.66):  # a line of stitches inside each band
        R = radius(z) + 0.008
        for i in range(58):
            a0, a1 = 2 * math.pi * i / 58, 2 * math.pi * (i + 0.55) / 58
            G.tube([(R * math.cos(a0), R * math.sin(a0), z), (R * math.cos(a1), R * math.sin(a1), z)], 0.014, thread)
    z = 1.24
    lean = math.degrees(math.atan((1.52 - 1.33) / (1.86 - 0.26)))  # the coin leans with the side of the cup
    B.token(G, "gold", "crown", loc=(0, -radius(z) - 0.02, z), rot=(90 - lean, 0, 0), radius=0.46)
    parent = G.link(bpy.data.objects.new("cup", None))
    for o in set(bpy.context.scene.collection.objects) - before:
        if o is not parent and o.parent is None:
            o.parent = parent
    parent.location = loc
    parent.rotation_euler = tuple(math.radians(v) for v in rot)


def render(name):
    lifted = name.startswith("lifted-")
    # high enough that the die is read from its top face, and the same view for every picture, so the cup does not jump in size when it lifts
    G.studio(52, 5.55, (0, 0, 1.12))
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = W * 2, H * 2
    if lifted:
        D = die_tools()
        cube, paint = D.build_die("ivory")
        size = 0.78  # a die 1.56 across under a cup 3.16 across
        holder = G.link(bpy.data.objects.new("holder", None))
        cube.parent = paint.parent = holder
        holder.scale = (size,) * 3
        holder.rotation_euler = (Euler((0, 0, math.radians(12))).to_matrix() @ D.UP[int(name[-1])].to_matrix()).to_euler()
        holder.location = (-1.22, -0.62, size)
        cup((0.52, 0.34, 0.34), (-8, 30, 0))  # raised and tipped away to the right, its mouth toward the die
    else:
        cup((0, 0, 0), (0, 0, -8))
    sc.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(sc.render.filepath)
    img.scale(W, H)
    img.filepath_raw = sc.render.filepath
    img.file_format = "PNG"
    img.save()
    print("rendered", name, flush=True)


for n in names:
    render(n)
