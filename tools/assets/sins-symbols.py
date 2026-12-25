# The sin machines' reel symbols as solid 3D pieces (art lane, 2026-12-24, the owner: "use blender to make the assets hyper realistic for the casino").
# The seven sins are the lobby covers' own models (tools/assets/flagship-covers.py); each machine also has a wild halo and a scatter seal of its own.
#
#   blender -b -P tools/assets/sins-symbols.py -- --out DIR [--only pride,pride-halo] [--samples 128] [--width 768]     (renders DIR/<name>.png, transparent)
#   python3 -I tools/assets/sins-symbols.py --finish DIR [--sheet OUT.png]     (writes assets/sins/3d/<name>-<width>.webp and the seven sins' win glows; needs cwebp)
#
# The widths are the ones js/games/sins.js lists in its srcset.
import importlib.util
import math
import os
import subprocess
import sys
import tempfile

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
OUTDIR = os.path.join(ROOT, "assets", "sins", "3d")
WIDTHS = (64, 96, 128, 192, 256, 384)  # 144 is not here: tools/assets/sins-144.py is its only writer (lossless, from the 384 master), so the 144 files have one encoding
SINS = ("pride", "greed", "wrath", "envy", "sloth", "gluttony", "lust")
NAMES = SINS + tuple(f"{s}-halo" for s in SINS) + tuple(f"{s}-seal" for s in SINS)
# the win glow behind each sin, the colors the flat symbols glowed in
GLOW = {"sloth": (120, 200, 120), "gluttony": (255, 160, 60), "envy": (90, 220, 160), "greed": (255, 215, 90), "wrath": (255, 90, 70),
        "pride": (200, 140, 255), "lust": (255, 110, 170)}
HALO = {"pride": (0.3, 0.07, 0.75), "greed": (0.01, 0.5, 0.14), "wrath": (0.9, 0.16, 0.005), "envy": (0.24, 0.6, 0.01),
        "sloth": (0.01, 0.36, 0.55), "gluttony": (0.8, 0.09, 0.3), "lust": (0.75, 0.004, 0.07)}
ENAMEL = {"pride": (0.3, 0.13, 0.006), "greed": (0.004, 0.14, 0.045), "wrath": (0.42, 0.035, 0.004), "envy": (0.06, 0.18, 0.008),
          "sloth": (0.004, 0.075, 0.14), "gluttony": (0.17, 0.012, 0.07), "lust": (0.3, 0.003, 0.025)}


