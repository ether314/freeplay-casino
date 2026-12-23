# The Chuck-a-luck cage, rendered: a brass wire barrel on two uprights with a crank, in two layers, so the three dice sit inside it. `back` holds the far wires, the
# end rings, the uprights and the crank; `front` holds only the wires and hoop arcs that pass over the top and under the bottom, clear of the dice. Art lane,
# 2026-12-23: the game showed its dice on a bare felt ring, with nothing to tumble them.
#
#   blender -b -P tools/assets/chuck-cage.py -- --out DIR [--samples 96]
#   python3 -I tools/assets/chuck-cage.py --web DIR      writes assets/pieces/chuck-cage-{back,front}.webp
#
# The picture is 374 by 136 CSS px at 2x: the .ck-dice row (358 by 110) with 8 px beside it and 13 px above and below (css/chuckcage.css).
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


W, H = 748, 272  # the written picture

if "--web" in argv:
    from PIL import Image

    src = opt("--web", "")
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "pieces")
    for layer in ("back", "front"):
        im = Image.open(os.path.join(src, f"cage-{layer}.png")).convert("RGBA").resize((W, H), Image.LANCZOS)
        path = os.path.join(out, f"chuck-cage-{layer}.webp")
        im.save(path, "WEBP", quality=66, alpha_quality=78, method=6)
        print(os.path.basename(path), im.size, os.path.getsize(path), "bytes")
    sys.exit(0)

import math  # noqa: E402

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

OUT = opt("--out", "/tmp/chuck-cage")
SAMPLES = int(opt("--samples", "96"))
os.makedirs(OUT, exist_ok=True)

HALF = 1.36          # the barrel's half length (the picture is 3.1 wide)
R_MID, R_END = 0.505, 0.3
WIRES = 16
HOOPS = (-0.52, 0.52)  # between the dice, never across one


def radius(x):
    return R_END + (R_MID - R_END) * math.sqrt(max(0.0, 1 - (x / HALF) ** 2))


def material(name, color, metal, rough, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    return m


def rod(points, thick, mat, closed=False):
    cu = bpy.data.curves.new("rod", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = thick
    cu.bevel_resolution = 5
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (*co, 1)
    sp.use_cyclic_u = closed
    ob = bpy.data.objects.new("rod", cu)
    bpy.context.collection.objects.link(ob)
    cu.materials.append(mat)


def ball(loc, r, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=48, ring_count=24, location=loc)
    ob = bpy.context.object
    ob.scale = scale
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()


def around(x, r, a):
    """A point of the circle of radius r round the axle at x: angle 0 is toward the viewer, 90 degrees is the top."""
    return (x, -r * math.cos(a), r * math.sin(a))


def build(layer):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.render.resolution_x, sc.render.resolution_y = W * 3 // 2, H * 3 // 2
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.9, 0.66, 0.5, 1)
    bg.inputs["Strength"].default_value = 0.42
    brass = material("brass", (0.95, 0.62, 0.18), 1.0, 0.2)
    deep = material("brass-deep", (0.7, 0.42, 0.09), 1.0, 0.28)
    wood = material("wood", (0.12, 0.028, 0.008), 0.0, 0.28, coat=1.0)

    for k in range(WIRES):
        a = 2 * math.pi * (k + 0.5) / WIRES
        front = math.cos(a) > 0
        clear = abs(math.sin(a)) > 0.8  # a near wire this high or low passes over or under the dice
        if (layer == "front") != (front and clear):
            continue
        if layer == "back" and front:
            continue
        pts = [around(-HALF + 2 * HALF * i / 48, radius(-HALF + 2 * HALF * i / 48), a) for i in range(49)]
        rod(pts, 0.0105, brass)
    for x in HOOPS:
        r = radius(x)
        if layer == "back":
            rod([around(x, r, math.pi / 2 + math.pi * i / 36) for i in range(37)], 0.014, deep)
        else:
            for lo, hi in ((56, 90), (270, 304)):
                rod([around(x, r, math.radians(lo + (hi - lo) * i / 12)) for i in range(13)], 0.014, brass)
    if layer == "back":
        for s in (-1, 1):
            x = s * HALF
            rod([around(x, R_END, 2 * math.pi * i / 72) for i in range(72)], 0.03, brass, closed=True)
            rod([around(x, R_END * 0.62, 2 * math.pi * i / 72) for i in range(72)], 0.012, deep, closed=True)
            for k in range(8):
                rod([(x, 0, 0), around(x, R_END, 2 * math.pi * k / 8)], 0.012, deep)
            ball((x, 0, 0), 0.075, brass, (0.8, 1, 1))
            # the upright that carries the axle, on a turned wooden foot
            ux = x + s * 0.09
            rod([(x, 0, 0), (ux, 0, 0)], 0.034, deep)
            rod([(ux, 0.02, 0.02), (ux, 0.02, -0.5)], 0.033, brass)
            ball((ux, 0.02, 0.0), 0.05, brass)
            ball((ux, 0.0, -0.515), 0.11, wood, (1.25, 1.25, 0.45))
        # the crank on the right end
        ax = HALF + 0.09
        rod([(ax, -0.02, 0), (ax + 0.07, -0.05, 0), (ax + 0.07, -0.08, -0.24)], 0.022, brass)
        ball((ax + 0.07, -0.08, -0.29), 0.05, wood, (0.9, 0.9, 1.5))

    def area(loc, size, energy, color=(1.0, 0.96, 0.9)):
        bpy.ops.object.light_add(type="AREA", location=loc)
        li = bpy.context.object
        li.data.energy = energy
        li.data.size = size
        li.data.color = color
        li.rotation_euler = Vector((-loc[0], -loc[1], -loc[2])).to_track_quat("-Z", "Y").to_euler()

    area((-1.8, -2.0, 1.8), 1.6, 70)
    area((1.9, -1.4, 0.4), 1.0, 26, (1.0, 0.75, 0.55))
    area((0.0, 1.2, 1.6), 2.4, 30, (0.75, 0.7, 1.0))
    tilt = math.radians(8)
    bpy.ops.object.camera_add(location=(0, -6 * math.cos(tilt), 6 * math.sin(tilt)))
    cam = bpy.context.object
    cam.rotation_euler = (math.radians(90) - tilt, 0, 0)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 3.1
    sc.camera = cam
    sc.render.filepath = os.path.join(OUT, f"cage-{layer}.png")
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)


for layer in ("back", "front"):
    build(layer)
