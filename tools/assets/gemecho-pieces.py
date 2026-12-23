# The pads of Gem Echo, rendered: four faceted gems (ruby, emerald, topaz, amethyst) in a gold bezel with four claws, each dark (waiting) and lit (it is their turn or
# they were tapped). Art lane, 2026-12-15, queue item 25: the pads were flat radial gradients at half opacity, with a CSS glow when lit.
#
#   blender -b -P tools/assets/gemecho-pieces.py -- --out DIR [--scale 2] [--samples 192] [--ss 2] [--only ruby|emerald|topaz|amethyst]
#
# A pad is a square about 143 CSS px wide on a 300 px board (css/minigames.css .ge-pad, aspect-ratio 1, a 22 px corner), so one unit is one pad width and each picture fills
# its frame edge to edge; css/gemechoskin.css lays it straight over a pad. One PNG (RGBA) per picture: plate-<colour>-{dim,lit}.png.
# tools/assets/gemecho-pieces-finish.py joins the eight into one sheet (assets/gemecho/plates.webp).
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/gemecho-pieces")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
ONLY = opt("--only", "")
os.makedirs(OUT, exist_ok=True)
PX = SCALE * SS
UNIT_PX = 140.0
H = 1.0                 # the pad is square
R = 22.0 / 143.0        # the corner radius
INSET = 0.006           # the render's margin so the bevel is not cut by the picture's edge
BORDER = 0.075          # the gold frame's width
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


COLOURS = {
    # base colour of the glass, emission colour, how bright each plate's light is
    "ruby": ((0.85, 0.02, 0.07), (1.0, 0.08, 0.14)),
    "emerald": ((0.02, 0.6, 0.22), (0.08, 0.95, 0.38)),
    "topaz": ((1.0, 0.58, 0.03), (1.0, 0.68, 0.08)),
    "amethyst": ((0.42, 0.1, 0.9), (0.58, 0.22, 1.0)),
}


def facet_mat(name, color, emit):
    """One facet's glass: partly mirrored and clear-coated, with its own share of light, so the cut reads however the lamps fall."""
    m = new_mat(name)
    b = principled(m)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = 0.55
    b.inputs["Roughness"].default_value = 0.05
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.02
    b.inputs["Emission Color"].default_value = (*color, 1)
    b.inputs["Emission Strength"].default_value = emit
    return m


def facet_mats(name, lit):
    """Seven tones of a stone, from its flashing facet to its darkest. Waiting stones keep the same cut at a third of the color and almost no light."""
    base, glow = COLOURS[name]
    mix = lambda t: tuple(c + (g - c) * 0.5 + (1 - c - (g - c) * 0.5) * t for c, g in zip(base, glow))
    deep = lambda t: tuple(c * t for c in base)
    tones = [(mix(0.3), 0.5), (deep(1.0), 0.16), (deep(0.5), 0.05), (mix(0.08), 0.3), (deep(0.28), 0.02), (deep(0.75), 0.1), (mix(0.62), 0.75)]
    out = []
    for i, (c, e) in enumerate(tones):
        if lit:
            out.append(facet_mat(f"f{i}", c, e * 1.25 + 0.18))
        else:
            out.append(facet_mat(f"f{i}", tuple(v * 0.34 for v in c), e * 0.3))
    return out


def faceted(name, verts, faces, mats, idx):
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
    return ob


def octagon(h, c, z):
    """A square of half side h with its corners cut: bottom edge first, then anticlockwise."""
    return [(-h + c, -h, z), (h - c, -h, z), (h, -h + c, z), (h, h - c, z), (h - c, h, z), (-h + c, h, z), (-h, h - c, z), (-h, -h + c, z)]


