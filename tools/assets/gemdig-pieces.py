# The cells of Gem Dig, rendered: a tile of packed earth with pebbles (undug), the same tile with a dug bowl (dug and empty), the bowl lit from below by a cyan glow
# (a gem found there) and the bowl with a faint amber glow (a gem you never found, shown at the end), plus the cut diamond that sits in the found one. Art lane,
# 2026-12-15, queue item 23: the cells were flat brown and green radial gradients with a small flat diamond sprite.
#
#   blender -b -P tools/assets/gemdig-pieces.py -- --out DIR [--scale 2] [--samples 192] [--ss 2]
#
# A cell is about 59 CSS px square with a 10 px corner (css/minigames.css .gd-cell) and each picture fills its frame edge to edge so css/gemdigskin.css can lay it
# straight over the cell. One PNG (RGBA) per picture: plate-{dirt,hollow,found,missed}.png and piece-diamond.png. tools/assets/gemdig-pieces-finish.py joins the plates
# into one sheet and writes the diamond beside it (assets/gemdig/plates.webp, diamond.webp).
import math
import os
import random
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/gemdig-pieces")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)
PX = SCALE * SS
UNIT_PX = 64.0
R = 10.0 / 59.0
TOP = 0.1       # the top of the tile
FLOOR = 0.04    # the floor of a dug bowl


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 8
    sc.render.resolution_x = int(round(UNIT_PX * PX))
    sc.render.resolution_y = int(round(UNIT_PX * PX))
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


def earth():
    """Packed earth: a mottled brown from a noise ramp and a strong fine bump."""
    m = new_mat("earth")
    b = principled(m)
    b.inputs["Roughness"].default_value = 0.9
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (3.6, 3.6, 3.6)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Detail"].default_value = 8.0
    nz.inputs["Roughness"].default_value = 0.62
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (0.07, 0.035, 0.015, 1)
    ramp.color_ramp.elements[1].position = 0.68
    ramp.color_ramp.elements[1].color = (0.5, 0.3, 0.14, 1)
    mp2 = nt.nodes.new("ShaderNodeMapping")
    mp2.inputs["Scale"].default_value = (24.0, 24.0, 24.0)
    nz2 = nt.nodes.new("ShaderNodeTexNoise")
    nz2.inputs["Detail"].default_value = 6.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 1.1
    bump.inputs["Distance"].default_value = 0.03
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(tc.outputs["Object"], mp2.inputs["Vector"])
    nt.links.new(mp2.outputs["Vector"], nz2.inputs["Vector"])
    nt.links.new(nz2.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def pit_mat(glow=None, strength=0.0):
    """The inside of a dug pit: dark earth; with `glow` its floor shines from the middle outward (a spherical gradient drives the emission strength)."""
    m = new_mat("pit")
    b = principled(m)
    b.inputs["Base Color"].default_value = (0.045, 0.024, 0.012, 1)
    b.inputs["Roughness"].default_value = 0.95
    if glow:
        nt = m.node_tree
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (2.6, 2.6, 2.6)
        gr = nt.nodes.new("ShaderNodeTexGradient")
        gr.gradient_type = "SPHERICAL"
        mu = nt.nodes.new("ShaderNodeMath")
        mu.operation = "MULTIPLY"
        mu.inputs[1].default_value = strength
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
        nt.links.new(gr.outputs["Fac"], mu.inputs[0])
        nt.links.new(mu.outputs["Value"], b.inputs["Emission Strength"])
        b.inputs["Emission Color"].default_value = (*glow, 1)
    return m


def stone():
    m = new_mat("pebble")
    b = principled(m)
    b.inputs["Base Color"].default_value = (0.3, 0.25, 0.2, 1)
    b.inputs["Roughness"].default_value = 0.6
    return m


def emitter(color, strength):
    m = new_mat("glow")
    b = principled(m)
    b.inputs["Base Color"].default_value = (0.01, 0.01, 0.01, 1)
    b.inputs["Emission Color"].default_value = (*color, 1)
    b.inputs["Emission Strength"].default_value = strength
    return m


def rounded_pts(w, h, r, steps=8):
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


def tile(bowl, pit=None):
    """The earth tile; with `bowl` a pit is cut out of its top (a bevelled cylinder, Boolean difference, so the floor is flat and the walls slope) and its inside takes
    the material `pit`; pebbles lie only on the undug tile."""
    inset = 0.008
    t = poly_slab("tile", rounded_pts(1 - 2 * inset, 1 - 2 * inset, R, 8), TOP, 0.0, earth())
    if bowl:
        t.data.materials.append(pit or pit_mat())
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.4, depth=0.3, location=(0, 0, FLOOR + 0.15))
        cut = bpy.context.object
        cv = cut.modifiers.new("bevel", "BEVEL")
        cv.width = 0.1
        cv.segments = 6
        cv.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier="bevel")
        cut.data.materials.append(pit or pit_mat())
        bo = t.modifiers.new("bowl", "BOOLEAN")
        bo.operation = "DIFFERENCE"
        bo.object = cut
        bo.solver = "EXACT"
        bo.material_mode = "TRANSFER"
        bpy.context.view_layer.objects.active = t
        bpy.ops.object.modifier_apply(modifier="bowl")
        bpy.data.objects.remove(cut, do_unlink=True)
    bv = t.modifiers.new("bevel", "BEVEL")
    bv.width = 0.03
    bv.segments = 4
    bv.limit_method = "ANGLE"
    bv.angle_limit = math.radians(40)
    if not bowl:
        rnd = random.Random(11)
        for gx in range(3):
            for gy in range(3):
                if rnd.random() < 0.25:
                    continue
                x = -0.33 + gx * 0.33 + rnd.uniform(-0.09, 0.09)
                y = -0.33 + gy * 0.33 + rnd.uniform(-0.09, 0.09)
                s_ = rnd.uniform(0.035, 0.08)
                bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0, location=(x, y, TOP + 0.004))
                p = bpy.context.object
                p.scale = (s_, s_ * rnd.uniform(0.7, 1.0), s_ * 0.5)
                p.rotation_euler = (0, 0, rnd.uniform(0, 3.14))
                p.data.materials.append(stone())
                bpy.ops.object.shade_smooth()
    return t


