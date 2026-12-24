# The tiles of Mines, rendered: a gold-framed amethyst button (hidden), the same frame holding emerald (safe), charred crimson (mine) and molten (boom), and the three
# pieces that sit on them: a cut emerald gem, a lit bomb and the fireball of the one that went off. Art lane, 2026-12-15, queue item 19: the old tiles were flat violet
# and green gradients with a text diamond and a text star.
#
#   blender -b -P tools/assets/mines-pieces.py -- --out DIR --kind plates [--scale 2] [--samples 192] [--ss 2]
#   blender -b -P tools/assets/mines-pieces.py -- --out DIR --kind pieces
#
# A tile is 64 CSS px square with a 10 px corner, as the game draws it (css/mines.css .mn-cell), and fills the picture edge to edge so css/minesskin.css can lay it
# straight over the cell. One PNG (RGBA) per picture: plate-{hidden,safe,mine,boom}.png and piece-{gem,bomb,burst}.png. tools/assets/mines-pieces-finish.py joins
# the plates into one sheet and the pieces into another (assets/mines/plates.webp, pieces.webp).
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/mines-pieces")
KIND = opt("--kind", "plates")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
ONLY = opt("--only", "")          # one piece: gem, bomb or burst
RIM = float(opt("--rim", "55"))   # the bomb's rim cards, in watts
BARE = "--bare" in argv          # no shadow under it, for a game that lays the piece on its own ground (Whack and Catch use the bomb)
os.makedirs(OUT, exist_ok=True)

PX = SCALE * SS
W = H = 1.0          # the tile, in units (64 px = 1)
R = 10.0 / 64.0      # its corner
FRAME_TOP = 0.08     # the frame's height


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 12
    sc.cycles.transmission_bounces = 12
    sc.cycles.glossy_bounces = 6
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.render.resolution_x = int(round(W * 64 * PX))
    sc.render.resolution_y = int(round(H * 64 * PX))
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
    m = new_mat("gold")
    b = principled(m)
    b.inputs["Base Color"].default_value = (1.0 * tint, 0.72 * tint, 0.14 * tint, 1)
    b.inputs["Metallic"].default_value = 0.6
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Coat Weight"].default_value = 0.25
    b.inputs["Coat Roughness"].default_value = 0.15
    noise_bump(m, 6.0, 0.14, aniso=(1, 70, 1), detail=3.0)  # brushed: the noise stretched along one axis
    return m


def enamel(name, base, rough=0.14, sss=0.0, sss_radius=(0.3, 0.1, 0.4)):
    m = new_mat(name)
    b = principled(m)
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.03
    b.inputs["Specular IOR Level"].default_value = 0.7
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = sss_radius
    return m


