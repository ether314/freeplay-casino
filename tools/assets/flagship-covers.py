# The three flagship slots' lobby covers (art lane, 2026-12-24): full rendered scenes in place of small objects floating on flat rays.
#   gemrush  the brand crown on a hoard of struck gold coins with cut stones, on violet velvet
#   gem3d    a slot window with three real reel drums carrying the game's own rendered symbols
#   vault    a steel vault door standing open on stacked bullion
#
#   python3 tools/assets/flagship-covers.py --strips DIR   (once, before the gem3d render)
#   blender -b -P tools/assets/flagship-covers.py -- --out DIR --scene gemrush [--samples 128] [--width 900]   (one run per scene)
#   python3 tools/assets/flagship-covers.py --finish DIR     writes assets/machine/tile-{gem-rush,gem3d,vault}-cover-{200,400,600}.webp
import importlib.util
import json
import math
import os
import random
import sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


SCENES = {"gemrush": "tile-gem-rush-cover", "gem3d": "tile-gem3d-cover", "vault": "tile-vault-cover"}
SIZES = (200, 400, 600)
ASPECT = 600 / 368
ORDERS = (("diamond", "ruby", "crown", "seven", "emerald", "star", "amethyst", "bars"),
          ("crown", "emerald", "diamond", "topaz", "seven", "ruby", "bars", "star"),
          ("seven", "amethyst", "star", "diamond", "crown", "bars", "ruby", "emerald"))


