# Lobby cards for the games that showed a flat icon: each card's idea built as real objects (brass, wood, glass, latex, sisal) and photographed
# in one studio (art lane, 2026-12-22, the owner: "use blender to make the assets hyper realistic for the casino").
#
#   blender -b -P tools/assets/game-covers.py -- --out DIR [--only urndraw,dartaim] [--samples 64] [--faces DIR]   (renders DIR/<id>.png, transparent)
#   python3 -I tools/assets/game-covers.py --compose DIR [--only a,b] [--sheet OUT.png]   (sets each on its sunburst: assets/tables/cover-<id>.webp)
#
# --faces is the folder tools/assets/card-faces.cjs writes (the two card games show the game's own faces). Cycles on the CPU, about a minute a card.
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))

# id: (sunburst inner, sunburst outer)
COLORS = {
    "latticewalk": ("#2a9ab8", "#04222e"), "urndraw": ("#8a4ab8", "#1c0a2e"), "ropeslides": ("#2e9a5a", "#06220f"), "threedoors": ("#c98a2a", "#2e1704"),
    "tilematch": ("#2f6fd8", "#06153a"), "fourdoors": ("#a8a030", "#242004"), "treasuredig": ("#d08028", "#321404"), "hotcold": ("#d0503a", "#330a06"),
    "balloonpump": ("#e0457b", "#3a0a1e"), "pairflip": ("#7a55e0", "#140a38"), "dialwindow": ("#4a5ad8", "#0c0a34"), "bucketpick": ("#1f9a8a", "#032a26"),
    "bracketpick": ("#5a4ab8", "#120c34"), "trackpick": ("#3a9a4a", "#08240c"), "hintshop": ("#3a6ac8", "#0a1438"), "nextcard": ("#2a4ab0", "#08102e"),
    "presswin": ("#b9741c", "#2b1604"), "twinwheels": ("#7a3a9a", "#1a0a2a"), "scratchsix": ("#9a5af0", "#1a0a3a"), "combolock": ("#3a7a8a", "#04202a"),
    "dartaim": ("#c0303a", "#30060a"), "frogpond": ("#5bb83a", "#0d2a08"), "sealedbid": ("#8a3a5a", "#2a0a18"), "lottery": ("#3a5ad0", "#0a1240"),
    # the race and the free-play games
    "horses": ("#2e9a4a", "#06240f"), "gemstack": ("#5a4ac8", "#120c38"), "gembreaker": ("#8a3ab8", "#220a34"), "reaction": ("#6a52c8", "#160c3a"),
    "keno": ("#c9822a", "#2e1502"), "mines": ("#1f9e58", "#043018"), "wheel": ("#c4971c", "#2c1d02"),
    "catch": ("#3a5ab8", "#0c1238"), "stack": ("#b0508a", "#2a0c2c"), "whack": ("#7a4ac0", "#1a0c34"), "memory": ("#b0405a", "#2c0a16"),
    "coinflip": ("#d98a1c", "#3a1a02"), "videopoker": ("#2c4cc0", "#070d2e"), "respinwheel": ("#7a3ab0", "#14062a"),
}


def only_list():
    a = sys.argv
    return a[a.index("--only") + 1].split(",") if "--only" in a else list(COLORS)


# ------------------------------------------------------------------ composing (plain Python with Pillow)
def save_cover(im, dst):
    """Writes a cover as WebP: cwebp's sharp-YUV at q92 when cwebp is installed (Mines: 36.7 dB at 2x and 33.9 at 3x in 20.7 KB, against PIL's q86 at 33.1 and 31.5 in 15.2 KB, queue 213 (1)); PIL q86 otherwise."""
    import shutil
    import subprocess
    import tempfile
    cw = shutil.which('cwebp')
    if cw:
        with tempfile.TemporaryDirectory() as d:
            png = os.path.join(d, 'cover.png')
            im.save(png, 'PNG')
            subprocess.run([cw, '-q', '92', '-sharp_yuv', '-m', '6', '-quiet', png, '-o', dst], check=True)
    else:
        im.save(dst, 'WEBP', quality=86, method=6)


