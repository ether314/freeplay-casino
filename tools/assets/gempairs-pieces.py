# The cards of Gem Pairs, rendered: the back (gold frame, violet enamel in a diamond lattice, a coin-and-star medallion and four gold studs), the front (ivory enamel with a
# gold-ringed dish for the symbol) and the front of a matched card (the same, with the dish glowing gold). Art lane, 2026-12-15, queue item 24: the back was a striped violet
# gradient with a flat gold border and the front a flat cream box.
#
#   blender -b -P tools/assets/gempairs-pieces.py -- --out DIR [--scale 2] [--samples 192] [--ss 2] [--only back|front|match]
#
# A card is 3 wide by 4 high (css/minigames.css .gp-card, aspect-ratio 3 / 4, 10 px corner, about 79 px wide on a 340 px grid), so one unit is one card width, the card is 1 by
# 1.333 and each picture fills its frame edge to edge; css/gempairsskin.css lays it straight over a face. One PNG (RGBA) per picture: plate-{back,front,match}.png.
# tools/assets/gempairs-pieces-finish.py joins them into one sheet (assets/gempairs/plates.webp).
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/gempairs-pieces")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
ONLY = opt("--only", "")
os.makedirs(OUT, exist_ok=True)
PX = SCALE * SS
UNIT_PX = 80.0
H = 4.0 / 3.0           # the card's height in units
R = 10.0 / 79.0         # the corner radius
INSET = 0.006           # the render's margin so the bevel is not cut by the picture's edge
BORDER = 0.07           # the gold frame's width
FRAME_H = 0.08          # the frame's height
FIELD_H = 0.055         # the enamel's top


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 8
    sc.render.resolution_x = int(round(UNIT_PX * PX))
    sc.render.resolution_y = int(round(UNIT_PX * PX * H))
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


def noise_bump(m, scale, strength, distance=0.02, target="Normal"):
    """A fine noise bump on a material's normal."""
    nt = m.node_tree
    b = principled(m)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Detail"].default_value = 6.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = distance
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs[target])


def gold():
    m = new_mat("gold")
    b = principled(m)
    b.inputs["Base Color"].default_value = (1.0, 0.66, 0.1, 1)
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = 0.28
    noise_bump(m, 70.0, 0.18, 0.02)
    return m


