# The dials and keys of Dial Spread, rendered: three brass-bezeled dials (an empty dark window, a rolling violet blur, a settled ivory face) and the ten-key scale under
# them (an ebony key, an amber one for the span between the lowest and highest dial, a lit gold one for a digit that came up). Art lane, 2026-12-15, queue item 16: the dials
# were flat gradient boxes and a dashed outline, and the keys flat translucent rectangles.
#
#   blender -b -P tools/assets/dialspread-pieces.py -- --out DIR --kind dials|keys [--scale 2] [--samples 192] [--ss 2]
#
# A dial is 76 by 92 CSS px with a 14 px corner and a key is 33 by 34 with a 6 px corner (css/dialspread.css), as the game draws them; each fills its picture edge to edge so
# css/dialspreadskin.css can lay it straight over the element. One PNG (RGBA) per picture: dial-{empty,rolling,settled}.png and key-{idle,span,lit}.png.
# tools/assets/dialspread-pieces-finish.py joins each family into one sheet (assets/dialspread/dials.webp, keys.webp).
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/dialspread-pieces")
KIND = opt("--kind", "dials")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)
PX = SCALE * SS
# the element, in units (its width = 1)
if KIND == "dials":
    UNIT_PX, W, H, R = 76.0, 1.0, 92.0 / 76.0, 14.0 / 76.0
else:
    UNIT_PX, W, H, R = 33.0, 1.0, 34.0 / 33.0, 6.0 / 33.0


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 8
    sc.render.resolution_x = int(round(W * UNIT_PX * PX))
    sc.render.resolution_y = int(round(H * UNIT_PX * PX))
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


def gold(tint=1.0):
    m = new_mat("brass")
    b = principled(m)
    b.inputs["Base Color"].default_value = (1.0 * tint, 0.72 * tint, 0.14 * tint, 1)
    b.inputs["Metallic"].default_value = 0.6
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Coat Weight"].default_value = 0.25
    b.inputs["Coat Roughness"].default_value = 0.15
    noise_bump(m, 6.0, 0.14, aniso=(1, 70, 1), detail=3.0)  # brushed
    return m


def glossy(name, base, rough=0.1, emission=None, strength=0.0):
    m = new_mat(name)
    b = principled(m)
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.03
    b.inputs["Specular IOR Level"].default_value = 0.8
    if emission:
        b.inputs["Emission Color"].default_value = (*emission, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


def radial(name, edge, centre, rough=0.12, scale=1.6, stretch=1.0):
    """A glossy face whose color runs from `edge` to `centre` (a spherical gradient on object coordinates; `stretch` squeezes it along y for a tall dial)."""
    m = glossy(name, edge, rough)
    nt = m.node_tree
    b = principled(m)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale / stretch, scale)
    gr = nt.nodes.new("ShaderNodeTexGradient")
    gr.gradient_type = "SPHERICAL"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*edge, 1)
    ramp.color_ramp.elements[1].color = (*centre, 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
    nt.links.new(gr.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


def streaked():
    """The window of a rolling dial: lavender and violet streaks stretched along the dial's length, the blur of digits going past."""
    m = glossy("streaks", (0.6, 0.45, 1.0), 0.16, (0.5, 0.35, 1.0), 0.25)
    nt = m.node_tree
    b = principled(m)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (9.0, 0.5, 1.0)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Detail"].default_value = 3.0
    nz.inputs["Roughness"].default_value = 0.5
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.38, 0.22, 0.85, 1)
    ramp.color_ramp.elements[1].color = (0.92, 0.84, 1.0, 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


def rounded_pts(w, h, r, steps=8):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(steps + 1):
            a = math.radians(a0 + 90 * i / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def poly_slab(name, pts, thick, z0, mat, bevel, segments=4, angle=40):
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
    if bevel:
        bv = ob.modifiers.new("bevel", "BEVEL")
        bv.width = bevel
        bv.segments = segments
        bv.limit_method = "ANGLE"
        bv.angle_limit = math.radians(angle)
    return ob


def lights(world_strength=0.3):
    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.78, 0.76, 0.9, 1)
    bg.inputs["Strength"].default_value = world_strength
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


def camera_top():
    bpy.ops.object.camera_add(location=(0, 0, 6))
    cam = bpy.context.object
    cam.rotation_euler = (0, 0, 0)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = max(W, H)
    bpy.context.scene.camera = cam


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)
    print("wrote", path)


def dial(name, window):
    inset = 0.006
    wall = 0.085
    outer = poly_slab("bezel", rounded_pts(W - 2 * inset, H - 2 * inset, R, 8), 0.1, 0.0, gold(), 0)
    cutter = poly_slab("cutter", rounded_pts(W - 2 * wall, H - 2 * wall, max(R - wall, 0.05), 8), 0.4, -0.1, gold(), 0)
    bo = outer.modifiers.new("hole", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = cutter
    bo.solver = "EXACT"
    bpy.context.view_layer.objects.active = outer
    bpy.ops.object.modifier_apply(modifier="hole")
    bpy.data.objects.remove(cutter, do_unlink=True)
    bv = outer.modifiers.new("bevel", "BEVEL")
    bv.width = 0.02
    bv.segments = 3
    bv.limit_method = "ANGLE"
    bv.angle_limit = math.radians(40)
    poly_slab("window", rounded_pts(W - 2 * wall + 0.02, H - 2 * wall + 0.02, max(R - wall, 0.05), 8), 0.03, 0.0, window, 0)


def key(name, inner_mat, rim_tint):
    inset = 0.01
    poly_slab("keybase", rounded_pts(W - 2 * inset, H - 2 * inset, R, 8), 0.06, 0.0, gold(rim_tint), 0.014, 3)
    cw, ch = W * 0.8, H * 0.8
    poly_slab("keycap", rounded_pts(cw, ch, R * 0.7, 8), 0.04, 0.06, inner_mat, 0.016, 4)


fresh()
if KIND == "dials":
    sets = [
        ("empty", lambda: glossy("dark-glass", (0.006, 0.005, 0.02), 0.12, (0.05, 0.03, 0.13), 0.5), 0.06),
        ("rolling", streaked, 0.3),
        ("settled", lambda: radial("ivory", (0.72, 0.66, 0.52), (0.99, 0.97, 0.9), 0.1, 1.5, 1.2), 0.3),
    ]
    for name, mk, world in sets:
        fresh()
        dial(name, mk())
        lights(world)
        camera_top()
        render(os.path.join(OUT, f"dial-{name}.png"))
else:
    sets = [
        ("idle", lambda: glossy("ebony", (0.012, 0.009, 0.026), 0.14), 0.78, 0.07),
        ("span", lambda: glossy("amber", (0.27, 0.125, 0.012), 0.14), 0.95, 0.18),
        ("lit", lambda: glossy("gold-lit", (1.0, 0.68, 0.1), 0.16, (1.0, 0.62, 0.08), 0.22), 1.0, 0.18),
    ]
    for name, mk, tint, world in sets:
        fresh()
        key(name, mk(), tint)
        lights(world)
        camera_top()
        render(os.path.join(OUT, f"key-{name}.png"))
