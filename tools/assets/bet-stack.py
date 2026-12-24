# Gem Rush's TOTAL BET stack as struck gold coins (art lane, 2026-12-24): reeded edge, rolled rim, beads and the raised coin sign, from the floor's
# own token (tools/assets/bullion.py), in place of the plain tan discs of gemrush-stack.py. One, three or five coins by the size of the bet.
# Every assets/machine/coin-stack* picture keeps its name and size, so no stylesheet changes: each is a premultiplied Lanczos cut of its tier's render.
#
#   blender -b -P tools/assets/bet-stack.py -- --out DIR [--samples 128]     (renders DIR/stack-{1,3,5}.png, 768 px, transparent)
#   python3 -I tools/assets/bet-stack.py --web DIR                           (rewrites assets/machine/coin-stack*)
import glob
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
MACHINE = os.path.join(ROOT, "assets", "machine")
MASTER = 768
ELEV = 30
TALL = 1.25  # the coins are thickened, so five of them fill the square as the old stack did and each edge still shows at 30 px


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


if "--web" in sys.argv:
    from PIL import Image

    src = arg("--web", "")
    masters = {n: Image.open(os.path.join(src, "stack-%d.png" % n)).convert("RGBA").convert("RGBa") for n in (1, 3, 5)}
    before = after = 0
    for path in sorted(glob.glob(os.path.join(MACHINE, "coin-stack*"))):
        m = re.fullmatch(r"coin-stack(?:-([13])(?=-|\.))?(?:-(\d+))?\.(webp|png)", os.path.basename(path))
        if not m:
            raise SystemExit("unexpected name: " + path)
        tier = int(m.group(1) or 5)
        with Image.open(path) as old:
            size = old.size
        out = masters[tier].resize(size, Image.LANCZOS).convert("RGBA")
        before += os.path.getsize(path)
        if m.group(3) == "png":
            out.save(path, "PNG", optimize=True)
        else:  # lossless: tools/playtest/master-check.py holds each copy to its master, and the reeding does not survive lossy encoding
            out.save(path, "WEBP", lossless=True, method=6)
        after += os.path.getsize(path)
    print("coin-stack files:", before, "->", after, "bytes")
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
OUT = arg("--out", "/tmp/bet-stack")
G.SAMPLES = int(arg("--samples", "128"))
os.makedirs(OUT, exist_ok=True)

for n in (1, 3, 5):
    ortho = 2.14
    centre = -0.509 + (247 - 128) / (256 / ortho)  # the view's middle, set so the bottom coin's front edge sits on row 247 of 256, as before
    G.studio(ELEV, ortho, (0, 0, centre / math.cos(math.radians(ELEV))))
    for o in list(bpy.context.scene.collection.objects):
        if o.type == "MESH" and o.is_shadow_catcher:
            bpy.data.objects.remove(o)
    cam = bpy.context.scene.camera
    cam.data.type, cam.data.ortho_scale = "ORTHO", ortho
    for i, coin in enumerate(B.stack(G, "gold", n, (0, 0, 0), 1.0, seed=7)):
        coin.location.z *= TALL
        coin.scale.z *= TALL
    sc = bpy.context.scene
    sc.render.resolution_x = sc.render.resolution_y = MASTER
    sc.render.filepath = os.path.join(OUT, "stack-%d.png" % n)
    bpy.ops.render.render(write_still=True)
    print("rendered", n, flush=True)