def strip_texture(order, path):
    """A reel strip: the game's own rendered symbols one under the other on ivory, parted by fine gold rules."""
    from PIL import Image, ImageDraw

    cell = 256
    strip = Image.new("RGBA", (cell, cell * len(order)), (255, 249, 236, 255))
    d = ImageDraw.Draw(strip)
    for i, name in enumerate(order):
        sym = Image.open(os.path.join(ROOT, "assets", "symbols-3d", name + ".png")).convert("RGBA")
        sym = sym.crop(sym.getbbox())
        k = cell * 0.82 / max(sym.size)
        sym = sym.resize((round(sym.width * k), round(sym.height * k)), Image.LANCZOS)
        strip.alpha_composite(sym, ((cell - sym.width) // 2, i * cell + (cell - sym.height) // 2))
        d.rectangle([0, i * cell, cell, i * cell + 3], fill=(196, 148, 60, 255))
    strip.convert("RGB").save(path)


if "--strips" in argv:  # before the gem3d render: its reel strips (plain Python, as Blender's has no PIL)
    os.makedirs(opt("--strips", "."), exist_ok=True)
    for i, order in enumerate(ORDERS):
        strip_texture(order, os.path.join(opt("--strips", "."), f"strip-{i}.png"))
    sys.exit(0)

if "--finish" in argv:
    from PIL import Image, ImageDraw, ImageFilter

    src = opt("--finish", ".")

    def sparkle(layer, x, y, r, alpha):
        pts = []
        for k in range(32):
            a = math.tau * k / 32
            c, s = math.cos(a), math.sin(a)
            reach = r / (abs(c) ** 0.45 + abs(s) ** 0.45) ** (1 / 0.45)
            pts.append((x + c * reach, y + s * reach))
        ImageDraw.Draw(layer).polygon(pts, fill=(255, 255, 255, alpha))

    for scene, name in SCENES.items():
        path = os.path.join(src, scene + ".png")
        if not os.path.exists(path):
            continue
        im = Image.open(path).convert("RGBA")
        w, h = im.size
        # a bloom: the brightest parts glow a little, as a camera would see them
        bright = im.convert("RGB").point(lambda v: max(0, v - 205) * 4)
        bloom = bright.filter(ImageFilter.GaussianBlur(w * 0.012))
        from PIL import ImageChops

        im = ImageChops.screen(im.convert("RGB"), bloom.point(lambda v: int(v * 0.55))).convert("RGBA")
        stars = Image.new("RGBA", (w, h), (255, 255, 255, 0))
        with open(os.path.join(src, scene + ".json")) as f:
            for x, y, r, a in json.load(f):
                sparkle(stars, x * w, y * h, r * w, a)
        im.alpha_composite(stars)
        for width in SIZES:
            out = os.path.join(ROOT, "assets", "machine", f"{name}-{width}.webp")
            small = im.convert("RGB").resize((width, round(width / ASPECT)), Image.LANCZOS)
            small.save(out, "WEBP", quality=82 if width > 200 else 90, method=6, use_sharp_yuv=True)
            print(out, small.size, os.path.getsize(out), "bytes")
    sys.exit(0)

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

_spec = importlib.util.spec_from_file_location("crown_icon", os.path.join(HERE, "crown-icon.py"))
crown = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(crown)
material, link, mesh, sphere = crown.material, crown.link, crown.mesh, crown.sphere

OUT = opt("--out", "/tmp/flag")
SCENE = opt("--scene", "gemrush")
SAMPLES = int(opt("--samples", "128"))
WIDTH = int(opt("--width", "900"))
os.makedirs(OUT, exist_ok=True)
rnd = random.Random(7)
GLINTS = []  # (world point, size as a share of the width, alpha): the finish step draws a four-point star there


def area(loc, size, energy, color, target=(0, 0, 0.8)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    light = bpy.context.object
    light.data.size = size
    light.data.energy = energy
    light.data.color = color
    light.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    light.visible_camera = False
    return light


def box(loc, size, mat, bevel=0.04, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    ob = bpy.context.object
    ob.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        m = ob.modifiers.new("b", "BEVEL")
        m.width = bevel
        m.segments = 4
    return link(ob, mat, smooth=bool(bevel), angle=40)


def cylinder(loc, radius, depth, mat, rot=(0, 0, 0), bevel=0.03, verts=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=loc, rotation=rot, vertices=verts)
    ob = bpy.context.object
    if bevel:
        m = ob.modifiers.new("b", "BEVEL")
        m.width = bevel
        m.segments = 3
        m.limit_method = "ANGLE"
    return link(ob, mat, angle=40)


def ring(loc, major, minor, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=160, minor_segments=24, location=loc, rotation=rot)
    return link(bpy.context.object, mat)


def backdrop(y, inner, outer, ray, centre=(0, 1.2), rays=22):
    """A wall behind everything: a glow that falls away to the edges, with soft sunburst rays."""
    m = bpy.data.materials.new("back")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")

    def math_node(op, a, b=None):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    dx = math_node("SUBTRACT", sep.outputs["X"], centre[0])
    dz = math_node("SUBTRACT", sep.outputs["Z"], centre[1])
    dist = math_node("SQRT", math_node("ADD", math_node("MULTIPLY", dx, dx), math_node("MULTIPLY", dz, dz)))
    fall = math_node("MINIMUM", math_node("DIVIDE", dist, 6.0), 1.0)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(fall, ramp.inputs["Fac"])
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.0, (*inner, 1)
    els[1].position, els[1].color = 1.0, (*outer, 1)
    angle = math_node("ARCTAN2", dz, dx)
    wave = math_node("SINE", math_node("MULTIPLY", angle, rays))
    soft = math_node("MAXIMUM", math_node("MINIMUM", math_node("MULTIPLY", wave, 3.0), 1.0), 0.0)
    strength = math_node("MULTIPLY", soft, math_node("SUBTRACT", 1.0, fall))
    mix = nt.nodes.new("ShaderNodeMixRGB")
    mix.blend_type = "ADD"
    nt.links.new(strength, mix.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["Color1"])
    mix.inputs["Color2"].default_value = (*ray, 1)
    nt.links.new(mix.outputs["Color"], emit.inputs["Color"])
    nt.links.new(emit.outputs[0], out.inputs["Surface"])
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, y, 0), rotation=(math.pi / 2, 0, 0))
    ob = bpy.context.object
    ob.data.materials.append(m)
    ob.visible_diffuse = ob.visible_glossy = ob.visible_transmission = False
    return ob


def studio(target, frame_w, lens=80, pitch=10, dof=None):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 8
    sc.cycles.sample_clamp_indirect = 4
    sc.cycles.filter_width = 1.3
    sc.render.resolution_x = WIDTH
    sc.render.resolution_y = round(WIDTH / ASPECT)
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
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
    els[0].position, els[0].color = 0.2, (0.08, 0.04, 0.14, 1)
    els[1].position, els[1].color = 0.95, (0.9, 0.9, 1.0, 1)
    for pos, col in ((0.45, (0.3, 0.16, 0.08, 1)), (0.53, (1.0, 0.86, 0.58, 1)), (0.68, (0.25, 0.18, 0.4, 1))):
        els.new(pos).color = col
    bg.inputs["Strength"].default_value = 0.8
    cam = bpy.data.cameras.new("c")
    cam.lens = lens
    cam.sensor_width = 36
    ob = bpy.data.objects.new("c", cam)
    sc.collection.objects.link(ob)
    sc.camera = ob
    t = Vector(target)
    p = math.radians(pitch)
    dist = frame_w / 2 / (18 / lens)
    ob.location = t + Vector((0, -dist * math.cos(p), dist * math.sin(p)))
    ob.rotation_euler = (t - ob.location).to_track_quat("-Z", "Y").to_euler()
    if dof:
        cam.dof.use_dof = True
        cam.dof.focus_distance = (Vector(dof) - ob.location).length
        cam.dof.aperture_fstop = 0.5


def star_outline(n, outer, inner):
    return [(math.cos(math.pi / 2 + math.pi * k / n) * (outer if k % 2 == 0 else inner), math.sin(math.pi / 2 + math.pi * k / n) * (outer if k % 2 == 0 else inner)) for k in range(2 * n)]


def coin_master(gold, bright, r=0.34):
    """One struck coin (lying flat): a milled disc, a raised rim and a star. Copies share its meshes."""
    parts = [cylinder((0, 0, 0), r, 0.075, gold, bevel=0.012, verts=64), ring((0, 0, 0.038), r * 0.86, 0.016, bright)]
    pts = star_outline(5, r * 0.5, r * 0.21)
    verts = [Vector((x, y, 0.036)) for x, y in pts] + [Vector((0, 0, 0.075))]
    faces = [(k, (k + 1) % 10, 10) for k in range(10)]
    parts.append(mesh("star", verts, faces, bright, smooth=False))
    return parts


def put_coin(master, loc, rot):
    m = Matrix.Translation(loc) @ rot.to_matrix().to_4x4() if hasattr(rot, "to_matrix") else Matrix.Translation(loc) @ rot
    for part in master:
        ob = part.copy()  # linked mesh data: cheap to render
        bpy.context.collection.objects.link(ob)
        ob.matrix_world = m @ part.matrix_world


def drop(master):
    for part in master:
        bpy.data.objects.remove(part, do_unlink=True)


def euler(x, y, z):
    from mathutils import Euler

    return Euler((x, y, z))


def outline(shape, n=16):
    pts = []
    if shape == "emerald":  # an oblong with its corners cut
        w, h, c = 1.0, 0.76, 0.3
        return [(w - c, h), (-(w - c), h), (-w, h - c), (-w, -(h - c)), (-(w - c), -h), (w - c, -h), (w, -(h - c)), (w, h - c)]
    for k in range(n):
        a = math.tau * k / n
        c, s = math.cos(a), math.sin(a)
        if shape == "round":
            pts.append((c, s))
        elif shape == "oval":
            pts.append((c, s * 0.76))
        elif shape == "cushion":
            pts.append((math.copysign(abs(c) ** 0.62, c), math.copysign(abs(s) ** 0.62, s) * 0.9))
        elif shape == "pear":
            stretch = 1 + 0.55 * max(0.0, s) ** 5
            pts.append((c * 0.74 * (1 - 0.35 * max(0.0, s) ** 2), s * 0.82 * stretch))
    return pts


def gem(shape, loc, size, mat, facing, spin=0.0):
    """A cut stone with a flat table, a ring (or two) of crown facets, a girdle and a pointed pavilion, its table turned toward `facing`."""
    o = outline(shape)
    n = len(o)
    rings = [(0.56, 0.36), (0.82, 0.24), (1.0, 0.04), (1.0, -0.03), (0.62, -0.3)]
    step = shape == "emerald"
    verts = []
    for i, (k, z) in enumerate(rings):
        half = not step and i in (1, 4)  # a brilliant's alternate rings turn half a facet, which makes its kites and triangles
        for j in range(n):
            x, y = o[j]
            if half:
                x, y = (o[j][0] + o[(j + 1) % n][0]) / 2, (o[j][1] + o[(j + 1) % n][1]) / 2
            verts.append(Vector((x * k, y * k, z)) * size)
    apex = len(verts)
    verts.append(Vector((0, 0, -0.55 * size)))
    faces = [tuple(range(n))]
    for i in range(len(rings) - 1):
        a0, b0 = i * n, (i + 1) * n
        for j in range(n):
            j1 = (j + 1) % n
            if step or i == 2:
                faces.append((a0 + j, b0 + j, b0 + j1, a0 + j1))
            elif i in (0, 3):  # to a half-turned ring
                faces += [(a0 + j, b0 + j, a0 + j1), (a0 + j1, b0 + j, b0 + j1)]
            else:  # from a half-turned ring
                faces += [(a0 + j, b0 + j1, a0 + j1), (a0 + j, b0 + j, b0 + j1)]
    last = (len(rings) - 1) * n
    faces += [(last + j, apex, last + (j + 1) % n) for j in range(n)]
    normal = Vector(facing).normalized()
    q = normal.to_track_quat("Z", "Y")
    spin_q = Matrix.Rotation(spin, 3, "Z")
    ob = mesh("gem", [Vector(loc) + q @ (spin_q @ v) for v in verts], faces, mat, smooth=False)
    return ob


def stone(name, color, ior=1.7, emit=0.22):
    return material(name, color, 0.015, coat=1.0, transmission=0.45, ior=ior, emit=emit)


def scene_gemrush():
    gold = material("gold", (1.0, 0.66, 0.14), 0.24, metal=1.0)
    bright = material("bright", (1.0, 0.76, 0.26), 0.13, metal=1.0)
    velvet = material("velvet", (0.022, 0.004, 0.075), 0.98, sheen=0.04)
    velvet.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.1
    studio((0, 0, 0.92), 5.5, lens=80, pitch=13, dof=(0, -0.9, 0.9))
    backdrop(3.6, (0.17, 0.035, 0.46), (0.008, 0.002, 0.035), (0.09, 0.04, 0.2), centre=(0, 1.3))
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.02))
    link(bpy.context.object, velvet, smooth=False)

    master = coin_master(gold, bright)
    # the hoard: a mound of coins under the crown, thinning out toward the edges
    for i in range(560):
        a = rnd.uniform(0, math.tau)
        d = abs(rnd.gauss(0, 1.15))
        x, y = math.cos(a) * d * 1.35, math.sin(a) * d * 0.8 + 0.15
        if y < -1.5 or abs(x) > 3.6:
            continue
        top = max(0.0, 0.56 * (1 - (x / 2.3) ** 2 - (y / 1.5) ** 2))
        z = rnd.uniform(0.0, top + 0.05)
        tilt = 0.55 if z > 0.1 else 0.18
        put_coin(master, (x, y, z), euler(rnd.uniform(-tilt, tilt), rnd.uniform(-tilt, tilt), rnd.uniform(0, math.tau)))
    # a few standing coins catch the light face on
    for x, y, z, yaw in ((-1.75, -0.55, 0.42, 0.45), (1.9, -0.35, 0.4, -0.5), (-2.45, 0.35, 0.34, 0.2)):
        put_coin(master, (x, y, z), euler(math.pi / 2 - 0.12, 0, yaw))
    drop(master)

    before = set(bpy.data.objects)
    crown.build()
    parts = set(bpy.data.objects) - before
    hold = bpy.data.objects.new("crown", None)
    bpy.context.collection.objects.link(hold)
    for ob in parts:
        ob.parent = hold
    hold.location = (0, 0.05, 0.5)
    hold.scale = (0.62, 0.62, 0.62)
    hold.rotation_euler = (math.radians(3), math.radians(-5), math.radians(9))

    ruby = stone("g-ruby", (0.8, 0.005, 0.05), 1.77)
    emerald = stone("g-emerald", (0.0, 0.55, 0.16), 1.58)
    sapphire = stone("g-sapphire", (0.01, 0.16, 0.9), 1.77, 0.28)
    amethyst = stone("g-amethyst", (0.34, 0.03, 0.75), 1.55, 0.26)
    topaz = stone("g-topaz", (1.0, 0.45, 0.0), 1.62, 0.3)
    diamond = material("g-diamond", (0.78, 0.88, 1.0), 0.006, metal=0.82, coat=1.0, emit=0.06)  # mirror facets read as a diamond; glass turns milky here
    front = (0, -1, 0.55)
    gem("round", (-1.3, -0.85, 0.55), 0.5, diamond, (0.14, -1, 0.7), 0.2)
    gem("oval", (1.32, -0.95, 0.5), 0.54, ruby, (-0.2, -1, 0.62), -0.35)
    gem("emerald", (-2.15, -0.3, 0.62), 0.44, emerald, (0.3, -1, 0.5), 0.5)
    gem("pear", (2.15, -0.1, 0.68), 0.42, topaz, (-0.3, -1, 0.45), -0.7)
    gem("cushion", (0.42, -1.3, 0.3), 0.3, sapphire, (0, -0.7, 1), 0.3)
    gem("round", (-0.55, -1.3, 0.28), 0.25, amethyst, (0.2, -0.6, 1), 0.1)
    gem("round", (2.6, 0.7, 0.5), 0.25, emerald, front)
    gem("oval", (-2.7, 0.9, 0.55), 0.28, amethyst, front, 0.6)
    GLINTS.extend([((-1.42, -1.15, 0.78), 0.040, 245), ((1.5, -1.22, 0.7), 0.026, 210), ((0.02, -0.95, 1.95), 0.030, 230), ((-2.25, -0.55, 0.85), 0.018, 190), ((2.3, -0.4, 0.95), 0.022, 200), ((0.95, -0.9, 0.55), 0.014, 190)])

    area((-4.5, -5.0, 5.0), 3.0, 330, (1.0, 0.95, 0.88))
    area((5.5, -3.5, 2.0), 2.0, 180, (0.8, 0.86, 1.0))
    area((1.5, 2.6, 4.0), 2.5, 320, (1.0, 0.85, 0.6))
    area((-4.0, 1.5, 1.4), 1.5, 170, (0.72, 0.4, 1.0))
    area((-1.0, -6.0, 2.4), 4.5, 170, (1.0, 0.93, 0.78))


