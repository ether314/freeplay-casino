# Rendered lobby covers (art lane, 2026-12-24): full scenes in place of small objects floating on flat rays.
#   roulette the game's own wheel (tools/assets/roulette-model.py) on a felt layout with stacked chips (tools/assets/casino-chips.py)
#   plinko   a peg board with glossy balls falling into its pockets
#   crash    a rocket climbing its curve through a night sky
#   baccarat, dragontiger, threecard and CARD_COVERS   the game's own cards (tools/assets/card-faces.cjs) and chips on a felt
#   PIECE_SCENES   Star Pair, Pairing Up, Two Bag, Edge Walk, Walk and Rock Paper Scissors as solid pieces
#   gemrush  the brand crown on a hoard of struck gold coins with cut stones, on violet velvet
#   gem3d    a slot window with three real reel drums carrying the game's own rendered symbols
#   vault    a steel vault door standing open on stacked bullion
#
#   python3 tools/assets/flagship-covers.py --strips DIR   (once, before the gem3d render)
#   node tools/assets/card-faces.cjs DIR/faces             (once, before a card scene, with --out DIR)
#   blender -b -P tools/assets/flagship-covers.py -- --out DIR --scene gemrush [--samples 128] [--width 900]   (one run per scene)
#   python3 tools/assets/flagship-covers.py --finish DIR     writes assets/machine/tile-{gem-rush,gem3d,vault}-cover-{200,400,600}.webp
#                                                             and assets/tables/cover-<scene>.webp (510 by 312) for the other scenes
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
# the card games' covers: (felt, the cards left to right as card-faces.cjs names them, the marks beside them, a special touch)
CARD_COVERS = {
    "twin": ("#b0441a", "7h 7c", "", ""), "redfive": ("#a01a1a", "3h 9d Qh 6d Ah", "", ""), "faces": ("#1f7a46", "Jc Qh Kd", "", ""),
    "aces5": ("#2a2470", "As Ah 7c Kd 3s", "", ""), "thirteen": ("#0d6a66", "9d 4s", "", ""), "oddthree": ("#7a4a10", "7h 3c 5d", "", ""),
    "samesuit": ("#1f6ab0", "4h Jh", "♥♥", ""), "over14": ("#9a3a14", "Ks 8h", "", ""), "topcard": ("#4a2a9a", "Kh", "▲▲", ""),
    "pairparity": ("#1a7a46", "4s 8h", "", ""), "twinorsuit": ("#a82a6a", "3c Kc", "♣♣", ""), "doubleace": ("#9a2a2a", "As Ah", "", ""),
    "flushthree": ("#7a1a4a", "4h 8h Qh", "♥♥", ""), "bothblack": ("#2a2f4a", "9s 5c", "♠♣", ""), "aceorking": ("#7a1a3a", "Ah Ks", "", ""),
    "bothlow": ("#1a6a8a", "2c 5d", "▼▼", ""), "bothhigh": ("#8a3a14", "10d Ks", "▲▲", ""), "pickcard": ("#4a2a8a", "back back back back", "", "star"),
    "cardrun": ("#16756a", "7s 8h 9c", "", ""), "acefirst": ("#8a2a2a", "Kd Ah back", "", ""), "pickrank": ("#2a7a2a", "Qd Qc", "", ""),
    "picksuit": ("#6a2a8a", "5s Js", "♠♠", ""), "pickcolor": ("#aa2050", "3d 8h", "", ""), "cardpair": ("#1f8a55", "3s 3h 8d Jc 5s", "", ""),
    "rising": ("#7a4a10", "3s 7h Qd", "▲▲", ""), "plus3": ("#0d6a60", "7d 8c 9s", "", ""), "luckyseven": ("#2a7a3a", "3s 4h", "77", ""),
    "reddog": ("#b0294f", "Kh 7h Jc", "", ""), "fivecard": ("#1f8a55", "Ah 6h 2s 6s Jd", "", ""), "acehunt": ("#3a3470", "As", "AA", ""),
    "samecolor": ("#2a5fb5", "Ah 6h", "", ""), "suithunt": ("#1f8a4d", "Kd", "♠♥♦♣", ""), "letitride": ("#1d7a46", "Ks Jh Jc", "", "ride"),
    "hilo": ("#1c8a6e", "10c 4d", "▲▼", ""), "bridgehands": ("#1e2c66", "Ks Qh Jd 10h 5c", "", "suits"),
}
PIECE_SCENES = ("starpair", "pairingup", "twobag", "edgewalk", "walk", "rps")  # solid pieces on a felt
SIN_SCENES = ("pride", "greed", "wrath", "envy", "sloth", "gluttony", "lust")  # each machine's own symbol
TABLE_SCENES = ("roulette", "plinko", "crash", "baccarat", "dragontiger", "threecard") + PIECE_SCENES + SIN_SCENES + tuple(CARD_COVERS)  # one file each, where js/slot-covers.js TABLE_COVERS looks for it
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

    for scene in list(SCENES) + list(TABLE_SCENES):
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
        if scene in TABLE_SCENES:
            out = os.path.join(ROOT, "assets", "tables", f"cover-{scene}.webp")
            im.convert("RGB").resize((510, 312), Image.LANCZOS).save(out, "WEBP", quality=88, method=6, use_sharp_yuv=True)
            print(out, os.path.getsize(out), "bytes")
            continue
        for width in SIZES:
            out = os.path.join(ROOT, "assets", "machine", f"{SCENES[scene]}-{width}.webp")
            small = im.convert("RGB").resize((width, round(width / ASPECT)), Image.LANCZOS)
            small.save(out, "WEBP", quality=82 if width > 200 else 90, method=6, use_sharp_yuv=True)
            print(out, small.size, os.path.getsize(out), "bytes")
    sys.exit(0)

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector, noise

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
SYMBOL = False  # tools/assets/sins-symbols.py sets this: the sin scenes then build their piece alone, for a reel symbol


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


def load(name):
    spec = importlib.util.spec_from_file_location(name.replace("-", "_"), os.path.join(HERE, name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def camera(target, frame_w, lens, pitch, dof=None, fstop=0.5, yaw=0.0):
    """A camera on `target` that sees `frame_w` across there, `pitch` degrees above level."""
    sc = bpy.context.scene
    cam = bpy.data.cameras.new("c")
    cam.lens = lens
    cam.sensor_width = 36
    ob = bpy.data.objects.new("c", cam)
    sc.collection.objects.link(ob)
    sc.camera = ob
    t = Vector(target)
    p, a = math.radians(pitch), math.radians(yaw)
    dist = frame_w / 2 / (18 / lens)
    ob.location = t + Vector((dist * math.cos(p) * math.sin(a), -dist * math.cos(p) * math.cos(a), dist * math.sin(p)))
    ob.rotation_euler = (t - ob.location).to_track_quat("-Z", "Y").to_euler()
    if dof:
        cam.dof.use_dof = True
        cam.dof.focus_distance = (Vector(dof) - ob.location).length
        cam.dof.aperture_fstop = fstop


def output(transform="Standard", exposure=0.0):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"  # studio() sets these for its scenes; the others come here without it
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 8
    sc.cycles.sample_clamp_indirect = 4
    sc.render.film_transparent = False
    sc.render.resolution_x = WIDTH
    sc.render.resolution_y = round(WIDTH / ASPECT)
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.view_settings.view_transform = transform
    sc.view_settings.exposure = exposure


def scene_roulette():
    rm, chips = load("roulette-model"), load("casino-chips")
    rotor = os.path.join(OUT, "rotor.png")
    rm.rotor_atlas(rotor)
    rm.dressed_wheel(rotor)  # starts a fresh scene: everything else comes after
    output("Filmic", 0.35)
    bpy.context.scene.view_settings.look = "Medium High Contrast"
    felt = chips.material("felt", chips.linear("#0f7a4a"), 0.95, grain=0.5, spec=0.08)
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.46))
    link(bpy.context.object, felt, smooth=False)
    # the betting layout printed on the cloth, to the right of the wheel
    line = material("line", (0.75, 0.66, 0.4), 0.7)
    red = material("lred", (0.3, 0.004, 0.012), 0.85)
    black = material("lblack", (0.006, 0.006, 0.008), 0.85)
    x0, y0, w, h = 4.55, -2.2, 1.25, 1.5
    for c in range(5):
        for r in range(3):
            cx, cy = x0 + w * (c + 0.5), y0 + h * (r + 0.5)
            box((cx, cy, -0.456), (w * 0.62, h * 0.66, 0.004), red if (c + r) % 2 == 0 else black, bevel=0)
    for c in range(6):
        box((x0 + w * c, y0 + h * 1.5, -0.452), (0.05, h * 3, 0.004), line, bevel=0)
    for r in range(4):
        box((x0 + w * 2.5, y0 + h * r, -0.452), (w * 5, 0.05, 0.004), line, bevel=0)

    white = chips.material("white", chips.linear("#f1ece0"), 0.5, grain=0.2)
    foil = chips.material("foil", (0.9, 0.63, 0.24), 0.24, metallic=1.0)
    masters = {}
    for key, color in (("red", "#c1202f"), ("blue", "#2563eb"), ("green", "#15803d"), ("violet", "#6d28d9"), ("black", "#17171c")):
        clay = chips.material("clay-" + key, chips.linear(color), 0.45, grain=0.2)
        inlay = chips.material("inlay-" + key, chips.linear(color, 0.9), 0.6, spec=0.25)
        masters[key] = chips.body([clay, white, foil, inlay])
    R = 0.74

    def chip(key, loc, spin, tilt=0.0):
        ob = masters[key].copy()
        bpy.context.collection.objects.link(ob)
        ob.scale = (R, R, R)
        ob.location = loc
        ob.rotation_euler = (tilt, 0, spin)

    step = 0.222 * R + 0.004
    for key, x, y, n in (("red", 5.1, -0.4, 9), ("violet", 6.5, 0.35, 12), ("blue", 6.15, -1.45, 6), ("green", 7.55, -0.75, 8), ("black", 5.05, 1.3, 7)):
        for i in range(n):
            chip(key, (x + rnd.uniform(-0.03, 0.03), y + rnd.uniform(-0.03, 0.03), -0.46 + i * step), rnd.uniform(0, 6.28))
    chip("green", (4.55, -3.0, -0.46), 0.4)
    chip("red", (5.25, -3.25, -0.46 + step), 1.3, 0.13)
    chip("blue", (7.0, -2.95, -0.46), 2.2)
    for m in masters.values():
        bpy.data.objects.remove(m, do_unlink=True)
    camera((1.55, -0.35, 0.0), 13.0, 70, 37, dof=(0.6, -1.8, 0.3), fstop=0.35)
    area((-7.0, -4.0, 9.0), 3.0, 800, (1.0, 0.93, 0.8), (0, 0, 0))
    area((10.0, -6.0, 5.0), 5.0, 330, (0.82, 0.9, 1.0), (4, 0, 0))
    area((6.0, 6.0, 4.0), 3.0, 420, (1.0, 0.82, 0.55), (2, 0, 0))
    GLINTS.extend([((1.0, -0.4, 1.1), 0.022, 210), ((-2.2, -2.9, 0.55), 0.015, 180), ((6.85, -0.2, 2.0), 0.014, 170)])


