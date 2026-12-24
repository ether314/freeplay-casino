# The daily chest and the level rank coins (art lane, 2026-12-24). A walnut chest bound in brass, shut, and open on a heap of gold and silver
# (coins and bars from tools/assets/bullion.py); and one struck coin for each level title, copper, silver and gold, with the title round its rim.
# css/chestskin.css shows them on the lobby strip and the progress page.
#
#   blender -b -P tools/assets/chest.py -- --out DIR [--names chest-open,rank-5] [--samples 96]     (renders DIR/<name>.png, transparent)
#   python3 -I tools/assets/chest.py --web DIR [--names a,b]                                      (writes assets/chest/<name>.webp)
import math
import os
import random
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
# js/features/levels.js LEVEL_TITLES: level, title as struck, metal, emblem
RANKS = [(1, "NEWCOMER", "copper", "B"), (3, "REGULAR", "copper", "star"), (5, "FLOOR HAND", "silver", "B"), (8, "TABLE VETERAN", "silver", "star"),
         (10, "FLOOR BOSS", "gold", "B"), (15, "FLOOR CAPTAIN", "gold", "star"), (20, "PIT BOSS", "silver", "crown"), (30, "HOUSE LEGEND", "gold", "crown"),
         (40, "GRAND MASTER", "gold", "crown")]
CHEST = (360, 300)  # 3 device pixels to a CSS pixel of the 120 by 100 it fills
COIN = 132  # 3.3 to the 40 px coin of the rank ladder
NAMES = ["chest-closed", "chest-open"] + ["rank-%d" % r[0] for r in RANKS]


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


names = arg("--names", ",".join(NAMES)).split(",")

if "--web" in sys.argv:
    src = arg("--web", "")
    out = os.path.join(ROOT, "assets", "chest")
    os.makedirs(out, exist_ok=True)
    for name in names:
        dst = os.path.join(out, name + ".webp")
        png = os.path.join(src, name + ".png")
        if name.startswith("chest-"):  # the floor's shadow runs to the frame and shows as a box: fade it to an oval pool under the chest
            import numpy as np
            from PIL import Image

            px = np.array(Image.open(png).convert("RGBA")).astype(np.float32)
            h, w = px.shape[:2]
            a = px[..., 3]
            ys, xs = np.nonzero(a >= 235)
            cx, cy = (xs.min() + xs.max()) / 2.0, ys.max() - 0.17 * (ys.max() - ys.min())
            rx, ry = 0.66 * (xs.max() - xs.min()), 0.36 * (ys.max() - ys.min())
            yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
            t = np.clip((1.0 - np.hypot((xx - cx) / rx, (yy - cy) / ry)) / 0.45, 0, 1)
            low = np.clip((h - 1 - yy) / (0.07 * h), 0, 1)  # and to nothing before the bottom edge
            pool = t * t * (3 - 2 * t) * low * low * (3 - 2 * low)
            shade = (a < 235) & (px[..., :3].max(axis=2) < 40)  # black and see-through: the shadow, not the chest's own soft edges
            a[shade] = (np.clip(a - 14, 0, None) * 255 / 241 * pool)[shade]
            png = os.path.join(src, name + "-faded.png")
            Image.fromarray(np.clip(px + 0.5, 0, 255).astype(np.uint8), "RGBA").save(png)
        subprocess.run(["cwebp", "-q", "88", "-alpha_q", "100", "-sharp_yuv", "-m", "6", "-quiet", png, "-o", dst], check=True)
        print(name + ".webp", os.path.getsize(dst), "bytes")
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
B.METALS["copper"] = ("#f4a878", "#b4603a", "#3c1a0a")
OUT = arg("--out", "/tmp/chest")
G.SAMPLES = int(arg("--samples", "96"))
os.makedirs(OUT, exist_ok=True)

X, Y, H, T = 1.35, 0.82, 1.0, 0.11  # half width, half depth, height of the body, thickness of its boards
LID = 0.62  # the lid's height over the body