def drum(x, radius, width, image, cy, cz):
    """A reel drum turning about a level axis, its strip wrapped round it: the strip's first cell faces front, the second sits below it."""
    img = bpy.data.images.load(image)
    m = bpy.data.materials.new("strip")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.28
    b.inputs["Coat Weight"].default_value = 0.6
    cells = img.size[1] // img.size[0]
    seg = cells * 24
    verts, faces, uvs = [], [], []
    for j in range(seg + 1):
        a = math.tau * j / seg  # 0 faces the camera; growing goes downward
        y, z = cy - radius * math.cos(a), cz - radius * math.sin(a)
        verts += [Vector((x - width / 2, y, z)), Vector((x + width / 2, y, z))]
    for j in range(seg):
        a, c = 2 * j, 2 * (j + 1)
        faces.append((a, c, c + 1, a + 1))
        v0 = 1 - (j / seg * cells + 0.5) / cells  # the image's top is v = 1: the first cell sits centred on angle 0 and the rest follow downward
        v1 = 1 - ((j + 1) / seg * cells + 0.5) / cells
        uvs.append(((0, v0), (0, v1), (1, v1), (1, v0)))
    ob = mesh("drum", verts, faces, m)
    layer = ob.data.uv_layers.new(name="u")
    for poly, four in zip(ob.data.polygons, uvs):
        for li, uv in zip(poly.loop_indices, four):
            layer.data[li].uv = uv
    return ob


