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


def gem(top):
    """A brilliant: an octagonal table, eight kites and sixteen triangles on the crown, a pointed pavilion. Sits tip down on `top`."""
    n = 8
    R_g, R_t = 0.36, 0.19
    R_s = R_g * math.cos(math.radians(22.5))
    h_crown, h_pav = 0.12, 0.2
    z_g = top + h_pav + 0.01
    bm = bmesh.new()
    T = [bm.verts.new((R_t * math.cos(math.radians(45 * k)), R_t * math.sin(math.radians(45 * k)), z_g + h_crown)) for k in range(n)]
    G = []
    for i in range(2 * n):
        a = math.radians(22.5 * i)
        r = R_s if i % 2 == 0 else R_g
        G.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z_g)))
    tip = bm.verts.new((0, 0, top + 0.01))
    bm.faces.new(T)
    for k in range(n):
        kn = (k + 1) % n
        bm.faces.new((T[k], G[2 * k], G[2 * k + 1]))
        bm.faces.new((T[k], G[2 * k + 1], T[kn]))
        bm.faces.new((T[kn], G[2 * k + 1], G[(2 * k + 2) % (2 * n)]))
    for i in range(2 * n):
        bm.faces.new((G[i], G[(i + 1) % (2 * n)], tip))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("gem")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("gem", me)
    bpy.context.collection.objects.link(ob)
    for p in ob.data.polygons:
        p.use_smooth = False
    m = new_mat("emerald-stone")
    bs = principled(m)
    bs.inputs["Base Color"].default_value = (0.0, 0.46, 0.14, 1)
    bs.inputs["Roughness"].default_value = 0.04
    bs.inputs["Coat Weight"].default_value = 1.0
    bs.inputs["Coat Roughness"].default_value = 0.02
    bs.inputs["Specular IOR Level"].default_value = 1.0
    bs.inputs["Subsurface Weight"].default_value = 0.2
    bs.inputs["Subsurface Radius"].default_value = (0.05, 0.4, 0.1)
    bs.inputs["Emission Color"].default_value = (0.02, 0.9, 0.3, 1)
    bs.inputs["Emission Strength"].default_value = 0.06
    ob.data.materials.append(m)
    return ob


def bomb(top):
    r = 0.255
    c = Vector((-0.045, -0.05, top + r))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=96, ring_count=48, location=c)
    body = bpy.context.object
    bpy.ops.object.shade_smooth()
    body.data.materials.append(enamel("iron", (0.012, 0.012, 0.018), 0.16))
    d = Vector((0.55, 0.55, 0.62)).normalized()
    cap_c = c + d * (r + 0.018)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.078, depth=0.07, vertices=48, location=cap_c)
    cap = bpy.context.object
    cap.rotation_euler = (0, math.acos(d.z), math.atan2(d.y, d.x))
    bpy.ops.object.shade_smooth()
    cap.data.materials.append(gold(0.9))
    bv = cap.modifiers.new("bevel", "BEVEL")
    bv.width = 0.012
    bv.segments = 3
    tip = cap_c + d * 0.035
    # the fuse: a rope curling out of the cap toward the upper right
    cu = bpy.data.curves.new("fuse", "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = 16
    cu.bevel_depth = 0.014
    cu.bevel_resolution = 4
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(2)
    p0, p1, p2 = sp.bezier_points
    p0.co = tip
    p0.handle_left = tip - d * 0.05
    p0.handle_right = tip + Vector((0.07, 0.03, 0.06))
    p1.co = tip + Vector((0.13, 0.12, 0.07))
    p1.handle_left = p1.co + Vector((-0.06, 0.0, 0.0))
    p1.handle_right = p1.co + Vector((0.05, 0.05, 0.0))
    p2.co = tip + Vector((0.12, 0.27, 0.08))
    p2.handle_left = p2.co + Vector((0.0, -0.06, 0.0))
    p2.handle_right = p2.co + Vector((0.0, 0.04, 0.0))
    fuse = bpy.data.objects.new("fuse", cu)
    bpy.context.collection.objects.link(fuse)
    rope = new_mat("rope")
    b = principled(rope)
    b.inputs["Base Color"].default_value = (0.5, 0.33, 0.14, 1)
    b.inputs["Roughness"].default_value = 0.75
    noise_bump(rope, 60.0, 0.4, aniso=(1, 1, 1))
    fuse.data.materials.append(rope)
    # the spark at its end: a hot core and a small star around it
    end = p2.co
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, segments=24, ring_count=12, location=end + Vector((0, 0.01, 0.01)))
    bpy.context.object.data.materials.append(emitter("spark", (1.0, 0.85, 0.35), 14.0))
    st = poly_slab("spark-star", star_pts(7, 0.085, 0.032, 12), 0.006, end.z + 0.012, emitter("sparkstar", (1.0, 0.42, 0.05), 6.0), 0)
    st.location = (end.x, end.y + 0.01, 0)
    return body


def burst():
    poly_slab("fire-outer", star_pts(12, 0.47, 0.27, 5), 0.01, 0.0, molten(2.05, 2.0, False), 0.004, 2)
    poly_slab("fire-mid", star_pts(12, 0.36, 0.2, 20), 0.01, 0.012, molten(2.7, 2.6, False), 0.004, 2)
    poly_slab("fire-in", star_pts(8, 0.23, 0.13, 0), 0.01, 0.024, emitter("fire-i", (1.0, 0.78, 0.22), 1.7), 0.004, 2)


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
            shadow_catcher(top)
        lights(0.1 if name == "bomb" else 0.26)
        camera_top(1.0)
        render(os.path.join(OUT, f"piece-{name}.png"))
