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


def gem_mat(name, base, glow, lit):
    """Glossy faceted glass. Waiting: the colour darkened, no light of its own. Lit: the full colour and a strong inner glow."""
    m = new_mat("gem-" + name + ("-lit" if lit else "-dim"))
    b = principled(m)
    k = 1.0 if lit else 0.32
    b.inputs["Base Color"].default_value = (base[0] * k, base[1] * k, base[2] * k, 1)
    b.inputs["Roughness"].default_value = 0.04
    b.inputs["Coat Weight"].default_value = 0.45
    b.inputs["Coat Roughness"].default_value = 0.09
    b.inputs["Specular IOR Level"].default_value = 0.5
    b.inputs["Subsurface Weight"].default_value = 0.15 if lit else 0.05
    b.inputs["Subsurface Radius"].default_value = (0.2, 0.2, 0.2)
    b.inputs["Emission Color"].default_value = (*glow, 1)
    b.inputs["Emission Strength"].default_value = 0.42 if lit else 0.02
    return m


def gem(mat, a=0.385, c=0.11):
    """A step-cut gem on the pocket's floor: an octagon (square with its corners cut) that rises in a short vertical girdle, then two sloped tiers, to a flat table."""
    rings = [(1.0, 0.0), (1.0, 0.012), (0.72, 0.057), (0.42, 0.102)]
    z0 = 0.05

    def octagon(scale, z):
        aa, cc = a * scale, c * scale
        pts = [(aa, -(aa - cc)), (aa, aa - cc), (aa - cc, aa), (-(aa - cc), aa), (-aa, aa - cc), (-aa, -(aa - cc)), (-(aa - cc), -aa), (aa - cc, -aa)]
        return [(x, y, z0 + z) for x, y in pts]

    bm = bmesh.new()
    layers = [[bm.verts.new(p) for p in octagon(s, z)] for s, z in rings]
    n = 8
    for k in range(len(layers) - 1):
        for i in range(n):
            bm.faces.new((layers[k][i], layers[k][(i + 1) % n], layers[k + 1][(i + 1) % n], layers[k + 1][i]))
    bm.faces.new(layers[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("gem")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("gem", me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = False
    return ob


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
    # four gold claws gripping the corners of the gem
    for sx in (-1, 1):
        for sy in (-1, 1):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.05, segments=32, ring_count=16, location=(sx * 0.352, sy * 0.352, 0.1))
            cl = bpy.context.object
            cl.scale = (1, 1, 0.8)
            cl.data.materials.append(g)
            bpy.ops.object.shade_smooth()


def build(name, lit):
    base, glow = COLOURS[name]
    pad_body()
    gem(gem_mat(name, base, glow, lit))


for name in COLOURS:
    if ONLY and name != ONLY:
        continue
    for lit in (False, True):
        fresh()
        build(name, lit)
        lights()
        camera_top()
        render(os.path.join(OUT, f"plate-{name}-{'lit' if lit else 'dim'}.png"))