def scene_gem3d():
    gold = material("gold", (1.0, 0.68, 0.18), 0.2, metal=1.0)
    bright = material("bright", (1.0, 0.78, 0.3), 0.1, metal=1.0)
    lacquer = material("lacquer", (0.12, 0.012, 0.3), 0.18, coat=1.0)
    dark = material("dark", (0.012, 0.004, 0.03), 0.6)
    chrome = material("chrome", (0.8, 0.82, 0.9), 0.08, metal=1.0)
    lamp = material("lamp", (1.0, 0.84, 0.45), 0.3, emit=5.0)
    red = material("red", (0.9, 0.02, 0.06), 0.15, coat=1.0, emit=0.5)
    studio((0, 0, 0), 6.3, lens=80, pitch=3)
    backdrop(5.0, (0.3, 0.08, 0.7), (0.015, 0.004, 0.06), (0.12, 0.06, 0.25), centre=(0, 0))

    radius, width, gap = 1.75, 1.42, 0.09
    for i in range(3):
        x = (i - 1) * (width + gap)
        # each drum turns so that its strip's first symbol faces front, the second below and the last above
        path = os.path.join(OUT, f"strip-{i}.png")
        assert os.path.exists(path), "run python3 tools/assets/flagship-covers.py --strips DIR first"
        drum(x, radius, width, path, radius - 0.45, 0)
    W, H = 3 * width + 2 * gap, 2.55
    box((0, 2.4, 0), (W + 0.6, 0.3, H + 1.4), dark, bevel=0)
    for x in (-(width + gap) / 2, (width + gap) / 2):
        box((x, -0.42, 0), (0.07, 0.12, H), chrome, bevel=0.025)
    # the frame: four thick gold bars with beads on the joins, and the cabinet's lacquer around it
    for sz in (1, -1):
        box((0, -0.62, sz * (H / 2 + 0.13)), (W + 0.52, 0.34, 0.26), gold, bevel=0.1)
    for sx in (1, -1):
        box((sx * (W / 2 + 0.13), -0.62, 0), (0.26, 0.34, H + 0.02), gold, bevel=0.1)
        for sz in (1, -1):
            sphere((sx * (W / 2 + 0.13), -0.82, sz * (H / 2 + 0.13)), 0.17, bright, (1, 0.7, 1))
    for sz in (1, -1):
        box((0, -0.25, sz * (H / 2 + 0.66)), (W + 1.7, 0.4, 0.84), lacquer, bevel=0.12)
        for k in range(13):
            x = -(W + 0.2) / 2 + k * (W + 0.2) / 12
            sphere((x, -0.52, sz * (H / 2 + 0.5)), 0.085, lamp)
            ring((x, -0.47, sz * (H / 2 + 0.5)), 0.11, 0.022, bright, rot=(math.pi / 2, 0, 0))
    for sx in (1, -1):
        box((sx * (W / 2 + 0.62), -0.25, 0), (0.74, 0.4, H + 0.6), lacquer, bevel=0.12)
        # the pay line's arrow on each side
        tip = sx * (W / 2 + 0.06)
        base_x = sx * (W / 2 + 0.52)
        verts = [Vector((tip, -0.86, 0)), Vector((base_x, -0.8, 0.24)), Vector((base_x, -0.8, -0.24)), Vector((base_x - sx * 0.14, -1.0, 0))]
        mesh("arrow", verts, [(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)], red, smooth=False)
    GLINTS.extend([((-W / 2 - 0.13, -0.95, H / 2 + 0.2), 0.026, 220), ((W / 2 + 0.13, -0.95, -H / 2 - 0.1), 0.018, 190), ((0.3, -0.5, 0.32), 0.024, 230), ((-1.75, -0.45, 0.2), 0.016, 200)])

    area((-3.5, -5.0, 3.0), 2.5, 190, (1.0, 0.95, 0.9), (0, 0, 0))
    area((4.5, -4.0, -0.5), 2.0, 90, (0.82, 0.86, 1.0), (0, 0, 0))
    area((0, -3.2, 2.2), 3.5, 70, (1.0, 0.95, 0.85), (0, 0, 0))


