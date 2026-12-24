# Pretty Girls' reel symbols (art lane, 2026-12-24, the owner: "use blender to make the assets hyper realistic for the casino"): each heroine is a
# glossy collectible bust in a gold-rimmed medallion of her color, and the scatter is a faceted gold star. Original characters.
#
#   blender -b -P tools/assets/girls-symbols.py -- --out DIR [--only mage,queen] [--samples 64] [--width 768]     (renders DIR/<name>.png, transparent)
#   python3 -I tools/assets/girls-symbols.py --finish DIR [--sheet OUT.png]     (writes assets/girls/3d/<name>-<width>.webp)
#
# The widths are the ones js/games/girls.js lists in its srcsets. All medallions share one framing, so they are the same size on the reel.
import importlib.util
import math
import os
import tempfile
import subprocess
import sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
HERE = os.path.dirname(os.path.abspath(__file__))
OUTDIR = os.path.join(HERE, "..", "..", "assets", "girls", "3d")
WIDTHS = (64, 96, 128, 192, 256, 384)
WIN_WIDTHS = (64, 96, 144, 192, 256, 384)   # a winning cell pulses to about 140 device px on a phone, over a 128 copy
NAMES = ("archer", "astronaut", "chef", "explorer", "mage", "musician", "painter", "queen", "star")


