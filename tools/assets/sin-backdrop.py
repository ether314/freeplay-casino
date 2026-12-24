# The seven sin machines' stages (art lane, 2026-12-24, the owner: "use blender to make the assets hyper realistic for the casino"): a theater set in the
# sin's color. A sunburst wall, velvet drapes and a fringed valance, and the machine's own symbol (tools/assets/sins-symbols.py) on a gilded pedestal at
# each side. The middle stays calm: the reels, the win line's text and the controls sit on it. A wide window shows the whole set; a phone shows the middle.
#
# Run from the repo root:  blender -b -P tools/assets/sin-backdrop.py -- wrath assets/sin-backdrops/bg-sin-wrath-2400.png hd [--samples 48]
# (without `hd`: 1200 by 800). Then clean the render's grain, as this Blender has no denoiser (without it the copies need quality 100, ten times the bytes):
#   python3 -I tools/assets/sin-backdrop.py --clean assets/sin-backdrops/bg-sin-wrath-2400.png
# and then python3 tools/assets/sin-backdrop-webp.py --write for the widths css/scene.css asks for.
import importlib.util
import math
import os
import random
import sys



def clean(path, radius=4, strength=0.036, soften=1.8):
    """A guided filter (flat areas are averaged; edges, where the picture varies more than the grain, are kept), then a slight
    softness, as a camera focused on the machine would give its backdrop. Plain Python with Pillow and numpy."""
    import numpy as np
    from PIL import Image, ImageFilter

    def mean(a):
        pad = np.pad(a, ((radius + 1, radius), (radius + 1, radius)), mode="edge")
        sums = pad.cumsum(0).cumsum(1)
        k = 2 * radius + 1
        return (sums[k:, k:] - sums[:-k, k:] - sums[k:, :-k] + sums[:-k, :-k]) / (k * k)

    pixels = np.asarray(Image.open(path).convert("RGB"), dtype=np.float64) / 255
    guide = pixels @ np.array([0.299, 0.587, 0.114])
    mean_g = mean(guide)
    var = mean(guide * guide) - mean_g * mean_g
    out = np.empty_like(pixels)
    for c in range(3):
        channel = pixels[..., c]
        mean_c = mean(channel)
        a = (mean(guide * channel) - mean_g * mean_c) / (var + strength * strength)
        out[..., c] = mean(a) * guide + mean(mean_c - a * mean_g)
    picture = Image.fromarray(np.clip(out * 255 + 0.5, 0, 255).astype(np.uint8))
    picture.filter(ImageFilter.GaussianBlur(soften * picture.width / 2400)).save(path, optimize=True)


if "--clean" in sys.argv:
    clean(sys.argv[sys.argv.index("--clean") + 1])
    sys.exit(0)

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
HERE = os.path.dirname(os.path.abspath(__file__))
SAMPLES = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 48
words = [a for i, a in enumerate(argv) if a not in ("hd", "--samples") and (i == 0 or argv[i - 1] != "--samples")]
NAME = words[0] if words else "pride"
OUT = os.path.abspath(words[1] if len(words) > 1 else f"assets/sin-backdrops/bg-sin-{NAME}-1200.png")
W, H = (2400, 1600) if "hd" in argv else (1200, 800)


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


S = load("sin_symbols", "sins-symbols.py")
F = S.F  # the covers' helpers, already in symbol mode
rnd = random.Random(11)

# name: (the wall's middle, its edges, its rays, the velvet)
PALETTE = {
    "pride": ((0.16, 0.07, 0.4), (0.008, 0.003, 0.03), (0.07, 0.04, 0.15), (0.075, 0.018, 0.24)),
    "greed": ((0.016, 0.2, 0.095), (0.001, 0.014, 0.008), (0.025, 0.085, 0.04), (0.004, 0.095, 0.035)),
    "wrath": ((0.26, 0.035, 0.008), (0.018, 0.001, 0.001), (0.11, 0.022, 0.004), (0.19, 0.008, 0.004)),
    "envy": ((0.055, 0.19, 0.015), (0.004, 0.016, 0.002), (0.04, 0.09, 0.012), (0.035, 0.1, 0.006)),
    "sloth": ((0.012, 0.15, 0.17), (0.001, 0.012, 0.016), (0.012, 0.062, 0.07), (0.003, 0.07, 0.09)),
    "gluttony": ((0.19, 0.035, 0.15), (0.014, 0.002, 0.012), (0.09, 0.028, 0.072), (0.14, 0.01, 0.085)),
    "lust": ((0.26, 0.008, 0.055), (0.018, 0.001, 0.006), (0.105, 0.006, 0.032), (0.17, 0.002, 0.018)),
}
INNER, OUTER, RAY, VELVET = PALETTE[NAME]
FLOOR = -3.4