def scene_plinko():
    board = material("board", (0.008, 0.02, 0.1), 0.72)
    board.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.12
    chrome = material("chrome", (0.86, 0.88, 0.95), 0.07, metal=1.0)
    gold = material("gold", (1.0, 0.68, 0.18), 0.2, metal=1.0)
    studio((0, 0, 0), 7.4, lens=75, pitch=0)
    bpy.data.objects.remove(bpy.context.scene.camera, do_unlink=True)
    camera((0, 0, -0.02), 7.3, 75, 7, dof=(0.2, -0.35, 0.3), fstop=0.35, yaw=-13)
    box((0, 0.2, 0), (14, 0.3, 8), board, bevel=0)
    rows, gx, gz, top = 8, 0.66, 0.43, 2.02
    for r in range(rows):
        n = r + 3
        for c in range(n):
            x, z = (c - (n - 1) / 2) * gx, top - r * gz
            cylinder((x, -0.1, z), 0.035, 0.3, chrome, rot=(math.pi / 2, 0, 0), bevel=0, verts=20)
            sphere((x, -0.27, z), 0.072, chrome)
    colours = ((0.85, 0.01, 0.05), (1.0, 0.16, 0.0), (1.0, 0.48, 0.0), (0.95, 0.72, 0.02), (0.1, 0.6, 0.12))
    bins = rows + 1
    for i in range(bins):
        x = (i - (bins - 1) / 2) * gx
        k = min(int(abs(i - (bins - 1) / 2)), 4)
        col = colours[4 - k]
        box((x, -0.22, top - rows * gz + 0.01), (gx * 0.86, 0.34, 0.36), material(f"bin{i}", col, 0.18, coat=1.0, emit=0.35), bevel=0.08)
    for sx in (-1, 1):
        cylinder((sx * 3.42, -0.15, -0.02), 0.11, 4.9, gold, bevel=0.04)
    red = material("ballr", (0.9, 0.012, 0.06), 0.06, coat=1.0, emit=0.16)
    yellow = material("bally", (1.0, 0.66, 0.02), 0.06, coat=1.0, emit=0.2)
    violet = material("ballv", (0.36, 0.05, 0.9), 0.06, coat=1.0, emit=0.3)
    # balls on their way down, each with a fading wake that shows the path it came by
    for mat, path in ((red, [(0.02, 2.55), (0.3, 1.95), (0.02, 1.45), (0.36, 0.95), (0.33, 0.56)]),
                      (yellow, [(-0.34, 1.6), (-0.66, 1.15), (-0.95, 0.7), (-0.68, 0.22), (-1.0, -0.2), (-1.3, -0.62)]),
                      (violet, [(0.99, 0.72), (1.3, 0.28), (1.64, -0.12), (1.34, -0.56), (1.32, -0.9)])):
        x, z = path[-1]
        sphere((x, -0.42, z), 0.19, mat)
        for i in range(len(path) - 1):
            (ax, az), (bx, bz) = path[i], path[i + 1]
            for k in range(5):
                t = (k + 0.5) / 5
                age = (i + t) / (len(path) - 1)
                if age > 0.93:
                    continue
                sphere((ax + (bx - ax) * t, -0.36, az + (bz - az) * t + 0.07 * math.sin(math.pi * t)), 0.012 + 0.045 * age ** 2, material("wake", tuple(min(1, v + 0.15) for v in mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value[:3]), 0.5, emit=1.2))
    area((-4.0, -4.5, 3.5), 2.5, 190, (1.0, 0.95, 0.9), (0, 0, 0))
    area((4.5, -3.5, 0.5), 2.0, 120, (0.6, 0.72, 1.0), (0, 0, 0))
    area((0, -2.5, 3.6), 3.0, 80, (1.0, 0.9, 0.7), (0, 0, 0))
    GLINTS.extend([((0.27, -0.6, 0.68), 0.022, 235), ((-1.36, -0.6, -0.5), 0.016, 200), ((1.26, -0.6, -0.78), 0.012, 180), ((3.42, -0.3, 2.1), 0.016, 190)])


def lathe(name, profile, mat, seg=64):
    """A body turned about the Z axis from (radius, height) points."""
    verts, faces = [], []
    n = len(profile)
    for i in range(seg):
        a = math.tau * i / seg
        for r, z in profile:
            verts.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    for i in range(seg):
        k = (i + 1) % seg
        for j in range(n - 1):
            faces.append((i * n + j, k * n + j, k * n + j + 1, i * n + j + 1))
    return mesh(name, verts, faces, mat)


def scene_crash():
    studio((0, 0, 0), 7.4, lens=75, pitch=0)
    backdrop(6.0, (0.05, 0.1, 0.42), (0.004, 0.004, 0.03), (0.0, 0.0, 0.0), centre=(1.5, 1.0))
    star = material("starlight", (1.0, 0.95, 0.85), 0.5, emit=3.0)
    for i in range(130):
        sphere((rnd.uniform(-7, 7), rnd.uniform(3.5, 5.5), rnd.uniform(-4, 4.5)), rnd.uniform(0.006, 0.022), star)
    # the curve it has climbed: flat at the start, steeper and steeper
    pts = []
    for i in range(61):
        t = i / 60
        pts.append(Vector((-3.6 + 4.5 * t, 0.25, -1.75 + 2.05 * t ** 2.6)))
    for radius, strength, colour, y in ((0.05, 3.2, (1.0, 0.72, 0.18), 0.0), (0.018, 6.0, (1.0, 0.96, 0.8), -0.05)):
        cu = bpy.data.curves.new("trail", "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = radius
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for i, v in enumerate(pts):
            sp.points[i].co = (v.x, v.y + y, v.z, 1)
            sp.points[i].radius = 0.35 + 0.65 * i / 60
        ob = bpy.data.objects.new("trail", cu)
        bpy.context.collection.objects.link(ob)
        link(ob, material(f"trail{radius}", colour, 0.5, emit=strength), smooth=False)
    smoke = material("smoke", (0.62, 0.66, 0.85), 1.0, emit=0.22)
    smoke.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.2
    for i in range(260):
        t = rnd.random() ** 0.8
        v = pts[int(t * 52)]
        spread = 0.06 + 0.3 * (1 - t)
        sphere((v.x + rnd.uniform(-spread, spread), 0.5 + rnd.uniform(-0.1, 0.3), v.z - 0.1 + rnd.uniform(-spread, spread) * 0.6), rnd.uniform(0.07, 0.14) + 0.2 * (1 - t) * rnd.random(), smoke)

    before = set(bpy.data.objects)
    white = material("hull", (0.86, 0.88, 0.94), 0.14, coat=1.0)
    red = material("fin", (0.75, 0.008, 0.035), 0.12, coat=1.0, emit=0.05)
    chrome = material("chrome", (0.86, 0.88, 0.95), 0.08, metal=1.0)
    glass = material("glass", (0.03, 0.3, 0.85), 0.02, coat=1.0, emit=0.35)
    lathe("body", [(0.0, 0.0), (0.26, 0.0), (0.33, 0.14), (0.42, 0.46), (0.45, 0.82), (0.42, 1.18), (0.34, 1.46)], white)
    lathe("nose", [(0.34, 1.46), (0.28, 1.66), (0.18, 1.86), (0.08, 2.0), (0.0, 2.06)], red)
    lathe("nozzle", [(0.2, -0.16), (0.27, -0.16), (0.21, 0.02)], chrome)
    ring((0, 0, 1.46), 0.34, 0.028, chrome)
    ring((0, 0, 0.16), 0.335, 0.028, chrome)
    sphere((0, -0.42, 0.94), 0.17, glass, (1, 0.45, 1))
    ring((0, -0.45, 0.94), 0.185, 0.042, chrome, rot=(math.pi / 2, 0, 0))
    for a in (0, math.pi):  # the two side fins, and one that faces us edge on
        d = Vector((math.cos(a), math.sin(a), 0))
        fin = [(0.34, 0.62), (0.82, 0.08), (0.84, -0.26), (0.34, 0.06)]
        verts = [d * r + Vector((0, s, z)) for s in (-0.035, 0.035) for r, z in fin]
        ob = mesh("fin", verts, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], red)
        bev = ob.modifiers.new("b", "BEVEL")
        bev.width = 0.02
    box((0, -0.5, 0.2), (0.07, 0.2, 0.62), red, bevel=0.03)
    for radius, length, colour, strength in ((0.21, 1.0, (1.0, 0.22, 0.01), 2.4), (0.14, 0.7, (1.0, 0.62, 0.05), 3.2), (0.08, 0.42, (1.0, 0.95, 0.75), 4.0)):
        lathe("flame", [(0.0, -0.14 - length), (radius * 0.55, -0.14 - length * 0.55), (radius, -0.3), (radius * 0.7, -0.12), (0.0, -0.1)], material(f"flame{radius}", colour, 0.5, emit=strength))
    hold = bpy.data.objects.new("rocket", None)
    bpy.context.collection.objects.link(hold)
    for ob in set(bpy.data.objects) - before - {hold}:
        ob.parent = hold
    lean = math.radians(48)  # along the curve's end
    hold.location = Vector((0.9, 0.0, 0.3)) + Vector((math.sin(lean), 0, math.cos(lean))) * 0.55
    hold.rotation_euler = (0, lean, 0)
    hold.scale = (0.96, 0.96, 0.96)
    area((-3.5, -5.0, 3.0), 2.5, 210, (1.0, 0.96, 0.92), (1, 0, 1))
    area((5.0, -3.0, -0.5), 1.5, 150, (0.55, 0.6, 1.0), (1.5, 0, 1))
    area((3.5, 1.5, 3.5), 1.2, 160, (1.0, 0.55, 0.8), (1.5, 0, 1.2))
    area((0.5, -1.2, -0.2), 0.8, 26, (1.0, 0.55, 0.15), (1.5, 0, 1.2))
    GLINTS.extend([((-2.4, 0, 1.6), 0.018, 220), ((3.1, 0, -0.9), 0.012, 190), ((-0.8, 0, 0.6), 0.010, 170), ((3.0, 0, 0.6), 0.008, 160)])


