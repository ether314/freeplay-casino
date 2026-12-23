# The stones of Gem Breaker (its bricks) and Gem Stack (its slabs), and Gem Breaker's paddle, rendered: a long emerald cut in a thin gold bezel, seen from above, in six
# colors. Art lane, 2026-12-23: both games drew plain gradient bars.
#
#   blender -b -P tools/assets/gem-bars.py -- --out DIR [--samples 96]
#   python3 -I tools/assets/gem-bars.py --sheets DIR
#
# The first call writes one PNG a stone (bar-<k>.png, slab-<k>.png) and paddle.png; the second joins them into assets/pieces/gem-bars.webp (six bricks side by side,
# 120 by 56 each), assets/pieces/gem-slabs.webp (six slabs one over another, 408 by 90 each) and assets/pieces/gem-paddle.webp (264 by 42).
# The order is the games' own color order: ruby, topaz, emerald, aquamarine, amethyst, pink sapphire.
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


COUNT = 6
BAR, SLAB, PADDLE = (120, 56), (408, 90), (264, 42)

if "--sheets" in argv:
    from PIL import Image

    src = opt("--sheets", "")
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "pieces")

    def part(name, size):
        return Image.open(os.path.join(src, name + ".png")).convert("RGBA").resize(size, Image.LANCZOS)

    bars = Image.new("RGBA", (BAR[0] * COUNT, BAR[1]))
    slabs = Image.new("RGBA", (SLAB[0], SLAB[1] * COUNT))
    for k in range(COUNT):
        bars.paste(part(f"bar-{k}", BAR), (k * BAR[0], 0))
        slabs.paste(part(f"slab-{k}", SLAB), (0, k * SLAB[1]))
    for name, im in (("gem-bars", bars), ("gem-slabs", slabs), ("gem-paddle", part("paddle", PADDLE))):
        path = os.path.join(out, name + ".webp")
        im.save(path, "WEBP", quality=82, alpha_quality=90, method=6)
        print(name + ".webp", im.size, os.path.getsize(path), "bytes")
    sys.exit(0)

import math  # noqa: E402

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

OUT = opt("--out", "/tmp/gem-bars")
SAMPLES = int(opt("--samples", "96"))
os.makedirs(OUT, exist_ok=True)

# linear base colors, in the games' order
STONES = [(0.62, 0.012, 0.035), (0.95, 0.46, 0.008), (0.006, 0.44, 0.13), (0.03, 0.46, 0.66), (0.2, 0.05, 0.62), (0.82, 0.07, 0.34)]


def fresh(size):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.render.resolution_x, sc.render.resolution_y = size[0] * 2, size[1] * 2
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.78, 0.76, 0.9, 1)
    bg.inputs["Strength"].default_value = 0.3
    return sc