def lights():
    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.8, 0.76, 0.85, 1)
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


def camera_top():
    bpy.ops.object.camera_add(location=(0, 0, 6))
    cam = bpy.context.object
    cam.rotation_euler = (0, 0, 0)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 1.0
    bpy.context.scene.camera = cam


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)
    print("wrote", path)


def diamond(top):
    """A brilliant: an octagonal table, eight kites and sixteen triangles on the crown, a pointed pavilion; ice-blue and glossy, flat facets. Sits tip down on `top`."""
    n = 8
    R_g, R_t = 0.31, 0.165
    R_s = R_g * math.cos(math.radians(22.5))
    h_crown, h_pav = 0.1, 0.17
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
    me = bpy.data.meshes.new("diamond")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("diamond", me)
    bpy.context.collection.objects.link(ob)
    for p in ob.data.polygons:
        p.use_smooth = False
    m = new_mat("ice")
    b = principled(m)
    b.inputs["Base Color"].default_value = (0.34, 0.74, 1.0, 1)
    b.inputs["Roughness"].default_value = 0.03
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.02
    b.inputs["Specular IOR Level"].default_value = 1.0
    b.inputs["Subsurface Weight"].default_value = 0.2
    b.inputs["Subsurface Radius"].default_value = (0.2, 0.4, 0.6)
    b.inputs["Emission Color"].default_value = (0.3, 0.7, 1.0, 1)
    b.inputs["Emission Strength"].default_value = 0.12
    ob.data.materials.append(m)
    return ob


PLATES = {
    "dirt": lambda: tile(False),
    "hollow": lambda: tile(True),
    "found": lambda: tile(True, pit_mat((0.14, 0.5, 1.0), 1.15)),
    "missed": lambda: tile(True, pit_mat((1.0, 0.52, 0.08), 0.42)),
}

for name, build in PLATES.items():
    fresh()
    build()
    lights()
    camera_top()
    render(os.path.join(OUT, f"plate-{name}.png"))

# the diamond: lit over a camera-hidden copy of the glowing pit so the gem sees its light, with a round shadow catcher on the pit's flat floor
fresh()
t = tile(True, pit_mat((0.14, 0.5, 1.0), 1.15))
t.visible_camera = False
diamond(FLOOR)
bpy.ops.mesh.primitive_circle_add(vertices=96, radius=0.29, fill_type="NGON", location=(0, 0, FLOOR + 0.0008))
bpy.context.object.is_shadow_catcher = True
lights()
camera_top()
render(os.path.join(OUT, "piece-diamond.png"))