def violet():
    """Violet enamel in a diamond lattice: a checker turned 45 degrees picks two shades, a soft bump shapes each diamond, and a coat makes it glossy."""
    m = new_mat("violet")
    b = principled(m)
    b.inputs["Roughness"].default_value = 0.22
    b.inputs["Coat Weight"].default_value = 0.7
    b.inputs["Coat Roughness"].default_value = 0.05
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(45))
    ck = nt.nodes.new("ShaderNodeTexChecker")
    ck.inputs["Scale"].default_value = 7.0
    ck.inputs["Color1"].default_value = (0.115, 0.03, 0.3, 1)
    ck.inputs["Color2"].default_value = (0.065, 0.015, 0.2, 1)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.01
    sp = nt.nodes.new("ShaderNodeTexGradient")
    sp.gradient_type = "SPHERICAL"
    mp2 = nt.nodes.new("ShaderNodeMapping")
    mp2.inputs["Scale"].default_value = (1.4, 1.05, 1.4)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], ck.inputs["Vector"])
    nt.links.new(ck.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(ck.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    # a faint glow from the middle outward, so the field is brighter at its heart
    nt.links.new(tc.outputs["Object"], mp2.inputs["Vector"])
    nt.links.new(mp2.outputs["Vector"], sp.inputs["Vector"])
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(sp.outputs["Fac"], inv.inputs[1])
    mu = nt.nodes.new("ShaderNodeMath")
    mu.operation = "MULTIPLY"
    mu.inputs[1].default_value = 0.3
    nt.links.new(inv.outputs["Value"], mu.inputs[0])
    b.inputs["Emission Color"].default_value = (0.3, 0.1, 0.75, 1)
    nt.links.new(mu.outputs["Value"], b.inputs["Emission Strength"])
    return m


def ivory(base=(0.97, 0.93, 0.82)):
    m = new_mat("ivory")
    b = principled(m)
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = 0.42
    b.inputs["Coat Weight"].default_value = 0.4
    b.inputs["Coat Roughness"].default_value = 0.1
    noise_bump(m, 90.0, 0.08, 0.01)
    return m


def glow_dish():
    """The dish of a matched card: warm ivory that shines gold from the middle outward."""
    m = new_mat("glow")
    b = principled(m)
    b.inputs["Base Color"].default_value = (0.95, 0.8, 0.45, 1)
    b.inputs["Roughness"].default_value = 0.4
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (2.4, 2.4, 2.4)
    gr = nt.nodes.new("ShaderNodeTexGradient")
    gr.gradient_type = "SPHERICAL"
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    mu = nt.nodes.new("ShaderNodeMath")
    mu.operation = "MULTIPLY"
    mu.inputs[1].default_value = 0.42
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
    nt.links.new(gr.outputs["Fac"], inv.inputs[1])
    nt.links.new(inv.outputs["Value"], mu.inputs[0])
    nt.links.new(mu.outputs["Value"], b.inputs["Emission Strength"])
    b.inputs["Emission Color"].default_value = (1.0, 0.62, 0.15, 1)
    return m


def rounded_pts(w, h, r, steps=10):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(steps + 1):
            a = math.radians(a0 + 90 * i / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def poly_slab(name, pts, thick, z0, mat):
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
    return ob


def bevel(ob, width, segments=3, angle=40):
    bv = ob.modifiers.new("bevel", "BEVEL")
    bv.width = width
    bv.segments = segments
    bv.limit_method = "ANGLE"
    bv.angle_limit = math.radians(angle)


def smooth(ob):
    for p in ob.data.polygons:
        p.use_smooth = True


def disc(r, z0, h, mat, x=0.0, y=0.0, width=0.006):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=h, location=(x, y, z0 + h / 2))
    ob = bpy.context.object
    ob.data.materials.append(mat)
    bevel(ob, width, 3, 35)
    bpy.ops.object.shade_smooth()
    return ob


def ring_line(w, h, r, line, z0, height, mat):
    """A thin raised line following the card's outline: a slab minus a smaller slab."""
    outer = poly_slab("line", rounded_pts(w, h, r, 10), height, z0, mat)
    inner = poly_slab("line-in", rounded_pts(w - 2 * line, h - 2 * line, max(r - line, 0.01), 10), height * 4, z0 - height, mat)
    bo = outer.modifiers.new("cut", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = inner
    bo.solver = "EXACT"
    bpy.context.view_layer.objects.active = outer
    bpy.ops.object.modifier_apply(modifier="cut")
    bpy.data.objects.remove(inner, do_unlink=True)
    return outer


def card_body(field_mat, line=True):
    """The gold frame with a pocket cut into it (its walls are gold), the enamel `field_mat` laid in the pocket a little proud of its floor, and a thin gold line inside."""
    g = gold()
    outer = poly_slab("frame", rounded_pts(1 - 2 * INSET, H - 2 * INSET, R, 10), FRAME_H, 0.0, g)
    pw, ph = 1 - 2 * (BORDER + INSET), H - 2 * (BORDER + INSET)
    cut = poly_slab("pocket", rounded_pts(pw, ph, max(R - BORDER * 0.7, 0.03), 10), 0.2, 0.045, g)
    bo = outer.modifiers.new("pocket", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = cut
    bo.solver = "EXACT"
    bpy.context.view_layer.objects.active = outer
    bpy.ops.object.modifier_apply(modifier="pocket")
    bpy.data.objects.remove(cut, do_unlink=True)
    bevel(outer, 0.012, 3, 40)
    ew, eh = pw - 0.006, ph - 0.006
    field = poly_slab("field", rounded_pts(ew, eh, max(R - BORDER * 0.7, 0.03) - 0.003, 10), FIELD_H, 0.0, field_mat)
    bevel(field, 0.004, 2, 40)
    if line:
        ln = ring_line(ew - 0.07, eh - 0.07, 0.07, 0.011, FIELD_H, 0.008, g)
        bevel(ln, 0.002, 2, 40)
    return field


def star_pts(ro, ri, n=5):
    pts = []
    for i in range(2 * n):
        r = ro if i % 2 == 0 else ri
        a = math.radians(90 + 180 * i / n)
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


def build_back():
    card_body(violet())
    g = gold()
    # the medallion: a violet disc in a gold bezel, a gold star on it
    v = violet()
    disc(0.235, FIELD_H, 0.03, v)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.238, minor_radius=0.027, major_segments=96, minor_segments=24, location=(0, 0, FIELD_H + 0.02))
    t = bpy.context.object
    t.data.materials.append(g)
    bpy.ops.object.shade_smooth()
    st = poly_slab("star", star_pts(0.16, 0.07), 0.024, FIELD_H + 0.03, g)
    bevel(st, 0.006, 3, 30)
    smooth(st)
    # four gold studs, rhombi, near the corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            s = poly_slab("stud", [(0.0, 0.065), (0.045, 0.0), (0.0, -0.065), (-0.045, 0.0)], 0.02, FIELD_H, g)
            s.location = (sx * 0.3, sy * 0.53, 0)
            bevel(s, 0.005, 3, 30)


def build_front(matched):
    card_body(ivory(), line=False)
    g = gold()
    dish_mat = glow_dish() if matched else ivory((1.0, 0.95, 0.8))
    disc(0.4, FIELD_H, 0.006 if not matched else 0.008, dish_mat, width=0.002)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.402, minor_radius=0.014, major_segments=96, minor_segments=16, location=(0, 0, FIELD_H + 0.01))
    t = bpy.context.object
    t.data.materials.append(g)
    bpy.ops.object.shade_smooth()
    # two small gold lozenges, top and bottom, to echo the studs on the back
    for sy in (-1, 1):
        s = poly_slab("lozenge", [(0.0, 0.05), (0.036, 0.0), (0.0, -0.05), (-0.036, 0.0)], 0.014, FIELD_H, g)
        s.location = (0, sy * 0.545, 0)
        bevel(s, 0.004, 3, 30)


def lights():
    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.85, 0.8, 0.9, 1)
    bg.inputs["Strength"].default_value = 0.3
    bpy.ops.object.light_add(type="AREA", location=(-1.6, -2.0, 2.7))
    key = bpy.context.object
    key.data.energy = 110
    key.data.size = 2.2
    key.rotation_euler = (math.radians(36), math.radians(-24), 0)
    bpy.ops.object.light_add(type="AREA", location=(2.2, 1.8, 1.7))
    fill = bpy.context.object
    fill.data.energy = 18
    fill.data.size = 2.4
    fill.rotation_euler = (math.radians(-35), math.radians(40), 0)


def camera_top():
    bpy.ops.object.camera_add(location=(0, 0, 6))
    cam = bpy.context.object
    cam.rotation_euler = (0, 0, 0)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = H
    bpy.context.scene.camera = cam


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)
    print("wrote", path)


PLATES = {
    "back": build_back,
    "front": lambda: build_front(False),
    "match": lambda: build_front(True),
}

for name, build in PLATES.items():
    if ONLY and name != ONLY:
        continue
    fresh()
    build()
    lights()
    camera_top()
    render(os.path.join(OUT, f"plate-{name}.png"))