def felt_table(colour, z=0.0):
    felt = material("felt" + colour, linear(colour), 0.95)
    felt.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.06
    nt = felt.node_tree
    noise, bump = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeBump")
    noise.inputs["Scale"].default_value = 45.0
    coords = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(coords.outputs["Object"], noise.inputs["Vector"])
    bump.inputs["Strength"].default_value = 0.5
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, z))
    ob = bpy.context.object
    ob.scale = (60, 60, 1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    link(ob, felt, smooth=False)


def linear(colour):
    return tuple(((c / 255 + 0.055) / 1.055) ** 2.4 if c / 255 > 0.04045 else c / 255 / 12.92 for c in (int(colour[i:i + 2], 16) for i in (1, 3, 5)))


def picture_material(path):
    m = material("card-" + os.path.basename(path), (1, 1, 1), 0.5)
    nt = m.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(path)
    tex.interpolation = "Cubic"
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Specular IOR Level"].default_value = 0.2
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return m


def card(face, loc, spin=0.0, w=1.2, lift=0.0, roll=0.0):
    """One of the game's cards: `face` names a picture from card-faces.cjs ("As", "10h", "back"); `lift` raises its far edge."""
    h, r, t = w * 716 / 512, w * 0.075, 0.012
    ring_points = []
    for cx, cy, start in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(9):
            a = math.radians(start + k * 90 / 8)
            ring_points.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    n = len(ring_points)
    verts = [(x, y, t / 2) for x, y in ring_points] + [(x, y, -t / 2) for x, y in ring_points]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new("card")
    me.from_pydata(verts, [], faces)
    folder = os.path.join(OUT, "faces")
    for m in (picture_material(os.path.join(folder, face + ".png")), picture_material(os.path.join(folder, "back.png")), material("edge", (0.7, 0.67, 0.6), 0.6)):
        me.materials.append(m)
    uv = me.uv_layers.new()
    for poly in me.polygons:
        poly.material_index = poly.index if poly.index < 2 else 2
        for li in poly.loop_indices:
            x, y, _ = verts[me.loops[li].vertex_index]
            uv.data[li].uv = ((x / w + 0.5) if poly.index != 1 else (0.5 - x / w), y / h + 0.5)
    ob = bpy.data.objects.new("card", me)
    bpy.context.collection.objects.link(ob)
    ob.location = (loc[0], loc[1], loc[2] + abs(math.sin(lift)) * h / 2 + abs(math.sin(roll)) * w / 2)
    ob.rotation_euler = (lift, roll, spin)
    return ob


def lettering(text, loc, size, mat, spin=0.0):
    cu = bpy.data.curves.new(text, "FONT")
    cu.body = text
    cu.align_x = cu.align_y = "CENTER"
    cu.size = size
    cu.extrude = 0.004
    cu.font = bpy.data.fonts.load("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", check_existing=True)
    cu.materials.append(mat)
    ob = bpy.data.objects.new(text, cu)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (0, 0, spin)
    return ob


def chip_stacks(spots, radius=0.42):
    """Stacks of the casino's chips: (colour, x, y, how many)."""
    chips = load("casino-chips")
    white = chips.material("white", chips.linear("#f1ece0"), 0.5, grain=0.2)
    foil = chips.material("foil", (0.9, 0.63, 0.24), 0.24, metallic=1.0)
    colours = {"red": "#c1202f", "blue": "#2563eb", "green": "#15803d", "violet": "#6d28d9", "black": "#17171c"}
    masters = {}
    step = 0.222 * radius + 0.003
    for key, x, y, n in spots:
        if key not in masters:
            clay = chips.material("clay-" + key, chips.linear(colours[key]), 0.45, grain=0.2)
            inlay = chips.material("inlay-" + key, chips.linear(colours[key], 0.9), 0.6, spec=0.25)
            masters[key] = chips.body([clay, white, foil, inlay])
        for i in range(n):
            ob = masters[key].copy()
            bpy.context.collection.objects.link(ob)
            ob.scale = (radius, radius, radius)
            ob.location = (x + rnd.uniform(-0.02, 0.02), y + rnd.uniform(-0.02, 0.02), i * step)
            ob.rotation_euler = (0, 0, rnd.uniform(0, 6.28))
    for m in masters.values():
        bpy.data.objects.remove(m, do_unlink=True)


def table_light():
    output()
    world = bpy.data.worlds.new("room")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.3, 0.3, 0.32, 1)
    bpy.context.scene.world = world
    area((-4.5, -2.5, 6.0), 2.5, 330, (1.0, 0.94, 0.82), (0, 0, 0))
    area((6.0, -4.0, 3.5), 4.0, 90, (0.82, 0.9, 1.0), (1, 0, 0))
    area((2.5, 4.5, 3.0), 2.0, 150, (1.0, 0.82, 0.55), (0, 0, 0))


def gold_print():
    return material("goldprint", (0.85, 0.6, 0.2), 0.32, metal=1.0)


def scene_baccarat():
    felt_table("#0d6e47")
    gold = gold_print()
    cream = material("cream", (0.8, 0.74, 0.55), 0.8)
    lettering("PLAYER", (-1.75, 1.66, 0.005), 0.52, cream)
    lettering("BANKER", (1.75, 1.66, 0.005), 0.52, gold)
    box((0, 0.5, 0.002), (0.035, 3.0, 0.004), gold, bevel=0)
    card("4h", (-2.17, 0.02, 0.02), 0.09, w=1.32, lift=0.16)
    card("5s", (-1.25, -0.07, 0.05), -0.07, w=1.32, lift=0.16)
    card("Kd", (1.25, -0.07, 0.02), 0.07, w=1.32, lift=0.16)
    card("7c", (2.17, 0.02, 0.05), -0.09, w=1.32, lift=0.16)
    chip_stacks((("red", -3.45, -0.55, 9), ("black", -3.45, 0.75, 5), ("blue", -0.42, -1.45, 4), ("violet", 0.42, -1.3, 6), ("green", 3.45, -0.5, 10), ("red", 3.2, 0.65, 6)))
    table_light()
    camera((0, 0.12, 0.25), 7.75, 70, 50, dof=(0, -0.2, 0.3), fstop=0.4)
    GLINTS.extend([((-3.45, -0.55, 0.95), 0.014, 190), ((3.45, -0.5, 1.05), 0.016, 200), ((0.42, -1.3, 0.65), 0.010, 170)])


def scene_dragontiger():
    felt_table("#8c1218")
    gold = gold_print()
    cream = material("cream", (0.85, 0.78, 0.58), 0.8)
    lettering("DRAGON", (-1.45, -1.72, 0.005), 0.55, cream)  # in front: the lobby's badge sits over the top left corner
    lettering("TIGER", (1.45, -1.72, 0.005), 0.55, cream)
    for x in (-1.62, 1.62):
        ring((x, -0.02, 0.004), 1.32, 0.022, gold)
    card("Ks", (-1.62, 0.0, 0.03), 0.07, w=1.5, lift=0.42)
    card("9h", (1.62, 0.0, 0.03), -0.07, w=1.5, lift=0.42)
    cylinder((0, -0.15, 0.09), 0.46, 0.14, gold, bevel=0.04)
    ring((0, -0.15, 0.165), 0.36, 0.028, gold)
    lettering("VS", (0, -0.15, 0.17), 0.36, material("vsink", (0.12, 0.004, 0.006), 0.5))
    chip_stacks((("black", -3.3, -0.35, 8), ("red", -2.85, -1.2, 4), ("green", 3.3, -0.35, 7), ("violet", 2.85, -1.2, 5), ("blue", 0.0, -1.55, 3)))
    table_light()
    camera((0, -0.27, 0.45), 7.4, 70, 45, dof=(0, -0.2, 0.6), fstop=0.4)
    GLINTS.extend([((0.28, -0.3, 0.2), 0.020, 220), ((-3.3, -0.35, 0.85), 0.012, 180), ((3.3, -0.35, 0.75), 0.012, 180)])


def scene_threecard():
    felt_table("#47207e")
    gold = gold_print()
    for i, x in enumerate((-0.86, 0.0, 0.86)):
        card("back", (x, 2.2, 0.01), (i - 1) * -0.03, w=0.8)
    for x in (-2.75, 2.75):
        ring((x, -0.35, 0.004), 0.66, 0.022, gold)
    # the hand, fanned and held up to the camera
    for face, x, z, spin in (("Qh", -0.98, 0.05, 0.22), ("Kh", 0.0, 0.11, 0.0), ("Ah", 0.98, 0.17, -0.22)):
        card(face, (x, -0.2 - abs(x) * 0.13, z), spin, w=1.42, lift=0.5)
    chip_stacks((("red", -2.95, -0.35, 8), ("blue", -2.3, -0.6, 5), ("green", 2.55, -0.55, 7), ("black", 3.05, 0.05, 10)))
    table_light()
    camera((0, 0.12, 0.55), 6.9, 70, 43, dof=(0, -0.4, 0.8), fstop=0.4)
    GLINTS.extend([((-2.95, -0.35, 0.85), 0.012, 180), ((3.05, 0.05, 1.0), 0.012, 180)])


