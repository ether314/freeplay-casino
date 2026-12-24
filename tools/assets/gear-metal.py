# Gear Train's gears in metal (art lane, 2026-12-24): gold, silver and copper, struck like the floor's coins (a raised rim, a ring of beads and a dark
# engraved dish round the hub), on the outline the game draws (js/games/geartrain.js, gearPath), one per tooth count, seen from above. js/gloss-skin.js lays
# them over the game's flat gears.
#
#   blender -b -P tools/assets/gear-metal.py -- --out DIR [--names 8-gold,12-copper] [--samples 64]     (renders DIR/gear-<name>.png, transparent)
#   python3 -I tools/assets/gear-metal.py --web DIR [--names a,b]                                      (writes assets/pieces/gear-<name>.webp)
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
TEETH = (4, 6, 8, 9, 10, 12)
# bright (rim, beads), face, dish
METALS = {"gold": ("#ffdc74", "#dca636", "#5a3c0a"), "silver": ("#f2f6ff", "#b4bfd0", "#343c4c"), "copper": ("#ffb688", "#cc7444", "#52240f")}
NAMES = ["%d-%s" % (n, m) for n in TEETH for m in METALS]


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


names = arg("--names", ",".join(NAMES)).split(",")

if "--web" in sys.argv:
    src = arg("--web", "")
    for name in names:
        dst = os.path.join(ROOT, "assets", "pieces", "gear-" + name + ".webp")
        subprocess.run(["cwebp", "-q", "78", "-alpha_q", "90", "-sharp_yuv", "-m", "6", "-quiet", os.path.join(src, "gear-" + name + ".png"), "-o", dst], check=True)
        print(os.path.basename(dst), os.path.getsize(dst), "bytes")
    sys.exit(0)

import importlib.util  # noqa: E402

import bpy  # noqa: E402

_spec = importlib.util.spec_from_file_location("game_covers", os.path.join(HERE, "game-covers.py"))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)
OUT = arg("--out", "/tmp/gear-metal")
G.SAMPLES = int(arg("--samples", "64"))
os.makedirs(OUT, exist_ok=True)


def gear(n, metal):
    r, step = n * 4.2, 2 * math.pi / n  # the game's units: 4.2 of radius per tooth
    ro, ri = r + 6, r - 1
    k = 1 / ro  # one unit here is the gear's tip radius
    G.studio(90, 9.0, (0, 0, 0))
    sc = bpy.context.scene
    sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure = "Standard", "None", 0.18
    for o in list(sc.collection.objects):
        if o.type == "MESH" and o.is_shadow_catcher:
            bpy.data.objects.remove(o)
    cam = sc.camera
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 2.0
    cam.location = (0, 0, 30)
    cam.rotation_euler = (0, 0, 0)
    px = round(2 * ro * 3)  # three pixels to a unit of the game's drawing
    sc.render.resolution_x = sc.render.resolution_y = px * 2  # rendered double and shrunk: there is no denoiser

    bright, face, dish = METALS[metal]
    mb = G.mat(bright, 0.22, metal=1.0)
    mf = G.textured(G.mat(face, 0.34, metal=1.0), 34, 0.02)
    md = G.textured(G.mat(dish, 0.44, metal=1.0), 26, 0.06)
    mh = G.mat("#120c1c", 0.5, metal=0.4)
    pts = []
    for i in range(n):
        a = i * step - math.pi / 2
        for da, rr in ((-0.3, ri), (-0.2, ro), (0.2, ro), (0.3, ri)):  # y points down in the page, up here
            pts.append((math.cos(a + da * step * 1.6) * rr * k, -math.sin(a + da * step * 1.6) * rr * k))
    body = G.prism(pts, 0.2, mf, (0, 0, -0.1), round_=0.055)  # prism rises from its foot: the face is at z = 0.1
    body.data.use_auto_smooth = True  # a flat face, round edges
    body.data.auto_smooth_angle = math.radians(32)
    z = 0.1
    G.ring((r - 3.4) * k, 1.1 * k, mb, (0, 0, z))
    G.ring(0.6 * r * k, 1.4 * k, mb, (0, 0, z + 0.004))
    beads = max(14, round(r * 0.9))
    for i in range(beads):
        a = 2 * math.pi * i / beads
        G.sphere(0.9 * k, mb, (0.665 * r * k * math.cos(a), 0.665 * r * k * math.sin(a), z), (1, 1, 0.8))
    G.cyl(0.56 * r * k, 0.04, md, (0, 0, z - 0.012), round_=0.012)
    G.ring(0.36 * r * k, 0.55 * k, mb, (0, 0, z + 0.006))
    G.cyl(max(0.2 * r, 5.5) * k, 0.07, mh, (0, 0, z), round_=0.025)  # the dark hub the tooth count is written on
    G.ring(max(0.2 * r, 5.5) * k, 0.9 * k, mb, (0, 0, z + 0.036))
    sc.render.filepath = os.path.join(OUT, "gear-%d-%s.png" % (n, metal))
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(sc.render.filepath)
    img.scale(px, px)
    img.filepath_raw = sc.render.filepath
    img.file_format = "PNG"
    img.save()
    print("rendered", n, metal, flush=True)


for name in names:
    n, metal = name.split("-")
    gear(int(n), metal)
