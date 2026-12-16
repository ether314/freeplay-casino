# The High Striker gauge and marker, rendered (art lane, 2026-12-15, queue item 28): a glass tube in a brass frame, a violet interior lit down its length with a bright
# reflection on each side and a tick every tenth, and a brass roller with a pink gem for the marker that rides it.
#
#   blender -b -P tools/assets/strike-pieces.py -- --out DIR [--scale 2] [--samples 192] [--ss 2]
#
# The gauge is 96 by 300 CSS px with a 48 px corner (css/minigames.css, .hs-gauge) and the marker 108 by 16 px (the gauge's inner width, 120%) with an 8 px corner; each picture
# fills its element edge to edge so css/strikeskin.css can lay it straight over it. Two PNGs (RGBA): gauge.png and marker.png. tools/assets/strike-pieces-finish.py writes
# assets/strike/gauge.webp and marker.webp.
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/strike-pieces")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)
PX = SCALE * SS
GW, GH = 1.0, 300.0 / 96.0      # the gauge, in units (its width = 1; 96 px)
MW, MH = 1.0, 16.0 / 108.0      # the marker, in units (its width = 1; 108 px)


def fresh(w, h, unit_px):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 8
    sc.render.resolution_x = int(round(w * unit_px * PX))
    sc.render.resolution_y = int(round(h * unit_px * PX))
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


def camera_front(w, h):
    bpy.ops.object.camera_add(location=(0, 0, 8))
    cam = bpy.context.object
    cam.rotation_euler = (0, 0, 0)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = max(w, h)
    bpy.context.scene.camera = cam


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)
    print("wrote", path)


def glow(name, rgb, strength):
    m = new_mat(name)
    b = principled(m)
    b.inputs["Base Color"].default_value = (0.01, 0.01, 0.015, 1)
    b.inputs["Emission Color"].default_value = (*rgb, 1)
    b.inputs["Emission Strength"].default_value = strength
    return m


def gauge():
    R = GW / 2
    wall = 0.075
    outer = poly_slab("frame", rounded_pts(GW - 0.008, GH - 0.008, R - 0.02, 24), 0.1, 0.0, gold(0.95), 0)   # the radius a little under half the width, or the outline folds on itself
    cutter = poly_slab("cutter", rounded_pts(GW - 2 * wall, GH - 2 * wall, R - wall - 0.02, 24), 0.6, -0.2, gold(), 0)
    bo = outer.modifiers.new("hole", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = cutter
    bo.solver = "EXACT"
    bpy.context.view_layer.objects.active = outer
    bpy.ops.object.modifier_apply(modifier="hole")
    bpy.data.objects.remove(cutter, do_unlink=True)
    bv = outer.modifiers.new("bevel", "BEVEL")
    bv.width = 0.016
    bv.segments = 3
    bv.limit_method = "ANGLE"
    bv.angle_limit = math.radians(40)
    # the tube: one vertical cylinder cut to the window's outline (a Boolean intersect), just under the frame's top, so its curve shades the interior across its width, with no seam
    ww = GW - 2 * wall
    r = ww / 2 + 0.01
    m = glossy("tube", (0.005, 0.0025, 0.016), 0.62, (0.1, 0.04, 0.3), 0.05)
    principled(m).inputs["Coat Weight"].default_value = 0.0
    principled(m).inputs["Specular IOR Level"].default_value = 0.15
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=GH, vertices=96, rotation=(math.radians(90), 0, 0), location=(0, 0, 0.055 - r))
    tube = bpy.context.object
    tube.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    clip = poly_slab("clip", rounded_pts(ww, GH - 2 * wall, ww / 2 - 0.02, 24), 2.0, -1.0, gold(), 0)
    bi = tube.modifiers.new("clip", "BOOLEAN")
    bi.operation = "INTERSECT"
    bi.object = clip
    bi.solver = "EXACT"
    bpy.context.view_layer.objects.active = tube
    bpy.ops.object.modifier_apply(modifier="clip")
    bpy.data.objects.remove(clip, do_unlink=True)
    # two reflections down the glass, the left one strong
    for x, wd, st in ((-0.25, 0.11, 0.07), (-0.25, 0.045, 0.4), (0.28, 0.025, 0.16)):
        ob = poly_slab("shine", rounded_pts(wd, GH - 0.55, wd / 2, 6), 0.01, 0.057, glow("shine", (0.82, 0.76, 1.0), st), 0)
        ob.location.x = x
    # a tick every tenth of the way, on the right: the marker's 0 to 100% runs the gauge's inner height (3 px of border each side)
    inner = GH - 2 * (3.0 / 96.0)
    for k in range(1, 10):
        y = -GH / 2 + 3.0 / 96.0 + inner * k / 10
        wdt = 0.2 if k % 5 == 0 else 0.11
        ob = poly_slab("tick", rounded_pts(wdt, 0.022, 0.008, 3), 0.02, 0.058, gold(0.95), 0.004, 2)
        ob.location = (0.5 - wall - wdt / 2 - 0.07, y, 0)


def marker():
    bpy.ops.mesh.primitive_cylinder_add(radius=MH * 0.46, depth=MW * 0.9, vertices=64, rotation=(0, math.radians(90), 0), location=(0, 0, 0.1))
    bar = bpy.context.object
    bar.data.materials.append(gold(1.05))
    bpy.ops.object.shade_smooth()
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=MH * 0.46, segments=48, ring_count=24, location=(sx * MW * 0.45, 0, 0.1))
        cap = bpy.context.object
        cap.data.materials.append(gold(1.05))
        bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=MH * 0.44, segments=48, ring_count=24, location=(0, 0, 0.17))
    gem = bpy.context.object
    gem.scale = (1.5, 1.0, 0.8)
    gem.data.materials.append(glossy("gem", (1.0, 0.35, 0.62), 0.12, (1.0, 0.3, 0.55), 0.5))
    bpy.ops.object.shade_smooth()


for kind in ("gauge", "marker"):
    if kind == "gauge":
        fresh(GW, GH, 96.0)
        gauge()
        lights(0.25)
        camera_front(GW, GH)
    else:
        fresh(MW, MH, 108.0)
        marker()
        lights(0.3)
        camera_front(MW, MH)
    render(os.path.join(OUT, kind + ".png"))