def token(glyph, loc, size=0.62):
    """A mark beside the cards: a green or red arrow, or an ivory disc with a suit or a letter on it, raised to face the camera."""
    before = set(bpy.data.objects)
    if glyph in "▲▼":
        up = 1 if glyph == "▲" else -1
        outline = [(0, 0.62), (0.52, 0.06), (0.22, 0.06), (0.22, -0.6), (-0.22, -0.6), (-0.22, 0.06), (-0.52, 0.06)]
        outline = [(x * size * 1.4, y * up * size * 1.4) for x, y in (outline[::-1] if up == 1 else outline)]  # counterclockwise either way up
        n = len(outline)
        verts = [(x, y, 0.2) for x, y in outline] + [(x, y, 0.0) for x, y in outline]
        faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        paint = material("arrow", (0.015, 0.42, 0.07) if up == 1 else (0.75, 0.012, 0.03), 0.6, emit=0.08)
        paint.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.04
        me = bpy.data.meshes.new("arrow")
        me.from_pydata(verts, [], faces)
        me.materials.append(paint)
        ob = bpy.data.objects.new("arrow", me)
        bpy.context.collection.objects.link(ob)
        bev = ob.modifiers.new("b", "BEVEL")
        bev.width = 0.05
        bev.segments = 3
    else:
        ivory = material("ivory", (0.72, 0.68, 0.56), 0.6)
        ivory.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.08
        cylinder((0, 0, 0.07), size, 0.14, ivory, bevel=0.04)
        ring((0, 0, 0.142), size * 0.82, size * 0.06, gold_print())
        ink = (0.55, 0.004, 0.02) if glyph in "♥♦" else (0.012, 0.012, 0.016)
        paint = material("ink", ink, 0.9)
        paint.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.0
        lettering(glyph, (0, 0, 0.146), size * 1.2, paint)
    hold = bpy.data.objects.new("token", None)
    bpy.context.collection.objects.link(hold)
    for ob in set(bpy.data.objects) - before - {hold}:
        ob.parent = hold
    hold.location = (loc[0], loc[1], loc[2] + 0.34)
    hold.rotation_euler = (0.6, 0, 0)


def scene_hand(key):
    felt, hand, marks, touch = CARD_COVERS[key]
    hand, pick = hand.split(), random.Random(key)
    n = len(hand)
    felt_table(felt)
    gold = gold_print()
    w, step, turn = {1: (1.9, 0, 0), 2: (1.66, 1.7, 0.09), 3: (1.45, 1.0, 0.22), 4: (1.22, 1.03, 0.11), 5: (1.14, 0.84, 0.12)}[n]
    back_y = 0.35 if touch in ("suits", "ride") else 0.0
    for i, face in enumerate(hand):
        k = i - (n - 1) / 2
        card(face, (k * step, back_y - 0.12 - k * k * 0.05, 0.03 + 0.05 * i), -k * turn, w=w, lift=0.5)
    colours = ["red", "blue", "green", "violet", "black"]
    pick.shuffle(colours)
    tall = lambda: pick.randint(4, 10)
    if touch == "ride":  # Let It Ride: two community cards face down and the three betting circles in front
        for x in (-0.5, 0.5):
            card("back", (x, 2.45, 0.01), x * 0.08, w=0.82)
        for i, x in enumerate((-1.3, 0.0, 1.3)):
            ring((x, -1.52, 0.004), 0.55, 0.026, gold)
            chip_stacks(((colours[i], x, -1.52, 3),), radius=0.38)
        chip_stacks(((colours[3], -3.0, 0.2, tall()), (colours[4], 3.0, 0.2, tall())))
    elif touch == "suits":  # Bridge Hands: the suit tally in front of the five cards
        for i, glyph in enumerate("♠♥♦♣"):
            token(glyph, ((i - 1.5) * 1.12, -1.6, -0.2), size=0.42)
        chip_stacks(((colours[0], -3.2, -0.5, tall()), (colours[1], 3.2, -0.5, tall()), (colours[2], -3.0, 0.9, tall()), (colours[3], 3.0, 0.9, tall())))
    elif marks:
        spots = ((-2.6, 0.35), (-2.45, -0.95), (2.6, 0.35), (2.45, -0.95)) if len(marks) == 4 else ((-2.55, -0.2), (2.55, -0.2))
        for glyph, (x, y) in zip(marks, spots):
            token(glyph, (x, y, 0.0), size=0.5 if len(marks) == 4 else 0.62)
        chip_stacks(((colours[0], -3.05, 1.35, tall()), (colours[1], 3.05, 1.35, tall())))
    else:
        edge = 3.2 if n == 5 else 2.95
        chip_stacks(((colours[0], -edge, -0.45, tall()), (colours[1], -edge + 0.5, 0.75, tall()), (colours[2], edge, -0.45, tall()), (colours[3], edge - 0.45, 0.8, tall())))
    if touch == "star":
        pts = [((0.46 if i % 2 == 0 else 0.2) * math.sin(i * math.pi / 5), (0.46 if i % 2 == 0 else 0.2) * math.cos(i * math.pi / 5)) for i in range(10)]
        verts = [(x, y, 0.16) for x, y in pts] + [(x, y, 0.0) for x, y in pts]
        faces = [tuple(range(9, -1, -1)), tuple(range(10, 20))] + [(i, (i + 1) % 10, (i + 1) % 10 + 10, i + 10) for i in range(10)]
        me = bpy.data.meshes.new("star")
        me.from_pydata(verts, [], faces)
        me.materials.append(material("stargold", (1.0, 0.68, 0.12), 0.22, metal=1.0, emit=0.12))
        ob = bpy.data.objects.new("star", me)
        bpy.context.collection.objects.link(ob)
        bev = ob.modifiers.new("b", "BEVEL")
        bev.width = 0.04
        ob.location = (-0.52, -0.75, 1.55)
        ob.rotation_euler = (0.85, 0, 0)
    table_light()
    camera((0, -0.14 if touch == "ride" else 0.12, 0.55), 7.15 if n >= 5 or touch == "ride" else 6.9, 70, 43, dof=(0, -0.4, 0.8), fstop=0.4)
    GLINTS.extend([((-2.95, -0.45, 1.0), 0.012, 180), ((2.95, -0.45, 1.0), 0.012, 180)])


def star_piece(loc, major, mat, depth=0.16):
    pts = [((major if i % 2 == 0 else major * 0.44) * math.sin(i * math.pi / 5), (major if i % 2 == 0 else major * 0.44) * math.cos(i * math.pi / 5)) for i in range(10)]
    verts = [(x, y, depth) for x, y in pts] + [(x, y, 0.0) for x, y in pts]
    faces = [tuple(range(9, -1, -1)), tuple(range(10, 20))] + [(i, (i + 1) % 10, (i + 1) % 10 + 10, i + 10) for i in range(10)]
    me = bpy.data.meshes.new("star")
    me.from_pydata(verts, [], faces)
    me.materials.append(mat)
    ob = bpy.data.objects.new("star", me)
    bpy.context.collection.objects.link(ob)
    bev = ob.modifiers.new("b", "BEVEL")
    bev.width = 0.035
    ob.location = loc
    return ob


def rod(a, b, radius, mat):
    a, b = Vector(a), Vector(b)
    ob = cylinder((a + b) / 2, radius, (b - a).length, mat, bevel=0.0, verts=24)
    ob.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    return ob


def matt(name, colour, rough=0.8):
    m = material(name, colour, rough)
    m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.05
    return m


def pieces(felt, frame_w, target=(0, 0, 0.3), pitch=50):
    felt_table(felt)
    table_light()
    camera(target, frame_w, 70, pitch, dof=target, fstop=0.45)


def scene_starpair():
    violet = material("violet", (0.11, 0.035, 0.42), 0.5, coat=0.12)
    ivory = material("ivory", (0.78, 0.7, 0.5), 0.4)
    gold = material("gold", (1.0, 0.66, 0.16), 0.24, metal=1.0)
    mark = matt("mark", (0.85, 0.78, 0.55))
    turned = {(0, 1), (1, 3)}
    for row in range(2):
        for col in range(5):
            x, y = (col - 2) * 1.2, 0.68 - row * 1.36
            if (row, col) in turned:
                box((x, y, 0.3), (1.04, 1.16, 0.24), ivory, bevel=0.1)
                star_piece((x, y, 0.42), 0.43, gold)
            else:
                box((x, y, 0.13), (1.04, 1.16, 0.24), violet, bevel=0.1)
                lettering("?", (x, y, 0.262), 0.72, mark)
    pieces("#8a6212", 6.5, (0, 0, 0.2), 50)
    GLINTS.extend([((-1.2, 0.85, 0.62), 0.022, 230), ((1.2, -0.5, 0.62), 0.018, 210)])


def scene_pairingup():
    gold = material("gold", (1.0, 0.66, 0.16), 0.22, metal=1.0)
    silver = material("silver", (0.82, 0.84, 0.9), 0.22, metal=1.0)
    cord = material("cord", (1.0, 0.72, 0.25), 0.3, metal=1.0, emit=0.15)
    ink = matt("ink", (0.04, 0.018, 0.002))
    navy = matt("navy", (0.008, 0.012, 0.05))
    ys = (1.38, 0.46, -0.46, -1.38)
    for i, (glyph, metal) in enumerate(list(zip("ABCD", [gold] * 4)) + list(zip("1234", [silver] * 4))):
        x, y = (-2.3 if i < 4 else 2.3), ys[i % 4]
        cylinder((x, y, 0.14), 0.42, 0.28, metal, bevel=0.06)
        ring((x, y, 0.282), 0.33, 0.028, metal)
        lettering(glyph, (x, y, 0.29), 0.46, ink if metal is gold else navy)
    for a, b, z in ((0, 1, 0.1), (1, 0, 0.19), (2, 3, 0.1), (3, 2, 0.19)):
        rod((-2.0, ys[a], z), (2.0, ys[b], z), 0.05, cord)
    pieces("#12508f", 6.6, (0, -0.02, 0.2), 54)
    GLINTS.extend([((-2.45, 1.55, 0.35), 0.018, 220), ((2.45, -0.3, 0.35), 0.012, 190)])