def compose(src):
    import importlib.util

    def load(name, file):
        spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        return m

    from PIL import Image
    D = load("dice_covers", "dice-covers.py")
    out = os.path.join(ROOT, "assets", "tables")
    made = []
    for key in only_list():
        path = os.path.join(src, f"{key}.png")
        if not os.path.exists(path):
            continue
        inner, outer = COLORS[key]
        im = D.backdrop(inner, outer, 26)
        shot = Image.open(path).convert("RGBA").convert("RGBa").resize((D.W, D.H), Image.LANCZOS).convert("RGBA")
        im.alpha_composite(shot)
        small = im.convert("RGB").resize((510, 312), Image.LANCZOS)
        dst = os.path.join(out, f"cover-{key}.webp")
        save_cover(small, dst)
        print(f"cover-{key}.webp", os.path.getsize(dst), "bytes")
        made.append(small)
    if "--sheet" in sys.argv and made:
        sh = Image.new("RGB", (4 * 516, ((len(made) + 3) // 4) * 318), (255, 255, 255))
        for i, im in enumerate(made):
            sh.paste(im, ((i % 4) * 516 + 3, (i // 4) * 318 + 3))
        sh.save(sys.argv[sys.argv.index("--sheet") + 1])


if "--compose" in sys.argv:
    compose(sys.argv[sys.argv.index("--compose") + 1])
    sys.exit(0)

# ------------------------------------------------------------------ the studio (Blender)
import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/game-covers")
SAMPLES = int(opt("--samples", "64"))
FACES = opt("--faces", "")
WHEEL_FACE = opt("--wheel-face", os.path.join(ROOT, "assets", "wheel", "face.webp"))  # the Lucky Wheel's lacquer face (tools/assets/wheel-face.py)
FONT_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
RW, RH = 1020, 624


def lin(h):
    """'#rrggbb' as linear RGBA, the space Blender's colors live in."""
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


# ---------------- materials
def mat(color, rough=0.35, metal=0.0, coat=0.0, trans=0.0, ior=1.45, emit=0.0, spec=0.5, name="m"):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.05
    b.inputs["Transmission Weight"].default_value = trans
    b.inputs["IOR"].default_value = ior
    b.inputs["Specular IOR Level"].default_value = spec
    if emit:
        b.inputs["Emission Color"].default_value = lin(color)
        b.inputs["Emission Strength"].default_value = emit
    return m


def textured(m, scale, bump=0.0, colors=None, stretch=(1, 1, 1), detail=4):
    """Adds noise to a material: a bump (grain, weave, pores) and, with `colors`, a two-tone figure (wood, sand, leather)."""
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = detail
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    if colors:
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.36
        ramp.color_ramp.elements[0].color = lin(colors[0])
        ramp.color_ramp.elements[1].position = 0.64
        ramp.color_ramp.elements[1].color = lin(colors[1])
        nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    if bump:
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = 0.05
        nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


def walnut(stretch=(0.25, 2.2, 2.2)):
    return textured(mat("#4a2410", 0.3, coat=0.6), 3.0, 0.05, ("#2a1206", "#6a3616"), stretch)


def maple():
    return textured(mat("#c89050", 0.32, coat=0.5), 3.0, 0.04, ("#b07838", "#dcae70"), (0.3, 2.4, 2.4))


def brass():
    return textured(mat("#d8a648", 0.24, metal=1.0), 40, 0.02)


def gold(rough=0.18):
    return mat("#ffc94a", rough, metal=1.0)


def steel(rough=0.2):
    return mat("#c9ced6", rough, metal=1.0)


def ivory():
    return mat("#f3ead2", 0.18, coat=0.7)


def lacquer(color, rough=0.16):
    return mat(color, rough, coat=0.9)


# ---------------- shapes
def link(o):
    bpy.context.collection.objects.link(o)
    return o


def obj_from_bm(bm, name, m=None, smooth=True, angle=38):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new(name, me))
    if m:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
        me.use_auto_smooth = True
        me.auto_smooth_angle = math.radians(angle)
    return o


def place(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    o.location = loc
    o.rotation_euler = tuple(math.radians(r) for r in rot)
    o.scale = scale
    return o


def bevel(o, width, segments=3):
    mod = o.modifiers.new("bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    return o


def box(size, m, loc=(0, 0, 0), rot=(0, 0, 0), round_=0.06, seg=4):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    o = obj_from_bm(bm, "box", m)
    if round_:
        bevel(o, min(round_, min(size) * 0.48), seg)
    return place(o, loc, rot)


def cyl(r, depth, m, loc=(0, 0, 0), rot=(0, 0, 0), verts=72, round_=0.03, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    o = obj_from_bm(bm, "cyl", m)
    if round_:
        bevel(o, round_)
    return place(o, loc, rot)


def sphere(r, m, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=56, v_segments=32, radius=r)
    return place(obj_from_bm(bm, "sphere", m, angle=80), loc, rot, scale)


def lathe(profile, m, loc=(0, 0, 0), rot=(0, 0, 0), steps=96, angle=38):
    """Turns the (radius, height) profile about the z axis."""
    bm = bmesh.new()
    rings = []
    for i in range(steps):
        a = 2 * math.pi * i / steps
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in profile])
    for i in range(steps):
        p, q = rings[i], rings[(i + 1) % steps]
        for k in range(len(profile) - 1):
            bm.faces.new((p[k], q[k], q[k + 1], p[k + 1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return place(obj_from_bm(bm, "lathe", m, angle=angle), loc, rot)


def tube(points, r, m, cyclic=False, smooth=True):
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 8
    cu.use_fill_caps = True
    sp = cu.splines.new("BEZIER" if smooth else "POLY")
    if smooth:
        sp.bezier_points.add(len(points) - 1)
        for p, co in zip(sp.bezier_points, points):
            p.co = co
            p.handle_left_type = p.handle_right_type = "AUTO"
    else:
        sp.points.add(len(points) - 1)
        for p, co in zip(sp.points, points):
            p.co = (*co, 1)
    sp.use_cyclic_u = cyclic
    o = link(bpy.data.objects.new("tube", cu))
    cu.materials.append(m)
    return o


def ring(R, r, m, loc=(0, 0, 0), rot=(0, 0, 0)):
    pts = [(R * math.cos(2 * math.pi * i / 72), R * math.sin(2 * math.pi * i / 72), 0) for i in range(72)]
    return place(tube(pts, r, m, cyclic=True), loc, rot)


def prism(outline, depth, m, loc=(0, 0, 0), rot=(0, 0, 0), round_=0.03):
    """A flat shape (x, y points) given a thickness along z."""
    bm = bmesh.new()
    low = [bm.verts.new((x, y, 0)) for x, y in outline]
    high = [bm.verts.new((x, y, depth)) for x, y in outline]
    n = len(outline)
    bm.faces.new(high)
    bm.faces.new(list(reversed(low)))
    for i in range(n):
        bm.faces.new((low[i], low[(i + 1) % n], high[(i + 1) % n], high[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj_from_bm(bm, "prism", m)
    if round_:
        bevel(o, round_)
    return place(o, loc, rot)


def star_points(R, r, n=5):
    return [((R if i % 2 == 0 else r) * math.cos(math.pi / 2 + i * math.pi / n), (R if i % 2 == 0 else r) * math.sin(math.pi / 2 + i * math.pi / n)) for i in range(2 * n)]


def arrow_points(length, shaft, head, head_len):
    h = length / 2
    return [(-shaft / 2, -h), (shaft / 2, -h), (shaft / 2, h - head_len), (head / 2, h - head_len), (0, h), (-head / 2, h - head_len), (-shaft / 2, h - head_len)]


def rounded_rect(w, h, r, n=8):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


_font = []


def text(body, size, m, loc=(0, 0, 0), rot=(0, 0, 0), depth=0.025):
    if not _font:
        _font.append(bpy.data.fonts.load(FONT_PATH))
    cu = bpy.data.curves.new("text", "FONT")
    cu.body = body
    cu.font = _font[0]
    cu.size = size
    cu.extrude = depth
    cu.bevel_depth = min(0.012, size * 0.012)
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    o = link(bpy.data.objects.new("text", cu))
    cu.materials.append(m)
    return place(o, loc, rot)


def card(image, w, h, loc, rot=(0, 0, 0), thick=0.05):
    """A playing card wearing `image` on its top face."""
    outline = rounded_rect(w, h, w * 0.07)
    body = prism(outline, thick, mat("#f2eee6", 0.4), loc, rot, round_=0.008)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("uv")
    face = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in outline])
    for loop in face.loops:
        loop[uv].uv = ((loop.vert.co.x + w / 2) / w, (loop.vert.co.y + h / 2) / h)
    m = mat("#ffffff", 0.32, coat=0.25, spec=0.3)
    nt = m.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(image)
    nt.links.new(tex.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    top = obj_from_bm(bm, "face", m, smooth=False)
    top.parent = body
    top.location = (0, 0, thick + 0.002)
    return body


def die(value, size, body_mat, pip_mat, loc, yaw=0.0):
    """A small die resting with `value` up; the two sides on show carry their own pips."""
    s = size / 2
    holder = link(bpy.data.objects.new("die", None))
    box((size, size, size), body_mat, (0, 0, 0), round_=size * 0.11).parent = holder
    spots = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)],
             5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (1, 1)]}
    others = [v for v in (1, 2, 3, 4, 5, 6) if v not in (value, 7 - value)]
    faces = [(value, Vector((0, 0, 1)), Vector((1, 0, 0)), Vector((0, 1, 0))), (others[0], Vector((0, -1, 0)), Vector((1, 0, 0)), Vector((0, 0, 1))),
             (others[1], Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))]
    for v, n, a, b in faces:
        for x, y in spots[v]:
            p = n * (s - size * 0.028) + a * (x * s * 0.5) + b * (y * s * 0.5)
            sc = tuple(1 - 0.62 * abs(n[i]) for i in range(3))
            sphere(size * 0.095, pip_mat, p, sc).parent = holder
    holder.location = loc
    holder.rotation_euler = (0, 0, math.radians(yaw))
    return holder


# ---------------- camera and light
def studio(pitch, width, target):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _font.clear()
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 8
    sc.cycles.transmission_bounces = 8
    sc.cycles.sample_clamp_indirect = 6
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = RW, RH
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Filmic"
    sc.view_settings.look = "Medium High Contrast"
    sc.view_settings.exposure = 0.25
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.30, 0.27, 0.26, 1)
    bg.inputs["Strength"].default_value = 0.7
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, 0))
    bpy.context.object.is_shadow_catcher = True
    k = width / 9.0  # the lights keep their places relative to the set

    def area(loc, size, energy, color, glossy=True):
        L = bpy.data.lights.new("a", "AREA")
        L.size = size * k
        L.energy = energy * k * k
        L.color = color
        o = link(bpy.data.objects.new("a", L))
        o.location = Vector(loc) * k
        o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()
        o.visible_glossy = glossy

    area((-6, -5, 9), 5.0, 850, (1.0, 0.95, 0.88))
    area((8, -4, 4), 5.0, 230, (0.84, 0.91, 1.0))
    area((2, 8, 6), 6.0, 420, (1.0, 0.98, 0.95), glossy=False)

    def softbox(loc, wd, ht, strength, color):
        me = bpy.data.meshes.new("s")
        me.from_pydata([(-wd / 2, -ht / 2, 0), (wd / 2, -ht / 2, 0), (wd / 2, ht / 2, 0), (-wd / 2, ht / 2, 0)], [], [(0, 1, 2, 3)])
        o = link(bpy.data.objects.new("s", me))
        o.location = Vector(loc) * k
        o.scale = (k, k, k)
        o.rotation_euler = (Vector(target) - o.location).to_track_quat("Z", "Y").to_euler()
        m = bpy.data.materials.new("s")
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.remove(nt.nodes["Principled BSDF"])
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = (*color, 1)
        em.inputs["Strength"].default_value = strength
        nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
        me.materials.append(m)
        o.visible_camera = o.visible_shadow = o.visible_diffuse = False

    softbox((-7, -2, 6), 2.0, 7.0, 2.2, (0.9, 0.94, 1.0))
    softbox((7, -1, 5), 1.2, 6.0, 1.8, (1.0, 0.88, 0.74))
    softbox((-1, 5, 9), 9.0, 3.0, 1.0, (1.0, 0.96, 0.9))
    softbox((0, -10, 7), 8.0, 1.2, 0.9, (1.0, 0.98, 0.96))
    cam = bpy.data.cameras.new("cam")
    cam.lens = 80
    cam.sensor_width = 36
    o = link(bpy.data.objects.new("cam", cam))
    dist = (width / 2) / math.tan(math.atan(18 / 80))
    p = math.radians(pitch)
    o.location = Vector(target) + Vector((0, -dist * math.cos(p), dist * math.sin(p)))
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()
    sc.camera = o


# ---------------- the cards
def s_latticewalk():
    studio(52, 9.7, (0, 0.42, 0.1))  # the board low in the frame: the lobby's badge sits over the top left corner
    cell = 0.82
    box((6 * cell + 0.5, 6 * cell + 0.5, 0.3), walnut(), (0, 0, 0.15), round_=0.12)
    a, b = maple(), textured(mat("#8a5a2c", 0.32, coat=0.5), 3.0, 0.04, ("#7a4c22", "#a06c38"), (0.3, 2.4, 2.4))

    def at(r, c, z):
        return ((c - 2.5) * cell, (2.5 - r) * cell, z)

    for r in range(6):
        for c in range(6):
            box((cell - 0.07, cell - 0.07, 0.12), a if (r + c) % 2 == 0 else b, at(r, c, 0.34), round_=0.03)
    box((cell - 0.04, cell - 0.04, 0.24), gold(0.22), at(5, 3, 0.42), round_=0.07)
    path = [(0, 0), (0, 1), (1, 1), (1, 2), (2, 2), (3, 2), (3, 3), (4, 3), (5, 3)]
    tube([at(r, c, 0.47 if r < 5 else 0.6) for r, c in path], 0.075, brass(), smooth=False)
    for r, c in path[1:-1]:
        sphere(0.11, brass(), at(r, c, 0.47))
    sphere(0.3, lacquer("#12a88a", 0.05), at(0, 0, 0.7))


def urn_with_balls(y0=0.6):
    """The glass urn on its brass foot with the game's six balls in it (three red, two blue, one gold); y0 is where it stands."""
    glass = mat("#eef6ff", 0.015, trans=1.0, ior=1.3)
    prof = [(0.0, 0.62), (0.9, 0.66), (1.55, 1.1), (1.8, 1.9), (1.66, 2.65), (1.25, 3.15), (1.15, 3.3), (1.4, 3.55),
            (1.34, 3.56), (1.08, 3.32), (1.18, 3.12), (1.58, 2.62), (1.72, 1.9), (1.48, 1.14), (0.88, 0.72), (0.0, 0.7)]
    lathe(prof, glass, (0, y0, 0))
    lathe([(0.0, 0.0), (1.25, 0.0), (1.3, 0.12), (0.75, 0.3), (0.55, 0.5), (0.95, 0.64), (0.0, 0.66)], brass(), (0, y0, 0))
    ring(1.4, 0.07, brass(), (0, y0, 3.56))
    red, blue, au = lacquer("#d01020", 0.04), lacquer("#1546d8", 0.04), gold(0.14)
    for x, y, z, m in [(-0.72, -0.2, 1.34, red), (0.04, -0.6, 1.2, au), (0.74, -0.1, 1.36, blue), (-0.4, 0.5, 1.52, blue), (0.5, 0.6, 1.55, red), (0.05, -0.05, 2.02, red)]:
        sphere(0.45, m, (x, y0 + y, z))
    return red, blue, au


def s_urndraw():
    studio(17, 8.0, (0, 0, 1.75))
    red, blue, au = urn_with_balls()
    for x, m in [(-2.35, red), (0.0, au), (2.35, blue)]:
        sphere(0.55, m, (x, -1.45 if x == 0 else -0.9, 0.55))


def s_ropeslides():
    studio(50, 10.6, (0, 0.5, 0.1))
    wood, frame_ = maple(), walnut()
    step = 1.22
    pos = []
    for i in range(7):
        pos.append(((i - 3) * step, 1.25))
    for i in range(6):
        pos.append(((i - 2.5) * step, -1.25))
    box((7 * step + 0.35, 1.45, 0.22), frame_, (0, 1.25, 0.11), round_=0.1)
    box((6 * step + 0.35, 1.45, 0.22), frame_, (0, -1.25, 0.11), round_=0.1)
    for i, (x, y) in enumerate(pos):
        box((step - 0.12, 1.2, 0.14), gold(0.24) if i == 12 else wood, (x, y, 0.27), round_=0.05)
    hemp = textured(mat("#c79a55", 0.8, spec=0.2), 30, 0.6, ("#9a7238", "#d8b474"))
    (x1, y1), (x2, y2) = pos[1], pos[9]

    def arch(p, q, t, top):
        return Vector((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0.5 + top * math.sin(math.pi * t)))

    for phase in (0, 2 * math.pi / 3, 4 * math.pi / 3):
        pts = []
        for k in range(121):
            t = k / 120
            c = arch((x1, y1), (x2, y2), t, 1.5)
            side = (arch((x1, y1), (x2, y2), min(1, t + 0.01), 1.5) - arch((x1, y1), (x2, y2), max(0, t - 0.01), 1.5)).normalized()
            a_ = side.orthogonal().normalized()
            b_ = side.cross(a_)
            a = t * 46 + phase
            pts.append(c + a_ * (0.11 * math.cos(a)) + b_ * (0.11 * math.sin(a)))
        tube(pts, 0.105, hemp)
    for x, y in ((x1, y1), (x2, y2)):
        sphere(0.3, hemp, (x, y, 0.5))
    # the chute: a half pipe swept from the high end down to its square
    start_, end_ = Vector((pos[5][0], pos[5][1], 1.75)), Vector((pos[10][0], pos[10][1], 0.42))
    ctrl = Vector(((start_.x + end_.x) / 2 + 0.9, (start_.y + end_.y) / 2, 0.55))

    def at(t):
        return start_ * (1 - t) ** 2 + ctrl * (2 * t * (1 - t)) + end_ * t ** 2

    bm = bmesh.new()
    rows, edges = [], ([], [])
    for k in range(41):
        t = k / 40
        c = at(t)
        d = at(min(1, t + 0.01)) - at(max(0, t - 0.01))
        side = Vector((-d.y, d.x, 0)).normalized()
        row = []
        for j in range(13):
            a = math.radians(180 + 180 * j / 12)
            row.append(bm.verts.new(c + side * (0.46 * math.cos(a)) + Vector((0, 0, 0.34 * math.sin(a) + 0.34))))
        rows.append(row)
        edges[0].append(row[0].co.copy())
        edges[1].append(row[-1].co.copy())
    for p, q in zip(rows, rows[1:]):
        for j in range(12):
            bm.faces.new((p[j], p[j + 1], q[j + 1], q[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    chute = obj_from_bm(bm, "chute", lacquer("#e0245a", 0.1), angle=80)
    mod = chute.modifiers.new("solid", "SOLIDIFY")
    mod.thickness = 0.07
    mod.offset = 0
    chrome = steel(0.12)
    for e in edges:
        tube(e, 0.075, chrome, smooth=False)
    for x_, z_ in ((start_.x - 0.3, start_.z), (start_.x + 0.3, start_.z)):
        cyl(0.07, z_, chrome, (x_, start_.y + 0.12, z_ / 2 + 0.2))
    px, py = pos[12]
    lathe([(0.0, 0), (0.4, 0), (0.42, 0.12), (0.2, 0.28), (0.13, 0.66), (0.22, 0.72), (0.0, 0.74)], lacquer("#f6f1e4"), (px, py, 0.34))
    sphere(0.26, lacquer("#f6f1e4"), (px, py, 1.28))


def doors(n):
    width = 9.0 if n == 3 else 9.6
    studio(10, width, (0, 0, 1.95))
    wood = textured(mat("#8a4a20", 0.3, coat=0.6), 3.0, 0.06, ("#6a3414", "#a85e2c"), (2.4, 2.4, 0.25))
    panel = textured(mat("#98542a", 0.28, coat=0.6), 3.0, 0.05, ("#7a3e1a", "#b86c36"), (2.4, 2.4, 0.25))
    w, h = (2.15, 3.5) if n == 3 else (1.75, 3.3)
    gap = w + (0.6 if n == 3 else 0.45)
    open_ = {3: (1,), 4: (1, 2)}[n]
    picked, prize = 0, n - 1
    for i in range(n):
        x = (i - (n - 1) / 2) * gap
        rim = lacquer("#14b89a", 0.2) if i == picked else gold(0.2) if i == prize else walnut((2.2, 2.2, 0.25))
        for sx in (-1, 1):
            box((0.17, 0.5, h + 0.2), rim, (x + sx * (w / 2 + 0.08), 0, (h + 0.2) / 2), round_=0.05)
        box((w + 0.5, 0.56, 0.22), rim, (x, 0, h + 0.28), round_=0.06)
        if i in open_:
            box((w, 0.1, h), mat("#07050a", 0.95, spec=0.05), (x, 0.3, h / 2), round_=0)
            # the leaf swung open toward the camera, hinged at the left
            a = math.radians(-68)
            cx, cy = x - w / 2 + math.cos(a) * w / 2, -0.25 + math.sin(a) * w / 2
            box((w, 0.14, h - 0.04), wood, (cx, cy, h / 2), (0, 0, -68), round_=0.04)
            continue
        box((w, 0.2, h - 0.02), wood, (x, 0, h / 2), round_=0.03)
        for z, ph in ((h * 0.74, h * 0.34), (h * 0.28, h * 0.38)):
            box((w * 0.7, 0.1, ph), panel, (x, -0.11, z), round_=0.07)
        cyl(0.36 if n == 3 else 0.32, 0.06, brass(), (x, -0.2, h * 0.73), (90, 0, 0), round_=0.02)
        text(str(i + 1), 0.52 if n == 3 else 0.46, lacquer("#241006"), (x, -0.245, h * 0.73), (90, 0, 0))
        sphere(0.14, gold(0.14), (x + w * 0.33, -0.3, h * 0.47))
        cyl(0.05, 0.16, brass(), (x + w * 0.33, -0.18, h * 0.47), (90, 0, 0), round_=0)
        if i == prize:
            glow = mat("#ffd25a", 0.5, emit=9.0)
            box((0.05, 0.05, h - 0.1), glow, (x - w / 2 - 0.005, -0.1, h / 2), round_=0)
            box((w, 0.05, 0.05), glow, (x, -0.12, 0.03), round_=0)


def s_tilematch():
    studio(55, 8.3, (0, 0, 0.2))
    shades = [("#d41420", 0), ("#d41420", 1), ("#1c50d0", 0), ("#10904a", 1)]
    for i, (color, square) in enumerate(shades):
        x = (i - 1.5) * 1.75
        yaw = (7, -5, 4, -8)[i]
        back = lacquer("#0f6a46") if i >= 2 else gold(0.22)
        box((1.45, 2.0, 0.28), back, (x, 0, 0.16), (0, 0, yaw), round_=0.12)
        box((1.34 if i < 2 else 1.45, 1.89 if i < 2 else 2.0, 0.3), ivory(), (x, 0, 0.45), (0, 0, yaw), round_=0.12)
        if square:
            box((0.78, 0.78, 0.12), lacquer(color, 0.06), (x, 0, 0.62), (0, 0, yaw), round_=0.09)
        else:
            sphere(0.46, lacquer(color, 0.06), (x, 0, 0.6), (1, 1, 0.3))
        ring(0.6, 0.02, brass(), (x, 0, 0.605))


def s_fourdoors():
    doors(4)


def s_threedoors():
    doors(3)


def s_treasuredig():
    studio(52, 8.6, (0.35, -0.1, 0.2))
    wood = walnut()
    s = 1.28
    box((3 * s + 0.6, 3 * s + 0.6, 0.2), wood, (0, 0, 0.1))
    for x, y, w, d in ((0, 1.5 * s + 0.2, 3 * s + 0.6, 0.22), (0, -1.5 * s - 0.2, 3 * s + 0.6, 0.22), (1.5 * s + 0.2, 0, 0.22, 3 * s + 0.6), (-1.5 * s - 0.2, 0, 0.22, 3 * s + 0.6)):
        box((w, d, 0.55), wood, (x, y, 0.3), round_=0.07)
    sand = textured(mat("#d8a860", 0.95, spec=0.1), 16, 0.9, ("#b88440", "#e8c480"), detail=8)
    dug = textured(mat("#8a5a2a", 0.95, spec=0.1), 16, 0.9, ("#6a421c", "#9a6a34"), detail=8)
    rnd = random.Random(3)
    for r in range(3):
        for c in range(3):
            x, y = (c - 1) * s, (1 - r) * s
            if r == 1 and c == 1:
                box((s - 0.1, s - 0.1, 0.1), dug, (x, y, 0.24), round_=0.03)
                continue
            box((s - 0.1, s - 0.1, 0.34 + rnd.uniform(-0.03, 0.04)), dug if (r, c) == (0, 0) else sand, (x, y, 0.37), round_=0.12)
    prism(star_points(0.66, 0.3), 0.2, gold(0.14), (0, 0, 0.52), (10, 0, 0), round_=0.05)
    for x, y, z, tilt in ((-0.35, -0.35, 0.34, 6), (0.36, -0.3, 0.33, -9), (0.3, 0.36, 0.34, 12)):
        cyl(0.27, 0.07, gold(0.22), (x, y, z), (tilt, -tilt, 0), round_=0.02)
    ring(0.45, 0.055, lacquer("#14b89a"), (-s, s, 0.6))
    # a spade beside the tray
    blade = [(-0.42, 0.55), (0.42, 0.55), (0.42, -0.15), (0.0, -0.75), (-0.42, -0.15)]
    prism(blade, 0.09, steel(0.3), (2.9, -0.95, 0.06), (0, 0, -14), round_=0.03)
    tube([(3.03, -0.42, 0.18), (3.45, 1.25, 0.2)], 0.11, maple(), smooth=False)
    tube([(3.18, 1.32, 0.2), (3.74, 1.18, 0.2)], 0.12, walnut(), smooth=False)


def s_hotcold():
    studio(52, 7.7, (0, -0.15, 0.2))
    box((4.5, 4.5, 0.4), mat("#15121a", 0.35, metal=0.7), (0, 0, 0.2), round_=0.25)
    ring_ = steel(0.25)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl(0.09, 0.08, ring_, (sx * 2.0, sy * 2.0, 0.42))
    for n in range(1, 10):
        r, c = (n - 1) // 3, (n - 1) % 3
        x, y = (c - 1) * 1.35, (1 - r) * 1.35
        m = lacquer("#f4b81c", 0.14) if n == 5 else lacquer("#d86414") if n in (2, 4, 6, 8) else lacquer("#2a3350")
        up = 0.62 if n == 5 else 0.56
        box((1.14, 1.14, 0.42), m, (x, y, up), round_=0.17)
        text(str(n), 0.62, lacquer("#241006") if n == 5 else lacquer("#fff8ec"), (x, y, up + 0.215))


def s_balloonpump():
    studio(9, 8.8, (0.1, 0, 2.15))
    latex = mat("#e01436", 0.09, coat=1.0, trans=0.12, ior=1.2)
    b = sphere(1.45, latex, (-0.6, 0, 2.95), (1.0, 1.0, 1.16), (0, -7, 0))
    for v in b.data.vertices:  # drawn down toward the neck
        t = max(0.0, -v.co.z / 1.45)
        v.co.x *= 1 - 0.34 * t ** 2
        v.co.y *= 1 - 0.34 * t ** 2
        v.co.z *= 1 + 0.07 * t ** 3
    cyl(0.13, 0.3, latex, (-0.83, 0, 1.08), (0, -7, 0), r2=0.08)
    ring(0.13, 0.055, latex, (-0.86, 0, 0.93))
    hose = mat("#1c1c22", 0.5)
    tube([(-0.86, 0, 0.92), (-0.7, -0.2, 0.3), (0.3, -0.55, 0.14), (1.5, -0.2, 0.3), (2.05, 0, 0.42)], 0.09, hose)
    x = 2.5
    box((1.5, 0.75, 0.18), walnut(), (x, 0, 0.09), round_=0.06)
    lathe([(0.0, 0.18), (0.5, 0.18), (0.52, 0.34), (0.4, 0.4), (0.4, 2.3), (0.46, 2.34), (0.46, 2.5), (0.12, 2.54), (0.0, 2.54)], brass(), (x, 0, 0))
    cyl(0.07, 1.2, steel(0.15), (x, 0, 3.0), round_=0)
    cyl(0.14, 1.5, maple(), (x, 0, 3.66), (0, 90, 0), round_=0.08)


def s_pairflip():
    studio(54, 8.0, (0, -0.1, 0.15))
    s, gap = 1.22, 0.2
    violet = lacquer("#4c28a8")
    for r in range(3):
        for c in range(4):
            x, y = (c - 1.5) * (s + gap), (1 - r) * (s + gap)
            up = (r, c) in ((0, 1), (2, 2))
            if up:
                box((s, s, 0.3), gold(0.22), (x, y, 0.3), round_=0.12)
                box((s - 0.16, s - 0.16, 0.06), ivory(), (x, y, 0.45), round_=0.05)
                prism(star_points(0.43, 0.19), 0.1, gold(0.16), (x, y, 0.47), round_=0.03)
            else:
                box((s, s, 0.3), violet, (x, y, 0.16), round_=0.12)
                pts = [(x + px, y + py, 0.312) for px, py in rounded_rect(s - 0.26, s - 0.26, 0.12, 4)]
                tube(pts, 0.022, gold(0.25), cyclic=True, smooth=False)
                text("?", 0.62, gold(0.25), (x, y, 0.315))


def s_dialwindow():
    studio(46, 7.2, (0, -0.2, 0.3))
    lathe([(0.0, 0.0), (2.62, 0.0), (2.7, 0.14), (2.55, 0.34), (2.4, 0.3), (2.34, 0.38), (0.0, 0.38)], brass(), angle=30)
    cyl(2.3, 0.06, lacquer("#151040", 0.12), (0, 0, 0.4), round_=0.01)
    R = 1.78
    for i in range(12):
        a = math.radians(i * 30)
        x, y = R * math.sin(a), R * math.cos(a)
        sphere(0.31, gold(0.12) if i == 2 else lacquer("#8a62e8", 0.06), (x, y, 0.46), (1, 1, 0.62))
        ring(0.33, 0.035, brass(), (x, y, 0.45))
    teal = mat("#19d8b0", 0.15, coat=1.0, emit=0.7)
    outer = [(math.sin(math.radians(a)) * 2.19, math.cos(math.radians(a)) * 2.19, 0.52) for a in range(15, 106, 6)]
    inner = [(math.sin(math.radians(a)) * 1.37, math.cos(math.radians(a)) * 1.37, 0.52) for a in range(105, 14, -6)]
    tube(outer + inner, 0.065, teal, cyclic=True, smooth=False)
    a = math.radians(60)
    tube([(0, 0, 0.66), (math.sin(a) * 1.2, math.cos(a) * 1.2, 0.62)], 0.07, steel(0.14), smooth=False)
    sphere(0.22, gold(0.14), (0, 0, 0.62), (1, 1, 0.7))
    text("×3", 0.82, gold(0.18), (0, -0.78, 0.46), depth=0.05)


def s_bucketpick():
    studio(12, 8.4, (0, 0, 2.35))
    box((5.6, 0.25, 4.7), walnut((0.25, 2.2, 2.2)), (0, 0.5, 2.55), round_=0.12)
    b = brass()
    for r in range(4):
        for k in range(r + 1):
            x, z = (k - r / 2) * 1.05, 4.4 - r * 0.66
            cyl(0.09, 0.5, b, (x, 0.18, z), (90, 0, 0), round_=0)
            sphere(0.12, b, (x, -0.08, z))
    sphere(0.3, gold(0.1), (0.55, -0.1, 1.95))
    for i in range(5):
        x = (i - 2) * 1.06
        m = gold(0.22) if i == 3 else textured(mat("#8a5a9a", 0.3, coat=0.7), 3.0, 0.03)
        lathe([(0.0, 0.0), (0.36, 0.0), (0.49, 0.98), (0.51, 1.04), (0.46, 1.05), (0.34, 0.1), (0.0, 0.1)], m, (x, -0.12, 0.05))
        ring(0.415, 0.03, b, (x, -0.12, 0.5))


def s_bracketpick():
    studio(52, 10.2, (0.15, -0.1, 0.15))
    b = brass()
    box((8.6, 5.0, 0.22), mat("#1a1438", 0.6), (0, 0, 0.11), round_=0.15)
    ys = (1.8, 0.6, -0.6, -1.8)
    for i, y in enumerate(ys):
        m = gold(0.22) if i == 1 else maple()
        box((1.7, 0.72, 0.3), m, (-3.1, y, 0.37), round_=0.1)
        # the game's four entrants, top to bottom as its bracket lists them: Ruby, Sky, Moss, Sun
        brilliant((RUBY_SHADES, DIAMOND_SHADES, EMERALD_SHADES, GOLD_SHADES)[i], (-3.55, y, 0.93), (-24, 0, 16), 0.34)

    def rail(pts):
        tube([(x, y, 0.3) for x, y in pts], 0.065, b, smooth=False)

    rail([(-2.25, 1.8), (-1.4, 1.8), (-1.4, 0.6), (-2.25, 0.6)])
    rail([(-2.25, -0.6), (-1.4, -0.6), (-1.4, -1.8), (-2.25, -1.8)])
    rail([(-1.4, 1.2), (-0.5, 1.2)])
    rail([(-1.4, -1.2), (-0.5, -1.2)])
    for y in (1.2, -1.2):
        box((1.4, 0.66, 0.3), gold(0.22) if y > 0 else maple(), (0.2, y, 0.37), round_=0.1)
    rail([(0.9, 1.2), (1.5, 1.2), (1.5, -1.2), (0.9, -1.2)])
    rail([(1.5, 0), (2.2, 0)])
    g = gold(0.14)
    lathe([(0.0, 0), (0.72, 0), (0.74, 0.14), (0.5, 0.2), (0.16, 0.36), (0.13, 0.8), (0.26, 0.92), (0.7, 1.22), (0.88, 1.75), (0.92, 2.15),
           (0.82, 2.15), (0.76, 1.75), (0.55, 1.34), (0.0, 1.16)], g, (3.05, 0, 0.2))
    for sx in (-1, 1):
        tube([(3.05 + sx * 0.82, 0, 2.15), (3.05 + sx * 1.35, 0, 2.0), (3.05 + sx * 1.22, 0, 1.45), (3.05 + sx * 0.66, 0, 1.35)], 0.075, g)


def _eye(x, z, y, r=0.09):
    sphere(r, lacquer("#0b0806", 0.03), (x, y, z))
    sphere(r * 0.34, mat("#ffffff", 0.3, emit=2.2), (x + r * 0.3, y - r, z + r * 0.34))


def run_turtle():
    """Track Pick's turtle: a little lacquered figure heading along +x, standing near z = 0."""
    skin = lacquer("#6fbf4a", 0.2)
    shell, scute, rim = lacquer("#2f7a2c", 0.12), lacquer("#8a6a1e", 0.14), lacquer("#d9b84a", 0.18)
    for x, y in ((-0.75, 0.35), (0.55, 0.35), (-0.62, -0.45), (0.68, -0.45)):
        sphere(0.3, skin, (x, y, 0.3), (1.0, 0.9, 1.1))
    sphere(1.0, shell, (-0.1, 0, 0.72), (1.18, 0.85, 0.86))
    sphere(1.0, rim, (-0.1, 0, 0.58), (1.27, 0.92, 0.2))
    for x, z, r in ((-0.12, 1.38, 0.3), (-0.72, 1.1, 0.25), (0.5, 1.1, 0.25), (-0.42, 0.78, 0.21), (0.2, 0.8, 0.22), (0.8, 0.76, 0.16), (-0.98, 0.74, 0.16)):
        depth = 0.85 * math.sqrt(max(0.0, 1 - ((x + 0.1) / 1.18) ** 2 - ((z - 0.72) / 0.86) ** 2))
        sphere(r, scute, (x, -depth + 0.03, z), (1.0, 0.3, 0.8))
    sphere(0.3, skin, (1.18, -0.1, 0.72), (1.3, 0.9, 0.85))
    sphere(0.44, skin, (1.52, -0.1, 0.98), (1.05, 0.9, 0.95))
    _eye(1.68, 1.12, -0.5, 0.11)
    tube([(1.62, -0.5, 0.86), (1.78, -0.45, 0.83), (1.94, -0.36, 0.88)], 0.02, mat("#1d4015", 0.5), smooth=True)
    sphere(0.22, skin, (-1.4, 0, 0.56), (1.3, 0.7, 0.6))


def run_fox():
    """Track Pick's fox: a little lacquered figure heading along +x, standing near z = 0."""
    fur, white, dark = lacquer("#e8701a", 0.24), lacquer("#fff6ea", 0.26), lacquer("#2c1a12", 0.22)
    for x, lean, y in ((-0.7, -34, 0.25), (0.45, 30, 0.25), (-0.55, 22, -0.3), (0.62, -24, -0.3)):
        a = math.radians(lean)
        tube([(x, y, 0.85), (x + math.sin(a) * 0.62, y, 0.85 - math.cos(a) * 0.62)], 0.11, dark, smooth=False)
    sphere(0.56, fur, (-0.05, 0, 0.98), (1.5, 0.8, 0.86))
    sphere(0.36, white, (0.45, -0.22, 0.84), (1.15, 0.8, 0.9))
    sphere(0.34, fur, (-1.18, 0.05, 1.3), (1.5, 0.75, 0.78), (0, 34, 0))
    sphere(0.21, white, (-1.6, 0.0, 1.6), (1.35, 0.75, 0.8), (0, 38, 0))
    sphere(0.44, fur, (0.98, -0.1, 1.42), (1.0, 0.85, 0.95))
    sphere(0.24, white, (1.16, -0.34, 1.24), (1.35, 0.8, 0.75))
    sphere(0.2, fur, (1.36, -0.2, 1.38), (1.7, 0.75, 0.7), (0, 12, 0))
    sphere(0.09, dark, (1.72, -0.28, 1.36))
    for x, y, tip in ((0.7, 0.1, -0.12), (1.08, -0.3, 0.06)):
        prism([(-0.21, 0.0), (0.21, 0.0), (tip, 0.6)], 0.14, fur, (x, y, 1.72), (90, 0, 0), round_=0.04)
        prism([(-0.1, 0.06), (0.1, 0.06), (tip * 0.75, 0.38)], 0.04, dark, (x, y - 0.1, 1.72), (90, 0, 0), round_=0.01)
    _eye(1.14, 1.54, -0.5, 0.085)


def run_falcon():
    """Track Pick's falcon: a little lacquered figure heading along +x, standing near z = 0."""
    back, wing, bar = lacquer("#a47c5c", 0.2), lacquer("#80604a", 0.18), lacquer("#d8b48a", 0.2)
    breast, beak, hook = lacquer("#f2e2c4", 0.26), lacquer("#f2b21e", 0.14), lacquer("#3a3038", 0.16)
    prism([(-1.0, 0.06), (-1.85, 0.3), (-1.92, -0.04), (-1.82, -0.34), (-0.95, -0.22)], 0.22, wing, (0, 0.05, 0.9), (90, 0, 0), round_=0.05)
    far = [(0.35, 0.0), (0.0, 0.75), (-0.72, 1.28), (-0.62, 0.55), (-0.45, 0.0)]
    prism(far, 0.1, back, (0.22, 0.55, 1.1), (90, 0, 0), round_=0.03)
    sphere(0.56, back, (-0.1, 0, 0.92), (1.65, 0.75, 0.82), (0, -10, 0))
    sphere(0.42, breast, (0.28, -0.2, 0.82), (1.45, 0.8, 0.82), (0, -12, 0))
    for x, z in ((0.1, 0.72), (0.34, 0.66), (0.55, 0.8), (0.3, 0.88)):
        sphere(0.035, wing, (x, -0.55, z), (1.6, 0.5, 0.8))
    sphere(0.4, back, (0.9, -0.1, 1.38))
    sphere(0.27, breast, (1.02, -0.3, 1.26), (1.0, 0.8, 0.9))
    sphere(0.12, hook, (0.98, -0.45, 1.22), (0.6, 0.6, 1.7), (0, 20, 0))  # the falcon's dark moustache
    prism([(0.0, 0.17), (0.3, 0.1), (0.46, -0.1), (0.36, -0.12), (0.26, -0.04), (0.0, -0.1)], 0.16, beak, (1.2, -0.12, 1.4), (90, 0, 0), round_=0.04)
    prism([(0.3, 0.09), (0.46, -0.1), (0.36, -0.12)], 0.18, hook, (1.2, -0.13, 1.4), (90, 0, 0), round_=0.01)
    _eye(1.06, 1.48, -0.46, 0.095)
    near = [(0.42, 0.0), (0.28, 0.55), (-0.2, 1.12), (-1.12, 1.55), (-0.98, 1.16), (-1.2, 1.0), (-0.92, 0.78), (-1.06, 0.55), (-0.68, 0.34), (-0.6, -0.06), (0.0, -0.22)]
    prism(near, 0.12, wing, (0.02, -0.5, 1.02), (90, 0, 0), round_=0.04)
    for a, b in (((0.0, 0.3), (-0.88, 1.34)), ((-0.1, 0.12), (-0.94, 0.86)), ((-0.14, -0.04), (-0.82, 0.44))):
        tube([(a[0] + 0.02, -0.59, a[1] + 1.02), (b[0] + 0.02, -0.59, b[1] + 1.02)], 0.032, bar, smooth=False)
    for x in (0.05, 0.4):
        tube([(x, -0.3, 0.5), (x - 0.12, -0.3, 0.3), (x + 0.1, -0.35, 0.22)], 0.05, beak, smooth=False)


def grouped(build, loc, scale=1.0, rot=(0, 0, 0)):
    """Builds a figure at the origin, then stands all of it at loc, scaled and turned as one."""
    before = set(bpy.context.scene.collection.all_objects)
    build()
    hub = bpy.data.objects.new("hub", None)
    bpy.context.scene.collection.objects.link(hub)
    for o in bpy.context.scene.collection.all_objects:
        if o not in before and o is not hub and o.parent is None:
            o.parent = hub
    return place(hub, loc, rot, (scale, scale, scale))


def s_trackpick():
    studio(46, 10.0, (0, -0.1, 0.2))
    bed, rail = maple(), walnut()
    reach = (0.3, 0.55, 0.82)
    for i, f in enumerate(reach):
        y = 1.6 - i * 1.6
        box((8.4, 1.05, 0.2), bed, (0, y, 0.1), round_=0.04)
        for s in (-1, 1):
            box((8.4, 0.2, 0.42), rail, (0, y + s * 0.62, 0.21), round_=0.09)
        x = -3.7 + f * 6.6
        # the turtle on the far lane, the fox in the middle, the falcon nearest; each figure's feet on the bed
        build, size, lift = ((run_turtle, 0.66, 0.2), (run_fox, 0.68, 0.04), (run_falcon, 0.72, 0.62))[i]  # (the falcon is in the air)
        grouped(build, (x, y, lift), size)
        cyl(0.24, 0.04, brass(), (-3.75, y, 0.22))
    black, white = lacquer("#121216", 0.25), lacquer("#f4f2ee", 0.25)
    for k in range(18):
        for j in range(2):
            box((0.22, 0.25, 0.06), black if (j + k) % 2 else white, (2.95 + j * 0.22, -2.15 + k * 0.25, 0.46), round_=0.008)
    post = steel(0.2)
    for y in (2.45, -2.45):
        cyl(0.11, 1.5, post, (3.06, y, 0.75))
        sphere(0.2, gold(0.14), (3.06, y, 1.55))


def s_hintshop():
    studio(30, 9.0, (0, -0.2, 1.1))
    leather = textured(mat("#6a3418", 0.5, coat=0.15), 14, 0.35, ("#532610", "#80421e"))
    lathe([(0.0, 3.0), (0.8, 3.0), (0.92, 2.92), (1.3, 0.14), (1.42, 0.06), (1.32, 0.0), (1.2, 0.1), (0.0, 0.1)], leather, (-0.9, 0.5, 0.0))
    for z, r in ((0.45, 1.285), (2.6, 0.98)):
        ring(r, 0.045, brass(), (-0.9, 0.5, z))
    text("?", 1.15, gold(0.2), (-0.9, -0.66, 1.55), (81, 0, 0), depth=0.06)
    die(5, 1.35, lacquer("#c80c1c", 0.05), lacquer("#f8f4ea", 0.3), (1.5, -0.1, 0.69), 24)
    for i, (x, yaw) in enumerate(((-2.5, 12), (0.1, -4), (2.6, -15))):
        tag = [(-0.62, -0.34), (0.45, -0.34), (0.75, 0.0), (0.45, 0.34), (-0.62, 0.34)]
        prism(tag, 0.09, gold(0.24) if i == 1 else mat("#f2e6c8", 0.6), (x, -1.9, 0.02), (0, 0, yaw), round_=0.02)
        a = math.radians(yaw)
        ring(0.08, 0.025, steel(0.3), (x + 0.42 * math.cos(a), -1.9 + 0.42 * math.sin(a), 0.115))
        text("?", 0.46, lacquer("#3a1c0a"), (x - 0.18 * math.cos(a), -1.9 - 0.18 * math.sin(a), 0.115), (0, 0, yaw), depth=0.012)


def s_nextcard():
    studio(56, 8.6, (0, 0, 0.1))
    card(os.path.join(FACES, "3s.png"), 2.25, 3.15, (-2.3, 0, 0.05), (0, 0, 8))
    card(os.path.join(FACES, "back.png"), 2.25, 3.15, (2.3, 0, 0.05), (0, 0, -8))
    prism(arrow_points(1.45, 0.34, 0.86, 0.6), 0.22, gold(0.18), (-0.0, 0.88, 0.1), round_=0.05)
    prism(arrow_points(1.45, 0.34, 0.86, 0.6), 0.22, steel(0.16), (0.0, -0.88, 0.1), (0, 0, 180), round_=0.05)


def coin(r, loc, rot, letter, metal=None, ink="#8a5608"):
    holder = link(bpy.data.objects.new("coin", None))
    g = metal or gold(0.2)
    cyl(r, r * 0.2, g, verts=96, round_=r * 0.03).parent = holder
    for i in range(84):  # the reeded edge
        a = 2 * math.pi * i / 84
        cyl(r * 0.016, r * 0.19, g, (r * math.cos(a), r * math.sin(a), 0), verts=8, round_=0).parent = holder
    ring(r * 0.84, r * 0.045, g, (0, 0, r * 0.1)).parent = holder
    dark = mat(ink, 0.3, metal=1.0)
    if letter == "*":
        prism(star_points(r * 0.52, r * 0.23), r * 0.09, dark, (0, 0, r * 0.08), round_=r * 0.02).parent = holder
    else:
        text(letter, r * 1.0, dark, (0, 0, r * 0.11), depth=r * 0.06).parent = holder
    for i in range(26):
        a = 2 * math.pi * i / 26
        sphere(r * 0.035, g, (r * 0.7 * math.cos(a), r * 0.7 * math.sin(a), r * 0.1)).parent = holder
    holder.location = loc
    holder.rotation_euler = tuple(math.radians(v) for v in rot)
    return holder


def s_presswin():
    studio(17, 8.6, (0, 0, 1.4))
    coin(1.45, (-2.0, 0, 1.45), (90, 0, 16), "H")
    prism(arrow_points(2.7, 0.55, 1.35, 1.0), 0.45, mat("#18c060", 0.14, coat=1.0, emit=0.25), (0.35, 0.2, 1.75), (90, 0, 0), round_=0.08)
    die(5, 1.55, ivory(), lacquer("#181418", 0.2), (2.6, -0.1, 0.79), 28)


def wheel_prop(x, n, shades):
    R = 1.85
    zc = 2.55
    holder = link(bpy.data.objects.new("wheel", None))
    for k in range(n):
        a0, a1 = 90 + 180 / n - 360 / n * k, 90 - 180 / n - 360 / n * k  # sector k centered k steps clockwise from the pointer
        pts = [(0, 0)] + [(R * math.cos(math.radians(a0 + (a1 - a0) * j / 24)), R * math.sin(math.radians(a0 + (a1 - a0) * j / 24))) for j in range(25)]
        prism(pts, 0.24, lacquer(shades[k % len(shades)], 0.14), round_=0.01).parent = holder
        a = math.radians(90 - 360 / n * k)  # the game's numbers, upright along each sector (tools/assets/game-pieces.py wheel)
        text(str(k + 1), 0.62, mat("#fffaf0", 0.3, emit=0.35), (R * 0.62 * math.cos(a), R * 0.62 * math.sin(a), 0.265), (0, 0, -360 / n * k), depth=0.012).parent = holder
    b = brass()
    ring(R + 0.06, 0.14, b, (0, 0, 0.14)).parent = holder
    for k in range(n * 4):
        a = 2 * math.pi * k / (n * 4)
        sphere(0.07, steel(0.15), (R * 0.93 * math.cos(a), R * 0.93 * math.sin(a), 0.27)).parent = holder
    on, dim = mat("#fff2c0", 0.3, emit=3.0), mat("#ffc454", 0.3, emit=0.9)  # the rim lamps the game's own wheels carry
    for k in range(20):
        a = 2 * math.pi * (k + 0.5) / 20
        sphere(0.085, on if k % 2 == 0 else dim, ((R + 0.06) * math.cos(a), (R + 0.06) * math.sin(a), 0.3)).parent = holder
    sphere(0.34, b, (0, 0, 0.24), (1, 1, 0.8)).parent = holder
    for k in range(n):
        a = math.radians(90 + 180 / n - 360 / n * k)
        tube([(0, 0, 0.25), (R * math.cos(a), R * math.sin(a), 0.25)], 0.035, b, smooth=False).parent = holder
    holder.location = (x, 0, zc)
    holder.rotation_euler = (math.radians(90), 0, 0)
    cyl(0.16, zc, b, (x, 0.25, zc / 2))
    lathe([(0.0, 0), (1.0, 0), (1.05, 0.14), (0.6, 0.26), (0.0, 0.3)], walnut(), (x, 0.25, 0))
    prism([(-0.24, 0.34), (0.24, 0.34), (0.0, -0.22)], 0.16, gold(0.16), (x, -0.3, zc + R + 0.03), (90, 0, 0), round_=0.04)
    sphere(0.12, lacquer("#d8102c", 0.05), (x, -0.48, zc + R + 0.22))


def s_twinwheels():
    studio(8, 9.7, (0, 0, 2.4))
    wheel_prop(-2.25, 3, ["#d2222c", "#9c1220", "#ee4a3c"])
    wheel_prop(2.25, 4, ["#2460d8", "#12389a", "#3c86f0", "#1a4cb8"])


def s_scratchsix():
    studio(62, 7.4, (0.1, -0.1, 0.1))
    paper = textured(mat("#cfc4f0", 0.55, coat=0.15), 60, 0.08)
    box((5.3, 3.8, 0.08), paper, (0, 0, 0.05), (0, 0, -3), round_=0.03)
    foil = textured(mat("#b8bcc8", 0.34, metal=1.0), 9, 0.35, detail=8)
    for r in range(2):
        for c in range(3):
            x, y = (c - 1) * 1.6, (0.5 - r) * 1.62
            x, y = x * math.cos(math.radians(-3)) - y * math.sin(math.radians(-3)), x * math.sin(math.radians(-3)) + y * math.cos(math.radians(-3))
            on = (r * 3 + c) != 4
            box((1.34, 1.34, 0.03), mat("#fbf8ee", 0.4) if on else foil, (x, y, 0.1), (0, 0, -3), round_=0.01)
            if on:
                prism(star_points(0.5, 0.22), 0.05, gold(0.22), (x, y, 0.11), (0, 0, -3), round_=0.015)
    coin(0.62, (2.35, -1.45, 0.26), (8, -6, 20), "*")
    rnd = random.Random(5)
    for _ in range(70):
        x, y = rnd.gauss(1.5, 0.4), rnd.gauss(-1.5, 0.28)
        pts = [(rnd.uniform(0.02, 0.07) * math.cos(a), rnd.uniform(0.015, 0.05) * math.sin(a)) for a in (0, 2.1, 4.2)]
        prism(pts, 0.012, foil, (x, y, 0.1), (rnd.uniform(-20, 20), rnd.uniform(-20, 20), rnd.uniform(0, 360)), round_=0)


def s_combolock():
    studio(12, 7.0, (0, 0, 1.95))
    body = textured(mat("#d8a43c", 0.28, metal=1.0), 2.0, 0.03, ("#c8942e", "#e8b852"), (0.2, 1, 14))
    box((3.9, 1.3, 2.5), body, (0, 0, 1.3), round_=0.34, seg=5)
    chrome = steel(0.1)
    arc = [(-1.15, 0, 2.4), (-1.15, 0, 3.0)] + [(-1.15 * math.cos(math.radians(a)), 0, 3.0 + 1.0 * math.sin(math.radians(a))) for a in range(15, 180, 15)] + [(1.15, 0, 3.0), (1.15, 0, 2.4)]
    tube(arc, 0.23, chrome, smooth=False)
    for x in (-1.15, 1.15):
        cyl(0.34, 0.16, brass(), (x, 0, 2.58))
    for i, d in enumerate("224"):
        x = (i - 1) * 1.08
        box((0.94, 0.12, 1.45), mat("#1a1208", 0.6), (x, -0.63, 1.28), round_=0.04)
        cyl(0.66, 0.78, ivory(), (x, -0.22, 1.28), (0, 90, 0), round_=0.05)
        for k, a in ((-1, -40), (0, 0), (1, 40)):
            rad = 0.668
            text(str((int(d) + k) % 10), 0.62, lacquer("#181008"), (x, -0.22 - rad * math.cos(math.radians(a)), 1.28 - rad * math.sin(math.radians(a))), (90 + a, 0, 0), depth=0.008)
        for s in (-1, 1):
            cyl(0.7, 0.07, chrome, (x + s * 0.44, -0.22, 1.28), (0, 90, 0), round_=0.02)


def s_dartaim():
    studio(10, 9.2, (0.25, 0, 2.55))
    sisal = lambda c: textured(mat(c, 0.92, spec=0.15), 55, 0.7, detail=8)  # noqa: E731
    zc = 2.55
    cyl(2.5, 0.4, sisal("#141018"), (0, 0.25, zc), (90, 0, 0), round_=0.08)
    ring(2.5, 0.09, steel(0.3), (0, 0.05, zc), (90, 0, 0))

    def sector(r0, r1, a0, a1, color, y):
        arc = lambda r, s: [(r * math.cos(math.radians(a0 + (a1 - a0) * s(j) / 8)), r * math.sin(math.radians(a0 + (a1 - a0) * s(j) / 8))) for j in range(9)]  # noqa: E731
        prism(arc(r1, lambda j: j) + arc(r0, lambda j: 8 - j), 0.05, sisal(color), (0, y, zc), (90, 0, 0), round_=0)

    for k in range(12):
        a0, a1 = k * 30, (k + 1) * 30
        sector(1.45, 2.15, a0, a1, "#6a48b0" if k % 2 else "#e8dcc0", 0.05)
        sector(0.68, 1.45, a0, a1, "#1c58d0" if k % 2 else "#d82028", 0.05)
    cyl(0.68, 0.05, sisal("#10843c"), (0, 0.02, zc), (90, 0, 0), round_=0)
    cyl(0.28, 0.05, gold(0.3), (0, -0.01, zc), (90, 0, 0), round_=0.01)
    wire = steel(0.16)
    for r in (0.28, 0.68, 1.45, 2.15):
        ring(r, 0.018, wire, (0, -0.035, zc), (90, 0, 0))
    for k in range(12):
        a = math.radians(k * 30)
        tube([(0.68 * math.cos(a), -0.035, zc + 0.68 * math.sin(a)), (2.15 * math.cos(a), -0.035, zc + 2.15 * math.sin(a))], 0.015, wire, smooth=False)
    for k in range(12):
        a = math.radians(k * 30 + 15)
        text(str((20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19)[(2 - k) % 12]), 0.24, steel(0.25), (2.33 * math.cos(a), -0.06, zc + 2.33 * math.sin(a)), (90, 0, 0), depth=0.012)
    # the dart, stuck in the bull and leaning out toward the camera, up and to the right
    d = Vector((0.66, -0.62, 0.42)).normalized()
    tip = Vector((0.04, -0.02, zc + 0.03))
    q = d.to_track_quat("Z", "Y")

    def along(o, t):
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = q
        o.location = tip + d * t
        return o

    along(lathe([(0.0, -0.1), (0.035, 0.1), (0.04, 0.55), (0.0, 0.56)], steel(0.1)), 0)
    along(lathe([(0.04, 0.5), (0.13, 0.62), (0.15, 0.7)] + [(0.15 if i % 2 else 0.125, 0.7 + i * 0.07) for i in range(1, 13)] + [(0.15, 1.6), (0.07, 1.75), (0.0, 1.76)], brass()), 0)
    along(lathe([(0.0, 1.7), (0.055, 1.72), (0.05, 2.35), (0.0, 2.36)], lacquer("#141018")), 0)
    flight = lacquer("#19d8b0", 0.2)
    for a in (20, 110, 200, 290):
        fl = prism([(0.03, 1.95), (0.55, 2.4), (0.55, 2.98), (0.03, 2.62)], 0.02, flight, round_=0.005)
        rot = q.to_matrix().to_4x4() @ Matrix.Rotation(math.radians(a), 4, "Z") @ Matrix.Rotation(math.radians(90), 4, "X")
        # the flight was drawn in the x-y plane with its length along y: stand it up so y runs along the dart
        fl.matrix_world = Matrix.Translation(tip) @ rot


def frog(fx, fy):
    """A toy frog sitting on z = 0.2, facing -y."""
    skin = textured(mat("#4cc43a", 0.22, coat=0.9), 7, 0.12, ("#38a828", "#66d44a"))
    belly = mat("#e8f0a0", 0.3, coat=0.7)
    sphere(0.62, skin, (fx, fy + 0.08, 0.72), (1.0, 1.12, 0.78), (16, 0, 0))
    sphere(0.45, belly, (fx, fy - 0.3, 0.62), (0.95, 0.72, 0.74))
    sphere(0.48, skin, (fx, fy - 0.24, 1.14), (1.15, 0.92, 0.68))
    for sx in (-1, 1):
        sphere(0.23, skin, (fx + sx * 0.3, fy - 0.24, 1.42))
        sphere(0.18, lacquer("#f8f6ea", 0.05), (fx + sx * 0.31, fy - 0.38, 1.47))
        sphere(0.095, lacquer("#0a0a0a", 0.02), (fx + sx * 0.31, fy - 0.535, 1.485))
        sphere(0.4, skin, (fx + sx * 0.6, fy + 0.1, 0.42), (0.72, 1.15, 0.6), (0, 0, sx * 22))
        tube([(fx + sx * 0.36, fy - 0.3, 0.75), (fx + sx * 0.5, fy - 0.55, 0.45), (fx + sx * 0.44, fy - 0.72, 0.26)], 0.1, skin)
        for t in (-1, 0, 1):
            tube([(fx + sx * 0.44, fy - 0.72, 0.24), (fx + sx * 0.44 + t * 0.15, fy - 0.92, 0.22)], 0.045, skin, smooth=False)
            tube([(fx + sx * 0.72, fy - 0.2, 0.24), (fx + sx * 0.88 + t * 0.13, fy - 0.52, 0.22)], 0.045, skin, smooth=False)
    tube([(fx - 0.3, fy - 0.66, 1.08), (fx, fy - 0.69, 1.02), (fx + 0.3, fy - 0.66, 1.08)], 0.018, mat("#14401a", 0.6))


def s_frogpond():
    studio(34, 9.4, (0, -0.15, 0.55))
    water = textured(mat("#063a48", 0.03, coat=1.0), 1.6, 0.22)
    cyl(1.0, 0.1, water, (0, 0, 0.05), round_=0.02).scale = (4.5, 2.5, 1)
    stone = textured(mat("#8a8478", 0.8), 9, 0.8, ("#6a645a", "#a8a294"))
    rnd = random.Random(11)
    for i in range(46):
        a = 2 * math.pi * i / 46
        sphere(0.3, stone, (4.55 * math.cos(a), 2.55 * math.sin(a), 0.08), (rnd.uniform(0.9, 1.3), rnd.uniform(0.75, 1.0), rnd.uniform(0.5, 0.85)), (0, 0, math.degrees(a) + 90 + rnd.uniform(-20, 20)))

    def pad(x, y, r, m, notch):
        pts = [(0, 0)] + [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in range(notch + 14, notch + 347, 8)]
        prism(pts, 0.09, m, (x, y, 0.1), round_=0.035)

    leaf = textured(mat("#2a8a34", 0.35, coat=0.5), 5, 0.25, ("#1c6a28", "#3aa040"))
    for i, (x, y) in enumerate(((-3.0, -0.3), (-1.55, 0.55), (0.0, -0.25), (1.6, 0.6), (3.0, -0.35))):
        pad(x, y, 0.78 if i != 2 else 1.05, gold(0.3) if i == 2 else leaf, (200, 320, 230, 20, 150)[i])
    frog(0.0, -0.25)


def s_sealedbid():
    studio(56, 8.6, (0, 0, 0.1))
    card(os.path.join(FACES, "back.png"), 2.3, 3.22, (-2.25, 0, 0.05), (0, 0, 9))
    card(os.path.join(FACES, "5d.png"), 2.3, 3.22, (2.25, 0, 0.05), (0, 0, -9))
    wax = textured(mat("#a80c14", 0.22, coat=0.8), 5, 0.3)
    rnd = random.Random(2)
    blob = [((0.72 + rnd.uniform(-0.07, 0.1)) * math.cos(a), (0.72 + rnd.uniform(-0.07, 0.1)) * math.sin(a)) for a in (2 * math.pi * i / 28 for i in range(28))]
    prism(blob, 0.14, wax, (-2.25, 0, 0.1), round_=0.06)
    ring(0.46, 0.055, wax, (-2.25, 0, 0.25))
    text("?", 0.62, wax, (-2.25, 0, 0.25), (0, 0, 9), depth=0.05)
    prism(arrow_points(1.3, 0.3, 0.76, 0.52), 0.2, gold(0.18), (0, 0, 0.1), (0, 0, -90), round_=0.05)


def s_lottery():
    studio(14, 8.8, (0.2, 0, 2.05))
    b = brass()
    cx, cz, R = -0.75, 2.35, 1.75
    for a in range(0, 180, 30):
        ring(R, 0.035, b, (cx, 0.5, cz), (90, 0, a))
    for z in (-1.0, 0.0, 1.0):
        ring(math.sqrt(R * R - z * z), 0.035, b, (cx, 0.5, cz + z))
    for sx in (-1, 1):
        cyl(0.1, cz, b, (cx + sx * (R + 0.18), 0.5, cz / 2))
        cyl(0.19, 0.3, b, (cx + sx * (R + 0.1), 0.5, cz), (0, 90, 0))
    box((2 * R + 1.1, 1.5, 0.28), walnut(), (cx, 0.5, 0.14), round_=0.09)
    tube([(cx + R + 0.25, 0.5, cz), (cx + R + 0.6, 0.5, cz), (cx + R + 0.6, 0.5, cz - 0.7)], 0.06, b, smooth=False)
    sphere(0.17, walnut(), (cx + R + 0.6, 0.5, cz - 0.8))
    colors = ["#d81e28", "#1c60e0", "#10a04a", "#f0b020", "#8a3ae0", "#f4f2ee"]
    rnd = random.Random(9)
    spots = []
    while len(spots) < 17:
        p = Vector((rnd.uniform(-1.3, 1.3), rnd.uniform(-0.9, 0.9), rnd.uniform(-1.45, -0.25)))
        if p.length < R - 0.36 and all((p - q).length > 0.6 for q in spots):
            spots.append(p)
    for i, p in enumerate(spots):
        sphere(0.32, lacquer(colors[i % 6], 0.05), (cx + p.x, 0.5 + p.y, cz + p.z))

    def numbered(n, color, loc, r):
        sphere(r, lacquer(color, 0.04), loc)
        cyl(r * 0.55, 0.02, lacquer("#fbf8f0", 0.2), (loc[0], loc[1] - r * 0.99, loc[2]), (90, 0, 0), round_=0)
        text(str(n), r * 0.62, lacquer("#141018"), (loc[0], loc[1] - r * 1.02, loc[2]), (90, 0, 0), depth=0.006)

    numbered(7, "#d81e28", (2.35, -0.9, 0.62), 0.62)
    numbered(21, "#1c60e0", (3.45, -0.2, 0.5), 0.5)


def horse(x, y, coat_color, silks, k=1.0):
    """A galloping toy racehorse with its rider, facing +x."""
    holder = link(bpy.data.objects.new("horse", None))
    coat = lacquer(coat_color, 0.22)
    dark = mat("#1c100a", 0.45)
    cloth = lacquer(silks, 0.2)

    def put(o):
        o.parent = holder
        return o

    put(sphere(0.3, coat, (0, 0, 0.66), (1.45, 0.72, 0.8)))
    put(sphere(0.23, coat, (0.3, 0, 0.67), (1.0, 0.82, 1.02)))
    put(sphere(0.24, coat, (-0.3, 0, 0.69), (1.05, 0.86, 1.0)))

    def limb(points, radii, m):
        o = tube(points, 1.0, m)
        for bp, r in zip(o.data.splines[0].bezier_points, radii):
            bp.radius = r
        return put(o)

    limb([(0.3, 0, 0.7), (0.5, 0, 0.93), (0.62, 0, 1.08)], (0.17, 0.11, 0.085), coat)
    put(sphere(0.11, coat, (0.7, 0, 1.08), (1.5, 0.82, 0.92), (0, 34, 0)))
    put(sphere(0.066, coat, (0.84, 0, 0.99), (1.15, 0.9, 0.95)))
    for s in (-1, 1):
        put(cyl(0.035, 0.12, coat, (0.62, s * 0.052, 1.21), (s * -10, 8, 0), verts=16, round_=0, r2=0.004))
        put(sphere(0.022, dark, (0.73, s * 0.085, 1.11)))
    limb([(0.66, 0, 1.18), (0.5, 0, 1.08), (0.3, 0, 0.92), (0.15, 0, 0.88)], (0.02, 0.05, 0.05, 0.015), dark)
    limb([(-0.48, 0, 0.76), (-0.7, 0, 0.82), (-0.9, 0, 0.66), (-1.0, 0, 0.5)], (0.05, 0.095, 0.075, 0.01), dark)
    for sy, reach in ((-0.13, 0.0), (0.13, 0.1)):
        for pts in ([(0.32, sy, 0.58), (0.6 - reach, sy, 0.42), (0.84 - reach, sy, 0.24 + reach)], [(-0.32, sy, 0.62), (-0.46 + reach, sy, 0.36), (-0.8 + reach, sy, 0.16)]):
            limb(pts, (0.085, 0.045, 0.034), coat)
            put(cyl(0.05, 0.07, dark, pts[-1], (0, 40 if pts[0][0] < 0 else -50, 0), verts=20, round_=0.01))
    put(box((0.34, 0.45, 0.06), ivory(), (-0.02, 0, 0.9), round_=0.02))
    put(sphere(0.15, cloth, (0.04, 0, 1.13), (1.25, 0.85, 0.82), (0, 40, 0)))
    for s in (-1, 1):
        limb([(-0.04, s * 0.14, 1.04), (0.12, s * 0.23, 0.96), (0.03, s * 0.24, 0.74)], (0.06, 0.05, 0.035), ivory())
        limb([(0.1, s * 0.13, 1.18), (0.3, s * 0.13, 1.06), (0.45, s * 0.08, 1.07)], (0.048, 0.038, 0.03), cloth)
    put(sphere(0.095, mat("#e8b088", 0.45), (0.25, 0, 1.33)))
    put(sphere(0.103, cloth, (0.235, 0, 1.365), (1.05, 1.02, 0.72)))
    holder.location = (x, y, 0.2)
    holder.scale = (k, k, k)


def s_horses():
    studio(40, 10.0, (0.05, -0.1, 0.55))
    lanes = [textured(mat(c, 0.85, spec=0.2), 45, 0.8, detail=8) for c in ("#2f8a34", "#3da442")]
    for i in range(6):
        box((8.6, 0.84, 0.2), lanes[i % 2], (0, (2.5 - i) * 0.86, 0.1), round_=0.02)
    for y in (2.68, -2.68):
        box((8.8, 0.16, 0.42), walnut(), (0, y, 0.21), round_=0.06)
    black, white = lacquer("#121216", 0.25), lacquer("#f4f2ee", 0.25)
    for k in range(20):
        for j in range(2):
            box((0.2, 0.258, 0.04), black if (j + k) % 2 else white, (3.35 + j * 0.2, -2.45 + k * 0.258, 0.205), round_=0.004)
    runners = [("#7a3c14", "#d81e28", 0.3), ("#a85a20", "#f2b418", 1.35), ("#d8d4cc", "#10a04a", -0.55), ("#201614", "#18b8e0", -1.9), ("#c89048", "#8a3ae0", 2.1), ("#5a2c12", "#f0508a", -1.1)]
    for i, (coat, silks, x) in enumerate(runners):
        horse(x, (2.5 - i) * 0.86, coat, silks, 1.05)


def gem(outline, depth, color, loc, rot=(0, 0, 0), facet=0.14):
    """A cut stone: the outline thickened, its edges cut in one flat facet."""
    m = mat(color, 0.03, coat=1.0, trans=0.45, ior=1.6, emit=0.12, spec=0.8)
    o = prism(outline, depth, m, loc, rot, round_=0)
    for p in o.data.polygons:
        p.use_smooth = False
    bevel(o, facet, 1)
    return o


def octagon(w, h, c):
    return [(-w / 2 + c, -h / 2), (w / 2 - c, -h / 2), (w / 2, -h / 2 + c), (w / 2, h / 2 - c), (w / 2 - c, h / 2), (-w / 2 + c, h / 2), (-w / 2, h / 2 - c), (-w / 2, -h / 2 + c)]


def glass(color):
    """A gem's body: refracting colored glass, plus a studio of small bright panels that only the stone sees (looked up along the reflected ray),
    so each facet flashes its own tone: nearly black, the body color or a white glint, whatever the scene's own light is."""
    m = bpy.data.materials.new("stone")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    body = lin(color)
    b.inputs["Base Color"].default_value = body
    b.inputs["Roughness"].default_value = 0.0
    b.inputs["Transmission Weight"].default_value = 1.0
    b.inputs["IOR"].default_value = 1.9
    tc = nt.nodes.new("ShaderNodeTexCoord")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 2.6
    nt.links.new(tc.outputs["Reflection"], vor.inputs["Vector"])
    bw = nt.nodes.new("ShaderNodeRGBToBW")
    nt.links.new(vor.outputs["Color"], bw.inputs["Color"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.32, tuple(c * 0.1 for c in body[:3]) + (1,)
    el[1].position, el[1].color = 0.82, (1.25, 1.22, 1.18, 1)
    ramp.color_ramp.elements.new(0.56).color = body
    nt.links.new(bw.outputs["Val"], ramp.inputs["Fac"])
    glow = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(ramp.outputs["Color"], glow.inputs["Color"])
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs["Fac"].default_value = 0.62
    nt.links.new(b.outputs["BSDF"], mix.inputs[1])
    nt.links.new(glow.outputs["Emission"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], nt.nodes["Material Output"].inputs["Surface"])
    return m


def brilliant(shades, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    """A brilliant cut: table on top, point below, every facet flat and tinted from shades ((color, glow), the table's first) so each flashes alone.
    At scale 1 it is 2.04 wide, its table 0.48 above the girdle and its point 1.12 below."""
    # one refracting stone (2026-12-24, as tools/assets/gems-refract.py cuts the sprites): the table's color lightens the rim glints only
    # the same deep body colors as the in-game sprites, told apart by each list's mid shade
    body = {"#bfe6ff": "#3f9cff", "#ff6a7a": "#d80a22", "#6fe890": "#06994a", "#ffd04a": "#ffa200"}.get(shades[1][0], shades[1][0])
    mats = [glass(body)] * len(shades)
    n = 8

    def circle(r, z, shift):
        return [(r * math.cos(2 * math.pi * (i + shift) / n), r * math.sin(2 * math.pi * (i + shift) / n), z) for i in range(n)]

    levels = [circle(0.56, 0.48, 0.5), circle(0.83, 0.27, 0.0), circle(1.02, 0.0, 0.5), circle(1.02, -0.08, 0.5), circle(0.56, -0.62, 0.0)]
    verts = [v for level in levels for v in level] + [(0, 0, -1.12)]
    faces = [tuple(range(n))]
    for lv in range(len(levels) - 1):
        a, b = lv * n, (lv + 1) * n
        for i in range(n):
            j = (i + 1) % n
            if lv == 2:  # the girdle's thin band
                faces.append((a + i, a + j, b + j, b + i))
                continue
            k = i if lv == 1 else j  # the vertex below that sits between a + i and a + j
            faces.append((a + i, a + j, b + k))
            faces.append((a + i, b + k, b + (k - 1) % n))
    apex = len(verts) - 1
    last = (len(levels) - 1) * n
    faces.extend((last + i, last + (i + 1) % n, apex) for i in range(n))
    me = bpy.data.meshes.new("brilliant")
    me.from_pydata(verts, [], faces)
    for m in mats:
        me.materials.append(m)
    for i, poly in enumerate(me.polygons):
        poly.material_index = 0 if i == 0 else 1 + (i * 7 + i // 3) % (len(mats) - 1)
        poly.use_smooth = False
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("brilliant", me)
    bpy.context.collection.objects.link(o)
    return place(o, loc, rot, (scale, scale, scale))


DIAMOND_SHADES = (("#eaf8ff", 0.45), ("#bfe6ff", 0.3), ("#5fb8ff", 0.35), ("#ffffff", 0.9), ("#8fd0ff", 0.12), ("#3c8fe0", 0.25))
RUBY_SHADES = (("#ffd0d8", 0.35), ("#ff6a7a", 0.25), ("#e0102a", 0.35), ("#ffeef0", 0.7), ("#ff3450", 0.12), ("#a40020", 0.2))
EMERALD_SHADES = (("#d8ffe2", 0.35), ("#6fe890", 0.25), ("#0ea848", 0.35), ("#f0fff4", 0.7), ("#2ec862", 0.12), ("#067030", 0.2))
GOLD_SHADES = (("#fff4c4", 0.45), ("#ffd04a", 0.3), ("#f09a10", 0.3), ("#fffbe8", 0.9), ("#ffc02a", 0.12), ("#c8760a", 0.2))


def stone(r, color, loc, rot=(0, 0, 0), squash=(1, 1, 1)):
    m = mat(color, 0.02, coat=1.0, trans=0.35, ior=1.7, emit=0.1, spec=0.9)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
    return place(obj_from_bm(bm, "stone", m, smooth=False), loc, rot, squash)


def s_gemstack():
    studio(22, 8.2, (0, 0, 1.55))
    plate = lathe([(0.0, 0), (2.9, 0), (3.0, 0.12), (2.8, 0.22), (0.0, 0.22)], gold(0.22))
    plate.scale = (1, 0.55, 1)
    for i, (color, w, dx, yaw) in enumerate((("#e01030", 3.7, 0.0, 6), ("#f0a810", 3.0, 0.22, -7), ("#10a850", 2.4, -0.1, 4))):
        gem(octagon(w, 1.5, 0.4), 0.62, color, (dx, 0, 0.3 + i * 0.66), (0, 0, yaw))
    gem(octagon(1.9, 1.35, 0.38), 0.62, "#2470e8", (0.55, 0, 2.75), (0, -9, -10))
    for x, z, r in ((-2.3, 2.6, 0.22), (2.5, 1.9, 0.16), (-1.7, 3.3, 0.12)):
        prism(star_points(r, r * 0.22, 4), 0.04, mat("#fff6d0", 0.3, emit=3.0), (x, -0.4, z), (90, 0, 0), round_=0)


def step_cut(loc, w, h, color):
    """The game's own brick (tools/assets/gem-bars.py): a long emerald cut facing the camera in a gold bezel, `w` by `h`, every facet its own tone."""
    base = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
    pale = lambda t: "#" + "".join("%02x" % int(c + (255 - c) * t) for c in base)
    deep = lambda t: "#" + "".join("%02x" % int(c * t) for c in base)
    mats = [mat(c, 0.04, metal=0.6, coat=1.0, emit=e) for c, e in
            ((pale(0.6), 0.5), (color, 0.22), (deep(0.7), 0.1), (pale(0.25), 0.34), (deep(0.5), 0.05), (deep(0.85), 0.16), (pale(0.85), 0.8))]
    hw, hh = w / 2, h / 2

    def clipped(wx, hz, c, y):
        return [(-wx + c, y, -hz), (wx - c, y, -hz), (wx, y, -hz + c), (wx, y, hz - c), (wx - c, y, hz), (-wx + c, y, hz), (-wx, y, hz - c), (-wx, y, -hz + c)]

    steps = ((0.0, 0.0), (0.2, -0.17), (0.38, -0.25), (0.53, -0.28))  # inward and forward, as shares of the half height
    verts = [v for inset, out in steps for v in clipped(hw - inset * hh, hh - inset * hh, max(0.05, hh * (0.4 - inset * 0.3)), out * hh)]
    by_row = ((4, 2, 5, 3, 0, 6, 3, 1), (2, 4, 1, 0, 3, 0, 5, 2), (5, 2, 3, 3, 1, 3, 1, 4))
    faces, idx = [], []
    for r in range(3):
        for i in range(8):
            j = (i + 1) % 8
            faces.append((r * 8 + i, r * 8 + j, (r + 1) * 8 + j, (r + 1) * 8 + i))
            idx.append(by_row[r][i])
    tw, th, zt = hw - 0.53 * hh, hh * 0.47, -0.28 * hh
    n, start = 3, len(verts)
    xs = [-tw + 2 * tw * i / n for i in range(n + 1)]
    verts += [(x, zt, -th) for x in xs] + [(x, zt, th) for x in xs] + [((xs[i] + xs[i + 1]) / 2, zt, 0.0) for i in range(n)]
    for i in range(n):
        bl, br, tl, tr, m = start + i, start + i + 1, start + n + 1 + i, start + n + 2 + i, start + 2 * (n + 1) + i
        faces += [(bl, br, m), (br, tr, m), (tr, tl, m), (tl, bl, m)]
        idx += [(5, 1)[i % 2], (2, 4)[i % 2], (3, 0)[i % 2], (1, 3)[i % 2]]
    me = bpy.data.meshes.new("stepcut")
    me.from_pydata(verts, [], faces)
    for m in mats:
        me.materials.append(m)
    for poly, k in zip(me.polygons, idx):
        poly.material_index = k
        poly.use_smooth = False
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("stepcut", me)
    bpy.context.collection.objects.link(o)
    place(o, loc, (0, 0, 0), (1, 1, 1))
    rim = clipped(hw + 0.035, hh + 0.035, hh * 0.4 + 0.018, 0.0)
    tube([(loc[0] + x, loc[1] - 0.01, loc[2] + z) for x, _, z in rim], 0.036, gold(0.16), cyclic=True, smooth=False)


def s_gembreaker():
    studio(12, 8.8, (0, 0, 2.2))
    colors = ("#e82038", "#f4b414", "#14b050")
    gaps = {(0, 0), (0, 3), (1, 4)}
    for r in range(3):
        for c in range(5):
            if (r, c) in gaps:
                continue
            x, z = (c - 2) * 1.28, 3.95 - r * 0.6
            step_cut((x, 0.1, z), 1.16, 0.52, colors[r])
    rnd = random.Random(4)
    for _ in range(9):  # the brick just hit, in pieces
        box((rnd.uniform(0.1, 0.24),) * 3, lacquer("#f4b414", 0.1), (2.56 + rnd.uniform(-0.5, 0.45), rnd.uniform(-0.2, 0.3), 2.75 + rnd.uniform(-0.45, 0.35)),
            (rnd.uniform(0, 90), rnd.uniform(0, 90), rnd.uniform(0, 90)), round_=0.03)
    sphere(0.34, steel(0.06), (1.7, -0.1, 1.9))
    for k, (dx, dz) in enumerate(((0.38, 0.3), (0.68, 0.55))):
        sphere(0.2 - k * 0.07, mat("#ffffff", 0.3, emit=1.2), (1.7 - dx * 1.2, -0.05, 1.9 - dz * 1.1))
    cyl(0.24, 2.2, gold(0.18), (0.4, -0.1, 0.45), (0, 90, 0), round_=0.08)
    for s in (-1, 1):
        cyl(0.27, 0.34, gold(0.12), (0.4 + s * 1.22, -0.1, 0.45), (0, 90, 0), round_=0.12)
        stone(0.15, "#e82038", (0.4 + s * 1.22, -0.36, 0.45))


def s_coinflip():
    """A gold coin caught mid-toss over a resting silver one and gold one: the game's two faces, H and T."""
    studio(16, 8.4, (0, 0, 1.95))
    coin(1.42, (0.0, 0.0, 2.5), (72, -14, 20), "H")
    coin(0.86, (-2.55, 0.1, 0.2), (12, -6, -18), "T", steel(0.16), "#46535c")
    coin(0.86, (2.55, -0.2, 0.3), (20, 9, 14), "H")
    streak = mat("#fff0c8", 0.4, emit=1.3)
    for r, a0, a1 in ((1.82, 118, 168), (2.12, 128, 160), (1.82, -62, -12), (2.12, -52, -20)):
        tube([(r * math.cos(math.radians(a)), 0.0, 2.5 + r * math.sin(math.radians(a))) for a in range(a0, a1 + 1, 5)], 0.028, streak, smooth=False)
    for x, z, q in ((-2.4, 3.5, 0.2), (2.55, 3.3, 0.26), (2.0, 1.55, 0.13), (-1.9, 1.5, 0.11)):
        prism(star_points(q, q * 0.3, 4), 0.02, mat("#ffffff", 0.3, emit=2.5), (x, 0, z), (90, 0, 0), round_=0)


def s_videopoker():
    """A held hand: five spades to the ace, the king and ace pushed up with their HELD plates, as the game shows a hold."""
    studio(12, 8.2, (0, 0, 1.55))
    for i, rank in enumerate(("10", "J", "Q", "K", "A")):
        held = rank in ("K", "A")
        x, fan = (i - 2) * 1.34, (i - 2) * 3.2
        z = 1.52 - abs(i - 2) * 0.07 + (0.34 if held else 0.0)
        card(os.path.join(FACES, rank + "s.png"), 1.28, 1.8, (x, -0.02 * i, z), (74, fan, 0))
        if held:
            box((1.04, 0.16, 0.4), gold(0.2), (x, -0.22, 0.34), round_=0.09)
            text("HELD", 0.29, mat("#3a1c00", 0.4), (x, -0.31, 0.34), (90, 0, 0), depth=0.012)


def s_respinwheel():
    """Respin Wheel: its twelve sectors in the game's order with the Calm pays, the two Respin sectors in green, on a brass rim with lamps, and the arrow that sends it round again."""
    studio(9, 9.9, (0, 0, 3.12))
    R, zc = 2.4, 3.05
    holder = link(bpy.data.objects.new("wheel", None))
    b, g = brass(), gold(0.16)

    def at(r, deg, z=0.0):
        return (r * math.sin(math.radians(deg)), r * math.cos(math.radians(deg)), z)

    pays = (0, 1, 0, 0.4, 2, 0, 0.4, 4.2, 0, 1.6)  # js/games/respinwheel-math.js PAYS and WHEEL
    for s, prize in enumerate((0, 1, 2, -1, 3, 4, 5, 6, 7, -1, 8, 9)):
        start, mid = s * 30, s * 30 + 15
        color = "#119a58" if prize < 0 else "#e8930c" if pays[prize] == 4.2 else ("#3a2168" if s % 2 == 0 else "#7440c8")
        pts = [(0, 0)] + [at(R, start + 30 * j / 10)[:2] for j in range(11)]
        prism(pts, 0.24, lacquer(color, 0.14), round_=0.008).parent = holder
        tube([(0, 0, 0.25), at(R, start, 0.25)], 0.026, g, smooth=False).parent = holder
        label = "\u21bb" if prize < 0 else "0" if pays[prize] == 0 else f"{pays[prize]:g}\u00d7"
        turn = (90 - mid + 180) % 360 - 180
        turn = turn + 180 if turn > 90 else turn + 180 if turn < -90 else turn
        text(label, 0.56 if prize < 0 else 0.33, mat("#fff6da", 0.35, emit=0.25), at(1.76, mid, 0.265), (0, 0, turn), depth=0.012).parent = holder
    ring(R + 0.12, 0.19, b, (0, 0, 0.16)).parent = holder
    ring(R - 0.04, 0.035, g, (0, 0, 0.27)).parent = holder
    on, dim = mat("#fff2c0", 0.3, emit=3.2), mat("#ffc454", 0.3, emit=0.9)
    for k in range(24):
        sphere(0.072, on if k % 2 == 0 else dim, at(R + 0.12, k * 15 + 7.5, 0.36)).parent = holder
        sphere(0.04, steel(0.12), at(R - 0.17, k * 15, 0.31)).parent = holder
    lathe([(0.0, 0.22), (0.56, 0.24), (0.56, 0.32), (0.42, 0.38), (0.3, 0.36), (0.22, 0.5), (0.1, 0.58), (0.0, 0.6)], g, (0, 0, 0)).parent = holder
    ring(0.46, 0.05, b, (0, 0, 0.36)).parent = holder
    holder.location = (0, 0, zc)
    holder.rotation_euler = (math.radians(90), 0, 0)
    box((0.5, 0.3, zc), walnut(), (0, 0.3, zc / 2), round_=0.08)
    lathe([(0.0, 0), (1.55, 0), (1.62, 0.16), (1.2, 0.3), (0.55, 0.42), (0.0, 0.45)], walnut(), (0, 0.2, 0))
    ring(1.42, 0.05, b, (0, 0.2, 0.22))
    prism([(-0.3, 0.42), (0.3, 0.42), (0.0, -0.3)], 0.14, g, (0, -0.42, zc + R + 0.08), (90, 0, 0), round_=0.04)
    sphere(0.14, lacquer("#d8102c", 0.05), (0, -0.6, zc + R + 0.3))
    green = mat("#3be08a", 0.2, coat=1.0, emit=0.35)  # the go-again arrow, curling beside the wheel
    arc = [(3.45 + 0.78 * math.cos(math.radians(a)), -0.2, 1.75 + 0.78 * math.sin(math.radians(a))) for a in range(40, 331, 10)]
    tube(arc, 0.17, green, smooth=False)
    a = math.radians(40)
    tip = (3.45 + 0.78 * math.cos(a), -0.2, 1.75 + 0.78 * math.sin(a))
    prism([(-0.4, 0.0), (0.4, 0.0), (0.0, 0.56)], 0.24, green, (tip[0], -0.08, tip[2]), (90, -(180 + 40), 0), round_=0.05)


def s_reaction():
    studio(36, 7.6, (0, -0.1, 0.55))
    box((4.9, 4.2, 0.3), textured(mat("#3a3a48", 0.35, metal=0.9), 2, 0.02, ("#343442", "#44445a"), (0.2, 8, 1)), (0, 0, 0.15), round_=0.14)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl(0.14, 0.1, steel(0.2), (sx * 2.1, sy * 1.75, 0.34))
    lathe([(0.0, 0.3), (1.85, 0.3), (1.9, 0.5), (1.7, 0.72), (1.45, 0.74), (1.4, 0.55), (0.0, 0.55)], brass())
    lathe([(0.0, 0.55), (1.34, 0.55), (1.34, 0.95), (1.22, 1.2), (0.9, 1.42), (0.45, 1.54), (0.0, 1.57)], mat("#14c060", 0.07, coat=1.0, emit=0.35), angle=60)
    for i in range(16):
        a = 2 * math.pi * i / 16
        sphere(0.085, mat("#ffe070", 0.2, emit=2.5 if i % 2 else 0.3), (1.99 * math.cos(a), 1.99 * math.sin(a), 0.36))


def woven_bowl():
    """The game's own basket (tools/assets/catch-pieces.py), at the scene's size: stakes, weavers passing outside one and inside the next, and a twisted gold rim."""
    depth, stakes, rows = 1.3, 26, 7

    def rad(t):
        return 1.5 + 0.78 * math.sin(t * math.pi / 2) ** 0.8

    stake = mat("#8a5410", 0.4, coat=0.6)
    straws = [mat(c, 0.34, coat=0.6) for c in ("#dc9c2e", "#bc7c16", "#eab446")]
    for k in range(stakes):
        a = 2 * math.pi * (k + 0.5) / stakes
        tube([(rad(t / 12) * math.cos(a), rad(t / 12) * math.sin(a), depth * t / 12) for t in range(13)], 0.045, stake, smooth=False)
    for row in range(rows):
        t = (row + 0.5) / rows
        pts = []
        for n in range(stakes * 10):
            a = 2 * math.pi * n / (stakes * 10)
            r = rad(t) + 0.062 * math.cos(a * stakes / 2 + row * math.pi)
            pts.append((r * math.cos(a), r * math.sin(a), depth * t))
        tube(pts, 0.083, straws[row % 3], cyclic=True, smooth=False)
    lathe([(0.0, 0.06)] + [(rad(j / 8) - 0.02, max(0.06, depth * j / 8)) for j in range(9)], mat("#4a2606", 0.9, spec=0.1))
    for phase in (0.0, math.pi):
        pts = []
        for n in range(720):
            a = 2 * math.pi * n / 720
            tw = a * 30 + phase
            r = 2.28 + 0.052 * math.cos(tw)
            pts.append((r * math.cos(a), r * math.sin(a), depth + 0.052 * math.sin(tw)))
        tube(pts, 0.07, gold(0.24), cyclic=True, smooth=False)


def s_catch():
    studio(16, 8.6, (0, 0, 2.05))
    woven_bowl()
    rnd = random.Random(8)
    for x, y in ((-0.6, 0.65), (0.65, 0.6), (-1.15, -0.05), (1.15, 0.05), (0.0, -0.5)):  # the diamonds already caught, heaped
        brilliant(DIAMOND_SHADES, (x, y, 1.2 + rnd.uniform(0, 0.18)), (rnd.uniform(-44, -16), rnd.uniform(-24, 24), rnd.uniform(0, 45)), 0.62)
    for x, z, r, shades in ((-1.55, 3.0, 0.58, DIAMOND_SHADES), (0.35, 3.45, 0.62, GOLD_SHADES), (1.75, 2.65, 0.5, DIAMOND_SHADES)):  # and three still falling
        brilliant(shades, (x, 0, z), (-12, rnd.uniform(-16, 16), rnd.uniform(0, 45)), r)
        for dx in (-0.22, 0.2):
            tube([(x + dx, 0.2, z + r * 0.6 + 0.15), (x + dx, 0.2, z + r * 0.6 + 0.7)], 0.022, mat("#dff2ff", 0.4, emit=1.0), smooth=False)


def s_stack():
    studio(16, 8.8, (0, 0, 2.2))
    rnd = random.Random(12)
    night = mat("#171230", 0.6)
    lit = mat("#ffd873", 0.4, emit=2.2)
    for x, h in ((-3.9, 2.3), (-3.05, 1.5), (-2.25, 2.0), (2.25, 1.7), (3.05, 2.6), (3.9, 1.4)):
        box((0.74, 0.6, h), night, (x, 1.6, h / 2), round_=0.03)
        for k in range(int(h / 0.3) - 1):
            for dx in (-0.18, 0.18):
                if rnd.random() < 0.55:
                    box((0.13, 0.02, 0.13), lit, (x + dx, 1.29, 0.25 + k * 0.3), round_=0)
    colors = ("#18b8e0", "#f0508a", "#f4b414", "#8a4ae8", "#18c080")
    for i, (dx, w) in enumerate(((0.0, 3.3), (0.12, 3.05), (-0.08, 2.8), (0.14, 2.55), (0.02, 2.35))):
        box((w, 1.5, 0.56), lacquer(colors[i], 0.1), (dx, 0, 0.29 + i * 0.58), round_=0.14)
    box((2.35, 1.5, 0.56), lacquer("#f0508a", 0.1), (0.75, 0, 3.7), (0, 5, 0), round_=0.14)


def s_whack():
    studio(34, 8.6, (0, -0.1, 0.9))
    box((7.0, 4.4, 0.5), textured(mat("#8a4a20", 0.35, coat=0.6), 3.0, 0.06, ("#6a3414", "#a85e2c"), (0.25, 2.4, 2.4)), (0, 0, 0.25), round_=0.18)
    hole = mat("#08040a", 0.95, spec=0.05)
    spots = ((-1.8, 0.95), (1.7, 0.95), (-1.8, -0.95), (1.5, -0.9))
    for x, y in spots:
        cyl(0.92, 0.03, hole, (x, y, 0.505), round_=0).scale = (1, 0.8, 1)
        ring(0.93, 0.085, brass(), (x, y, 0.52)).scale = (1, 0.8, 1)
    # the gems that pop up: a diamond standing out of the front right hole, a smaller gold one just rising from the front left
    # (tipped away from the camera so each shows its profile, not just its table)
    brilliant(DIAMOND_SHADES, (spots[3][0], spots[3][1], 1.56), (-26, 8, 12), 0.86)
    brilliant(GOLD_SHADES, (spots[2][0], spots[2][1], 1.04), (-28, -10, -14), 0.66)
    # the mallet, raised
    wood = maple()
    tube([(-0.2, -0.3, 1.5), (-2.4, -0.9, 2.5)], 0.14, wood, smooth=False)
    head = cyl(0.55, 1.35, lacquer("#d81e28", 0.12), (-0.05, -0.26, 1.43), round_=0.14)
    head.rotation_euler = (Vector((0.42, 0.11, 0.9))).to_track_quat("Z", "Y").to_euler()


def s_memory():
    studio(50, 8.4, (0, -0.1, 0.3))
    back = lacquer("#3c1c90", 0.18)
    g = gold(0.25)
    for x, yaw in ((-2.6, 12), (2.6, -12)):
        place(prism(rounded_rect(1.95, 2.8, 0.18), 0.09, back, round_=0.02), (x, 0, 0.04), (0, 0, yaw))
        a = math.radians(yaw)

        def at(px, py, z=0.14):
            return (x + px * math.cos(a) - py * math.sin(a), px * math.sin(a) + py * math.cos(a), z)

        tube([at(px, py) for px, py in rounded_rect(1.66, 2.5, 0.12, 4)], 0.025, g, cyclic=True, smooth=False)
        for k in range(-3, 4):
            off = k * 0.45
            for slope in (1, -1):
                xs = [v for v in (-0.78, 0.78)]
                pts = []
                for px in xs:
                    py = slope * px + off
                    if abs(py) > 1.2:
                        py = math.copysign(1.2, py)
                        px = (py - off) / slope
                    pts.append((px, py))
                if abs(pts[0][0] - pts[1][0]) > 0.05:
                    tube([at(*p) for p in pts], 0.012, g, smooth=False)
    box((2.3, 3.2, 0.12), ivory(), (0, 0, 0.36), round_=0.06)
    tube([(px, py, 0.425) for px, py in rounded_rect(2.02, 2.92, 0.16, 4)], 0.025, g, cyclic=True, smooth=False)
    # a brilliant: the crown above the girdle and the point below it, flat faceted
    ice = mat("#38b8ff", 0.02, coat=1.0, trans=0.3, ior=2.0, emit=0.12, spec=1.0)
    gemstone = lathe([(0.0, 0.0), (1.0, 0.82), (1.0, 0.9), (0.62, 1.25), (0.0, 1.25)], ice, (0, -0.55, 0.75), rot=(-34, 0, 0), steps=10, angle=10)
    for p in gemstone.data.polygons:
        p.use_smooth = False
    for x, y, r in ((-0.85, 1.0, 0.2), (0.9, -0.55, 0.15)):
        prism(star_points(r, r * 0.22, 4), 0.02, mat("#fff6d0", 0.3, emit=3.0), (x, y, 0.45), round_=0)


def numbered_ball(n, color, loc, r=0.56, roll=0.0):
    """A lottery ball: lacquer, a white patch facing the camera and the number on it."""
    sphere(r, lacquer(color, 0.08), loc)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=64, radius=r * 1.006)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < r * 0.82], context="VERTS")   # a cap about the pole: a clean round edge
    cap = obj_from_bm(bm, "patch", mat("#fbf7ec", 0.25, coat=0.6))
    cap.location = loc
    cap.rotation_euler = Vector((0, -1, 0.12)).normalized().to_track_quat("Z", "Y").to_euler()
    x, y, z = loc
    text(str(n), r * 0.62, mat("#10081c", 0.4), (x, y - r * 1.03, z + r * 0.125), (90, roll, 0), depth=0.004)


def s_keno():
    """Keno's draw as objects: numbered balls heaped in a brass tray with three still falling, in the game's own ball colors."""
    studio(14, 8.8, (0, 0, 1.98))
    lathe([(0.0, 0.0), (2.55, 0.05), (3.1, 0.42), (3.3, 0.72), (3.16, 0.8), (2.92, 0.55), (2.45, 0.26), (0.0, 0.2)], brass(), (0, 0, 0))
    ring(3.24, 0.085, gold(0.14), (0, 0, 0.79))
    red, purple, green, cream, blue = "#d8142e", "#6a2ad0", "#118a4a", "#e9dcc0", "#1d55c8"
    for n, c, x, y, z, roll in (
        (7, cream, -2.05, 0.1, 0.85, -12), (23, red, -1.0, -0.75, 0.8, 8), (41, cream, 0.12, -1.05, 0.79, -4), (68, purple, 1.22, -0.72, 0.8, 10), (12, green, 2.18, 0.15, 0.86, -8),
        (55, green, -1.35, 0.55, 1.5, 6), (3, blue, -0.2, 0.1, 1.55, -10), (80, red, 1.05, 0.5, 1.52, 4),
        (17, purple, -1.75, -0.1, 3.2, 16), (34, red, 0.28, -0.2, 3.62, -9), (61, green, 1.95, 0.0, 2.75, 13),
    ):
        numbered_ball(n, c, (x, y, z), 0.6, roll)
    streak = mat("#fff0c8", 0.4, emit=1.2)
    for x, z in ((-1.75, 3.2), (0.28, 3.62), (1.95, 2.75)):
        for dx in (-0.24, 0.24):
            tube([(x + dx, 0.2, z + 0.62), (x + dx, 0.2, z + 0.92)], 0.02, streak, smooth=False)


def s_mines():
    """The Mines grid as an object: violet tiles in gold frames on a dark tray, emeralds standing in the opened ones and one mine with its fuse lit."""
    studio(46, 7.9, (0, -0.15, 0.3))
    box((5.55, 5.55, 0.24), lacquer("#1a0d34", 0.25), (0, 0, 0.12), round_=0.2)
    tube([(x, y, 0.25) for x, y in rounded_rect(5.55, 5.55, 0.24)], 0.07, gold(0.16), cyclic=True, smooth=False)
    violet, pit, frame = lacquer("#6c3fd8", 0.12), mat("#06351f", 0.5, coat=0.4), gold(0.22)
    greens = (("#c8ffe0", 0.3), ("#3fe08a", 0.28), ("#0f9a52", 0.35), ("#ffffff", 0.6), ("#6cf0a8", 0.14), ("#077a40", 0.25))
    gems, mine = {(2, 4), (1, 3), (3, 3), (2, 1), (0, 1)}, (3, 1)
    for i in range(5):
        for j in range(5):
            x, y = (i - 2) * 1.04, (j - 2) * 1.04
            shut = (i, j) not in gems and (i, j) != mine
            box((0.9, 0.9, 0.34 if shut else 0.08), violet if shut else pit, (x, y, 0.41 if shut else 0.27), round_=0.13 if shut else 0.03)
            tube([(x + a, y + b, 0.3) for a, b in rounded_rect(0.95, 0.95, 0.14)], 0.032, frame, cyclic=True, smooth=False)
    for i, j in gems:
        brilliant(greens, ((i - 2) * 1.04, (j - 2) * 1.04, 0.74), (-34, 0, 12 * (i - j)), 0.5)
    x, y = (mine[0] - 2) * 1.04, (mine[1] - 2) * 1.04
    sphere(0.43, mat("#15141c", 0.3, metal=0.75), (x, y, 0.72))
    cyl(0.15, 0.17, brass(), (x, y - 0.02, 1.16), round_=0.03)
    tube([(x, y - 0.02, 1.22), (x + 0.12, y - 0.04, 1.46), (x + 0.36, y - 0.08, 1.52)], 0.032, mat("#d8b878", 0.8), smooth=True)
    spark = mat("#ffd23a", 0.3, emit=4.0)
    prism(star_points(0.24, 0.07, 8), 0.02, spark, (x + 0.38, y - 0.1, 1.54), (60, 0, 0), round_=0)
    sphere(0.075, mat("#fff6d0", 0.3, emit=5.0), (x + 0.38, y - 0.12, 1.55))


def face_disc(image, R, z, turn):
    """The Lucky Wheel's lacquer face (assets/wheel/face.webp, from tools/assets/wheel-face.py) laid flat over the slices at height z. The picture's
    slices reach 0.84 of its box, so the box is R / 0.84 across its half: the painted slices then end on the slices' rim at radius R. The picture
    starts its slices at the top; `turn` degrees clockwise move them to where s_wheel's slices start (the same odds, the same pointer)."""
    H = R / 0.84
    n = 128
    outline = [(R * math.cos(2 * math.pi * k / n), R * math.sin(2 * math.pi * k / n)) for k in range(n)]
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("uv")
    face = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in outline])
    a = math.radians(-turn)  # sample the picture turned back by `turn`, so each slice lands where the prisms put it
    for loop in face.loops:
        x, y = loop.vert.co.x, loop.vert.co.y
        sx, sy = x * math.cos(a) + y * math.sin(a), -x * math.sin(a) + y * math.cos(a)
        loop[uv].uv = (sx / (2 * H) + 0.5, sy / (2 * H) + 0.5)
    m = mat("#ffffff", 0.22, coat=0.2, spec=0.4)
    nt = m.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(image)
    nt.links.new(tex.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    o = obj_from_bm(bm, "lacquer-face", m, smooth=False)
    o.location = (0, 0, z)
    return o


def s_wheel():
    """Lucky Wheel as the object it is: the five slices at the game's real odds (js/games/wheel.js SEGMENTS, turned so the pointer rests on 2.2x), a brass rim with lamps and pins, on a walnut stand."""
    studio(9, 9.9, (0, 0, 3.12))
    R, zc = 2.4, 3.05
    holder = link(bpy.data.objects.new("wheel", None))
    b, g = brass(), gold(0.16)

    def at(r, deg, z=0.0):  # deg runs clockwise from the top, as the game draws it
        return (r * math.sin(math.radians(deg)), r * math.cos(math.radians(deg)), z)

    start = -324.0
    for chance, label, color in ((45, "0×", "#2a1648"), (40, "1.25×", "#129a66"), (10, "2.2×", "#6c2fd8"), (4, "4.5×", "#e8930c"), (1, "12×", "#f0368a")):
        span = chance * 3.6
        steps = max(2, int(span / 3))
        pts = [(0, 0)] + [at(R, start + span * j / steps)[:2] for j in range(steps + 1)]
        prism(pts, 0.24, lacquer(color, 0.14), round_=0.008).parent = holder
        tube([(0, 0, 0.25), at(R, start, 0.25)], 0.026, g, smooth=False).parent = holder
        mid = start + span / 2
        if chance >= 4:
            turn = (90 - mid + 180) % 360 - 180
            turn = turn + 180 if turn > 90 else turn + 180 if turn < -90 else turn
            if chance == 10:
                turn = 0.0
            r, size = (1.45, 0.62) if chance >= 40 else (1.66, 0.4) if chance == 10 else (1.72, 0.27)
            text(label, size, mat("#fff6da", 0.35, emit=0.25), at(r, mid, 0.265), (0, 0, turn), depth=0.012).parent = holder
        start += span
    # the lacquer face over the flat slices, as the game draws it (js/wheelart.js): the labels and dividers stay on top of it
    face_disc(WHEEL_FACE, R, 0.245, 36.0).parent = holder  # the first slice starts at -324 degrees, that is 36
    ring(R + 0.12, 0.19, b, (0, 0, 0.16)).parent = holder
    ring(R - 0.04, 0.035, g, (0, 0, 0.27)).parent = holder
    on, dim = mat("#fff2c0", 0.3, emit=3.2), mat("#ffc454", 0.3, emit=0.9)
    for k in range(24):
        sphere(0.072, on if k % 2 == 0 else dim, at(R + 0.12, k * 15 + 7.5, 0.36)).parent = holder
        sphere(0.04, steel(0.12), at(R - 0.17, k * 15, 0.31)).parent = holder
    lathe([(0.0, 0.22), (0.56, 0.24), (0.56, 0.32), (0.42, 0.38), (0.3, 0.36), (0.22, 0.5), (0.1, 0.58), (0.0, 0.6)], g, (0, 0, 0)).parent = holder
    ring(0.46, 0.05, b, (0, 0, 0.36)).parent = holder
    holder.location = (0, 0, zc)
    holder.rotation_euler = (math.radians(90), 0, 0)
    box((0.5, 0.3, zc), walnut(), (0, 0.3, zc / 2), round_=0.08)
    lathe([(0.0, 0), (1.55, 0), (1.62, 0.16), (1.2, 0.3), (0.55, 0.42), (0.0, 0.45)], walnut(), (0, 0.2, 0))
    ring(1.42, 0.05, b, (0, 0.2, 0.22))
    prism([(-0.3, 0.42), (0.3, 0.42), (0.0, -0.3)], 0.14, g, (0, -0.42, zc + R + 0.08), (90, 0, 0), round_=0.04)
    sphere(0.14, lacquer("#d8102c", 0.05), (0, -0.6, zc + R + 0.3))


def main():
    os.makedirs(OUT, exist_ok=True)
    for key in opt("--only", ",".join(COLORS)).split(","):
        globals()["s_" + key]()
        bpy.context.scene.render.filepath = os.path.join(OUT, key + ".png")
        bpy.ops.render.render(write_still=True)
        print("RENDERED", key, flush=True)


if __name__ == "__main__":  # game-pieces.py loads this file for its shapes and lights
    main()
