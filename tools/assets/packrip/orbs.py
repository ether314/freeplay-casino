# Pack Rip attribute orbs and level stars (art lane). Each element gets a glossy colored gem in a gold bezel with an embossed glyph, and the level
# star comes lit (a faceted gold gem) and unlit (dark glass). The glyphs are this project's own marks: flame, sun gem, leaf, wind curl, droplet, crescent.
#
#   blender -b --python tools/assets/packrip/orbs.py -- OUTDIR
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "orbs"
RES = int(os.environ.get("ORB_RES", "640"))
SAMPLES = int(os.environ.get("ORB_SAMPLES", "96"))
ELEMENT_HUE = {"ember": 8, "aurum": 44, "grove": 125, "gale": 185, "tide": 215, "umbra": 280}


def lin(c):
    return (c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1.0)


def hsl(h, s, l):
    import colorsys
    r, g, b = colorsys.hls_to_rgb((h % 360) / 360.0, l, s)
    return lin((r, g, b))


def mat(name, base, rough=0.3, metal=0.0, coat=0.0, emit=None, estr=0.0, sss=0.0, trans=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = base
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.03
    if emit is not None:
        b.inputs["Emission Color"].default_value = emit
        b.inputs["Emission Strength"].default_value = estr
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Scale"].default_value = 0.2
    if trans:
        b.inputs["Transmission Weight"].default_value = trans
    return m


def to_obj(name, bm, m, smooth=True, bevel=0.0, solid=0.0):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if solid:
        s = ob.modifiers.new("solid", "SOLIDIFY")
        s.thickness = solid
        s.offset = 0
    if bevel:
        b = ob.modifiers.new("bevel", "BEVEL")
        b.width = bevel
        b.segments = 3
    return ob


def polygon(name, pts, m, solid=0.12, bevel=0.025):
    """A flat shape from a list of (x, z) points, thickened and rounded, facing the camera (-Y)."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, 0, z)) for x, z in pts]
    bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return to_obj(name, bm, m, smooth=False, bevel=bevel, solid=solid)


def circle_pts(cx, cz, r, a0, a1, n=40):
    return [(cx + math.cos(a0 + (a1 - a0) * i / n) * r, cz + math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(n + 1)]


# --- the glyphs, drawn in a unit square around the origin
def glyph(element, gold):
    if element == "ember":  # a flame: a wavering teardrop with a notch
        pts = [(0.0, 0.62), (0.16, 0.38), (0.3, 0.18), (0.36, -0.08), (0.28, -0.34), (0.08, -0.5), (-0.14, -0.5), (-0.34, -0.34), (-0.4, -0.08), (-0.32, 0.16), (-0.2, 0.22), (-0.14, 0.4), (-0.06, 0.5)]
        polygon("flame", pts, gold, 0.13, 0.03)
        polygon("flamecore", [(0.0, -0.02), (0.12, -0.2), (0.08, -0.4), (-0.1, -0.4), (-0.16, -0.2)], mat("core", hsl(14, 0.9, 0.42), 0.3, 0.0, 0.6, hsl(14, 1.0, 0.5), 0.6), 0.18, 0.02)
    elif element == "tide":  # a droplet
        pts = [(0.0, 0.62)] + [(math.cos(a) * 0.38, -0.12 + math.sin(a) * 0.38) for a in [math.radians(d) for d in range(10, 351, 14)]][::-1][::-1]
        pts = [(0.0, 0.62), (0.2, 0.3), (0.34, 0.0), (0.38, -0.2), (0.28, -0.42), (0.0, -0.5), (-0.28, -0.42), (-0.38, -0.2), (-0.34, 0.0), (-0.2, 0.3)]
        polygon("drop", pts, gold, 0.13, 0.03)
    elif element == "grove":  # a leaf with a vein
        pts = [(0.0, 0.62), (0.22, 0.4), (0.34, 0.1), (0.3, -0.2), (0.12, -0.44), (0.0, -0.58), (-0.12, -0.44), (-0.3, -0.2), (-0.34, 0.1), (-0.22, 0.4)]
        polygon("leaf", pts, gold, 0.13, 0.03)
        polygon("vein", [(-0.025, 0.42), (0.025, 0.42), (0.025, -0.4), (-0.025, -0.4)], mat("vein", hsl(125, 0.6, 0.18), 0.4, 0.0, 0.3), 0.17, 0.0)
    elif element == "gale":  # a wind curl
        pts = []
        for k in range(46):
            a = k * 0.2
            r = 0.06 + 0.014 * k
            pts.append((math.cos(a) * r, math.sin(a) * r))
        pts_out = [(x * 1.0, z * 1.0) for x, z in pts]
        pts_in = [(x * 0.82, z * 0.82) for x, z in pts][::-1]
        polygon("curl", pts_out + pts_in, gold, 0.12, 0.02)
        polygon("tail", [(0.34, -0.08), (0.62, -0.02), (0.6, 0.07), (0.3, 0.02)], gold, 0.12, 0.02)
    elif element == "umbra":  # a crescent moon
        outer = circle_pts(0, 0, 0.5, math.radians(60), math.radians(300))
        inner = circle_pts(0.2, 0.0, 0.4, math.radians(290), math.radians(70))
        polygon("moon", outer + inner, gold, 0.13, 0.03)
        polygon("spark", [(0.34, 0.34), (0.38, 0.22), (0.5, 0.18), (0.38, 0.14), (0.34, 0.02), (0.3, 0.14), (0.18, 0.18), (0.3, 0.22)], gold, 0.1, 0.01)
    else:  # aurum: a sun, a disc with sharp rays
        pts = []
        for i in range(24):
            a = math.pi / 2 + i * math.pi / 12
            r = 0.62 if i % 2 == 0 else 0.34
            pts.append((math.cos(a) * r, math.sin(a) * r))
        polygon("sun", pts, gold, 0.13, 0.025)
        polygon("sundisc", circle_pts(0, 0, 0.22, 0, math.tau)[:-1], mat("disc", hsl(44, 0.9, 0.9), 0.2, 0.0, 0.8, hsl(44, 1.0, 0.8), 1.0), 0.17, 0.02)


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 10
    sc.cycles.transmission_bounces = 10
    sc.cycles.sample_clamp_indirect = 3.0
    sc.render.resolution_x = sc.render.resolution_y = RES
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.5, 0.48, 0.5, 1)
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.5
    sc.world = w

    def area(name, loc, e, size, col=(1, 1, 1)):
        d = bpy.data.lights.new(name, "AREA")
        d.energy = e
        d.size = size
        d.color = col
        ob = bpy.data.objects.new(name, d)
        bpy.context.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    area("key", (-2.5, -4.0, 3.5), 520, 3.0, (1.0, 0.94, 0.85))
    area("fill", (3.5, -3.0, 0.5), 160, 3.0, (0.85, 0.92, 1.0))
    area("rim", (0.5, 3.5, 2.5), 300, 2.5)
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = 2.5
    co = bpy.data.objects.new("cam", cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, -8, 0)
    co.rotation_euler = (math.pi / 2, 0, 0)
    sc.camera = co
    return sc


GOLD = lambda: mat("gold", (1.0, 0.64, 0.14, 1), 0.16, 1.0, 0.25)


def orb(element):
    sc = setup()
    h = ELEMENT_HUE[element]
    gem = mat("gem", hsl(h, 0.85, 0.3), 0.06, 0.0, 1.0, hsl(h, 0.9, 0.4), 0.55, 0.4)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.93, segments=64, ring_count=40, location=(0, 0, 0))
    ob = bpy.context.object
    ob.data.materials.append(gem)
    for p in ob.data.polygons:
        p.use_smooth = True
    # the bezel: a gold ring round the gem and a thin inner lip
    bpy.ops.mesh.primitive_torus_add(major_radius=0.98, minor_radius=0.12, major_segments=96, minor_segments=24, location=(0, -0.05, 0), rotation=(math.pi / 2, 0, 0))
    ring = bpy.context.object
    ring.data.materials.append(GOLD())
    for p in ring.data.polygons:
        p.use_smooth = True
    # the glyph sits in front of the gem
    glyph(element, GOLD())
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and o.name not in (ob.name, ring.name):
            o.location.y = -0.99
            o.scale = (1.3, 1.0, 1.3)
    sc.render.filepath = os.path.join(OUT, "orb-%s.png" % element)
    bpy.ops.render.render(write_still=True)
    print("rendered orb", element, flush=True)


def star(lit):
    sc = setup()
    pts = []
    for i in range(10):
        r = 0.95 if i % 2 == 0 else 0.42
        a = math.pi / 2 + i * math.pi / 5
        pts.append((math.cos(a) * r, math.sin(a) * r))
    if lit:
        m = mat("lit", (1.0, 0.66, 0.16, 1), 0.12, 1.0, 0.3, (1.0, 0.7, 0.2, 1), 0.35)
    else:
        m = mat("unlit", (0.015, 0.015, 0.06, 1), 0.1, 0.0, 1.0, (0.05, 0.05, 0.15, 1), 0.08, 0.0, 0.0)
    # a faceted star: a ridge down each arm, built as a pyramid over the outline
    bm = bmesh.new()
    top = [bm.verts.new((x, -0.1, z)) for x, z in pts]
    bot = [bm.verts.new((x, 0.1, z)) for x, z in pts]
    ct = bm.verts.new((0, -0.32, 0))
    cb = bm.verts.new((0, 0.32, 0))
    for i in range(10):
        j = (i + 1) % 10
        bm.faces.new((top[i], top[j], ct))
        bm.faces.new((bot[j], bot[i], cb))
        bm.faces.new((top[j], top[i], bot[i], bot[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    to_obj("star", bm, m, smooth=False, bevel=0.03)
    sc.render.filepath = os.path.join(OUT, "star-%s.png" % ("on" if lit else "off"))
    bpy.ops.render.render(write_still=True)
    print("rendered star", lit, flush=True)


os.makedirs(OUT, exist_ok=True)
for e in ("ember", "aurum", "grove", "gale", "tide", "umbra"):
    orb(e)
star(True)
star(False)