def scene_twobag():
    velvet = matt("velvet", (0.055, 0.008, 0.13), 0.95)
    velvet.node_tree.nodes["Principled BSDF"].inputs["Sheen Weight"].default_value = 0.6
    velvet.node_tree.nodes["Principled BSDF"].inputs["Sheen Tint"].default_value = (0.5, 0.25, 0.9, 1)
    gold = material("gold", (1.0, 0.66, 0.16), 0.25, metal=1.0)
    red = material("red", (0.6, 0.008, 0.028), 0.08, coat=1.0)
    white = material("white", (0.8, 0.78, 0.7), 0.1, coat=1.0)
    bag = lathe("bag", [(0.0, 0.0), (0.95, 0.02), (1.3, 0.3), (1.34, 0.72), (1.1, 1.22), (0.66, 1.55), (0.42, 1.72), (0.5, 1.9), (0.74, 2.18), (0.66, 2.22), (0.36, 1.92), (0.0, 1.82)], velvet, seg=144)
    for v in bag.data.vertices:  # folds gathered at the neck
        a = math.atan2(v.co.y, v.co.x)
        gather = math.exp(-((v.co.z - 1.75) / 0.55) ** 2)
        k = 1 + 0.13 * gather * math.sin(11 * a) + 0.025 * math.sin(5 * a + v.co.z * 4)
        v.co.x, v.co.y = v.co.x * k, v.co.y * k
    bag.location = (0, 0.75, 0)
    ring((0, 0.75, 1.72), 0.45, 0.05, gold)
    for side in (-1, 1):
        rod((side * 0.1, 0.3, 1.72), (side * 0.55, -0.35, 1.05), 0.032, gold)
        sphere((side * 0.55, -0.36, 1.02), 0.09, gold)
    for x, y, mat in ((-2.55, -0.1, red), (-1.55, -0.85, white), (-0.48, -1.15, white), (0.62, -1.12, red), (1.68, -0.8, white), (2.62, 0.0, white)):
        sphere((x, y, 0.46), 0.46, mat)
    pieces("#8a1f34", 7.0, (0, -0.02, 0.8), 34)
    GLINTS.extend([((-2.7, -0.4, 0.8), 0.018, 230), ((0.5, -1.45, 0.8), 0.016, 220), ((1.55, -1.1, 0.8), 0.010, 190)])


def scene_edgewalk():
    gold = material("gold", (1.0, 0.66, 0.16), 0.2, metal=1.0)
    blue = material("blue", (0.015, 0.035, 0.2), 0.5, coat=0.1)
    red = material("red", (0.55, 0.008, 0.025), 0.45, coat=0.1)
    goal = material("goal", (0.9, 0.55, 0.05), 0.45, coat=0.1)
    cream = matt("cream", (0.85, 0.8, 0.62))
    ink = matt("ink", (0.04, 0.018, 0.002))
    for i, label in enumerate(("-4", "-3", "-2", "-1", "0", "+1", "+2")):
        x = (i - 3) * 1.0
        box((x, 0, 0.17), (0.92, 1.8, 0.34), red if i == 0 else goal if i == 6 else blue, bevel=0.09)
        lettering(label, (x, -0.38, 0.343), 0.5, ink if i == 6 else cream)
    sphere((1.0, 0.36, 0.82), 0.48, gold)
    pieces("#154a8c", 7.6, (0, 0, 0.35), 44)
    GLINTS.extend([((0.82, 0.05, 1.15), 0.024, 235), ((3.0, -0.8, 0.4), 0.012, 190)])


def scene_walk():
    gold = material("gold", (1.0, 0.66, 0.16), 0.18, metal=1.0)
    silver = material("silver", (0.85, 0.87, 0.92), 0.16, metal=1.0)
    line = matt("line", (0.16, 0.36, 0.09))
    for y in (-1.2, 0.0, 1.2):
        box((0, y, 0.003), (7.4, 0.03, 0.004), line, bevel=0)
    for x in (-2.55, -0.85, 0.85, 2.55):
        box((x, 0, 0.003), (0.03, 2.9, 0.004), line, bevel=0)
    spots = [(-2.55, -0.62, 0.45), (-0.85, 0.58, 0.34), (0.85, -0.62, 0.34), (2.55, 0.58, 0.45)]
    for a, b in zip(spots, spots[1:]):
        rod(a, b, 0.09, gold)
    for i, v in enumerate(spots):
        end = i in (0, 3)
        sphere(v, 0.45 if end else 0.34, gold if end else silver)
    pieces("#2d6b22", 7.0, (0, -0.02, 0.3), 52)
    GLINTS.extend([((2.4, 0.3, 0.85), 0.024, 235), ((-2.7, -0.9, 0.8), 0.016, 210), ((-0.95, 0.4, 0.65), 0.010, 180)])


def scene_rps():
    stone = matt("stone", (0.17, 0.165, 0.17), 0.85)
    nt = stone.node_tree
    grain, bump = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeBump")
    grain.inputs["Scale"].default_value = 7.0
    grain.inputs["Detail"].default_value = 8.0
    coords = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(coords.outputs["Object"], grain.inputs["Vector"])
    bump.inputs["Strength"].default_value = 0.8
    bump.inputs["Distance"].default_value = 0.12
    nt.links.new(grain.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=1.0, location=(-2.3, 0, 0.62))
    rock = bpy.context.object
    for v in rock.data.vertices:  # broad lumps, then a few flatter faces as a broken stone has
        p = v.co.copy()
        v.co *= 1 + 0.3 * noise.noise(p * 1.4) + 0.1 * noise.noise(p * 3.6) + 0.025 * noise.noise(p * 11)
        for n, depth in ((Vector((0.5, -0.6, 0.62)), 0.82), (Vector((-0.7, -0.35, 0.6)), 0.86), (Vector((0.1, 0.55, 0.83)), 0.8)):
            over = v.co.dot(n.normalized()) - depth
            if over > 0:
                v.co -= n.normalized() * over * 0.85
    rock.scale = (1.02, 0.9, 0.74)
    link(rock, stone, smooth=True, angle=32)
    paper = matt("paper", (0.82, 0.81, 0.76), 0.7)
    blue = matt("rule", (0.1, 0.24, 0.6))
    sheet = box((0, 0, 0.04), (1.6, 2.1, 0.04), paper, bevel=0.012, rot=(0, 0, 0.07))
    for k in range(7):
        y = 0.62 - k * 0.24
        box((-y * 0.07, y, 0.063), (1.25, 0.035, 0.002), blue, bevel=0, rot=(0, 0, 0.07))
    chrome = material("chrome", (0.86, 0.88, 0.94), 0.14, metal=1.0)
    red = material("handle", (0.6, 0.008, 0.025), 0.2, coat=1.0)
    cx = 2.3
    for side in (-1, 1):
        lean = side * math.radians(19)
        c, sn = math.cos(lean), math.sin(lean)
        turn = lambda x, y: (cx + x * c - y * sn, x * sn + y * c, 0.0)
        outline = [(-0.13, -0.15), (0.13, -0.15), (0.11, 0.85), (0.02 * -side, 1.3), (-0.11, 0.85)]
        n = len(outline)
        z = 0.14 + 0.05 * side
        verts = [Vector(turn(x, y)) + Vector((0, 0, z + 0.05)) for x, y in outline] + [Vector(turn(x, y)) + Vector((0, 0, z)) for x, y in outline]
        faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        mesh("blade", verts, faces, chrome, smooth=False)
        rod(Vector(turn(0, -0.1)) + Vector((0, 0, z)), Vector(turn(0, -0.62)) + Vector((0, 0, z)), 0.085, red)
        ring(Vector(turn(0, -0.98)) + Vector((0, 0, z)), 0.32, 0.1, red)
    cylinder((cx, 0, 0.26), 0.09, 0.08, chrome, bevel=0.02)
    pieces("#8f3f12", 7.0, (0, -0.03, 0.3), 56)
    GLINTS.extend([((2.3, 0.0, 0.32), 0.022, 230), ((2.0, 1.1, 0.25), 0.014, 200)])


def sin_stage(inner, outer, ray, coins=True, aim=1.08):
    """The sin covers' shared set: a sunburst in the machine's colour, a dark polished floor and a few coins at the sides."""
    gold = material("gold", (1.0, 0.66, 0.14), 0.22, metal=1.0)
    bright = material("bright", (1.0, 0.76, 0.26), 0.12, metal=1.0)
    studio((0, 0, aim), 5.3, lens=80, pitch=12, dof=None if SYMBOL else (0, -0.6, 1.0))
    if SYMBOL:  # the lamps only: no wall, floor or coins
        sin_lamps()
        return gold, bright
    backdrop(3.4, inner, outer, ray, centre=(0, 1.2))
    floor = material("floor", tuple(c * 0.12 for c in inner), 0.26)
    floor.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.22
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    link(bpy.context.object, floor, smooth=False)
    if coins:
        master = coin_master(gold, bright, r=0.26)
        for x, y, n in ((-2.1, -0.5, 4), (-1.7, -0.85, 2), (2.05, -0.55, 3), (1.6, -0.9, 1), (2.35, 0.15, 5), (-2.4, 0.3, 2)):
            for i in range(n):
                put_coin(master, Vector((x + rnd.uniform(-0.03, 0.03), y, 0.045 + i * 0.078)), euler(0, 0, rnd.uniform(0, 6.3)))
        drop(master)
    sin_lamps()
    return gold, bright


def sin_lamps():
    for loc, size, energy, colour, aim_z in (((-3.5, -4.0, 4.5), 2.5, 260, (1.0, 0.93, 0.82), 1.0), ((4.0, -3.0, 2.0), 2.0, 90, (0.8, 0.86, 1.0), 1.0), ((1.5, 2.5, 3.5), 1.5, 220, (1.0, 0.85, 0.6), 1.2)):
        area(loc, size, energy, colour, (0, 0, aim_z)).data.shape = "DISK"