def bake(root, name):
    """One mesh of a token's many parts, so a heap of two hundred coins costs two."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    bm, mats = bmesh.new(), []
    for part in list(root.children):
        me = bpy.data.meshes.new_from_object(part.evaluated_get(dg))
        me.transform(part.matrix_world)
        for poly in me.polygons:
            m = me.materials[poly.material_index]
            if m not in mats:
                mats.append(m)
        index = [mats.index(m) for m in me.materials]
        for poly in me.polygons:
            poly.material_index = index[poly.material_index]
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    out = bpy.data.meshes.new(name)
    for m in mats:
        out.materials.append(m)
    bm.to_mesh(out)
    bm.free()
    out.use_auto_smooth = True
    out.auto_smooth_angle = math.radians(38)
    for part in list(root.children):
        bpy.data.objects.remove(part)
    bpy.data.objects.remove(root)
    return out


def put(mesh, loc, rot, r):
    o = G.link(bpy.data.objects.new("coin", mesh))
    return G.place(o, loc, rot, (r, r, r))


def lid_mesh(rx, ry, rz, material, x0=-X, inner=False):
    """A barrel: half an ellipse in y, z (ry by rz), run along x from x0 to -x0, with its two ends closed. Built with the hinge line at y = ry."""
    n = 36
    bm = bmesh.new()
    pts = [(-ry * math.cos(math.pi * i / n) - ry, rz * math.sin(math.pi * i / n)) for i in range(n + 1)]  # y from -2ry (front) to 0 (hinge)
    a = [bm.verts.new((x0, y, z)) for y, z in pts]
    b = [bm.verts.new((-x0 if x0 < 0 else x0 + rx, y, z)) for y, z in pts]
    for i in range(n):
        bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
    bm.faces.new(a)
    bm.faces.new(list(reversed(b)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return G.obj_from_bm(bm, "lid", material, angle=40)


def band(x, width, ry, rz, material):
    """A strap bent over the lid at x."""
    n = 36
    bm = bmesh.new()
    rows = []
    for dx in (-width / 2, width / 2):
        rows.append([bm.verts.new((x + dx, -(ry + 0.03) * math.cos(math.pi * i / n) - ry, (rz + 0.03) * math.sin(math.pi * i / n))) for i in range(n + 1)])
    for i in range(n):
        bm.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    o = G.obj_from_bm(bm, "band", material, angle=50)
    mod = o.modifiers.new("thick", "SOLIDIFY")
    mod.thickness, mod.offset = 0.035, 0
    return o


def chest(opened):
    wood = G.textured(G.mat("#6a3414", 0.34, coat=0.45), 2.6, 0.08, ("#48200a", "#86461c"), (0.22, 2.4, 2.4))
    groove = G.mat("#1e0d04", 0.6)
    brass = G.textured(G.mat("#e2ae40", 0.24, metal=1.0), 30, 0.03)
    dark = G.mat("#3a2404", 0.4, metal=1.0)
    velvet = G.textured(G.mat("#3b1052", 0.8, spec=0.25), 40, 0.25)

    # the body: a floor and four walls, lined with velvet
    G.box((2 * X, 2 * Y, T), wood, (0, 0, T / 2), round_=0.02)
    for y in (-Y + T / 2, Y - T / 2):
        G.box((2 * X, T, H), wood, (0, y, H / 2), round_=0.03)
    for x in (-X + T / 2, X - T / 2):
        G.box((T, 2 * Y - 2 * T, H), wood, (x, 0, H / 2), round_=0.03)
    for y in (-Y + T + 0.006, Y - T - 0.006):
        G.box((2 * X - 2 * T, 0.012, H - T - 0.06), velvet, (0, y, H / 2 + 0.02), round_=0)
    for z in (0.37, 0.69):  # the joints between the boards
        G.box((2 * X + 0.006, 2 * Y + 0.006, 0.022), groove, (0, 0, z), round_=0)

    def rivet(x, y, z):
        G.sphere(0.037, brass, (x, y, z), (1, 1, 1))

    for x in (-0.86, 0.86):  # straps down the front and back
        for s in (-1, 1):
            G.box((0.2, 0.05, H), brass, (x, s * (Y + 0.012), H / 2), round_=0.014)
        for z in (0.16, 0.52, 0.86):
            rivet(x, -Y - 0.045, z)
    for x in (-X, X):  # corner irons
        for y in (-Y, Y):
            G.box((0.19, 0.19, H + 0.01), brass, (x - math.copysign(0.07, x), y - math.copysign(0.07, y), H / 2), round_=0.035)
            for z in (0.14, 0.5, 0.86):
                rivet(x - math.copysign(0.07, x), y + math.copysign(0.028, y), z)
    for z, h in ((0.05, 0.1), (H - 0.045, 0.09)):  # a band round the foot and one round the mouth
        for y in (-Y - 0.014, Y + 0.014):
            G.box((2 * X + 0.04, 0.05, h), brass, (0, y, z), round_=0.014)
        for x in (-X - 0.014, X + 0.014):
            G.box((0.05, 2 * Y + 0.04, h), brass, (x, 0, z), round_=0.014)

    # the lock: a plate with the floor's crown, and its keyhole
    G.box((0.46, 0.07, 0.48), brass, (0, -Y - 0.035, 0.66), round_=0.09)
    emblem = G.link(bpy.data.objects.new("emblem", None))
    for o in B.crown(G, dark, 0.0, 0.42, 0.0, 0.035):
        o.parent = emblem
    G.place(emblem, (0, -Y - 0.078, 0.74), (90, 0, 0))
    G.cyl(0.052, 0.03, dark, (0, -Y - 0.075, 0.58), (90, 0, 0), round_=0.006)
    G.box((0.038, 0.03, 0.11), dark, (0, -Y - 0.075, 0.52), round_=0.006)

    # the lid, hung on its back edge
    parts = [lid_mesh(0, Y, LID, wood)]
    lining = lid_mesh(0, Y - 0.1, LID - 0.1, velvet, x0=-X + 0.1)  # seen from below once the lid is up
    lining.location = (0, -0.1, -0.012)
    parts.append(lining)
    for x in (-0.86, 0.86, -X + 0.09, X - 0.09):
        w = 0.2 if abs(x) < 1 else 0.19
        parts.append(band(x, w, Y, LID, brass))
        for i in (5, 12, 18, 24, 31):
            a = math.pi * i / 36
            parts.append(G.sphere(0.037, brass, (x, -(Y + 0.055) * math.cos(a) - Y, (LID + 0.055) * math.sin(a))))
    for y in (-0.02, -2 * Y + 0.02):
        parts.append(G.box((2 * X + 0.05, 0.08, 0.09), brass, (0, y, 0.02), round_=0.018))
    parts.append(G.box((0.2, 0.06, 0.24), brass, (0, -2 * Y - 0.03, -0.03), round_=0.04))  # the hasp
    hinge = G.link(bpy.data.objects.new("hinge", None))
    for o in parts:
        o.parent = hinge
    if opened:
        # the underside of a shut barrel is one flat board: open, it is a velvet panel framed by the lid's edge
        under = G.box((2 * X - 0.2, 2 * Y - 0.22, 0.02), velvet, (0, -Y, -0.022), round_=0)
        under.parent = hinge
        frame = [G.box((2 * X, 0.11, 0.05), wood, (0, y, -0.02), round_=0.012) for y in (-0.055, -2 * Y + 0.055)]
        frame += [G.box((0.11, 2 * Y - 0.22, 0.05), wood, (x, -Y, -0.02), round_=0.012) for x in (-X + 0.055, X - 0.055)]
        for o in frame:
            o.parent = hinge
        inlay = G.link(bpy.data.objects.new("inlay", None))  # a gold crown in a ring on the lining
        for o in B.crown(G, brass, 0.0, 0.66, -0.02, 0.03) + [G.ring(0.4, 0.014, brass)]:
            o.parent = inlay
        G.place(inlay, (0, -Y, -0.034), (180, 0, 0))
        inlay.parent = hinge
    G.place(hinge, (0, Y, H + 0.03), (-104 if opened else 0, 0, 0))
    if opened:
        treasure()


def treasure():
    rnd = random.Random(11)
    gold = bake(B.token(G, "gold", "B"), "gold-coin")
    silver = bake(B.token(G, "silver", "star"), "silver-coin")
    # under the coins, a bed of old gold so no gap shows the floor
    G.box((2 * X - 0.3, 2 * Y - 0.3, 0.5), G.textured(G.mat("#b07c18", 0.42, metal=1.0), 9, 0.9), (0, 0, 0.42), round_=0.1)

    def mound(x, y):
        return 0.66 + 0.5 * max(0.0, 1 - (x / 1.22) ** 2) * max(0.0, 1 - (y / 0.72) ** 2)

    for layer, count, sink, tilt in ((0, 190, 0.17, 24), (1, 150, 0.0, 30)):
        for i in range(count):
            x, y = rnd.uniform(-1.08, 1.08), rnd.uniform(-0.55, 0.55)
            r = rnd.uniform(0.17, 0.22)
            mesh = silver if rnd.random() < 0.2 else gold
            put(mesh, (x, y, mound(x, y) - sink + rnd.uniform(-0.03, 0.05)), (rnd.uniform(-tilt, tilt), rnd.uniform(-tilt, tilt), rnd.uniform(0, 360)), r)
    B.ingot(G, (-0.52, 0.18, 1.0), (6, -20, 24), 0.34)
    B.ingot(G, (0.62, 0.12, 0.96), (-4, 16, -30), 0.34)
    B.ingot(G, (0.1, 0.34, 1.06), (8, 4, 4), 0.3)
    put(gold, (0.05, -0.3, 1.34), (68, 0, -10), 0.34)  # one stood on its rim at the front of the heap
    put(silver, (-0.66, -0.34, 1.12), (56, 8, 22), 0.26)
    # spilled in front of the chest
    for x, y, z, rx, ry, rz, r, m in ((-1.05, -1.2, 0.04, 0, 0, 20, 0.25, gold), (-0.72, -1.34, 0.04, 0, 0, 80, 0.22, silver), (-0.9, -1.26, 0.1, 6, -10, 40, 0.23, gold),
                                      (0.98, -1.18, 0.04, 0, 0, -30, 0.24, gold), (1.26, -1.04, 0.2, 74, 0, -38, 0.22, gold), (0.64, -1.38, 0.04, 0, 0, 55, 0.2, silver)):
        put(m, (x, y, z), (rx, ry, rz), r)
    for x, y, z, r in ((-0.85, -0.5, 1.45, 0.17), (0.6, -0.4, 1.5, 0.12), (0.15, 0.0, 1.82, 0.09), (1.05, -1.1, 0.5, 0.09)):
        B.sparkle(G, x, y, z, r)


def shoot(name, w, h):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = w * 2, h * 2
    sc.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(sc.render.filepath)
    img.scale(w, h)
    img.filepath_raw = sc.render.filepath
    img.file_format = "PNG"
    img.save()
    print("rendered", name, flush=True)


for name in names:
    if name.startswith("chest-"):
        # one view for both, so the chest stays put when it opens
        G.studio(27, 4.95, (0, -0.05, 1.11))
        holder = G.link(bpy.data.objects.new("turn", None))
        before = set(bpy.context.scene.collection.objects)
        chest(name == "chest-open")
        for o in set(bpy.context.scene.collection.objects) - before:
            if o.parent is None:
                o.parent = holder
        holder.rotation_euler = (0, 0, math.radians(-16))
        shoot(name, *CHEST)
    else:
        level, title, metal, motif = RANKS[[r[0] for r in RANKS].index(int(name[5:]))]
        G.studio(90, 2.1, (0, 0, 0))
        for o in list(bpy.context.scene.collection.objects):
            if o.type == "MESH" and o.is_shadow_catcher:
                bpy.data.objects.remove(o)
        cam = bpy.context.scene.camera
        cam.data.type, cam.data.ortho_scale = "ORTHO", 2.08
        if level == 40:  # the top rank is struck in two metals: a gold heart in a silver rim
            B.token(G, "silver", motif, (title, "LEVEL %d" % level))
            B.token(G, metal, motif, ("", ""), loc=(0, 0, 0.11), radius=0.6)
        else:
            B.token(G, metal, motif, (title, "LEVEL %d" % level))
        shoot(name, COIN, COIN)