def opt(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


def finish(src):
    from PIL import Image, ImageDraw, ImageFilter

    os.makedirs(OUTDIR, exist_ok=True)
    sheet = []
    for name in NAMES:
        path = os.path.join(src, name + ".png")
        if not os.path.exists(path):
            continue
        im = Image.open(path).convert("RGBA")
        solid = im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
        im = im.crop(solid)
        side = round(max(im.size) / 0.9)
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        x, y = (side - im.width) // 2, (side - im.height) // 2 - round(side * 0.015)
        # the shadow it stands on, as the flat symbols had
        shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        base = min(side - round(side * 0.035), y + im.height + round(side * 0.005))
        half = round(im.width * 0.34)
        ImageDraw.Draw(shadow).ellipse((side // 2 - half, base - round(side * 0.032), side // 2 + half, base + round(side * 0.028)), fill=(4, 0, 24, 130))
        canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(side * 0.014)))
        if name.endswith("-halo"):  # its light spills a little way out
            sin = name.split("-")[0]
            piece = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
            piece.paste(im, (x, y))
            spill = piece.getchannel("A").filter(ImageFilter.GaussianBlur(side * 0.045)).point(lambda v: int(v * 0.75))
            light = Image.new("RGBA", canvas.size, GLOW[sin] + (0,))
            light.putalpha(spill)
            canvas.alpha_composite(light)
        canvas.alpha_composite(im, (x, y))

        def save(picture, stem, win=False):
            for w in WIDTHS:
                out = picture.convert("RGBa").resize((w, w), Image.LANCZOS).convert("RGBA")
                dst = os.path.join(OUTDIR, f"{stem}-{w}.webp")
                if not win:
                    out.save(dst, "WEBP", quality=90, alpha_quality=100, method=6, use_sharp_yuv=True)
                else:  # near-lossless: a glow saved lossy read 36 to 37 dB at the drawn size (tools/playtest/win-psnr.py, bar 39); this reads 44
                    with tempfile.TemporaryDirectory() as d:
                        out.save(os.path.join(d, "w.png"))
                        subprocess.run(["cwebp", "-quiet", "-m", "6", "-near_lossless", "40", os.path.join(d, "w.png"), "-o", dst], check=True)

        save(canvas, name)
        sheet.append(canvas)
        if name in GLOW:
            fall = Image.radial_gradient("L").resize((side, side), Image.BILINEAR).point(lambda v: max(0, int((255 - v) * 0.85)))
            glow = Image.new("RGBA", (side, side), GLOW[name] + (0,))
            glow.putalpha(fall)
            glow.alpha_composite(canvas)
            save(glow, name + "-win", win=True)
    if "--sheet" in argv and sheet:
        cols = 7
        sh = Image.new("RGBA", (cols * 200, ((len(sheet) + cols - 1) // cols) * 200), (36, 26, 85, 255))
        for i, im in enumerate(sheet):
            sh.alpha_composite(im.convert("RGBa").resize((192, 192), Image.LANCZOS).convert("RGBA"), ((i % cols) * 200 + 4, (i // cols) * 200 + 4))
        sh.save(opt("--sheet"))


if "--finish" in argv:
    finish(opt("--finish"))
    sys.exit(0)

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

spec = importlib.util.spec_from_file_location("flagship", os.path.join(HERE, "flagship-covers.py"))
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)
F.SYMBOL = True


def lamps():
    """The covers' set without its wall and floor: the camera, the world's soft reflections and the three lamps."""
    return F.sin_stage((0.1, 0.1, 0.1), (0.01, 0.01, 0.01), (0.05, 0.05, 0.05), coins=False)


def four_point(at, r, mat):
    verts = []
    for k in range(8):
        a = math.tau * k / 8
        reach = r if k % 2 == 0 else r * 0.18
        verts.append(Vector((math.cos(a) * reach, 0, math.sin(a) * reach)) + Vector(at))
    F.mesh("glint", verts, [tuple(range(8))], mat, smooth=False)


# ------------------------------------------------------------------ the flame
def flame_body(x, y, z, height, width, lean, mat, flat=0.55):
    points, radii = [], []
    for i in range(73):
        t = i / 72
        points.append(Vector((lean * math.sin(t * math.pi * 1.55) * t ** 0.6, 0, t * height)))
        radii.append(width * math.sqrt(max(0.0, 1 - (1 - t / 0.28) ** 2)) if t < 0.28 else width * ((1 - t) / 0.72) ** 0.95 + 0.004)
    ob = F.tube("flame", points, radii, mat, seg=56)
    ob.location = (x, y, z)
    ob.scale = (1, flat, 1)


def flame_paint(name, stops, height):
    m = F.material(name, (0.02, 0.004, 0.0), 0.18, coat=1.0)
    nt = m.node_tree
    coords, sep, ramp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeSeparateXYZ"), nt.nodes.new("ShaderNodeValToRGB")
    scale = nt.nodes.new("ShaderNodeMath")
    scale.operation = "MULTIPLY"
    scale.inputs[1].default_value = 1.0 / height
    nt.links.new(coords.outputs["Object"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], scale.inputs[0])
    nt.links.new(scale.outputs[0], ramp.inputs["Fac"])
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], (*stops[0][1], 1)
    els[1].position, els[1].color = stops[-1][0], (*stops[-1][1], 1)
    for pos, col in stops[1:-1]:
        els.new(pos).color = (*col, 1)
    bsdf = nt.nodes["Principled BSDF"]
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.95
    return m


def wrath():
    lamps()
    outer = flame_paint("outer", [(0.04, (1.0, 0.36, 0.0)), (0.42, (0.95, 0.09, 0.0)), (0.92, (0.45, 0.004, 0.0))], 2.2)
    side = flame_paint("side", [(0.04, (1.0, 0.3, 0.0)), (0.5, (0.85, 0.05, 0.0)), (0.92, (0.4, 0.003, 0.0))], 1.5)
    heart = flame_paint("heart", [(0.05, (1.0, 0.86, 0.42)), (0.45, (1.0, 0.55, 0.02)), (0.95, (1.0, 0.22, 0.0))], 1.3)
    flame_body(0.0, 0.05, 0.0, 2.45, 0.78, 0.26, outer)
    flame_body(-0.52, 0.0, 0.08, 1.55, 0.4, -0.34, side)
    flame_body(0.52, 0.02, 0.05, 1.8, 0.42, 0.33, side)
    flame_body(0.02, -0.42, 0.1, 1.38, 0.43, 0.14, heart)
    ember = F.material("ember", (1.0, 0.3, 0.01), 0.4, emit=1.4)
    for x, z, r in ((-0.62, 1.95, 0.055), (0.78, 2.05, 0.04), (-0.35, 2.35, 0.032)):
        F.sphere((x, -0.1, z), r, ember)


# ------------------------------------------------------------------ the wild: a halo in the machine's color
def halo(sin):
    gold, bright = lamps()
    color = HALO[sin]
    body = F.material("halo", color, 0.14, coat=1.0, emit=0.95)
    white = F.material("glint", (1.0, 0.96, 0.85), 0.3, emit=2.2)
    before = set(bpy.data.objects)
    F.ring((0, 0, 0), 1.0, 0.15, body)
    F.ring((0, 0, 0.02), 0.78, 0.05, gold)
    F.ring((0, 0, 0.02), 1.22, 0.05, gold)
    F.ring((0, 0, 0.145), 1.0, 0.028, F.material("shine", (1.0, 0.9, 0.8), 0.2, emit=0.9))
    for i in range(20):
        a = math.tau * i / 20
        F.sphere((1.22 * math.cos(a), 1.22 * math.sin(a), 0.07), 0.05, bright)
    F.group(before, 1.0, (0, 0, 1.2), (math.radians(27), 0, 0))
    for at, r in (((-1.05, -0.9, 1.92), 0.26), ((1.18, -0.8, 0.78), 0.19), ((0.62, -0.4, 2.02), 0.12)):
        four_point(at, r, white)


# ------------------------------------------------------------------ the scatter: the machine's seal
def prism(name, outline, mat, z, depth=0.09, y=-0.16):
    """A raised shape facing the camera from (x, z) points."""
    import bmesh

    n = len(outline)
    verts = [Vector((x, y - depth / 2, z + h)) for x, h in outline] + [Vector((x, y + depth / 2, z + h)) for x, h in outline]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    ob = F.mesh(name, verts, faces, mat, smooth=False)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    bevel = ob.modifiers.new("b", "BEVEL")
    bevel.width = 0.014
    bevel.segments = 3
    bevel.limit_method = "ANGLE"
    return ob


def emblem(sin, z, ivory):
    def line(points, radius):
        F.tube("line", [Vector((x, -0.17, z + h)) for x, h in points], [radius] * len(points), ivory, seg=18)

    if sin == "pride":  # a sunburst
        prism("rays", [(math.cos(math.tau * k / 24 + math.pi / 2) * (0.62 if k % 2 == 0 else 0.3), math.sin(math.tau * k / 24 + math.pi / 2) * (0.62 if k % 2 == 0 else 0.3)) for k in range(24)], ivory, z)
        F.sphere((0, -0.2, z), 0.24, ivory, (1, 0.45, 1))
    elif sin == "greed":  # a stack of coins
        gold = F.material("pile", (1.0, 0.72, 0.16), 0.18, metal=1.0, emit=0.08)
        for k in range(4):
            ob = F.cylinder((0.03 if k % 2 else -0.02, -0.14, z - 0.34 + k * 0.21), 0.46, 0.15, gold, bevel=0.035)
            ob.scale = (1, 0.42, 1)
            ob = F.ring((0.03 if k % 2 else -0.02, -0.14, z - 0.268 + k * 0.21), 0.42, 0.018, ivory)
            ob.scale = (1, 0.42, 1)
    elif sin == "wrath":  # a lightning bolt
        prism("bolt", [(0.1, 0.62), (-0.34, -0.07), (-0.05, -0.07), (-0.17, -0.63), (0.35, 0.11), (0.05, 0.11), (0.3, 0.62)], ivory, z)
    elif sin == "envy":  # three waves
        for k in (-1, 0, 1):
            line([(x / 40 * 0.56, k * 0.29 + 0.1 * math.sin(x / 40 * 0.56 * 8.2)) for x in range(-40, 41)], 0.075)
    elif sin == "sloth":  # a crescent moon
        r1, c, r2 = 0.6, Vector((0.27, 0.1)), 0.5
        d = c.length
        a = (r1 * r1 - r2 * r2 + d * d) / (2 * d)
        h = math.sqrt(r1 * r1 - a * a)
        u = c / d
        n = Vector((-u.y, u.x))
        top, bottom = u * a + n * h, u * a - n * h
        points = []
        start, stop = math.atan2(top.y, top.x), math.atan2(bottom.y, bottom.x)
        stop += math.tau if stop < start else 0
        points += [(r1 * math.cos(start + (stop - start) * k / 60), r1 * math.sin(start + (stop - start) * k / 60)) for k in range(61)]
        start, stop = math.atan2(bottom.y - c.y, bottom.x - c.x), math.atan2(top.y - c.y, top.x - c.x)
        stop -= math.tau if stop > start else 0
        points += [(c.x + r2 * math.cos(start + (stop - start) * k / 60), c.y + r2 * math.sin(start + (stop - start) * k / 60)) for k in range(1, 60)]
        prism("moon", points, ivory, z)
    elif sin == "gluttony":  # a fork and a knife
        line([(-0.25, -0.62 + 0.72 * k / 8) for k in range(9)], 0.062)
        line([(-0.43, 0.2), (-0.34, 0.11), (-0.25, 0.09), (-0.16, 0.11), (-0.07, 0.2)], 0.048)
        for x in (-0.43, -0.31, -0.19, -0.07):
            line([(x, 0.18), (x, 0.4), (x, 0.6)], 0.036)
        line([(0.26, -0.62 + 0.55 * k / 8) for k in range(9)], 0.066)
        prism("blade", [(0.19, -0.09), (0.34, -0.09), (0.35, 0.34), (0.33, 0.5), (0.27, 0.62), (0.21, 0.6), (0.19, 0.45)], ivory, z)
    else:  # lust: a heart
        points = []
        for k in range(72):
            t = math.tau * k / 72
            points.append((16 * math.sin(t) ** 3 * 0.035, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * 0.035 + 0.07))
        prism("heart", points, ivory, z, depth=0.12)


def seal(sin):
    gold, bright = lamps()
    z, turn = 1.2, (math.pi / 2, 0, 0)
    enamel = F.material("enamel", ENAMEL[sin], 0.34, coat=0.5, emit=0.16)
    ivory = F.material("ivory", (0.92, 0.8, 0.5), 0.26, coat=1.0, emit=0.22)
    before = set(bpy.data.objects)
    F.cylinder((0, 0.04, z), 1.14, 0.22, gold, rot=turn, bevel=0.05)
    F.ring((0, -0.08, z), 1.04, 0.085, bright, rot=turn)
    F.ring((0, -0.09, z), 0.84, 0.035, bright, rot=turn)
    for i in range(36):
        a = math.tau * i / 36
        F.sphere((0.94 * math.cos(a), -0.09, z + 0.94 * math.sin(a)), 0.038, gold)
    F.cylinder((0, -0.075, z), 0.82, 0.04, enamel, rot=turn, bevel=0.012)
    emblem(sin, z, ivory)
    F.group(before, 1.0, rot=(0, 0, math.radians(-7)))


# ------------------------------------------------------------------ framing and rendering
def fit(share=0.94):
    """Moves the camera (keeping its angle) until the piece fills the square."""
    sc = bpy.context.scene
    cam = sc.camera
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    points = []
    for ob in bpy.data.objects:
        if ob.type != "MESH":
            continue
        ev = ob.evaluated_get(graph)
        data = ev.to_mesh()
        step = max(1, len(data.vertices) // 3000)
        points.extend(ob.matrix_world @ v.co for i, v in enumerate(data.vertices) if i % step == 0)
        ev.to_mesh_clear()
    middle = sum(points, Vector()) / len(points)
    for _ in range(8):
        bpy.context.view_layer.update()
        seen = [world_to_camera_view(sc, cam, p) for p in points]
        us, vs = [v.x for v in seen], [v.y for v in seen]
        basis = cam.matrix_world.to_3x3()
        right, up, ahead = basis @ Vector((1, 0, 0)), basis @ Vector((0, 1, 0)), basis @ Vector((0, 0, -1))
        depth = (middle - cam.location).dot(ahead)
        reach = 18 / cam.data.lens
        cam.location += right * (((min(us) + max(us)) / 2 - 0.5) * 2 * depth * reach) + up * (((min(vs) + max(vs)) / 2 - 0.5) * 2 * depth * reach)
        cam.location += ahead * (depth * (1 - max(max(us) - min(us), max(vs) - min(vs)) / share))


def build(name):
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    F.rnd.seed(7)
    F.GLINTS.clear()
    if name.endswith("-halo"):
        halo(name[:-5])
    elif name.endswith("-seal"):
        seal(name[:-5])
    elif name == "wrath":
        wrath()
    else:
        getattr(F, "scene_" + name)()
    sc = bpy.context.scene
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.resolution_x = sc.render.resolution_y = F.WIDTH
    sc.cycles.filter_width = 1.2
    fit()
    sc.render.filepath = os.path.join(F.OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("wrote", sc.render.filepath)


if __name__ == "__main__":  # else it was loaded for its pieces (tools/assets/sin-backdrop.py)
    for wanted in (opt("--only").split(",") if "--only" in argv else NAMES):
        build(wanted)