def material(name, color, metal, rough, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.02
    if emit:
        b.inputs["Emission Color"].default_value = (*color, 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


def area(loc, size, energy, color=(1.0, 0.98, 0.95)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    li = bpy.context.object
    li.data.energy = energy
    li.data.size = size
    li.data.color = color
    li.rotation_euler = Vector((-loc[0], -loc[1], -loc[2])).to_track_quat("-Z", "Y").to_euler()


def camera(width):
    bpy.ops.object.camera_add(location=(0, 0, 6))
    cam = bpy.context.object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = width
    bpy.context.scene.camera = cam


def mesh(name, verts, faces, mats, idx, bevel=0.0):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for m in mats:
        me.materials.append(m)
    for p, i in zip(me.polygons, idx):
        p.material_index = i
        p.use_smooth = False
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if bevel:
        bv = ob.modifiers.new("bevel", "BEVEL")
        bv.width = bevel
        bv.segments = 3
    return ob


def clipped(w, h, c, z):
    """A rectangle of half size w by h with its corners cut: bottom edge first, then anticlockwise."""
    return [(-w + c, -h, z), (w - c, -h, z), (w, -h + c, z), (w, h - c, z), (w - c, h, z), (-w + c, h, z), (-w, h - c, z), (-w, -h + c, z)]


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)


def stone(base, size, path):
    fresh(size)
    aspect = size[0] / size[1]
    W, H = aspect * 0.5, 0.5  # half the picture: the stone and its bezel fill it
    b = 0.055  # the bezel
    w, h = W - 0.012 - b, H - 0.012 - b
    mix = lambda t: tuple(c + (1 - c) * t for c in base)
    dim = lambda t: tuple(c * t for c in base)
    tones = [(mix(0.55), 0.55), (base, 0.18), (dim(0.55), 0.06), (mix(0.2), 0.32), (dim(0.32), 0.02), (dim(0.8), 0.12), (mix(0.82), 0.85)]
    mats = [material(f"s{i}", c, 0.55, 0.04, e) for i, (c, e) in enumerate(tones)]
    steps = [(0.0, 0.03), (0.11, 0.17), (0.21, 0.25), (0.29, 0.28)]
    cut = 0.2
    verts = [v for inset, z in steps for v in clipped(w - inset, h - inset, max(0.03, cut - inset * 0.55), z)]
    # sides 0..7: bottom, bottom right corner, right, top right corner, top, top left corner, left, bottom left corner; the light is up and to the left
    by_row = [(4, 2, 5, 3, 0, 6, 3, 1), (2, 4, 1, 0, 3, 0, 5, 2), (5, 2, 3, 3, 1, 3, 1, 4)]
    faces, idx = [], []
    for r in range(3):
        for i in range(8):
            j = (i + 1) % 8
            faces.append((r * 8 + i, r * 8 + j, (r + 1) * 8 + j, (r + 1) * 8 + i))
            idx.append(by_row[r][i])
    # the table: the pavilion's facets showing through as a row of pointed lozenges
    tw, th, zt = w - steps[-1][0], h - steps[-1][0], steps[-1][1]
    n = 3 if aspect < 3 else 6
    start = len(verts)
    xs = [-tw + 2 * tw * i / n for i in range(n + 1)]
    verts += [(x, -th, zt) for x in xs] + [(x, th, zt) for x in xs] + [((xs[i] + xs[i + 1]) / 2, 0.0, zt) for i in range(n)]
    for i in range(n):
        bl, br, tl, tr, m = start + i, start + i + 1, start + n + 1 + i, start + n + 2 + i, start + 2 * (n + 1) + i
        faces += [(bl, br, m), (br, tr, m), (tr, tl, m), (tl, bl, m)]
        idx += [(5, 1)[i % 2], (2, 4)[i % 2], (3, 0)[i % 2], (1, 3)[i % 2]]
    mesh("stone", verts, faces, mats, idx)
    # the bezel: a gold rim round the girdle
    gold = material("gold", (1.0, 0.66, 0.16), 0.9, 0.22)
    rim = clipped(w + b, h + b, cut + b * 0.55, 0.0) + clipped(w, h, cut, 0.0) + clipped(w + b, h + b, cut + b * 0.55, 0.09) + clipped(w, h, cut, 0.09)
    rf = []
    for i in range(8):
        j = (i + 1) % 8
        rf += [(16 + i, 16 + j, 24 + j, 24 + i), (i, j, 16 + j, 16 + i), (24 + i, 24 + j, 8 + j, 8 + i)]
    mesh("bezel", rim, rf, [gold], [0] * len(rf), bevel=0.018)
    for x in (-W * 0.55, W * 0.62):  # two glints
        gl = material("glint", (1.0, 1.0, 0.96), 0.0, 0.5, 2.6)
        r, t = 0.15 if x < 0 else 0.09, 0.016
        pts = [(x + r, 0), (x + t, t), (x, r), (x - t, t), (x - r, 0), (x - t, -t), (x, -r), (x + t, -t)]
        y = h * 0.52 if x < 0 else -h * 0.45
        mesh("glint", [(px, py + y, 0.34) for px, py in pts], [tuple(range(8))], [gl], [0])
    area((-W * 0.9, 1.6, 1.7), 1.0, 30)
    area((W * 0.8, -1.4, 1.4), 0.9, 12, (0.85, 0.9, 1.0))
    area((W * 0.3, 0.9, 1.2), 0.5, 9)
    camera(2 * W)
    render(path)


def paddle(path):
    fresh(PADDLE)
    bg = bpy.context.scene.world.node_tree.nodes["Background"]  # a warm room round the rod, or the gold between the strips turns olive
    bg.inputs["Color"].default_value = (1.0, 0.62, 0.36, 1)
    bg.inputs["Strength"].default_value = 0.55
    aspect = PADDLE[0] / PADDLE[1]
    W = aspect * 0.5
    gold = material("gold", (1.0, 0.7, 0.17), 1.0, 0.24)
    deep = material("deep", (0.85, 0.52, 0.08), 1.0, 0.2)
    ruby = material("ruby", (0.6, 0.012, 0.04), 0.5, 0.04, 0.2)

    def cyl(r, depth, x, m, bevel):
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=64, location=(x, 0, 0), rotation=(0, math.pi / 2, 0))
        ob = bpy.context.object
        ob.data.materials.append(m)
        bv = ob.modifiers.new("bevel", "BEVEL")
        bv.width = bevel
        bv.segments = 3

    cyl(0.36, 2 * W - 0.9, 0.0, gold, 0.03)
    for s in (-1, 1):
        cyl(0.47, 0.34, s * (W - 0.34), deep, 0.09)
        cyl(0.42, 0.07, s * (W - 0.56), gold, 0.02)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.2, location=(s * (W - 0.34), 0, 0.45))
        bpy.context.object.data.materials.append(ruby)
    def strip(loc, height, energy, color=(1.0, 0.98, 0.92)):
        """A long soft box beside the rod: a round metal shows it as a bright line along its length."""
        area(loc, 2.6 * W, energy, color)
        li = bpy.context.object.data
        li.shape = "RECTANGLE"
        li.size_y = height

    strip((0.0, 1.3, 1.3), 0.55, 62)
    strip((0.0, 0.05, 2.2), 0.3, 12)
    strip((0.0, -1.5, 0.35), 0.5, 34, (1.0, 0.62, 0.25))
    camera(2 * W)
    render(path)


for k, base in enumerate(STONES):
    stone(base, BAR, os.path.join(OUT, f"bar-{k}.png"))
    stone(base, SLAB, os.path.join(OUT, f"slab-{k}.png"))
paddle(os.path.join(OUT, "paddle.png"))
