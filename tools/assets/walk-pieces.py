# The pieces of the three thin strips, rendered: the stepping slabs of Random Walk and Edge Walk (dark slate, ivory marble, engraved gold plate) and the glossy red, blue and smoked-glass balls of Two From the Bag.
# Art lane, 2026-12-15, queue item 14: the old strips were flat colored boxes drawn by inline styles inside the games.
#
#   blender -b -P tools/assets/walk-pieces.py -- --out DIR --kind slab --w 64 --h 64 --r 12 --tag sq [--scale 2] [--samples 64] [--ss 2]
#   blender -b -P tools/assets/walk-pieces.py -- --out DIR --kind slab --w 44 --h 48 --r 10 --tag cell
#   blender -b -P tools/assets/walk-pieces.py -- --out DIR --kind ball --w 64 --h 64 --tag ball
#
# --w/--h are the element's size in CSS pixels, --scale how many picture pixels per CSS pixel. The slab or ball fills the picture edge to edge so css/walkskin.css can lay each over the box the game sizes.
# One PNG per piece (RGBA): slab-dark, slab-ivory, slab-gold, or ball-red, ball-blue, ball-dark. tools/assets/walk-pieces-finish.py joins each family into one sheet.
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/walk-pieces")
KIND = opt("--kind", "slab")
W = float(opt("--w", "64"))
H = float(opt("--h", "64"))
R = float(opt("--r", "12"))
TAG = opt("--tag", KIND)
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "64"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)

PX = SCALE * SS


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.render.resolution_x = int(round(W * PX))
    sc.render.resolution_y = int(round(H * PX))
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    return sc


def principled(m):
    return m.node_tree.nodes["Principled BSDF"]


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m


def noise_bump(m, scale, strength, aniso=(1, 1, 1), detail=6.0):
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale * aniso[0], scale * aniso[1], scale * aniso[2])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Detail"].default_value = detail
    nz.inputs["Roughness"].default_value = 0.6
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], principled(m).inputs["Normal"])
    return nz


def slate():
    m = new_mat("slate")
    b = principled(m)
    b.inputs["Base Color"].default_value = (0.04, 0.034, 0.085, 1)
    b.inputs["Roughness"].default_value = 0.52
    b.inputs["Coat Weight"].default_value = 0.18
    b.inputs["Coat Roughness"].default_value = 0.2
    noise_bump(m, 14.0, 0.5)
    # a second, coarser mottling in the color itself
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (3.5, 3.5, 3.5)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Detail"].default_value = 5.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.03, 0.026, 0.07, 1)
    ramp.color_ramp.elements[1].color = (0.06, 0.052, 0.12, 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


def marble():
    m = new_mat("marble")
    b = principled(m)
    b.inputs["Roughness"].default_value = 0.24
    b.inputs["Coat Weight"].default_value = 0.55
    b.inputs["Coat Roughness"].default_value = 0.06
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.8, 1.8, 1.8)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 1.25
    nz.inputs["Detail"].default_value = 3.0
    nz.inputs["Roughness"].default_value = 0.55
    nz.inputs["Distortion"].default_value = 0.35
    sub = nt.nodes.new("ShaderNodeMath")
    sub.operation = "SUBTRACT"
    sub.inputs[1].default_value = 0.5
    ab = nt.nodes.new("ShaderNodeMath")
    ab.operation = "ABSOLUTE"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.42, 0.34, 0.2, 1)   # the vein
    ramp.color_ramp.elements[1].position = 0.028
    ramp.color_ramp.elements[1].color = (0.80, 0.76, 0.64, 1)  # the stone
    e = ramp.color_ramp.elements.new(0.2)
    e.color = (0.86, 0.82, 0.71, 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], sub.inputs[0])
    nt.links.new(sub.outputs["Value"], ab.inputs[0])
    nt.links.new(ab.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    noise_bump(m, 30.0, 0.06)
    return m


def gold():
    m = new_mat("gold")
    b = principled(m)
    b.inputs["Base Color"].default_value = (1.0, 0.78, 0.2, 1)
    b.inputs["Metallic"].default_value = 0.85
    b.inputs["Roughness"].default_value = 0.36
    noise_bump(m, 6.0, 0.14, aniso=(1, 70, 1), detail=3.0)  # brushed: the noise stretched along one axis
    return m


def rounded_slab(name, w, h, r, thick, z0, mat, bevel):
    """A rounded rectangle extruded up by `thick`, its bottom at z0. Sizes in units (64 px = 1)."""
    pts = []
    steps = 8
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(steps + 1):
            a = math.radians(a0 + 90 * i / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, z0)) for x, y in pts]
    f = bm.faces.new(vs)
    res = bmesh.ops.extrude_face_region(bm, geom=[f])
    top = [v for v in res["geom"] if isinstance(v, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, thick), verts=top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = False
    bv = ob.modifiers.new("bevel", "BEVEL")
    bv.width = bevel
    bv.segments = 4
    bv.limit_method = "ANGLE"
    bv.angle_limit = math.radians(40)
    return ob


def lights_slab():
    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.78, 0.76, 0.9, 1)
    bg.inputs["Strength"].default_value = 0.22
    bpy.ops.object.light_add(type="AREA", location=(-1.6, -1.9, 2.6))
    key = bpy.context.object
    key.data.energy = 105
    key.data.size = 2.2
    key.rotation_euler = (math.radians(35), math.radians(-24), 0)
    bpy.ops.object.light_add(type="AREA", location=(2.2, 1.6, 1.6))
    fill = bpy.context.object
    fill.data.energy = 16
    fill.data.size = 2.4
    fill.rotation_euler = (math.radians(-35), math.radians(40), 0)