def bar(loc, rot, mat, w=0.95, d=0.42, h=0.24):
    """A cast ingot: wider at the foot than the top, its edges eased."""
    verts = []
    for z, k in ((0, 1.0), (h, 0.8)):
        verts += [Vector((-w / 2 * k, -d / 2 * k, z)), Vector((w / 2 * k, -d / 2 * k, z)), Vector((w / 2 * k, d / 2 * k, z)), Vector((-w / 2 * k, d / 2 * k, z))]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    m = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, "Z")
    ob = mesh("bar", [m @ v for v in verts], faces, mat)
    b = ob.modifiers.new("b", "BEVEL")
    b.width = 0.035
    b.segments = 4
    return ob


def annulus(y, inner, outer, depth, mat, cz):
    """The vault's wall: a slab with a round opening."""
    n = 128
    verts, faces = [], []
    for k in range(n):
        a = math.tau * k / n
        c, s = math.cos(a), math.sin(a)
        for r, dy in ((inner, 0), (outer, 0), (inner, depth)):
            verts.append(Vector((r * c, y + dy, cz + r * s)))
    for k in range(n):
        a, b = 3 * k, 3 * ((k + 1) % n)
        faces.append((a, a + 1, b + 1, b))
        faces.append((a, b, b + 2, a + 2))
    return mesh("wall", verts, faces, mat)