def cabochon(name, edge, centre, dome, rough=0.12, sss=0.0, sss_radius=(0.3, 0.1, 0.4)):
    """A glossy cushion: its color runs from `edge` to `centre` and a radial bump of strength `dome` makes it read as a dome under the lights."""
    m = enamel(name, edge, rough, sss, sss_radius)
    nt = m.node_tree
    b = principled(m)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (2.6, 2.6, 2.6)
    gr = nt.nodes.new("ShaderNodeTexGradient")
    gr.gradient_type = "SPHERICAL"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*edge, 1)
    ramp.color_ramp.elements[1].color = (*centre, 1)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = dome
    bump.inputs["Distance"].default_value = 0.1
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
    nt.links.new(gr.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(gr.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def molten(scale=2.6, strength=2.4, charred=True):
    """Emission from a radial ramp broken up by noise: white-yellow in the middle, orange, then a charred red edge."""
    m = new_mat("molten")
    b = principled(m)
    b.inputs["Base Color"].default_value = (0.02, 0.005, 0.003, 1)
    b.inputs["Roughness"].default_value = 0.5
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    gr = nt.nodes.new("ShaderNodeTexGradient")
    gr.gradient_type = "SPHERICAL"
    mp2 = nt.nodes.new("ShaderNodeMapping")
    mp2.inputs["Scale"].default_value = (9.0, 9.0, 9.0)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Detail"].default_value = 5.0
    nz.inputs["Roughness"].default_value = 0.62
    nz.inputs["Distortion"].default_value = 0.6
    ma = nt.nodes.new("ShaderNodeMath")
    ma.operation = "MULTIPLY_ADD"
    ma.inputs[1].default_value = 0.55
    ma.inputs[2].default_value = -0.27
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    els[0].position = 0.12
    els[0].color = (0.05, 0.004, 0.003, 1) if charred else (0.8, 0.07, 0.01, 1)
    els[1].position = 1.0
    els[1].color = (1.0, 0.9, 0.35, 1)
    e1 = els.new(0.38)
    e1.color = (0.75, 0.05, 0.01, 1)
    e2 = els.new(0.66)
    e2.color = (1.0, 0.36, 0.03, 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
    nt.links.new(tc.outputs["Object"], mp2.inputs["Vector"])
    nt.links.new(mp2.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], ma.inputs[0])
    nt.links.new(gr.outputs["Fac"], add.inputs[0])
    nt.links.new(ma.outputs["Value"], add.inputs[1])
    nt.links.new(add.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = strength
    return m


def emitter(name, color, strength):
    m = new_mat(name)
    b = principled(m)
    b.inputs["Base Color"].default_value = (0.02, 0.01, 0.0, 1)
    b.inputs["Emission Color"].default_value = (*color, 1)
    b.inputs["Emission Strength"].default_value = strength
    return m


def poly_slab(name, pts, thick, z0, mat, bevel, segments=4, angle=40):
    """A polygon extruded up by `thick`, its bottom at z0."""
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


def rounded_pts(w, h, r, steps=8):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(steps + 1):
            a = math.radians(a0 + 90 * i / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def star_pts(n, r_out, r_in, rot=0.0):
    pts = []
    for i in range(2 * n):
        a = math.radians(rot) + math.pi * i / n
        r = r_out if i % 2 == 0 else r_in
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


def lights(world_strength=0.26):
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


# the four plates: a brushed gold frame and an inner cushion that changes with the state
PLATES = {
    #            frame tint, cushion material, cushion thickness
    "hidden": (1.0, lambda: cabochon("amethyst", (0.12, 0.03, 0.5), (0.62, 0.34, 1.0), 0.8, 0.17, sss=0.25), 0.07),
    "safe": (1.0, lambda: cabochon("emerald", (0.006, 0.13, 0.055), (0.03, 0.42, 0.18), 0.25, 0.14), 0.012),
    "mine": (0.62, lambda: cabochon("crimson", (0.03, 0.002, 0.008), (0.2, 0.025, 0.05), 0.25, 0.2), 0.012),
    "boom": (0.5, molten, 0.016),
}


def build_plate(state):
    tint, cushion, thick = PLATES[state]
    inset = 0.006  # keep the bevel's highlight inside the frame
    objs = [poly_slab("frame", rounded_pts(W - 2 * inset, H - 2 * inset, R, 8), FRAME_TOP, 0.0, gold(tint), 0.026)]
    cw = 0.82
    objs.append(poly_slab("cushion", rounded_pts(cw, cw, 0.09, 8), thick, FRAME_TOP, cushion(), 0.03 if state == "hidden" else 0.006, segments=6 if state == "hidden" else 3))
    return objs, FRAME_TOP + thick


def shadow_catcher(z):
    bpy.ops.mesh.primitive_plane_add(size=0.8, location=(0, 0, z + 0.0004))  # as wide as the cushion, so a shadow never falls on the frame
    p = bpy.context.object
    p.is_shadow_catcher = True


def facet_mesh(name, verts, faces, mats, idx):
    """Flat faces, each with its own material."""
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


def cut_stone(name, base, glow, rough=0.03):
    m = new_mat(name)
    b = principled(m)
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Metallic"].default_value = 0.55
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.01
    b.inputs["Emission Color"].default_value = (*base, 1)
    b.inputs["Emission Strength"].default_value = glow
    return m


def card(loc, size, strength, color=(1.0, 0.98, 0.95)):
    """A soft box the polished faces can see and the camera cannot."""
    bpy.ops.object.light_add(type="AREA", location=loc)
    li = bpy.context.object
    li.data.energy = strength
    li.data.size = size
    li.data.color = color
    li.rotation_euler = Vector((-loc[0], -loc[1], -loc[2] + 0.2)).to_track_quat("-Z", "Y").to_euler()


def gem(top):
    """An emerald cut seen from above: a clipped rectangle, three rows of step facets up to a flat table, and inside the table the facets of the pavilion
    showing through. Every facet has its own tone, the way a cut stone throws light back unevenly."""
    tones = [((0.55, 1.0, 0.68), 0.55), ((0.06, 0.62, 0.24), 0.16), ((0.0, 0.3, 0.11), 0.06), ((0.16, 0.85, 0.38), 0.3),
             ((0.0, 0.17, 0.07), 0.02), ((0.01, 0.45, 0.18), 0.12), ((0.85, 1.0, 0.9), 0.9)]
    mats = [cut_stone(f"em{i}", c, e) for i, (c, e) in enumerate(tones)]
    hw, hh, cut = 0.29, 0.36, 0.12

    def outline(k, z):  # k: 1 at the girdle, smaller toward the table
        w, h, c = hw - (1 - k) * 0.3, hh - (1 - k) * 0.3, cut * (0.35 + 0.65 * k)
        return [(-w + c, -h, z), (w - c, -h, z), (w, -h + c, z), (w, h - c, z), (w - c, h, z), (-w + c, h, z), (-w, h - c, z), (-w, -h + c, z)]

    z0 = top + 0.02
    rings = [outline(1.0, z0), outline(0.82, z0 + 0.075), outline(0.64, z0 + 0.12), outline(0.48, z0 + 0.14)]
    verts = [v for ring_ in rings for v in ring_]
    # sides 0..7: bottom, bottom right corner, right, top right corner, top, top left corner, left, bottom left corner
    by_row = [(1, 3, 5, 0, 6, 0, 3, 2), (4, 1, 0, 3, 5, 1, 2, 5), (2, 5, 3, 1, 0, 3, 4, 1)]
    faces, idx = [], []
    for r in range(3):
        for i in range(8):
            j = (i + 1) % 8
            faces.append((r * 8 + i, r * 8 + j, (r + 1) * 8 + j, (r + 1) * 8 + i))
            idx.append(by_row[r][i])
    # the table: a fan of pavilion facets meeting on a keel
    k0, k1 = len(verts), len(verts) + 1
    zt = z0 + 0.14
    verts += [(0.0, -0.075, zt), (0.0, 0.075, zt)]
    t = 24
    for i, (keel, tone) in enumerate(zip((k0, k0, None, k1, k1, k1, None, k0), (2, 1, 5, 3, 4, 2, 0, 5))):
        j = (i + 1) % 8
        if i == 2:  # the long right side reaches both ends of the keel
            faces += [(t + i, t + j, k0), (t + j, k1, k0)]
            idx += [5, 1]
        elif i == 6:
            faces += [(t + i, t + j, k1), (t + j, k0, k1)]
            idx += [3, 4]
        else:
            faces.append((t + i, t + j, keel))
            idx.append(tone)
    ob = facet_mesh("gem", verts, faces, mats, idx)
    ob.rotation_euler = (math.radians(9), math.radians(-7), math.radians(-18))
    # sparks of light on two corners
    for sx, sy, r in ((-0.15, 0.2, 0.085), (0.2, -0.17, 0.05)):
        st = poly_slab("glint", star_pts(4, r, r * 0.12, 45 - 45), 0.004, z0 + 0.2, emitter("glint", (1.0, 1.0, 0.95), 2.4), 0)
        st.location = (sx, sy, 0)
    card((-1.3, 0.9, 1.6), 0.7, 14)
    card((1.2, -1.0, 1.2), 0.5, 7, (0.8, 1.0, 0.9))
    return ob


def tube(name, pts, radius, mat):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = 12
    cu.bevel_depth = radius
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for q, v in zip(sp.points, pts):
        q.co = (v[0], v[1], v[2], 1)
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def bomb(top):
    """A cast-iron ball with its pitted skin, a knurled brass collar, a fuse twisted from two cords and a spray of sparks at its end."""
    r = 0.265
    c = Vector((-0.06, -0.07, top + r))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=96, ring_count=48, location=c)
    body = bpy.context.object
    bpy.ops.object.shade_smooth()
    iron = enamel("iron", (0.016, 0.017, 0.022), 0.24)
    principled(iron).inputs["Metallic"].default_value = 0.65
    principled(iron).inputs["Coat Weight"].default_value = 0.55
    noise_bump(iron, 34.0, 0.22, detail=4.0)
    body.data.materials.append(iron)
    d = Vector((0.55, 0.55, 0.62)).normalized()
    brass = gold(0.95)
    for rad, depth, off in ((0.096, 0.05, 0.004), (0.074, 0.075, 0.04)):
        bpy.ops.mesh.primitive_cylinder_add(radius=rad, depth=depth, vertices=48, location=c + d * (r + off))
        cap = bpy.context.object
        cap.rotation_euler = (0, math.acos(d.z), math.atan2(d.y, d.x))
        bv = cap.modifiers.new("bevel", "BEVEL")
        bv.width = 0.01
        bv.segments = 3
        cap.data.materials.append(brass)
    side = d.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(d).normalized()
    for k in range(18):  # the knurls round the collar
        a = math.tau * k / 18
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.014, segments=12, ring_count=8, location=c + d * (r + 0.02) + (side * math.cos(a) + up * math.sin(a)) * 0.096)
        bpy.context.object.data.materials.append(brass)
    tip = c + d * (r + 0.078)
    # the fuse: along a curve toward the upper right, two cords wound round each other
    ctrl = [tip, tip + Vector((0.09, 0.05, 0.07)), tip + Vector((0.19, 0.15, 0.06)), tip + Vector((0.11, 0.24, 0.07))]

    def bez(u):
        a, b_, cc, dd = ctrl
        return a * (1 - u) ** 3 + b_ * 3 * u * (1 - u) ** 2 + cc * 3 * u * u * (1 - u) + dd * u ** 3

    for k, col in enumerate(((0.55, 0.36, 0.14), (0.34, 0.2, 0.07))):
        cord = new_mat(f"cord{k}")
        principled(cord).inputs["Base Color"].default_value = (*col, 1)
        principled(cord).inputs["Roughness"].default_value = 0.7
        noise_bump(cord, 70.0, 0.4)
        pts = []
        for i in range(90):
            u = i / 89
            tang = (bez(min(1, u + 0.01)) - bez(max(0, u - 0.01))).normalized()
            n1 = tang.cross(Vector((0, 0, 1))).normalized()
            n2 = n1.cross(tang).normalized()
            a = u * math.tau * 7 + k * math.pi
            pts.append(bez(u) + (n1 * math.cos(a) + n2 * math.sin(a)) * 0.009)
        tube(f"fuse{k}", pts, 0.011, cord)
    end = bez(1.0) + Vector((0, 0, 0.02))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.028, segments=24, ring_count=12, location=end)
    bpy.context.object.data.materials.append(emitter("core", (1.0, 0.92, 0.6), 9.0))
    rnd = __import__("random").Random(7)
    hot, warm = emitter("spark-hot", (1.0, 0.82, 0.25), 3.0), emitter("spark-warm", (1.0, 0.4, 0.03), 2.2)
    for k in range(34):
        a = math.tau * k / 34 + rnd.uniform(-0.1, 0.1)
        v = Vector((math.cos(a), math.sin(a), rnd.uniform(0.0, 0.35))).normalized()
        r0, r1 = rnd.uniform(0.028, 0.05), rnd.uniform(0.07, 0.14 if k % 3 == 0 else 0.1)
        tube(f"spark{k}", [end + v * r0, end + v * r1], 0.0038, hot if k % 2 else warm)
    card((-1.1, 0.7, 1.5), 0.55, 22)
    card((1.4, -0.8, 0.5), 0.4, 14, (1.0, 0.62, 0.35))
    card((-0.2, -1.6, 0.7), 1.2, 9, (0.65, 0.7, 1.0))
    # two rim cards level with the ball: each draws a bright crescent along the iron's edge, so the black ball stands off its dark tile (draws-check.cjs, 3:1)
    card((-1.15, 0.5, c.z + 0.02), 0.6, RIM, (0.8, 0.86, 1.0))
    card((1.1, -0.7, c.z - 0.04), 0.6, RIM * 0.85, (1.0, 0.72, 0.5))
    return body


def fire_volume():
    """A ball of fire as a volume: the distance from the middle, pushed about by noise, picks the color (white at the heart, then yellow, orange, red, soot)
    and how thick it is."""
    m = new_mat("fireball")
    nt = m.node_tree
    nt.nodes.remove(principled(m))
    out = nt.nodes["Material Output"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    length = nt.nodes.new("ShaderNodeVectorMath")
    length.operation = "LENGTH"
    nt.links.new(tc.outputs["Object"], length.inputs[0])
    field = length.outputs["Value"]
    for scale, amp, detail in ((4.2, 1.05, 2.0), (12.0, 0.34, 4.0)):
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = scale
        nz.inputs["Detail"].default_value = detail
        nz.inputs["Roughness"].default_value = 0.55
        nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        sub = nt.nodes.new("ShaderNodeMath")
        sub.operation = "MULTIPLY_ADD"
        sub.inputs[1].default_value = amp
        sub.inputs[2].default_value = -amp / 2
        nt.links.new(nz.outputs["Fac"], sub.inputs[0])
        add = nt.nodes.new("ShaderNodeMath")
        add.operation = "ADD"
        nt.links.new(field, add.inputs[0])
        nt.links.new(sub.outputs["Value"], add.inputs[1])
        field = add.outputs["Value"]
    norm = nt.nodes.new("ShaderNodeMapRange")
    norm.inputs["From Min"].default_value = 0.0
    norm.inputs["From Max"].default_value = 0.44
    nt.links.new(field, norm.inputs["Value"])

    def ramp(stops):
        n = nt.nodes.new("ShaderNodeValToRGB")
        els = n.color_ramp.elements
        while len(els) < len(stops):
            els.new(0.5)
        for el, (pos, col) in zip(els, stops):
            el.position = pos
            el.color = (*col, 1)
        nt.links.new(norm.outputs["Result"], n.inputs["Fac"])
        return n

    color = ramp(((0.3, (1.0, 0.93, 0.5)), (0.52, (1.0, 0.6, 0.03)), (0.7, (1.0, 0.2, 0.003)), (0.84, (0.5, 0.025, 0.002)), (0.95, (0.05, 0.008, 0.004))))
    power = ramp(((0.3, (26, 26, 26)), (0.55, (13, 13, 13)), (0.72, (9, 9, 9)), (0.86, (4.5, 4.5, 4.5)), (0.98, (0, 0, 0))))
    thick = ramp(((0.45, (9, 9, 9)), (0.82, (11, 11, 11)), (0.99, (0, 0, 0))))
    emit = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(color.outputs["Color"], emit.inputs["Color"])
    nt.links.new(power.outputs["Color"], emit.inputs["Strength"])
    soot = nt.nodes.new("ShaderNodeVolumeAbsorption")
    soot.inputs["Color"].default_value = (0, 0, 0, 1)
    nt.links.new(thick.outputs["Color"], soot.inputs["Density"])
    both = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(emit.outputs["Emission"], both.inputs[0])
    nt.links.new(soot.outputs["Volume"], both.inputs[1])
    nt.links.new(both.outputs["Shader"], out.inputs["Volume"])
    return m


def burst():
    """The one that went off: a fireball, with embers flying out of it and bits of the casing."""
    bpy.context.scene.cycles.volume_step_rate = 0.25
    bpy.context.scene.cycles.volume_max_steps = 1024
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.5, location=(0, 0, 0))
    bpy.context.object.data.materials.append(fire_volume())
    rnd = __import__("random").Random(11)
    hot, warm = emitter("ember-hot", (1.0, 0.78, 0.2), 2.4), emitter("ember-warm", (1.0, 0.3, 0.01), 1.8)
    for k in range(46):
        a = math.tau * k / 46 + rnd.uniform(-0.12, 0.12)
        v = Vector((math.cos(a), math.sin(a), 0.0))
        r1 = rnd.uniform(0.33, 0.485)
        r0 = r1 - rnd.uniform(0.02, 0.09)
        tube(f"ember{k}", [v * r0 + Vector((0, 0, 0.3)), v * r1 + Vector((0, 0, 0.3))], rnd.uniform(0.003, 0.007), hot if k % 3 else warm)
    iron = enamel("shard", (0.02, 0.016, 0.016), 0.3)
    for k in range(7):
        a = math.tau * k / 7 + 0.4
        rr = rnd.uniform(0.3, 0.42)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rnd.uniform(0.018, 0.032), location=(math.cos(a) * rr, math.sin(a) * rr, 0.42))
        o = bpy.context.object
        o.scale = (1.0, rnd.uniform(0.5, 0.8), 0.6)
        o.rotation_euler = (rnd.random() * 3, rnd.random() * 3, a)
        o.data.materials.append(iron)


if KIND == "plates":
    for state in PLATES:
        fresh()
        build_plate(state)
        lights()
        camera_top(1.0)
        render(os.path.join(OUT, f"plate-{state}.png"))
else:
    # the gem lies on the emerald plate and the bomb on the crimson one: the plate is in the scene so the glass and the iron see it, but the camera does not
    for name in ("gem", "bomb", "burst"):
        if ONLY and name != ONLY:
            continue
        fresh()
        if name == "burst":
            burst()
        else:
            objs, top = build_plate("safe" if name == "gem" else "mine")
            for o in objs:
                o.visible_camera = False
            if name == "gem":
                gem(top)
            else:
                bomb(top)
            if not BARE:
                shadow_catcher(top)
        lights(0.1 if name == "bomb" else 0.26)
        camera_top(1.14 if name == "burst" else 1.0)  # the blast stays inside the gold frame, on the charred cushion it stands out against
        render(os.path.join(OUT, f"piece-{name}.png"))