def tube(name, points, radii, mat, seg=24):
    """A closed tube along `points`, as thick at each as `radii` says."""
    verts, faces = [], []
    n = len(points)
    for i, p in enumerate(points):
        tangent = (points[min(i + 1, n - 1)] - points[max(i - 1, 0)]).normalized()
        side = tangent.orthogonal().normalized() if abs(tangent.y) > 0.9 else tangent.cross(Vector((0, 1, 0))).normalized()
        up = tangent.cross(side).normalized()
        for k in range(seg):
            a = math.tau * k / seg
            verts.append(p + (side * math.cos(a) + up * math.sin(a)) * radii[i])
    for i in range(n - 1):
        for k in range(seg):
            j = (k + 1) % seg
            faces.append((i * seg + k, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k))
    faces.append(tuple(range(seg - 1, -1, -1)))
    faces.append(tuple(range((n - 1) * seg, n * seg)))
    return mesh(name, verts, faces, mat)


def rounded(points, steps=8):
    """A profile's points joined by a smooth curve, so a turned body has no flat bands."""
    pts = [Vector((r, z, 0)) for r, z in points]
    out = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for k in range(steps):
            u = k / steps
            p = 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u)
            out.append((max(0.0, p.x), p.y))
    out.append(points[-1])
    return out


