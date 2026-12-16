# The three combination dials of Lockpick, rendered: a brass bezel round a gloss-ebony drum (a cylinder lying across the window, so its curve catches the light as a
# streak), a knurled brass flange on the left and a small brass up-and-down cue on the right where the native arrow was. Art lane, 2026-12-15, queue item 26: the dials were
# three native selects on a flat dark box.
#
#   blender -b -P tools/assets/lockpick-pieces.py -- --out DIR [--scale 2] [--samples 192] [--ss 2]
#
# A dial is 107.5 by 49 CSS px with a 12 px corner (css/minigames.css, .lp-digit at the game's 1.6rem); the picture fills it edge to edge so css/lockpickskin.css can lay it
# straight over the select. Two PNGs (RGBA): dial-idle.png and dial-focus.png (a warmer drum and a brighter bezel for the focused dial).
# tools/assets/lockpick-pieces-finish.py joins them into assets/lockpick/dials.webp.
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/lockpick-pieces")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)
PX = SCALE * SS
UNIT_PX, W, H, R = 107.5, 1.0, 49.0 / 107.5, 12.0 / 107.5   # the element, in units (its width = 1)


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


def dial(drum_mat, tint):
    inset, wall = 0.004, 0.075
    outer = poly_slab("bezel", rounded_pts(W - 2 * inset, H - 2 * inset, R, 8), 0.1, 0.0, gold(tint), 0)
    ww, wh = W - 2 * wall, H - 2 * wall
    cutter = poly_slab("cutter", rounded_pts(ww, wh, max(R - wall, 0.04), 8), 0.5, -0.2, gold(), 0)
    bo = outer.modifiers.new("hole", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = cutter
    bo.solver = "EXACT"
    bpy.context.view_layer.objects.active = outer
    bpy.ops.object.modifier_apply(modifier="hole")
    bpy.data.objects.remove(cutter, do_unlink=True)
    bv = outer.modifiers.new("bevel", "BEVEL")
    bv.width = 0.014
    bv.segments = 3
    bv.limit_method = "ANGLE"
    bv.angle_limit = math.radians(40)
    # the drum: a cylinder lying along x, its curved top just below the bezel's, so the window shows one glossy streak
    r = wh / 2 + 0.012
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=ww + 0.06, vertices=96, rotation=(0, math.radians(90), 0), location=(0, 0, 0.055 - r))
    drum = bpy.context.object
    drum.data.materials.append(drum_mat)
    bpy.ops.object.shade_smooth()
    # a knurled flange on the left: thin brass ridges standing on the drum
    x0 = -ww / 2 + 0.02
    for i in range(7):
        ob = poly_slab("ridge", rounded_pts(0.011, wh * 0.74, 0.004, 2), 0.02, 0.05, gold(0.95), 0.003, 2)
        ob.location.x = x0 + i * 0.024
    # the cue on the right: a brass up triangle over a down triangle
    cx = ww / 2 - 0.085
    for sgn in (1, -1):
        pts = [(-0.03, -0.02 * sgn), (0.03, -0.02 * sgn), (0.0, 0.026 * sgn)]
        ob = poly_slab("cue", pts, 0.02, 0.05, gold(1.05), 0.004, 2)
        ob.location = (cx, 0.052 * sgn, 0)


fresh()
def satin(name, base, emission=None, strength=0.0):
    """The drum: satin ebony (a soft sheen, no hard reflection of the light's edge), with an optional faint warm glow."""
    m = glossy(name, base, 0.5, emission, strength)
    b = principled(m)
    b.inputs["Coat Weight"].default_value = 0.0
    b.inputs["Specular IOR Level"].default_value = 0.3
    return m


sets = [
    ("idle", lambda: satin("ebony", (0.02, 0.016, 0.04)), 0.86, 0.1),
    ("focus", lambda: satin("ebony-warm", (0.045, 0.026, 0.02), (1.0, 0.5, 0.06), 0.07), 1.08, 0.2),
]
for name, mk, tint, world in sets:
    fresh()
    dial(mk(), tint)
    lights(world)
    camera_top()
    render(os.path.join(OUT, f"dial-{name}.png"))