def scene_vault():
    steel = material("steel", (0.36, 0.38, 0.44), 0.3, metal=1.0)
    dark_steel = material("dsteel", (0.1, 0.1, 0.13), 0.42, metal=1.0)
    chrome = material("chrome", (0.82, 0.84, 0.9), 0.1, metal=1.0)
    brass = material("brass", (1.0, 0.7, 0.24), 0.18, metal=1.0)
    gold = material("gold", (1.0, 0.64, 0.12), 0.26, metal=1.0)
    bright = material("bright", (1.0, 0.76, 0.26), 0.14, metal=1.0)
    inside = material("inside", (0.42, 0.22, 0.04), 0.55, metal=0.7)
    floor = material("floor", (0.02, 0.014, 0.012), 0.22, coat=0.6)
    cz = 1.45
    studio((0.15, 0, 1.32), 6.3, lens=75, pitch=7, dof=(0.6, -0.5, 0.9))
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.02))
    link(bpy.context.object, floor, smooth=False)
    R = 1.55
    cx = 0.75
    wall = annulus(0.35, R, 9.0, 1.4, dark_steel, cz)
    wall.location.x = cx
    for r, minor, mat in ((R + 0.02, 0.09, chrome), (R + 0.3, 0.14, steel)):
        ring((cx, 0.32, cz), r, minor, mat, rot=(math.pi / 2, 0, 0))
    for k in range(20):
        a = math.tau * (k + 0.5) / 20
        sphere((cx + (R + 0.62) * math.cos(a), 0.3, cz + (R + 0.62) * math.sin(a)), 0.085, steel, (1, 0.7, 1))
    # inside: a lit gold chamber with shelves of bullion
    box((cx, 2.2, cz), (4.2, 0.1, 4.2), inside, bevel=0)
    for z in (0.02, 0.95, 1.9):
        box((cx, 1.5, z), (3.4, 0.9, 0.07), dark_steel, bevel=0.015)
    for z, rows in ((0.06, 3), (0.99, 2), (1.94, 2)):
        for row in range(rows):
            count = 4 - row
            for i in range(count):
                x = cx + (i - (count - 1) / 2) * 0.66
                bar((x, 1.35 + rnd.uniform(-0.03, 0.03), z + row * 0.22), rnd.uniform(-0.04, 0.04), gold, 0.62, 0.36, 0.21)
    area((cx - 0.3, 0.7, cz + 1.25), 0.9, 75, (1.0, 0.78, 0.4), (cx, 1.8, 0.8))
    area((cx + 1.0, 0.75, cz), 0.5, 26, (1.0, 0.82, 0.5), (cx - 0.4, 1.8, 1.0))

    # the door, swung open on its hinge at the left of the opening
    before = set(bpy.data.objects)
    cylinder((0, 0, 0), R - 0.02, 0.42, steel, rot=(math.pi / 2, 0, 0), bevel=0.09, verts=128)
    for r, minor, mat in ((R - 0.2, 0.05, chrome), (R - 0.62, 0.035, dark_steel), (0.55, 0.06, chrome)):
        ring((0, -0.22, 0), r, minor, mat, rot=(math.pi / 2, 0, 0))
    for k in range(16):
        a = math.tau * k / 16
        sphere(((R - 0.4) * math.cos(a), -0.22, (R - 0.4) * math.sin(a)), 0.075, chrome, (1, 0.6, 1))
    cylinder((0, -0.32, 0), 0.34, 0.24, chrome, rot=(math.pi / 2, 0, 0), bevel=0.06)
    ring((0, -0.56, 0), 0.82, 0.075, brass, rot=(math.pi / 2, 0, 0))
    for k in range(3):
        a = math.pi * k / 3 + 0.3
        cylinder((0, -0.56, 0), 0.05, 2.0, brass, rot=(0, a, 0), bevel=0.02, verts=32)
        for s in (1, -1):
            sphere((s * 1.02 * math.sin(a), -0.56, s * 1.02 * math.cos(a)), 0.12, brass)
    sphere((0, -0.62, 0), 0.2, brass, (1, 0.7, 1))
    cylinder((0, -0.42, 0), 0.12, 0.3, chrome, rot=(math.pi / 2, 0, 0))
    parts = set(bpy.data.objects) - before
    hinge = bpy.data.objects.new("hinge", None)
    bpy.context.collection.objects.link(hinge)
    hinge.location = (cx - R, 0.1, cz)
    bpy.context.view_layer.update()
    for ob in parts:
        ob.parent = hinge
        ob.location.x += R  # the disc hangs to the right of the hinge
    hinge.rotation_euler = (0, 0, math.radians(-112))
    for z in (cz + 0.85, cz - 0.85):
        cylinder((cx - R - 0.06, 0.12, z), 0.14, 0.5, chrome, bevel=0.04)

    # what has spilled out in front
    for x, y, z, rot in ((0.9, -0.75, 0.0, 0.15), (1.9, -0.7, 0.0, -0.25), (1.4, -0.72, 0.245, -0.02), (2.55, -0.2, 0.0, 0.5), (0.0, -0.35, 0.0, -0.45)):
        bar((x, y, z), rot, gold)
    master = coin_master(gold, bright, 0.26)
    for cx0, cy0, n in ((-0.3, -1.05, 34), (2.6, -0.95, 26), (0.8, -1.35, 16), (1.9, -1.3, 12)):
        for i in range(n):
            a, d = rnd.uniform(0, math.tau), abs(rnd.gauss(0, 0.28))
            x, y = cx0 + math.cos(a) * d * 1.4, cy0 + math.sin(a) * d * 0.7
            z = rnd.uniform(0, max(0.02, 0.3 - d * 0.6))
            put_coin(master, (x, y, z + 0.02), euler(rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), rnd.uniform(0, 6.28)))
    for k, (x, y, count) in enumerate(((-0.95, -0.85, 9), (-0.4, -0.7, 6), (3.0, -0.5, 7))):
        for i in range(count):
            put_coin(master, (x + rnd.uniform(-0.02, 0.02), y, 0.02 + i * 0.077), euler(0, 0, rnd.uniform(0, 6.28)))
    put_coin(master, (0.35, -1.25, 0.27), euler(math.pi / 2 - 0.15, 0, -0.3))
    drop(master)
    GLINTS.extend([((1.3, -0.95, 0.5), 0.030, 235), ((0.35, -1.35, 0.42), 0.018, 200), ((2.5, -0.6, 0.3), 0.014, 190), ((cx - 0.55, 1.2, cz + 0.7), 0.022, 210)])

    area((-4.0, -5.0, 4.5), 3.0, 280, (1.0, 0.94, 0.86), (0.5, 0, 1))
    area((5.5, -3.0, 2.0), 1.6, 200, (0.7, 0.8, 1.0), (1, 0, 1))
    area((3.5, -1.5, 3.8), 1.2, 120, (1.0, 0.75, 0.45), (0.8, 0, 1))
    area((-0.5, -5.5, 1.6), 4.0, 90, (1.0, 0.92, 0.8), (0.5, 0, 1))


for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
{"gemrush": scene_gemrush, "gem3d": scene_gem3d, "vault": scene_vault}[SCENE]()
bpy.context.view_layer.update()
glints = []
for p, r, a in GLINTS:
    v = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, Vector(p))
    glints.append([round(v.x, 4), round(1 - v.y, 4), r, a])
with open(os.path.join(OUT, SCENE + ".json"), "w") as f:
    json.dump(glints, f)
bpy.context.scene.render.filepath = os.path.join(OUT, SCENE + ".png")
bpy.ops.render.render(write_still=True)
print("wrote", bpy.context.scene.render.filepath)