def finish(src):
    from PIL import Image

    os.makedirs(OUTDIR, exist_ok=True)
    sheet = []
    for name in NAMES + tuple(f"{n}-win" for n in NAMES):
        path = os.path.join(src, name + ".png")
        if not os.path.exists(path):
            continue
        im = Image.open(path).convert("RGBA")
        sheet.append(im.resize((300, 300), Image.LANCZOS))
        for w in WIN_WIDTHS if name.endswith("-win") else WIDTHS:
            out = im.convert("RGBa").resize((w, w), Image.LANCZOS).convert("RGBA")
            dst = os.path.join(OUTDIR, f"{name}-{w}.webp")
            if not name.endswith("-win"):
                out.save(dst, "WEBP", quality=88, alpha_quality=100, method=6, use_sharp_yuv=True)
            else:  # near-lossless, as the sins' win glows: saved lossy, a soft light reads under the bar (tools/playtest/win-psnr.py)
                with tempfile.TemporaryDirectory() as d:
                    out.save(os.path.join(d, "w.png"))
                    subprocess.run(["cwebp", "-quiet", "-m", "6", "-near_lossless", "40", os.path.join(d, "w.png"), "-o", dst], check=True)
    if "--sheet" in argv:
        cols = 5
        page = Image.new("RGBA", (cols * 300, (len(sheet) + cols - 1) // cols * 300), (42, 26, 82, 255))
        for i, im in enumerate(sheet):
            page.alpha_composite(im, (i % cols * 300, i // cols * 300))
        page.convert("RGB").save(argv[argv.index("--sheet") + 1])


if "--finish" in argv:
    finish(argv[argv.index("--finish") + 1])
    sys.exit(0)

import bmesh
import bpy
from mathutils import Vector

spec = importlib.util.spec_from_file_location("flagship", os.path.join(HERE, "flagship-covers.py"))
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)   # for studio(), area(), tube() and lathe()


def opt(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


def lin(hexa):
    h = hexa.lstrip("#")
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))


def mat(hexa, rough=0.4, metal=0.0, coat=0.0, spec_level=0.5, emit=0.0):
    key = f"m{hexa}{rough}{metal}{coat}{spec_level}{emit}"
    m = bpy.data.materials.get(key)
    if m:
        return m
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(hexa), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    b.inputs["Specular IOR Level"].default_value = spec_level
    if emit:
        b.inputs["Emission Color"].default_value = (*lin(hexa), 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


def gold(rough=0.2):
    return mat("#ffc85a", rough, metal=1.0, emit=0.04)


def V(*p):
    return Vector(p)


def link(name, me):
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def smooth(ob):
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def ball(loc, scale, m, rot=(0, 0, 0), seg=48):
    """An ellipsoid: `scale` holds its three radii."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1.0)
    me = bpy.data.meshes.new("ball")
    bm.to_mesh(me)
    bm.free()
    ob = link("ball", me)
    ob.location, ob.scale, ob.rotation_euler = loc, scale, rot
    if m:
        me.materials.append(m)
    return smooth(ob)


def arc(points, radii, m, steps=10):
    """A smooth tube through a few points, its thickness running through `radii`."""
    pts = [V(*p) for p in points]
    out, thick = [], []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for k in range(steps):
            u = k / steps
            out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u))
            thick.append(radii[i] + (radii[i + 1] - radii[i]) * u)
    out.append(pts[-1])
    thick.append(radii[-1])
    ob = F.tube("arc", out, thick, m, seg=20)
    return smooth(ob)


def sculpt(parts, m, voxel=0.018, soften=6):
    """Joins the parts into one surface, the way a toy's hair or a hat is molded in one piece."""
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    ob = bpy.context.object
    r = ob.modifiers.new("remesh", "REMESH")
    r.mode, r.voxel_size = "VOXEL", voxel
    s = ob.modifiers.new("smooth", "SMOOTH")
    s.iterations, s.factor = soften, 0.6
    ob.data.materials.clear()
    ob.data.materials.append(m)
    r.use_smooth_shade = True
    return ob


# ------------------------------------------------------------------------------------------------ the medallion
def medallion(inner, outer):
    m = bpy.data.materials.new("field")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    dist = nt.nodes.new("ShaderNodeVectorMath")
    dist.operation = "DISTANCE"
    dist.inputs[1].default_value = (0, 0.42, 0.25)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(geo.outputs["Position"], dist.inputs[0])
    nt.links.new(dist.outputs["Value"], ramp.inputs["Fac"])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.1, (*lin(inner), 1)
    e[1].position, e[1].color = 1.0, (*lin(outer), 1)
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = 0.22
    b.inputs["Roughness"].default_value = 0.35
    b.inputs["Specular IOR Level"].default_value = 0.2
    disc = F.cylinder((0, 0.5, 0), 1.02, 0.14, m, rot=(math.pi / 2, 0, 0), bevel=0.02)
    F.ring((0, 0.42, 0), 1.02, 0.072, gold(0.18), rot=(math.pi / 2, 0, 0))
    F.ring((0, 0.43, 0), 0.915, 0.012, gold(0.3), rot=(math.pi / 2, 0, 0))
    return disc


# ------------------------------------------------------------------------------------------------ the bust
def skin_material():
    m = bpy.data.materials.new("skin")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    color = None
    for x in (-0.235, 0.235):   # a warm blush on each cheek
        d = nt.nodes.new("ShaderNodeVectorMath")
        d.operation = "DISTANCE"
        d.inputs[1].default_value = (x, -0.36, 0.0)
        nt.links.new(geo.outputs["Position"], d.inputs[0])
        fall = nt.nodes.new("ShaderNodeMapRange")
        fall.interpolation_type = "SMOOTHSTEP"
        fall.inputs["From Min"].default_value, fall.inputs["From Max"].default_value = 0.17, 0.0
        fall.inputs["To Max"].default_value = 0.75
        nt.links.new(d.outputs["Value"], fall.inputs["Value"])
        mix = nt.nodes.new("ShaderNodeMixRGB")
        mix.inputs["Color2"].default_value = (*lin("#f08a84"), 1)
        if color is None:
            mix.inputs["Color1"].default_value = (*lin("#fbd3b4"), 1)
        else:
            nt.links.new(color, mix.inputs["Color1"])
        nt.links.new(fall.outputs["Result"], mix.inputs["Fac"])
        color = mix.outputs["Color"]
    nt.links.new(color, b.inputs["Base Color"])
    nt.links.new(color, b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = 0.11
    b.inputs["Roughness"].default_value = 0.42
    b.inputs["Coat Weight"].default_value = 0.25
    b.inputs["Coat Roughness"].default_value = 0.2
    b.inputs["Specular IOR Level"].default_value = 0.35
    return m


HEAD = V(0, -0.02, 0.12)   # the head's middle
RX, RY, RZ = 0.43, 0.41, 0.49


def front(x, z, out=0.0):
    """The point on the face at (x, z), `out` proud of the skin."""
    k = 1 - ((x / taper(z)) / RX) ** 2 - ((z - HEAD.z) / RZ) ** 2
    return V(x, HEAD.y - RY * math.sqrt(max(k, 0.0)) - out, z)


def taper(z):
    """The head narrows toward the chin."""
    low = max(0.0, (HEAD.z - z) / RZ)
    return 1 - 0.2 * low ** 2


def face(skin, iris, hair_hex, lips="#d4586a"):
    head = ball(HEAD, (1, 1, 1), skin, seg=96)
    for v in head.data.vertices:
        low = max(0.0, -v.co.z)
        v.co = (v.co.x * RX * (1 - 0.2 * low ** 2), v.co.y * RY * (1 - 0.06 * low ** 2), v.co.z * RZ)
    F.cylinder((0, 0.02, -0.38), 0.135, 0.34, skin, bevel=0.0, verts=48)   # the neck
    white, black = mat("#fbf7f4", 0.25), mat("#140a10", 0.15)
    shine = mat("#ffffff", 0.2, emit=2.5)
    for s in (-1, 1):
        x, z = s * 0.162, 0.125
        base = front(x, z)
        ball(base + V(0, 0.012, 0), (0.09, 0.03, 0.07), white)
        ball(base + V(-s * 0.006, -0.012, -0.002), (0.056, 0.022, 0.061), mat(iris, 0.12, coat=1.0, emit=0.05))
        ball(base + V(-s * 0.006, -0.03, -0.002), (0.028, 0.008, 0.032), black)
        ball(base + V(-s * 0.006 + 0.018, -0.038, 0.02), (0.014, 0.006, 0.014), shine)
        ball(base + V(-s * 0.006 - 0.014, -0.037, -0.02), (0.007, 0.004, 0.007), shine)
        arc([front(x - 0.096 * s, z + 0.026, 0.012), front(x - 0.01 * s, z + 0.074, 0.028), front(x + 0.08 * s, z + 0.052, 0.022),
             front(x + 0.112 * s, z + 0.068, 0.012)], [0.007, 0.015, 0.014, 0.004], mat("#241015", 0.4))   # the lashes
        arc([front(x - 0.082 * s, z + 0.15, 0.008), front(x + 0.012 * s, z + 0.17, 0.012), front(x + 0.098 * s, z + 0.152, 0.008)],
            [0.011, 0.01, 0.004], mat(hair_hex, 0.55))
    ball(front(0, 0.0, -0.004), (0.028, 0.028, 0.04), skin)
    lip = mat(lips, 0.25, coat=0.6)
    z = -0.135
    arc([front(-0.098, z + 0.018, 0.004), front(-0.042, z + 0.006, 0.014), front(0, z - 0.002, 0.012), front(0.042, z + 0.006, 0.014),
         front(0.098, z + 0.018, 0.004)], [0.004, 0.015, 0.011, 0.015, 0.004], lip)
    arc([front(-0.085, z + 0.008, 0.002), front(-0.035, z - 0.031, 0.012), front(0.035, z - 0.031, 0.012), front(0.085, z + 0.008, 0.002)],
        [0.004, 0.021, 0.021, 0.004], lip)


def shoulders(m, width=1.0):
    profile = F.rounded([(0.0, -0.4), (0.16, -0.44), (0.34, -0.52), (0.55, -0.62), (0.68, -0.76), (0.73, -0.9), (0.72, -0.99), (0.0, -0.995)], steps=10)
    ob = F.lathe("torso", [(r * width, z) for r, z in profile], m, seg=96)
    ob.scale = (1.0, 0.5, 1.0)
    ob.location = (0, 0.04, 0)
    return smooth(ob)


def hair(m, tail=None, long=False, bob=False, fringe=1, short=False):
    """A molded cap with a swept fringe; `long` falls behind the shoulders, `bob` curls in at the chin."""
    parts = [ball(HEAD + V(0, 0.115, 0.07), (0.465, 0.43, 0.505), None, seg=64)]
    if fringe:
        for s, reach in ((1, 1.0), (-1, 0.55)):
            s *= fringe
            parts.append(arc([(-0.02 * s, -0.22, 0.66), (0.2 * s * reach, -0.39, 0.52), (0.36 * s, -0.31, 0.36), (0.43 * s, -0.17, 0.2)],
                             [0.11, 0.095, 0.075, 0.03], m))
        parts.append(arc([(0.0, -0.2, 0.67), (-0.14 * fringe, -0.385, 0.52), (-0.31 * fringe, -0.33, 0.42)], [0.1, 0.08, 0.025], m))
    for s in (-1, 1):
        if not short:
            drop = -0.34 if bob else -0.2
            parts.append(arc([(0.38 * s, -0.08, 0.34), (0.455 * s, -0.12, 0.05), (0.43 * s, -0.16, -0.2), (0.33 * s, -0.2, drop - 0.02)],
                             [0.11, 0.095, 0.075 if bob else 0.05, 0.035 if bob else 0.012], m))
        if long:
            parts.append(arc([(0.3 * s, 0.16, 0.3), (0.5 * s, 0.17, -0.1), (0.5 * s, 0.14, -0.55), (0.62 * s, 0.1, -0.82)], [0.2, 0.19, 0.16, 0.05], m))
    if long:
        parts.append(ball(V(0, 0.22, -0.25), (0.46, 0.19, 0.55), None))
    if bob:
        parts.append(ball(V(0, 0.16, -0.04), (0.5, 0.3, 0.32), None))
    if tail:
        s = tail
        parts.append(arc([(0.35 * s, 0.14, 0.3), (0.6 * s, 0.1, 0.08), (0.62 * s, 0.02, -0.28), (0.5 * s, -0.04, -0.62)], [0.14, 0.17, 0.13, 0.02], m))
    return sculpt(parts, m)


def star_solid(centre, outer, inner, depth, m, spin=0.0):
    """A five-point star with raised facets."""
    pts = []
    for k in range(10):
        r = outer if k % 2 == 0 else inner
        a = math.pi / 2 + k * math.pi / 5 + spin
        pts.append(V(r * math.cos(a), 0, r * math.sin(a)))
    verts = pts + [V(0, -depth, 0), V(0, depth * 0.3, 0)]
    faces = []
    for k in range(10):
        faces.append((k, (k + 1) % 10, 10))
        faces.append(((k + 1) % 10, k, 11))
    me = bpy.data.meshes.new("star")
    me.from_pydata([v + V(*centre) for v in verts], [], faces)
    me.materials.append(m)
    ob = link("star", me)
    b = ob.modifiers.new("b", "BEVEL")
    b.width, b.segments = min(0.012, outer * 0.05), 2
    return ob


# ------------------------------------------------------------------------------------------------ the heroines
def archer(skin):
    medallion("#cdeed8", "#2f7d50")
    face(skin, "#2f6b42", "#8a3c1c")
    tunic = mat("#2c6e42", 0.55)
    shoulders(tunic)
    arc([(-0.42, -0.33, -0.6), (0.0, -0.4, -0.78), (0.36, -0.33, -0.98)], [0.045, 0.05, 0.05], mat("#6b4022", 0.45))
    ball((0.0, -0.43, -0.785), (0.075, 0.03, 0.075), gold())
    red = mat("#b5521f", 0.3, coat=0.3)
    hair(red, tail=1)
    green = mat("#1f5a34", 0.6)
    hood = [ball(HEAD + V(0, 0.09, 0.24), (0.5, 0.47, 0.39), None, rot=(math.radians(-14), 0, 0)),
            arc([(0.0, 0.2, 0.62), (-0.18, 0.34, 0.68), (-0.42, 0.42, 0.62)], [0.22, 0.12, 0.02], green)]
    sculpt(hood, green)
    arc([(-0.47, -0.02, 0.47), (-0.25, -0.33, 0.57), (0.0, -0.405, 0.6), (0.25, -0.33, 0.57), (0.47, -0.02, 0.47)], [0.035] * 5, green)
    white = mat("#f4f6fb", 0.5)
    arc([(0.36, -0.2, 0.62), (0.52, -0.2, 0.86), (0.62, -0.16, 1.04)], [0.012, 0.012, 0.006], mat("#d9d3c0", 0.4))
    for k in range(9):
        t = k / 8
        p = V(0.4 + 0.22 * t, -0.2 + 0.03 * t, 0.68 + 0.36 * t)
        size = 0.1 * math.sin(math.pi * (0.15 + 0.8 * t))
        ball(p + V(-size * 0.55, 0, size * 0.3), (size, 0.012, 0.03), white, rot=(0, math.radians(-25), 0))
        ball(p + V(size * 0.6, 0, -size * 0.2), (size * 0.8, 0.012, 0.028), white, rot=(0, math.radians(-78), 0))


def astronaut(skin):
    medallion("#cfe6ff", "#2a5296")
    face(skin, "#27456e", "#191620")
    shoulders(mat("#eef2f8", 0.35, coat=0.5))
    hair(mat("#201a24", 0.28, coat=0.4), fringe=-1, short=True)
    F.ring((0, 0.02, -0.47), 0.34, 0.07, mat("#3f8fd0", 0.25, metal=0.7))
    F.ring((0, 0.02, -0.4), 0.3, 0.025, gold())
    ball((0.3, -0.37, -0.72), (0.085, 0.03, 0.085), mat("#e2483c", 0.25, coat=1.0))
    star_solid((0.3, -0.41, -0.72), 0.06, 0.026, 0.02, gold())
    glass = bpy.data.materials.new("visor")   # clear face, bright only at the rim of the bubble
    glass.use_nodes = True
    nt = glass.node_tree
    nt.nodes.clear()
    out, mix = nt.nodes.new("ShaderNodeOutputMaterial"), nt.nodes.new("ShaderNodeMixShader")
    clear, shine = nt.nodes.new("ShaderNodeBsdfTransparent"), nt.nodes.new("ShaderNodeBsdfGlossy")
    weight = nt.nodes.new("ShaderNodeLayerWeight")
    curve = nt.nodes.new("ShaderNodeMath")
    curve.operation = "POWER"
    weight.inputs["Blend"].default_value = 0.35
    curve.inputs[1].default_value = 2.6
    shine.inputs["Roughness"].default_value = 0.03
    shine.inputs["Color"].default_value = (*lin("#cfeaff"), 1)
    clear.inputs["Color"].default_value = (0.93, 0.97, 1.0, 1)
    nt.links.new(weight.outputs["Facing"], curve.inputs[0])
    nt.links.new(curve.outputs[0], mix.inputs[0])
    nt.links.new(clear.outputs[0], mix.inputs[1])
    nt.links.new(shine.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    ball((0, -0.01, 0.17), (0.66, 0.62, 0.68), glass, seg=96)
    arc([(-0.5, -0.33, 0.38), (-0.38, -0.46, 0.6), (-0.14, -0.52, 0.74)], [0.006, 0.024, 0.006], mat("#ffffff", 0.2, emit=1.4))


def chef(skin):
    medallion("#f4f7ff", "#7d8fba")
    face(skin, "#4a2c18", "#3a2414")
    shoulders(mat("#f6f7fb", 0.55))
    for s in (-1, 1):
        arc([(0.04 * s, -0.36, -0.52), (0.2 * s, -0.36, -0.62), (0.16 * s, -0.4, -0.74)], [0.02, 0.035, 0.015], mat("#dfe3ee", 0.5))
        for z in (-0.82, -0.94):
            ball((0.14 * s, -0.385, z), (0.035, 0.022, 0.035), gold())
    hair(mat("#4a2c18", 0.3, coat=0.3), bob=True, fringe=1)
    white = mat("#fbfbfd", 0.6, emit=0.05)
    F.cylinder((0, 0.03, 0.66), 0.375, 0.2, white, bevel=0.035)
    puffs = [ball((x, y, z), (r, r, r * 0.9), None) for x, y, z, r in ((-0.25, 0.02, 0.86, 0.22), (0.25, 0.02, 0.86, 0.22), (0.0, -0.06, 0.93, 0.24), (0.0, 0.14, 0.9, 0.24), (0.0, 0.02, 0.8, 0.3))]
    sculpt(puffs, white, soften=2)


def explorer(skin):
    medallion("#f6e3bd", "#96692c")
    face(skin, "#4a3018", "#a9761f")
    shoulders(mat("#9a7c46", 0.65))
    red = mat("#c4382a", 0.5)
    arc([(-0.28, -0.12, -0.45), (-0.14, -0.3, -0.53), (0.0, -0.36, -0.6), (0.14, -0.3, -0.53), (0.28, -0.12, -0.45)], [0.05, 0.065, 0.085, 0.065, 0.05], red)
    arc([(0.0, -0.37, -0.6), (0.02, -0.41, -0.72), (0.08, -0.38, -0.84)], [0.075, 0.05, 0.008], red)
    hair(mat("#c89530", 0.28, coat=0.4), bob=True, fringe=-1)
    felt = mat("#b9854a", 0.65)
    crown = F.lathe("hat", F.rounded([(0.0, 0.95), (0.23, 0.97), (0.38, 0.9), (0.455, 0.74), (0.475, 0.56)], steps=10), felt, seg=96)
    brim = F.lathe("brim", F.rounded([(0.2, 0.585), (0.4, 0.585), (0.6, 0.555), (0.76, 0.575), (0.815, 0.6), (0.8, 0.62), (0.6, 0.59), (0.4, 0.61), (0.2, 0.61)], steps=10), felt, seg=96)
    for o in (crown, brim):
        smooth(o)
        o.location = (0, 0.04, -0.045)
        o.rotation_euler = (math.radians(-7), 0, 0)
    F.ring((0, 0.035, 0.605), 0.47, 0.04, mat("#7c2f26", 0.45), rot=(math.radians(-7), 0, 0))


def mage(skin):
    medallion("#e8dcff", "#5b3bb0")
    face(skin, "#4b2a9c", "#4a2a9a", lips="#c14a7a")
    robe = mat("#2c2274", 0.5)
    shoulders(robe)
    for s in (-1, 1):
        arc([(0.06 * s, -0.37, -0.98), (0.14 * s, -0.36, -0.68), (0.3 * s, -0.22, -0.5)], [0.035, 0.035, 0.03], gold(0.3))
    ball((0, -0.39, -0.6), (0.07, 0.035, 0.07), mat("#45d6e8", 0.08, coat=1.0, emit=0.3))
    F.ring((0, -0.4, -0.6), 0.078, 0.016, gold(), rot=(math.pi / 2, 0, 0))
    hair(mat("#7a48e0", 0.27, coat=0.4), long=True, fringe=1)
    cloth = mat("#241a66", 0.55)
    cone = [arc([(0.0, 0.04, 0.55), (0.0, 0.05, 0.8), (0.04, 0.08, 1.0), (0.2, 0.12, 1.1), (0.34, 0.12, 1.05)], [0.42, 0.24, 0.12, 0.06, 0.015], cloth)]
    sculpt(cone, cloth, voxel=0.014, soften=2)
    brim = F.lathe("brim", F.rounded([(0.3, 0.585), (0.55, 0.55), (0.78, 0.54), (0.83, 0.56), (0.78, 0.59), (0.55, 0.595), (0.3, 0.63)], steps=10), cloth, seg=96)
    smooth(brim)
    brim.rotation_euler = (math.radians(-9), math.radians(4), 0)
    brim.location = (0, 0.0, 0.0)
    F.ring((0, 0.03, 0.645), 0.385, 0.032, gold(0.3), rot=(math.radians(-9), math.radians(4), 0))
    star_solid((0.02, -0.35, 0.79), 0.11, 0.048, 0.05, gold())
    for x, z, r in ((-0.62, 0.86, 0.055), (0.66, 0.82, 0.04), (-0.74, 0.3, 0.032)):
        star_solid((x, 0.25, z), r, r * 0.36, 0.02, mat("#ffe27a", 0.3, emit=1.6))


def musician(skin):
    medallion("#ffd0e4", "#a8307a")
    face(skin, "#5a1638", "#a3245e", lips="#d0486e")
    hoodie = mat("#23222c", 0.7)
    shoulders(hoodie)
    arc([(-0.34, -0.08, -0.45), (-0.2, -0.3, -0.56), (0.0, -0.35, -0.62), (0.2, -0.3, -0.56), (0.34, -0.08, -0.45)], [0.055] * 5, hoodie)
    for s in (-1, 1):
        arc([(0.07 * s, -0.39, -0.66), (0.09 * s, -0.4, -0.8), (0.08 * s, -0.39, -0.93)], [0.014, 0.014, 0.014], mat("#ff6fb0", 0.4))
    hair(mat("#e2458c", 0.27, coat=0.4), bob=True, fringe=1)
    black = mat("#1a1822", 0.25, coat=0.8)
    arc([(-0.54, -0.02, 0.14), (-0.5, -0.0, 0.52), (-0.28, -0.02, 0.76), (0.0, -0.03, 0.83), (0.28, -0.02, 0.76), (0.5, 0.0, 0.52), (0.54, -0.02, 0.14)], [0.05] * 7, black)
    for s in (-1, 1):
        ball((0.53 * s, -0.04, 0.08), (0.11, 0.16, 0.2), black)
        ball((0.62 * s, -0.04, 0.08), (0.06, 0.115, 0.145), mat("#ff5aa8", 0.25, coat=0.8, emit=0.15))
        F.ring((0.645 * s, -0.04, 0.08), 0.1, 0.014, gold(), rot=(0, math.pi / 2, 0))


def painter(skin):
    medallion("#d6f3ee", "#24786f")
    face(skin, "#14574e", "#10574e")
    shoulders(mat("#3566a8", 0.6))
    for s in (-1, 1):
        arc([(0.02 * s, -0.35, -0.54), (0.17 * s, -0.36, -0.56), (0.27 * s, -0.33, -0.65)], [0.025, 0.045, 0.012], mat("#f2f4fa", 0.5))
    for x, z, color in ((0.33, -0.76, "#ff4f86"), (0.44, -0.88, "#ffd23f"), (0.27, -0.91, "#35c9f0")):
        ball((x, -0.335, z), (0.06, 0.035, 0.05), mat(color, 0.15, coat=1.0))
    hair(mat("#127468", 0.28, coat=0.4), long=True, fringe=-1)
    felt = mat("#c22a2e", 0.55)
    beret = [ball((0.06, 0.03, 0.62), (0.55, 0.5, 0.17), None, rot=(math.radians(-8), math.radians(11), 0)),
             ball((-0.02, 0.03, 0.56), (0.4, 0.4, 0.1), None, rot=(0, math.radians(8), 0))]
    sculpt(beret, felt, soften=3)
    arc([(0.08, 0.0, 0.76), (0.1, -0.02, 0.84), (0.13, -0.03, 0.88)], [0.025, 0.022, 0.02], felt)
    arc([(-0.83, -0.05, -0.55), (-0.63, -0.3, -0.25), (-0.52, -0.38, -0.04)], [0.028, 0.03, 0.02], mat("#c9853c", 0.3, coat=0.6))
    ball((-0.5, -0.4, 0.02), (0.05, 0.05, 0.085), mat("#ff4f86", 0.2, coat=1.0), rot=(0, math.radians(32), 0))
    F.ring((-0.522, -0.385, -0.025), 0.033, 0.014, mat("#d7dbe4", 0.2, metal=1.0), rot=(0, math.radians(32), 0))


def queen(skin):
    medallion("#fff0c2", "#a4761f")
    face(skin, "#4a2a70", "#9a6a14", lips="#c8405e")
    shoulders(mat("#6c1a86", 0.55))
    fur = mat("#fbf6ee", 0.75, emit=0.06)
    sculpt([arc([(-0.6, -0.02, -0.6), (-0.34, -0.3, -0.62), (0.0, -0.36, -0.72), (0.34, -0.3, -0.62), (0.6, -0.02, -0.6)], [0.09, 0.11, 0.13, 0.11, 0.09], fur)], fur, voxel=0.02, soften=1)
    for x, y, z in ((-0.42, -0.355, -0.66), (-0.22, -0.45, -0.67), (0.0, -0.49, -0.74), (0.22, -0.45, -0.67), (0.42, -0.355, -0.66)):
        ball((x, y, z), (0.018, 0.012, 0.036), mat("#1b1418", 0.5))
    ball((0, -0.355, -0.52), (0.055, 0.03, 0.065), mat("#e0245a", 0.06, coat=1.0, emit=0.25))
    F.ring((0, -0.36, -0.52), 0.064, 0.015, gold(), rot=(math.pi / 2, 0, 0))
    hair(mat("#d9a22c", 0.25, coat=0.5), long=True, fringe=1)
    g = gold(0.16)
    band = F.lathe("band", [(0.3, 0.62), (0.335, 0.625), (0.35, 0.74), (0.33, 0.745), (0.3, 0.63)], g, seg=96)
    band.location = (0, 0.0, 0)
    for k in range(8):
        a = -math.pi / 2 + k * math.pi / 4
        tall = 1.04 if k % 2 == 0 else 0.93
        root, tip = V(0.34 * math.cos(a), 0.34 * math.sin(a), 0.73), V(0.385 * math.cos(a), 0.385 * math.sin(a), tall)
        arc([root, (root + tip) / 2, tip], [0.085, 0.055, 0.014], g)
        ball(tip + V(0, 0, 0.012), (0.038, 0.038, 0.038), g)
    for a, color in ((-90, "#e0245a"), (-50, "#35b9f0"), (-130, "#35b9f0")):
        r = math.radians(a)
        ball((0.352 * math.cos(r), 0.352 * math.sin(r), 0.685), (0.042, 0.03, 0.048), mat(color, 0.05, coat=1.0, emit=0.35))


def star(skin):
    medallion("#8a74e0", "#241466")
    bright = gold(0.17)
    star_solid((0, 0.14, 0.03), 0.84, 0.36, 0.26, bright)
    star_solid((0, 0.3, 0.03), 0.92, 0.41, 0.02, mat("#8a5a10", 0.35, metal=1.0))
    for x, z, r in ((-0.6, 0.55, 0.16), (0.58, -0.56, 0.12)):   # two glints big enough to read at 64 px, not specks
        star_solid((x, 0.05, z), r, r * 0.22, 0.02, mat("#fff4c4", 0.3, emit=3.0), spin=0.0)


def lit():
    """The winning medallion: a brighter field, marquee lamps around the rim and a few glints."""
    b = bpy.data.materials["field"].node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Strength"].default_value = 0.85
    lamp = mat("#ffd66a", 0.3, emit=1.7)
    for k in range(20):
        a = 2 * math.pi * (k + 0.5) / 20
        ball((1.02 * math.cos(a), 0.34, 1.02 * math.sin(a)), (0.05, 0.05, 0.05), lamp, seg=24)
    for x, z, r in ((-0.72, 0.62, 0.15), (0.76, 0.56, 0.11), (0.7, -0.68, 0.13)):
        for spin in (0.0, math.pi / 4):
            star_solid((x, -0.45, z), r if not spin else r * 0.5, r * 0.1, 0.01, mat("#fffbe8", 0.3, emit=6.0), spin=spin)


def build(name, win=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    F.studio((0, 0, 0.0), 2.3, lens=110, pitch=3)
    sc = bpy.context.scene
    sc.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.62
    F.area((-2.2, -3.2, 1.8), 2.2, 105, (1.0, 0.95, 0.88), target=(0, 0, 0))
    F.area((3.0, -2.4, 0.4), 2.5, 28, (0.85, 0.9, 1.0), target=(0, 0, 0))
    F.area((2.0, -0.4, 2.2), 0.8, 35, (1.0, 0.86, 0.95), target=(0, 0, 0.3))
    globals()[name](skin_material())
    if win:
        lit()
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.resolution_x = sc.render.resolution_y = int(opt("--width", "768"))
    sc.cycles.samples = int(opt("--samples", "64"))
    sc.cycles.filter_width = 1.2
    sc.cycles.transparent_max_bounces = 8
    sc.render.filepath = os.path.join(opt("--out", "/tmp/girls"), name + ("-win" if win else "") + ".png")
    bpy.ops.render.render(write_still=True)
    print("wrote", sc.render.filepath)


for wanted in (opt("--only").split(",") if "--only" in argv else NAMES):
    build(wanted)
    if "--win" in argv:
        build(wanted, win=True)
