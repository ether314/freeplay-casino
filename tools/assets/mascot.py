# Sunny, the Freeplay coin mascot, modeled and rendered (art lane, 2026-12-24). The geometry follows the first flat drawing (an SVG, viewBox 220 by 230) unit for unit,
# so the picture drops into the same boxes: a thick reeded gold coin with a raised lip, glossy eyes, soft cheeks, an open smile, tube arms in white gloves,
# violet shoes and three cut sparkles. `--mark` renders the coin's face alone, for the header.
#
#   blender -b -P tools/assets/mascot.py -- --out DIR [--mark] [--samples 256] [--width 1320]
#   then: python3 tools/assets/mascot.py --finish DIR      (writes assets/ui/mascot.webp, mascot-330.webp and mark.webp)
import math
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


if "--finish" in argv:
    import subprocess
    import tempfile

    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter

    def over_cream(im):  # what the page shows: the picture over the light background
        bg = Image.new("RGBA", im.size, (255, 247, 230, 255))
        bg.alpha_composite(im)
        return np.asarray(bg.convert("RGB"), dtype=np.float64)

    src = opt("--finish", ".")
    for name, size, out_name in (("mascot", (550, 575), "mascot"), ("mascot", (330, 345), "mascot-330"), ("mark", (128, 128), "mark")):
        im = Image.open(os.path.join(src, name + ".png")).convert("RGBA").resize(size, Image.LANCZOS)
        if name == "mascot":  # the soft shadow under the feet, where the SVG drew its ellipse (110, 218, 58 by 8)
            u = size[0] / 220
            sh = Image.new("L", size, 0)
            ImageDraw.Draw(sh).ellipse([(110 - 62) * u, (217 - 8) * u, (110 + 62) * u, (217 + 8) * u], fill=62)
            floor = Image.new("RGBA", size, (42, 22, 80, 0))
            floor.putalpha(sh.filter(ImageFilter.GaussianBlur(3.2 * u)))
            floor.alpha_composite(im)
            im = floor
        out = os.path.join("assets", "ui", out_name + ".webp")
        with tempfile.NamedTemporaryFile(suffix=".png") as tmp:  # near-lossless: lossy WebP stops near 38 dB on these hard color edges
            im.save(tmp.name)
            subprocess.run(["cwebp", "-quiet", "-m", "6", "-near_lossless", "20" if size[0] > 400 else "40", "-alpha_q", "100", tmp.name, "-o", out], check=True)
        err = np.mean((over_cream(Image.open(out).convert("RGBA")) - over_cream(im)) ** 2)
        print(out, im.size, os.path.getsize(out), "bytes", "%.1f dB" % (10 * np.log10(255 ** 2 / max(err, 1e-9))))
    sys.exit(0)

import bmesh
import bpy
from mathutils import Vector

OUT = opt("--out", "/tmp/mascot")
MARK = "--mark" in argv
SAMPLES = int(opt("--samples", "256"))
WIDTH = int(opt("--width", "384" if MARK else "1320"))
os.makedirs(OUT, exist_ok=True)


def P(x, y, depth=0.0):
    """A point of the SVG, in scene units: X right, Z up, -Y toward the camera."""
    return Vector(((x - 110) / 100.0, depth, (115 - y) / 100.0))