def group(before, scale=1.0, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Moves everything made since `before` as one piece."""
    hold = bpy.data.objects.new("group", None)
    bpy.context.collection.objects.link(hold)
    for ob in set(bpy.data.objects) - before - {hold}:
        ob.parent = hold
    hold.location, hold.rotation_euler, hold.scale = loc, rot, (scale, scale, scale)


def scene_pride():
    gold, bright = sin_stage((0.22, 0.09, 0.55), (0.012, 0.004, 0.04), (0.12, 0.07, 0.24))
    glass = material("glass", (0.55, 0.66, 0.9), 0.04, metal=0.9)
    nt = glass.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    coords, sep, ramp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeSeparateXYZ"), nt.nodes.new("ShaderNodeValToRGB")
    add = nt.nodes.new("ShaderNodeVectorMath")
    add.operation = "DOT_PRODUCT"
    add.inputs[1].default_value = (0.45, 0.89, 0.0)
    nt.links.new(coords.outputs["Object"], add.inputs[0])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.0, (0.03, 0.05, 0.16, 1)
    e[1].position, e[1].color = 1.0, (0.45, 0.62, 0.95, 1)
    e2 = ramp.color_ramp.elements.new(0.62)
    e2.color = (0.09, 0.14, 0.36, 1)
    e3 = ramp.color_ramp.elements.new(0.68)
    e3.color = (0.75, 0.85, 1.0, 1)  # the streak of light a polished glass shows
    e4 = ramp.color_ramp.elements.new(0.75)
    e4.color = (0.16, 0.24, 0.55, 1)
    scale = nt.nodes.new("ShaderNodeMath")
    scale.operation = "MULTIPLY_ADD"
    scale.inputs[1].default_value = 0.42
    scale.inputs[2].default_value = 0.5
    nt.links.new(add.outputs["Value"], scale.inputs[0])
    nt.links.new(scale.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.8
    before = set(bpy.data.objects)
    cz = 1.72
    disc = cylinder((0, 0, cz), 0.82, 0.09, glass, rot=(math.pi / 2, 0, 0), bevel=0.01)
    disc.scale = (1, 1.14, 1)  # its own y is the world's height once turned
    for r, minor, mat in ((0.9, 0.115, gold), (1.0, 0.045, bright)):
        ob = ring((0, -0.03, cz), r, minor, mat, rot=(math.pi / 2, 0, 0))
        ob.scale = (1, 1.12, 1)
    for i in range(28):
        a = math.tau * i / 28
        sphere((1.07 * math.cos(a), -0.04, cz + 1.195 * math.sin(a)), 0.052, bright)
    for x, z, r, col in ((0, cz - 1.1, 0.13, (0.7, 0.02, 0.08)), (-0.99, cz, 0.085, (0.04, 0.2, 0.9)), (0.99, cz, 0.085, (0.04, 0.2, 0.9))):
        sphere((x, -0.17, z), r, stone(f"g{x}", col), (1, 0.6, 1))
    handle = lathe("handle", [(0.0, 0.0), (0.17, 0.04), (0.2, 0.16), (0.11, 0.28), (0.13, 0.42), (0.085, 0.55), (0.16, 0.62), (0.1, 0.72), (0.0, 0.72)], gold)
    handle.location = (0, 0, -0.02)
    crown_z = cz + 1.12
    lathe("band", [(0.34, 0.0), (0.4, 0.02), (0.39, 0.16), (0.33, 0.17)], gold).location = (0, -0.02, crown_z)
    for k in range(5):
        a = -math.pi / 2 + (k - 2) * 0.62
        x, y = 0.37 * math.cos(a), 0.37 * math.sin(a) - 0.02
        tube("spike", [Vector((x, y, crown_z + 0.13)), Vector((x * 1.12, y * 1.1, crown_z + 0.42 - abs(k - 2) * 0.05))], [0.085, 0.012], gold, seg=16)
        sphere((x * 1.13, y * 1.11, crown_z + 0.45 - abs(k - 2) * 0.05), 0.045, bright)
    sphere((0, -0.43, crown_z + 0.08), 0.075, stone("jewel", (0.75, 0.02, 0.09)), (1, 0.6, 1))
    group(before, 0.8)
    GLINTS.extend([((-0.6, -0.15, 2.0), 0.026, 240), ((0.8, -0.15, 0.88), 0.014, 200), ((0.04, -0.36, (crown_z + 0.45) * 0.8), 0.014, 190)])


def scene_greed():
    gold, bright = sin_stage((0.02, 0.3, 0.14), (0.001, 0.022, 0.012), (0.05, 0.15, 0.07), aim=0.94)
    velvet = matt("velvet", (0.012, 0.12, 0.05), 0.95)
    velvet.node_tree.nodes["Principled BSDF"].inputs["Sheen Weight"].default_value = 0.7
    velvet.node_tree.nodes["Principled BSDF"].inputs["Sheen Tint"].default_value = (0.3, 0.9, 0.5, 1)
    bag = lathe("bag", rounded([(0.0, 0.0), (0.85, 0.02), (1.14, 0.3), (1.17, 0.66), (0.95, 1.14), (0.56, 1.48), (0.36, 1.66), (0.44, 1.84), (0.68, 2.16), (0.6, 2.2), (0.3, 1.86), (0.0, 1.76)], 5), velvet, seg=144)
    for v in bag.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        gather = math.exp(-((v.co.z - 1.68) / 0.55) ** 2)
        k = 1 + 0.13 * gather * math.sin(11 * a) + 0.03 * math.sin(5 * a + v.co.z * 4)
        v.co.x, v.co.y = v.co.x * k, v.co.y * k
    bag.location = (0, 0.25, 0)
    ring((0, 0.25, 1.66), 0.39, 0.055, gold)
    cylinder((0, -0.9, 0.92), 0.36, 0.09, gold, rot=(math.pi / 2 - 0.08, 0, 0), bevel=0.02)
    ring((0, -0.955, 0.924), 0.29, 0.024, bright, rot=(math.pi / 2 - 0.08, 0, 0))
    ink = matt("ink", (0.09, 0.035, 0.002))  # the coin sign, made here: the font has no glyph for it
    mark = lettering("B", (0, -0.962, 0.924), 0.38, ink)
    mark.rotation_euler = (math.pi / 2 - 0.08, 0, 0)
    for x in (-0.06, 0.04):
        for z in (1.1, 0.748):
            box((x, -0.962 - (z - 0.924) * 0.08, z), (0.046, 0.02, 0.1), ink, bevel=0.005)
    master = coin_master(gold, bright, r=0.26)
    if SYMBOL:
        for x, y, z in ((-0.85, -1.0, 0.06), (-0.62, -1.18, 0.05), (-0.95, -0.95, 0.14), (0.78, -1.05, 0.06), (0.98, -0.9, 0.05)):
            put_coin(master, Vector((x, y, z)), euler(rnd.uniform(-0.1, 0.1), rnd.uniform(-0.1, 0.1), rnd.uniform(0, 6.3)))
    for i in range(0 if SYMBOL else 120):  # spilled out in a heap in front
        x, y = rnd.gauss(0, 0.85), -1.15 + rnd.gauss(0, 0.2)
        put_coin(master, Vector((x, y, 0.05 + max(0.0, 0.22 - abs(x) * 0.14) * rnd.random())), euler(rnd.uniform(-0.35, 0.35), rnd.uniform(-0.35, 0.35), rnd.uniform(0, 6.3)))
    for i in range(14):
        put_coin(master, Vector((rnd.uniform(-0.45, 0.45), 0.25 + rnd.uniform(-0.3, 0.3), 1.86 + rnd.uniform(0, 0.28))), euler(rnd.uniform(-1.0, 1.0), rnd.uniform(-1.0, 1.0), rnd.uniform(0, 6.3)))
    drop(master)
    GLINTS.extend([((-0.3, -1.0, 1.15), 0.020, 230), ((0.9, -1.2, 0.22), 0.018, 220), ((-1.2, -1.15, 0.18), 0.012, 200), ((0.2, 0.0, 2.2), 0.016, 210)])


def scene_wrath():
    sin_stage((0.13, 0.008, 0.004), (0.008, 0.0005, 0.0005), (0.055, 0.006, 0.002), coins=False)
    bpy.context.scene.cycles.volume_step_rate = 0.35
    fire = bpy.data.materials.new("fire")
    fire.use_nodes = True
    nt = fire.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    coords, sep = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeSeparateXYZ")

    def op(kind, a, b=None, c=None):
        node = nt.nodes.new("ShaderNodeMath")
        node.operation = kind
        for i, v in enumerate((a, b, c)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                node.inputs[i].default_value = v
            else:
                nt.links.new(v, node.inputs[i])
        return node.outputs[0]

    def turbulence(scale, stretch):
        mapping, tex = nt.nodes.new("ShaderNodeMapping"), nt.nodes.new("ShaderNodeTexNoise")
        mapping.inputs["Scale"].default_value = (1.0, 1.0, stretch)
        nt.links.new(coords.outputs["Object"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
        tex.inputs["Scale"].default_value = scale
        tex.inputs["Detail"].default_value = 6.0
        return op("SUBTRACT", tex.outputs["Fac"], 0.5)

    nt.links.new(coords.outputs["Object"], sep.inputs[0])
    height = op("MULTIPLY_ADD", sep.outputs["Z"], 0.5, 0.5)  # 0 at the foot, 1 at the top
    x = op("ADD", sep.outputs["X"], op("MULTIPLY", turbulence(1.7, 0.5), op("MULTIPLY_ADD", height, 1.7, 0.2)))
    radius = op("SQRT", op("ADD", op("POWER", x, 2.0), op("POWER", sep.outputs["Y"], 2.0)))
    width = op("MULTIPLY", op("MULTIPLY", op("SQRT", op("MAXIMUM", height, 0.0)), op("SUBTRACT", 1.0, height)), 2.2)
    body = op("MULTIPLY_ADD", op("SUBTRACT", width, radius), 1.7, 0.0)
    body = op("ADD", body, op("MULTIPLY", turbulence(3.4, 0.4), op("MULTIPLY_ADD", height, 5.0, 1.6)))
    body = op("MINIMUM", op("MAXIMUM", body, 0.0), 1.0)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.05, (0.35, 0.004, 0.0, 1)
    e[1].position, e[1].color = 1.0, (1.0, 0.55, 0.05, 1)
    mid = ramp.color_ramp.elements.new(0.55)
    mid.color = (1.0, 0.045, 0.0, 1)
    hot = ramp.color_ramp.elements.new(0.86)
    hot.color = (1.0, 0.22, 0.0, 1)
    nt.links.new(body, ramp.inputs["Fac"])
    emit = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    nt.links.new(op("MULTIPLY", op("POWER", body, 2.3), 2.0), emit.inputs["Strength"])
    nt.links.new(emit.outputs[0], out.inputs["Volume"])
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 1.36))
    domain = bpy.context.object
    domain.scale = (1.45, 1.0, 1.3)
    domain.data.materials.append(fire)
    coal = matt("coal", (0.012, 0.009, 0.008), 0.7)
    tree = coal.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    uvw, cells, glow = tree.nodes.new("ShaderNodeTexCoord"), tree.nodes.new("ShaderNodeTexVoronoi"), tree.nodes.new("ShaderNodeValToRGB")
    cells.feature = "DISTANCE_TO_EDGE"
    cells.inputs["Scale"].default_value = 4.2
    tree.links.new(uvw.outputs["Object"], cells.inputs["Vector"])
    glow.color_ramp.elements[0].position, glow.color_ramp.elements[0].color = 0.0, (1.0, 0.3, 0.01, 1)
    glow.color_ramp.elements[1].position, glow.color_ramp.elements[1].color = 0.085, (0.0, 0.0, 0.0, 1)
    tree.links.new(cells.outputs["Distance"], glow.inputs["Fac"])
    tree.links.new(glow.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 2.4
    ember = material("ember", (1.0, 0.16, 0.005), 0.5, emit=1.8)
    for i in range(46):
        x, y = rnd.gauss(0, 0.62), rnd.gauss(-0.12, 0.3)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=rnd.uniform(0.13, 0.27), location=(x, y, 0.1 + max(0, 0.28 - abs(x) * 0.2) * rnd.random()))
        ob = bpy.context.object
        for v in ob.data.vertices:
            v.co *= 1 + rnd.uniform(-0.16, 0.16)
        link(ob, ember if i % 9 == 0 else coal, smooth=False)
    for i in range(70):
        sphere((rnd.gauss(0, 0.9), rnd.uniform(-0.5, 0.3), rnd.uniform(0.5, 2.8)), rnd.uniform(0.006, 0.022), ember)
    area((0, -1.2, 0.9), 1.0, 40, (1.0, 0.4, 0.08), (0, 0, 0.3))
    GLINTS.extend([((0.9, -0.3, 2.1), 0.012, 180)])


def scene_envy():
    gold, bright = sin_stage((0.08, 0.3, 0.02), (0.006, 0.025, 0.002), (0.07, 0.16, 0.02))
    eye = material("eye", (0.8, 0.78, 0.66), 0.14, coat=1.0)
    nt = eye.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    coords, sep = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(coords.outputs["Object"], sep.inputs[0])

    def op(kind, a, b=None):
        node = nt.nodes.new("ShaderNodeMath")
        node.operation = kind
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                node.inputs[i].default_value = v
            else:
                nt.links.new(v, node.inputs[i])
        return node.outputs[0]

    def mix(fac, a, b):
        node = nt.nodes.new("ShaderNodeMix")
        node.data_type = "RGBA"
        nt.links.new(fac, node.inputs["Factor"])
        for slot, v in ((6, a), (7, b)):
            if isinstance(v, tuple):
                node.inputs[slot].default_value = (*v, 1)
            else:
                nt.links.new(v, node.inputs[slot])
        return node.outputs[2]

    x, z = sep.outputs["X"], sep.outputs["Z"]
    front = op("LESS_THAN", sep.outputs["Y"], 0.0)
    r = op("SQRT", op("ADD", op("POWER", x, 2.0), op("POWER", z, 2.0)))
    angle = op("ARCTAN2", z, x)
    streak = nt.nodes.new("ShaderNodeTexNoise")
    streak.noise_dimensions = "1D"
    streak.inputs["Scale"].default_value = 11.0
    streak.inputs["Detail"].default_value = 4.0
    nt.links.new(angle, streak.inputs["W"])
    iris = nt.nodes.new("ShaderNodeValToRGB")
    e = iris.color_ramp.elements
    e[0].position, e[0].color = 0.33, (0.004, 0.09, 0.012, 1)
    e[1].position, e[1].color = 0.72, (0.32, 0.8, 0.05, 1)
    nt.links.new(streak.outputs["Fac"], iris.inputs["Fac"])
    warm = mix(op("LESS_THAN", r, 0.3), iris.outputs["Color"], (0.75, 0.55, 0.02))
    warm = mix(op("GREATER_THAN", r, 0.6), warm, (0.002, 0.02, 0.004))  # the dark rim of the iris
    colour = mix(op("MULTIPLY", op("LESS_THAN", r, 0.66), front), (0.62, 0.6, 0.48), warm)
    slit = op("ADD", op("POWER", op("DIVIDE", x, 0.1), 2.0), op("POWER", op("DIVIDE", z, 0.55), 2.0))
    colour = mix(op("MULTIPLY", op("LESS_THAN", slit, 1.0), front), colour, (0.0, 0.0, 0.0))
    nt.links.new(colour, bsdf.inputs["Base Color"])
    nt.links.new(colour, bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.14
    before = set(bpy.data.objects)
    cz = 1.42
    verts, faces = [], []
    nu, nv = 80, 48
    for i in range(nu + 1):
        t = i / nu * 2 - 1
        for k in range(nv + 1):
            v = k / nv * 2 - 1
            front = -0.55 - 0.42 * (1 - t * t) + 0.1 - 0.34 * (1 - v * v) * math.sqrt(max(0.0, 1 - t * t))
            verts.append(Vector((t * 1.72, front, v * 0.86 * max(0.0, 1 - t * t) ** 0.8)))
    for i in range(nu):
        for k in range(nv):
            a = i * (nv + 1) + k
            faces.append((a, a + nv + 1, a + nv + 2, a + 1))
    mesh("white", verts, faces, eye).location = (0, 0, cz)
    # lids: two gold arcs that close to a point at each side
    for up in (1, -1):
        pts, radii = [], []
        for i in range(61):
            t = i / 60 * 2 - 1
            pts.append(Vector((t * 1.72, -0.55 - 0.42 * (1 - t * t), cz + up * 0.86 * (1 - t * t) ** 0.8)))
            radii.append(0.035 + 0.1 * (1 - t * t) ** 0.5)
        tube("lid", pts, radii, gold)
    for side in (-1, 1):
        sphere((side * 1.74, -0.55, cz), 0.13, stone(f"gem{side}", (0.02, 0.55, 0.12)), (1, 0.6, 1))
    for i in range(7):
        t = (i - 3) / 4.0
        top = Vector((t * 1.72, -0.55 - 0.42 * (1 - t * t), cz + 0.86 * (1 - t * t) ** 0.8 + 0.08))
        tube("lash", [top, top + Vector((t * 0.28, -0.08, 0.34 - abs(t) * 0.08))], [0.05, 0.008], bright, seg=12)
    group(before, 0.9, (0, 0, cz * 0.1))
    GLINTS.extend([((-0.29, -1.12, cz + 0.32), 0.030, 245), ((1.57, -0.6, cz + 0.05), 0.014, 200), ((-0.9, -0.8, cz + 0.65), 0.012, 180)])


def scene_sloth():
    sin_stage((0.015, 0.22, 0.24), (0.001, 0.018, 0.022), (0.02, 0.1, 0.11))
    shell = material("shell", (0.55, 0.26, 0.04), 0.22, coat=1.0)
    nt = shell.node_tree
    uvw, wave, ramp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeTexWave"), nt.nodes.new("ShaderNodeValToRGB")
    wave.wave_type = "RINGS"
    wave.rings_direction = "Y"
    wave.inputs["Scale"].default_value = 2.5
    wave.inputs["Distortion"].default_value = 2.5
    wave.inputs["Detail"].default_value = 3.0
    nt.links.new(uvw.outputs["Object"], wave.inputs["Vector"])
    ramp.color_ramp.elements[0].color = (0.11, 0.035, 0.004, 1)
    ramp.color_ramp.elements[1].color = (0.82, 0.45, 0.08, 1)
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    before = set(bpy.data.objects)
    centre = Vector((0.42, 0.05, 1.32))
    pts, radii = [], []
    turns = 2.6
    for i in range(241):
        t = i / 240
        a = -math.pi * 0.72 + (1 - t) * turns * math.tau
        reach = 0.04 + 0.76 * t ** 1.55
        pts.append(centre + Vector((math.cos(a) * reach, -0.24 * (1 - t) ** 1.2, math.sin(a) * reach)))
        radii.append(0.035 + 0.43 * t ** 1.35)
    tube("shell", pts, radii, shell, seg=48)
    skin = material("skin", (0.3, 0.55, 0.14), 0.34, coat=0.6)
    body = [Vector(v) for v in ((1.75, 0.05, 0.1), (1.2, -0.05, 0.22), (0.4, -0.1, 0.3), (-0.45, -0.15, 0.31), (-1.05, -0.2, 0.42), (-1.38, -0.25, 0.82), (-1.45, -0.28, 1.25))]
    fine, thick = [], []
    wide = (0.03, 0.16, 0.27, 0.3, 0.3, 0.27, 0.25)
    for i in range(len(body) - 1):
        a, b, c, d = body[max(i - 1, 0)], body[i], body[i + 1], body[min(i + 2, len(body) - 1)]
        for k in range(12):
            u = k / 12
            fine.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u))
            thick.append(wide[i] + (wide[i + 1] - wide[i]) * u)
    fine.append(body[-1])
    thick.append(wide[-1])
    tube("body", fine, thick, skin, seg=40)
    sphere(body[-1], 0.27, skin)
    for side, tip in ((-1, Vector((-1.85, -0.3, 2.05))), (1, Vector((-1.15, -0.36, 2.12)))):
        tube("stalk", [body[-1] + Vector((side * 0.1, -0.04, 0.12)), (body[-1] + tip) / 2 + Vector((side * 0.02, 0, 0.1)), tip], [0.075, 0.06, 0.05], skin, seg=16)
        sphere(tip, 0.165, material("eyewhite", (0.85, 0.85, 0.78), 0.12, coat=1.0))
        sphere(tip + Vector((0.01, -0.14, -0.015)), 0.075, material("pupil", (0.004, 0.004, 0.006), 0.05, coat=1.0))
    # half-closed lids and a small smile: this one is in no hurry
    for side, tip in ((-1, Vector((-1.85, -0.3, 2.05))), (1, Vector((-1.15, -0.36, 2.12)))):
        tube("lid", [tip + Vector((x, -0.14 + abs(x) * 0.3, 0.075 - x * x * 1.2)) for x in (-0.155, -0.08, 0.0, 0.08, 0.155)], [0.035] * 5, skin, seg=10)
    tube("smile", [body[-1] + Vector((x, -0.26 + x * x * 0.8, -0.05 + x * x * 2.2)) for x in (-0.13, -0.065, 0.0, 0.065, 0.13)], [0.016] * 5, matt("mouth", (0.02, 0.05, 0.01)), seg=10)
    group(before, 0.86, (0.16, 0, 0))
    GLINTS.extend([((0.25, -0.43, 1.68), 0.024, 235), ((-1.47, -0.39, 1.85), 0.012, 200)])


def scene_gluttony():
    gold, bright = sin_stage((0.26, 0.04, 0.2), (0.02, 0.002, 0.018), (0.14, 0.04, 0.11))
    skin = material("skin", (0.55, 0.006, 0.012), 0.24, coat=0.7)
    nt = skin.node_tree
    coords, noisy, ramp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeValToRGB")
    stretch = nt.nodes.new("ShaderNodeMapping")
    stretch.inputs["Scale"].default_value = (2.4, 2.4, 0.5)
    nt.links.new(coords.outputs["Object"], stretch.inputs["Vector"])
    nt.links.new(stretch.outputs["Vector"], noisy.inputs["Vector"])
    noisy.inputs["Scale"].default_value = 2.2
    noisy.inputs["Detail"].default_value = 9.0
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.34, (0.16, 0.0, 0.004, 1)
    e[1].position, e[1].color = 0.74, (0.9, 0.2, 0.012, 1)
    mid = ramp.color_ramp.elements.new(0.52)
    mid.color = (0.62, 0.006, 0.012, 1)
    nt.links.new(noisy.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    apple = lathe("apple", rounded([(0.0, 0.3), (0.16, 0.2), (0.42, 0.02), (0.72, 0.08), (0.98, 0.36), (1.13, 0.8), (1.16, 1.2), (1.06, 1.62), (0.84, 1.93), (0.55, 2.06), (0.28, 2.02), (0.1, 1.9), (0.0, 1.86)]), skin, seg=128)
    for v in apple.data.vertices:  # the five soft ridges an apple has
        a = math.atan2(v.co.y, v.co.x)
        k = 1 + 0.028 * math.cos(5 * a) * (1.2 - v.co.z / 2.1)
        v.co.x, v.co.y = v.co.x * k, v.co.y * k
    apple.location = (0, 0.1, -0.02)
    stem = material("stem", (0.09, 0.035, 0.008), 0.6)
    tube("stem", [Vector((0.0, 0.1, 1.84)), Vector((0.03, 0.08, 2.18)), Vector((0.13, 0.04, 2.46)), Vector((0.27, 0.0, 2.62))], [0.05, 0.045, 0.045, 0.062], stem, seg=16)
    leaf = material("leaf", (0.03, 0.3, 0.015), 0.3, coat=0.5)
    verts, faces, vein = [], [], []
    for i in range(21):
        u = i / 20
        half = 0.3 * math.sin(math.pi * u) ** 0.8
        spine = Vector((0.06 + u * 1.0, 0.04 - u * 0.1, 2.2 + 0.32 * math.sin(u * 2.4) - 0.04 * u))
        vein.append(spine + Vector((0, -0.012, 0.008)))
        for k in range(5):
            w = (k - 2) / 2
            verts.append(spine + Vector((0, w * half * 0.55, w * half * 0.75 + abs(w) * half * 0.3)))
    for i in range(20):
        for k in range(4):
            a = i * 5 + k
            faces.append((a, a + 5, a + 6, a + 1))
    mesh("leaf", verts, faces, leaf)
    tube("vein", vein, [0.016] * len(vein), material("vein", (0.16, 0.45, 0.05), 0.4), seg=8)
    GLINTS.extend([((-0.55, -0.9, 1.65), 0.030, 240), ((0.7, -0.8, 0.55), 0.012, 190)])


def scene_lust():
    sin_stage((0.36, 0.008, 0.07), (0.026, 0.001, 0.008), (0.17, 0.008, 0.05), aim=0.94)
    petal = material("petal", (0.42, 0.0, 0.018), 0.42, sheen=0.2)
    petal.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.25
    before = set(bpy.data.objects)
    count = 38
    for i in range(count):
        k = i / (count - 1)  # 0 at the heart, 1 at the outside
        turn = i * 2.39996
        length = 0.62 + 0.62 * k
        half = 0.34 + 0.46 * k
        tilt = 0.06 + 1.22 * k ** 1.7
        foot = 0.04 + 0.2 * k
        verts, faces = [], []
        nu, nv = 14, 14
        for iv in range(nv + 1):
            v = iv / nv
            lean = tilt * (0.55 + 0.6 * v)
            out = foot + length * v * math.sin(lean) + 0.2 * math.sin(math.pi * v) * (0.5 + k)
            up = length * v * math.cos(lean * 0.92) - 0.16 * k * v ** 4
            width = half * math.sin(math.pi * min(1.0, 0.16 + v * 0.72)) ** 0.7
            if v > 0.82:
                width *= 1 - ((v - 0.82) / 0.18) ** 2 * 0.45
            for iu in range(nu + 1):
                u = iu / nu * 2 - 1
                curl = (1 - u * u) * 0.0 - (u * u) * width * (0.62 - 0.45 * k)
                wrap = u * width / max(0.16, out)
                r = out + curl
                lip = 0.07 * k * max(0.0, v - 0.7) / 0.3 * (1 - u * u * 0.5)
                verts.append(Vector(((r + lip) * math.cos(turn + wrap), (r + lip) * math.sin(turn + wrap), up - lip * 0.6 + 0.018 * math.sin(u * 7 + i) * v * k)))
        for iv in range(nv):
            for iu in range(nu):
                a = iv * (nu + 1) + iu
                faces.append((a, a + 1, a + nu + 2, a + nu + 1))
        ob = mesh("petal", verts, faces, petal)
        solid = ob.modifiers.new("s", "SOLIDIFY")
        solid.thickness = 0.016
    leaf = material("leaf", (0.012, 0.16, 0.02), 0.4, coat=0.3)
    for turn, reach in ((3.55, 1.75), (5.9, 1.7), (0.55, 1.5)):
        verts, faces = [], []
        axis = Vector((math.cos(turn), math.sin(turn), 0))
        side = Vector((-axis.y, axis.x, 0))
        for i in range(17):
            u = i / 16
            half = 0.36 * math.sin(math.pi * u) ** 0.8 * (1 + 0.07 * (i % 2))
            spine = axis * (0.35 + u * reach * (0.68 if SYMBOL else 1.0)) + Vector((0, 0, -0.06 + 0.1 * math.sin(u * math.pi)))
            for k in range(5):
                w = (k - 2) / 2
                verts.append(spine + side * (w * half) + Vector((0, 0, abs(w) * half * 0.35)))
        for i in range(16):
            for k in range(4):
                a = i * 5 + k
                faces.append((a, a + 5, a + 6, a + 1))
        mesh("leaf", verts, faces, leaf)
    hold = bpy.data.objects.new("rose", None)
    bpy.context.collection.objects.link(hold)
    for ob in set(bpy.data.objects) - before - {hold}:
        ob.parent = hold
    hold.location = (0, -0.05, 0.78)
    hold.rotation_euler = (math.radians(46), 0, 0)
    hold.scale = (1.12, 1.12, 1.12)
    GLINTS.extend([((0.85, -0.7, 1.85), 0.016, 200), ((-1.0, -0.6, 1.3), 0.010, 180)])


if __name__ == "__main__":  # else it was loaded for its scenes (tools/assets/sins-symbols.py)
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    {"gemrush": scene_gemrush, "gem3d": scene_gem3d, "vault": scene_vault, "roulette": scene_roulette, "plinko": scene_plinko, "crash": scene_crash,
     "baccarat": scene_baccarat, "dragontiger": scene_dragontiger, "threecard": scene_threecard,
     "starpair": scene_starpair, "pairingup": scene_pairingup, "twobag": scene_twobag, "edgewalk": scene_edgewalk, "walk": scene_walk, "rps": scene_rps,
     "pride": scene_pride, "greed": scene_greed, "wrath": scene_wrath, "envy": scene_envy, "sloth": scene_sloth, "gluttony": scene_gluttony, "lust": scene_lust,
     **{k: (lambda key=k: scene_hand(key)) for k in CARD_COVERS}}[SCENE]()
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