def sheet(name, columns, rows, point, mat, thickness=0.02):
    """A surface from a function of (u, v) in 0..1."""
    verts = [Vector(point(i / columns, k / rows)) for i in range(columns + 1) for k in range(rows + 1)]
    faces = [(i * (rows + 1) + k, (i + 1) * (rows + 1) + k, (i + 1) * (rows + 1) + k + 1, i * (rows + 1) + k + 1) for i in range(columns) for k in range(rows)]
    ob = F.mesh(name, verts, faces, mat)
    if thickness:
        solid = ob.modifiers.new("s", "SOLIDIFY")
        solid.thickness = thickness
    return ob


def pieces_of(before):
    return [ob for ob in set(bpy.data.objects) - before]


def stand(x, top, scale):
    """The machine's symbol, built by its own scene and set down on a pedestal."""
    before = set(bpy.data.objects)
    camera, world = bpy.context.scene.camera, bpy.context.scene.world
    F.rnd.seed(7)
    if NAME == "wrath":
        S.wrath()
    else:
        getattr(F, "scene_" + NAME)()
    bpy.context.scene.camera, bpy.context.scene.world = camera, world
    for ob in pieces_of(before):
        if ob.type in ("LIGHT", "CAMERA"):
            bpy.data.objects.remove(ob, do_unlink=True)
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    low, left, right = 1e9, 1e9, -1e9
    for ob in pieces_of(before):
        if ob.type != "MESH":  # measured on the mesh itself: a tilted piece's box reaches below it and would leave it floating
            continue
        shaped = ob.evaluated_get(graph)
        data = shaped.to_mesh()
        for v in data.vertices:
            p = ob.matrix_world @ v.co
            low, left, right = min(low, p.z), min(left, p.x), max(right, p.x)
        shaped.to_mesh_clear()
    scale = min(scale, 2.0 / max(0.01, right - left))
    hold = bpy.data.objects.new("on-pedestal", None)
    bpy.context.collection.objects.link(hold)
    for ob in pieces_of(before):
        if ob is not hold and ob.parent is None:
            ob.parent = hold
    hold.scale = (scale, scale, scale)
    hold.location = (x - (left + right) / 2 * scale, 0.1, top - low * scale)


for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
F.SAMPLES, F.WIDTH = SAMPLES, W
F.studio((0, 0, 0), 12.0, lens=70, pitch=5)
scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y = W, H
scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.42
F.backdrop(3.2, tuple(c * 0.85 for c in INNER), OUTER, tuple(c * 0.6 for c in RAY), centre=(0, 0.5), rays=28)

gold = F.material("gold", (1.0, 0.64, 0.13), 0.26, metal=1.0)
bright = F.material("bright", (1.0, 0.76, 0.28), 0.14, metal=1.0)
velvet = F.material("velvet", VELVET, 0.86, sheen=0.55)
velvet.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.2
floor = F.material("floor", tuple(c * 0.05 for c in INNER), 0.14)
floor.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.22
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, FLOOR))
F.link(bpy.context.object, floor, smooth=False)

for side in (-1, 1):
    def drape(u, v, side=side):
        z = FLOOR + v * 7.9
        gathered = math.exp(-((z + 0.9) / 1.25) ** 2)  # drawn back by the tie
        inner = 4.75 + 1.0 * gathered - 0.25 * max(0.0, z - 1.5) / 3.0
        x = inner + (7.4 - inner) * u
        fold = (0.34 - 0.14 * gathered) * math.sin(u * 31 + 0.6 * math.sin(z * 0.9)) + 0.05 * math.sin(u * 77 + z * 2.0)
        return (side * x, 1.7 + fold, z)

    sheet("drape", 150, 60, drape, velvet)
    F.tube("tie", [Vector((side * (5.75 + 1.7 * k / 20), 1.28, -0.9 - 0.16 * math.sin(math.pi * k / 20))) for k in range(21)], [0.075] * 21, gold, seg=16)
    F.sphere((side * 5.73, 1.24, -0.9), 0.17, bright)
    F.tube("tassel", [Vector((side * 5.73, 1.22, -0.98)), Vector((side * 5.73, 1.2, -1.25)), Vector((side * 5.73, 1.2, -1.62))], [0.055, 0.1, 0.16], gold, seg=20)