def material(name, color, rough, metal=0.0, coat=0.0, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*color, 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


def link(ob, mat, parent=None, smooth=True):
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    if smooth and ob.type == "MESH":
        for p in ob.data.polygons:
            p.use_smooth = True
        ob.data.use_auto_smooth = True
        ob.data.auto_smooth_angle = math.radians(45)
    if parent is not None:
        ob.parent = parent
        ob.matrix_parent_inverse = parent.matrix_world.inverted()
    return ob


def ball(loc, scale, mat, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=64, ring_count=32, location=loc)
    ob = bpy.context.object
    ob.scale = scale
    return link(ob, mat, parent)


def disc(loc, radius, depth, mat, parent=None, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=radius, depth=depth, location=loc, rotation=(math.pi / 2, 0, 0))
    ob = bpy.context.object
    if bevel:
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = 4
        m.limit_method = "ANGLE"
    return link(ob, mat, parent)


def ring(loc, major, minor, mat, parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=160, minor_segments=24, location=loc, rotation=(math.pi / 2, 0, 0))
    return link(bpy.context.object, mat, parent)


def tube(points, radius, mat, parent=None):
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for q, v in zip(sp.points, points):
        q.co = (v[0], v[1], v[2], 1)
    ob = bpy.data.objects.new("tube", cu)
    bpy.context.collection.objects.link(ob)
    link(ob, mat, parent, smooth=False)
    for end in (points[0], points[-1]):  # round the ends
        ball(end, (radius, radius, radius), mat, parent)
    return ob


def bez(a, b, c, d, n=40):
    return [a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3 for t in (i / (n - 1) for i in range(n))]


def quad(a, b, c, n=24):
    return [a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t for t in (i / (n - 1) for i in range(n))]


def slab(outline, thick, mat, parent=None, bevel=0.008):
    """A flat shape in the face plane (outline: points at the front), `thick` deep toward the back."""
    bm = bmesh.new()
    front = [bm.verts.new(v) for v in outline]
    face = bm.faces.new(front)
    res = bmesh.ops.extrude_face_region(bm, geom=[face])
    for v in [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.y += thick
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("slab")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("slab", me)
    bpy.context.collection.objects.link(ob)
    if bevel:
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = 3
    return link(ob, mat, parent)


def star(center, radius, mat):
    """A cut four-point sparkle: a ridge from each point to a raised center, so each face takes the light its own way."""
    pts = []
    for k in range(8):
        a = math.pi / 2 - k * math.pi / 4
        r = radius if k % 2 == 0 else radius * 0.34
        pts.append(center + Vector((math.cos(a) * r, 0, math.sin(a) * r)))
    front, back = center + Vector((0, -radius * 0.42, 0)), center + Vector((0, radius * 0.3, 0))
    verts = pts + [front, back]
    faces = [(k, (k + 1) % 8, 8) for k in range(8)] + [((k + 1) % 8, k, 9) for k in range(8)]
    me = bpy.data.meshes.new("star")
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    ob = bpy.data.objects.new("star", me)
    bpy.context.collection.objects.link(ob)
    return link(ob, mat, smooth=False)


def build():
    face_gold = material("face", (1.0, 0.62, 0.09), 0.34, metal=1.0)
    lip_gold = material("lip", (1.0, 0.74, 0.2), 0.14, metal=1.0)
    edge_gold = material("edge", (0.82, 0.42, 0.035), 0.24, metal=1.0)
    limb = material("limb", (0.9, 0.42, 0.02), 0.3, metal=1.0)
    ink = material("ink", (0.022, 0.006, 0.07), 0.07, coat=1.0)
    shine = material("shine", (1.0, 1.0, 1.0), 0.3, emit=1.6)
    blush = material("blush", (1.0, 0.16, 0.16), 0.55, coat=0.3)
    mouth = material("mouth", (0.17, 0.004, 0.03), 0.4)
    tongue = material("tongue", (0.95, 0.12, 0.26), 0.32, coat=0.5)
    glove = material("glove", (0.82, 0.8, 0.88), 0.36, coat=0.4)
    shoe = material("shoe", (0.12, 0.018, 0.68), 0.12, coat=1.0)

    head = bpy.data.objects.new("head", None)
    bpy.context.collection.objects.link(head)
    head.location = P(110, 108)
    bpy.context.view_layer.update()
    c = Vector(head.location)
    f = -0.12  # the front face's depth
    disc(c, 0.80, 0.24, edge_gold, head, bevel=0.03)
    for k in range(132):  # the reeded edge
        a = math.tau * k / 132
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.0085, depth=0.17, location=c + Vector((math.cos(a) * 0.802, 0, math.sin(a) * 0.802)), rotation=(math.pi / 2, 0, 0))
        link(bpy.context.object, lip_gold, head)
    disc(c + Vector((0, f - 0.006, 0)), 0.74, 0.02, face_gold, head, bevel=0.008)
    ring(c + Vector((0, f - 0.008, 0)), 0.752, 0.045, lip_gold, head)
    ring(c + Vector((0, f - 0.016, 0)), 0.625, 0.022, lip_gold, head)

    front = f - 0.02
    for ex in (86, 134):
        ball(P(ex, 96, front), (0.10, 0.055, 0.132), ink, head)
        ball(P(ex + 3.6, 90.4, front - 0.056), (0.036, 0.014, 0.036), shine, head)
        ball(P(ex - 3.4, 101.5, front - 0.052), (0.015, 0.008, 0.015), shine, head)
    for cx in (62, 158):
        ball(P(cx, 119, front + 0.012), (0.10, 0.018, 0.072), blush, head)
    lips = quad(P(84, 122, front - 0.028), P(110, 154, front - 0.028), P(136, 122, front - 0.028), 40)
    slab(quad(P(84, 122, front - 0.012), P(110, 154, front - 0.012), P(136, 122, front - 0.012)), 0.04, mouth, head)
    slab(quad(P(96, 134.5, front - 0.026), P(110, 145, front - 0.026), P(124, 134.5, front - 0.026)) + quad(P(124, 134.5, front - 0.026), P(110, 126.5, front - 0.026), P(96, 134.5, front - 0.026))[1:-1], 0.02, tongue, head)
    tube(lips, 0.027, ink, head)
    tube([P(84, 122, front - 0.022), P(136, 122, front - 0.022)], 0.016, ink, head)
    head.rotation_euler = (math.radians(-7), 0, math.radians(-13))  # turned a little, so the reeded edge shows

    if MARK:
        return
    tube(bez(P(38, 119), P(22, 126), P(18, 141), P(28, 152)), 0.052, limb)
    ball(P(30, 154, -0.04), (0.115, 0.1, 0.11), glove)
    ball(P(38, 149, -0.09), (0.048, 0.045, 0.06), glove)
    ring(P(27.5, 148, 0.0), 0.06, 0.022, glove).rotation_euler = (math.radians(20), math.radians(32), 0)
    tube(bez(P(181, 97), P(198, 88), P(204, 70), P(198, 52)), 0.052, limb)
    ball(P(197, 46, -0.02), (0.118, 0.09, 0.118), glove)
    for a, b in ((P(191, 40, -0.02), P(186.5, 27, -0.03)), (P(198, 38, -0.02), P(198.5, 23, -0.03)), (P(204, 40, -0.02), P(209.5, 28, -0.03))):
        tube([a, b], 0.033, glove)
    tube([P(189, 49, -0.07), P(181.5, 41, -0.08)], 0.034, glove)
    ring(P(197.5, 57, -0.01), 0.062, 0.022, glove).rotation_euler = (math.radians(4), math.radians(8), 0)
    for lx, sx in ((88, 83), (132, 137)):
        tube([P(lx, 178), P(lx, 204)], 0.052, limb)
        ball(P(sx, 207, -0.05), (0.17, 0.15, 0.105), shoe)
        ball(P(sx, 212, -0.05), (0.176, 0.155, 0.028), material("sole" + str(lx), (0.62, 0.55, 0.85), 0.5))
    for (sx, sy, rad, col) in ((30, 54, 0.155, (1.0, 0.06, 0.28)), (168, 19, 0.115, (0.2, 0.05, 1.0)), (15, 104, 0.095, (0.0, 0.42, 0.86))):
        star(P(sx, sy, -0.05), rad, material(f"spark{sx}", col, 0.14, metal=0.55, coat=1.0, emit=0.12))


def studio():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.film_transparent = True
    sc.render.resolution_x = WIDTH
    sc.render.resolution_y = WIDTH if MARK else round(WIDTH * 230 / 220)
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    remap = nt.nodes.new("ShaderNodeMapRange")
    remap.inputs["From Min"].default_value = -1.0
    remap.inputs["From Max"].default_value = 1.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], remap.inputs["Value"])
    nt.links.new(remap.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.2, (0.22, 0.09, 0.16, 1)
    els[1].position, els[1].color = 0.95, (0.92, 0.92, 1.0, 1)
    for pos, col in ((0.44, (0.5, 0.26, 0.1, 1)), (0.52, (0.95, 0.82, 0.55, 1)), (0.7, (0.45, 0.38, 0.5, 1))):
        els.new(pos).color = col
    bg.inputs["Strength"].default_value = 0.9

    def area(loc, size, energy, color):
        bpy.ops.object.light_add(type="AREA", location=loc)
        L = bpy.context.object
        L.data.size = size
        L.data.energy = energy
        L.data.color = color
        L.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    area((-2.6, -3.2, 2.8), 2.0, 110, (1.0, 0.96, 0.9))
    area((3.4, -2.4, 0.4), 1.6, 40, (0.82, 0.88, 1.0))
    area((1.2, 2.2, 2.0), 1.4, 120, (1.0, 0.9, 0.7))
    cam = bpy.data.cameras.new("c")
    cam.lens = 135
    cam.sensor_width = 36
    cam.sensor_fit = "VERTICAL"
    cam.sensor_height = 36
    ob = bpy.data.objects.new("c", cam)
    sc.collection.objects.link(ob)
    sc.camera = ob
    height = 1.7 if MARK else 2.30
    dist = height / 2 / (18 / 135)
    target = P(110, 108) if MARK else Vector((0, 0, 0))
    ob.location = target + Vector((0, -dist, 0))
    ob.rotation_euler = (math.pi / 2, 0, 0)


for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
studio()
build()
bpy.context.scene.render.filepath = os.path.join(OUT, "mark.png" if MARK else "mascot.png")
bpy.ops.render.render(write_still=True)
print("wrote", bpy.context.scene.render.filepath)