def camera_top(scale):
    bpy.ops.object.camera_add(location=(0, 0, 6))
    cam = bpy.context.object
    cam.rotation_euler = (0, 0, 0)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = scale
    bpy.context.scene.camera = cam


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)
    print("wrote", path)


if KIND == "slab":
    UNIT = 64.0
    w, h, r = W / UNIT, H / UNIT, R / UNIT
    for name, make in (("dark", slate), ("ivory", marble), ("gold", gold)):
        sc = fresh()
        mat = make()
        inset = 0.006  # keep the bevel's highlight inside the frame
        rounded_slab("slab", w - 2 * inset, h - 2 * inset, r, 0.1, 0.0, mat, 0.026)
        if name == "gold":
            # the engraved plate: a raised inner panel with its own bevel, set in from the edge
            rounded_slab("panel", w * 0.74, h * 0.74, r * 0.55, 0.018, 0.1, mat, 0.008)
        lights_slab()
        camera_top(max(w, h))
        render(os.path.join(OUT, f"slab-{name}-{TAG}.png"))
else:
    def ball_mat(name, base, rough, glow=None):
        m = new_mat(name)
        b = principled(m)
        b.inputs["Base Color"].default_value = (*base, 1)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Coat Weight"].default_value = 1.0
        b.inputs["Coat Roughness"].default_value = 0.025
        b.inputs["Specular IOR Level"].default_value = 0.8
        if glow:
            b.inputs["Emission Color"].default_value = (*glow, 1)
            b.inputs["Emission Strength"].default_value = 0.05
        return m

    for name, base, rough, glow in (
        ("red", (0.62, 0.008, 0.006), 0.2, (1.0, 0.02, 0.0)),
        ("blue", (0.008, 0.05, 0.6), 0.2, (0.0, 0.1, 1.0)),
        ("dark", (0.04, 0.034, 0.1), 0.12, None),
    ):
        sc = fresh()
        m = ball_mat(name, base, rough, glow)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=96, ring_count=48)
        b = bpy.context.object
        bpy.ops.object.shade_smooth()
        b.data.materials.append(m)
        world = bpy.data.worlds.new("w")
        sc.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes["Background"]
        bg.inputs["Color"].default_value = (0.5, 0.48, 0.7, 1)
        bg.inputs["Strength"].default_value = 0.22
        # the window highlight: a big soft box up and to the left, and a thin cool rim from low on the right
        bpy.ops.object.light_add(type="AREA", location=(-2.6, -3.2, 3.4))
        key = bpy.context.object
        key.data.energy = 380
        key.data.size = 2.8
        key.rotation_euler = (math.radians(52), 0, math.radians(-38))
        bpy.ops.object.light_add(type="AREA", location=(3.2, -1.6, -1.4))
        rim = bpy.context.object
        rim.data.energy = 70
        rim.data.size = 2.6
        rim.data.color = (0.7, 0.8, 1.0)
        rim.rotation_euler = (math.radians(100), 0, math.radians(62))
        bpy.ops.object.camera_add(location=(0, -6, 0))
        cam = bpy.context.object
        cam.rotation_euler = (math.radians(90), 0, 0)
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = 2.04
        sc.camera = cam
        render(os.path.join(OUT, f"ball-{name}-{TAG}.png"))