def scallop(u):
    x = -7.4 + 14.8 * u
    return x, 3.28 - 0.36 * abs(math.sin(x * 1.25))


def valance(u, v):
    x, low = scallop(u)
    return (x, 1.0 + 0.17 * math.sin(u * 118) * (1 - v * 0.5), low + v * (4.9 - low))


sheet("valance", 420, 12, valance, velvet)
F.tube("braid", [Vector((scallop(i / 280)[0], 0.8, scallop(i / 280)[1] + 0.03)) for i in range(281)], [0.05] * 281, gold, seg=12)
for i in range(190):  # the fringe
    x, z = scallop((i + 0.5) / 190)
    F.tube("fringe", [Vector((x, 0.8, z)), Vector((x, 0.8, z - 0.2))], [0.018, 0.026], gold, seg=8)

for side in (-1, 1):
    x = side * 4.95
    profile = [(0.0, 0.0), (0.82, 0.0), (0.84, 0.16), (0.62, 0.24), (0.52, 0.42), (0.47, 1.34), (0.56, 1.46), (0.78, 1.56), (0.8, 1.72), (0.0, 1.72)]
    body = F.lathe("pedestal", profile, F.material("marble", tuple(min(1.0, c * 0.35 + 0.012) for c in VELVET), 0.16, coat=0.8), seg=96)
    body.location = (x, 0.1, FLOOR)
    for z, r in ((0.16, 0.83), (0.42, 0.53), (1.34, 0.49), (1.72, 0.8)):
        F.ring((x, 0.1, FLOOR + z), r, 0.045, gold)
    for k in range(14):  # flutes
        a = -math.pi / 2 + (k - 6.5) * 0.23
        F.tube("flute", [Vector((x + 0.515 * math.cos(a), 0.1 + 0.515 * math.sin(a), FLOOR + 0.48)), Vector((x + 0.468 * math.cos(a), 0.1 + 0.468 * math.sin(a), FLOOR + 1.3))], [0.022, 0.02], gold, seg=8)
    stand(x, FLOOR + 1.76, 0.82)

master = F.coin_master(gold, bright, r=0.24)
for side in (-1, 1):
    for x, y, n in ((3.85, -0.6, 4), (4.15, -0.95, 2), (5.95, -0.5, 3), (5.6, -0.95, 1), (3.5, -0.3, 1)):
        for i in range(n):
            F.put_coin(master, Vector((side * x + rnd.uniform(-0.03, 0.03), y, FLOOR + 0.045 + i * 0.078)), F.euler(0, 0, rnd.uniform(0, 6.3)))
F.drop(master)

spark = F.material("spark", tuple(min(1.0, c * 3 + 0.25) for c in RAY), 0.4, emit=1.6)
for i in range(90):  # motes in the air, mostly to the sides
    x = rnd.choice((-1, 1)) * rnd.uniform(2.6, 5.9)
    F.sphere((x, rnd.uniform(2.3, 3.0), rnd.uniform(-1.8, 3.0)), rnd.uniform(0.006, 0.026), spark)

for side in (-1, 1):
    F.area((side * 2.2, -4.0, 1.8), 1.6, 190, (1.0, 0.92, 0.8), (side * 5.4, 1.4, -1.2)).data.shape = "DISK"
    F.area((side * 6.8, -1.2, 3.4), 1.2, 130, (1.0, 0.84, 0.6), (side * 4.9, 0.2, -1.4)).data.shape = "DISK"
F.area((0, -5.0, 6.0), 4.0, 140, (0.92, 0.92, 1.0), (0, 1.0, 0)).data.shape = "DISK"

scene.cycles.samples = SAMPLES
scene.cycles.filter_width = 1.4
scene.render.image_settings.color_mode = "RGB"
scene.render.film_transparent = False
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("wrote", OUT)