def gem(mats, a=0.385, c=0.115):
    """A square step cut: three tiers of facets climbing to the table, where the pavilion's facets show through as a star."""
    steps = [(0.0, 0.052), (0.05, 0.098), (0.098, 0.124), (0.142, 0.136)]
    verts = [v for inset, z in steps for v in octagon(a - inset, max(0.035, c - inset * 0.55), z)]
    # sides 0..7: bottom, bottom right corner, right, top right corner, top, top left corner, left, bottom left corner; the light is up and to the left
    by_row = [(4, 2, 5, 3, 0, 6, 3, 1), (2, 4, 1, 0, 3, 0, 5, 2), (5, 2, 3, 3, 1, 3, 1, 4)]
    faces, idx = [], []
    for r in range(3):
        for i in range(8):
            j = (i + 1) % 8
            faces.append((r * 8 + i, r * 8 + j, (r + 1) * 8 + j, (r + 1) * 8 + i))
            idx.append(by_row[r][i])
    z = steps[-1][1]
    half, cut = a - steps[-1][0], max(0.035, c - steps[-1][0] * 0.55)
    rim = 24  # the table's edge: the last ring
    mid = len(verts)
    inner = octagon(half * 0.56, cut * 0.75, z)
    verts += inner
    centre = len(verts)
    verts.append((0.0, 0.0, z))
    for i in range(8):
        j = (i + 1) % 8
        faces += [(rim + i, rim + j, mid + i), (rim + j, mid + j, mid + i), (mid + i, mid + j, centre)]
        idx += [(5, 1, 2, 1, 3, 5, 1, 2)[i], (2, 4, 5, 3, 0, 3, 4, 5)[i], (1, 2, 1, 5, 3, 0, 5, 4)[i]]
    faceted("gem", verts, faces, mats, idx)


def glint(x, y, r):
    m = facet_mat("glint", (1.0, 1.0, 0.96), 2.4)
    t = r * 0.11
    pts = [(r, 0), (t, t), (0, r), (-t, t), (-r, 0), (-t, -t), (0, -r), (t, -t)]
    faceted("glint", [(px + x, py + y, 0.19) for px, py in pts], [tuple(range(8))], [m], [0])


def pad_body():
    """The gold bezel with a pocket cut into it, and a dark glossy floor in the pocket."""
    g = gold()
    outer = poly_slab("frame", rounded_pts(1 - 2 * INSET, 1 - 2 * INSET, R, 10), FRAME_H, 0.0, g)
    pw = 1 - 2 * (BORDER + INSET)
    cut = poly_slab("pocket", rounded_pts(pw, pw, max(R - BORDER * 0.7, 0.03), 10), 0.2, 0.045, g)
    bo = outer.modifiers.new("pocket", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = cut
    bo.solver = "EXACT"
    bpy.context.view_layer.objects.active = outer
    bpy.ops.object.modifier_apply(modifier="pocket")
    bpy.data.objects.remove(cut, do_unlink=True)
    bevel(outer, 0.012, 3, 40)
    floor = new_mat("floor")
    fb = principled(floor)
    fb.inputs["Base Color"].default_value = (0.012, 0.01, 0.02, 1)
    fb.inputs["Roughness"].default_value = 0.3
    ew = pw - 0.006
    fl = poly_slab("floor", rounded_pts(ew, ew, max(R - BORDER * 0.7, 0.03) - 0.003, 10), 0.05, 0.0, floor)
    bevel(fl, 0.004, 2, 40)
    # four gold claws over the stone's cut corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=32, ring_count=16, location=(sx * 0.337, sy * 0.337, 0.11))
            cl = bpy.context.object
            cl.scale = (0.078, 0.034, 0.036)
            cl.rotation_euler = (0, 0, math.atan2(sy, sx))
            cl.data.materials.append(g)
            bpy.ops.object.shade_smooth()


def build(name, lit):
    pad_body()
    gem(facet_mats(name, lit))
    glint(-0.17, 0.19, 0.11 if lit else 0.075)
    glint(0.2, -0.2, 0.065 if lit else 0.04)


for name in COLOURS:
    if ONLY and name != ONLY:
        continue
    for lit in (False, True):
        fresh()
        build(name, lit)
        lights()
        camera_top()
        render(os.path.join(OUT, f"plate-{name}-{'lit' if lit else 'dim'}.png"))
