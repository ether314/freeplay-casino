# The Freeplay cast (art lane, casino-cast-core, 2026-12-24): eight adult dealers and hosts and three mascots beside the coin.
# Each is modeled from primitives in Blender (a bust with a casino uniform, or a mascot body) and rendered in three poses: idle, win
# and lose. Every character is original: no real person is the model, and the names and looks are invented here. The registry that
# the page reads is js/cast.js; its ids must match the ids below (tools/playtest/cast-check.cjs checks that).
#
#   flock /tmp/hive-blender.lock blender -b -P tools/assets/cast.py -- --out DIR [--only id,id] [--samples 48] [--width 512]
#   python3 tools/assets/cast.py --finish DIR      (writes assets/cast/<id>-<pose>-320.webp and -160.webp)
import math
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, "..", "..", "assets", "cast")
POSE_NAMES = ("idle", "win", "lose")
SIZES = (320, 160)

# Skin tones on a ten-step scale (1 the lightest, 10 the deepest). The registry in js/cast.js repeats the same number.
TONES = {
    1: "#f6e6d8", 2: "#f1d3b8", 3: "#e9bf9a", 4: "#d9a77e", 5: "#c68e62",
    6: "#a86b43", 7: "#8d5a3a", 8: "#6b4226", 9: "#4e3020", 10: "#2e1d14",
}
BODY_W = {"slim": 0.9, "average": 1.0, "broad": 1.18}

CAST = [
    dict(id="marisol", name="Marisol", kind="person", role="dealer", presents="woman", age=34, tone=6, body="average",
         hair="#1c1410", style="curly", outfit="#17625c", wear="vest", accent="#e2b04a", tie="bow", eye="#2a1a10"),
    dict(id="tomas", name="Tomas", kind="person", role="dealer", presents="man", age=56, tone=2, body="broad",
         hair="#8f8b87", style="short", outfit="#1d1d22", wear="vest", accent="#f4f1ea", tie="tie", eye="#3a4a5a"),
    dict(id="ayesha", name="Ayesha", kind="person", role="host", presents="woman", age=42, tone=8, body="slim",
         hair="#120c09", style="bun", outfit="#9b1d2e", wear="jacket", accent="#f4efe4", tie="none", eye="#1a120c"),
    dict(id="kenji", name="Kenji", kind="person", role="dealer", presents="man", age=29, tone=4, body="slim",
         hair="#0e0c0c", style="short", outfit="#1f3558", wear="vest", accent="#e2b04a", tie="tie", eye="#2a1f18"),
    dict(id="priya", name="Priya", kind="person", role="host", presents="woman", age=47, tone=5, body="average",
         hair="#2a1a14", style="bob", outfit="#1f6b4a", wear="jacket", accent="#ffd76a", tie="none", eye="#3a2418"),
    dict(id="olu", name="Olu", kind="person", role="dealer", presents="man", age=38, tone=9, body="broad",
         hair="#0a0807", style="shaved", outfit="#6e1f3a", wear="vest", accent="#e2b04a", tie="bow", eye="#1c120c"),
    dict(id="helena", name="Helena", kind="person", role="dealer", presents="woman", age=63, tone=1, body="average",
         hair="#aeabb0", style="bun", outfit="#5a2a6e", wear="jacket", accent="#f4f1ea", tie="none", eye="#4a5a6a"),
    dict(id="quinn", name="Quinn", kind="person", role="host", presents="androgynous", age=27, tone=3, body="slim",
         hair="#5a3a22", style="short", outfit="#2e2e36", wear="jacket", accent="#f0c040", tie="tie", eye="#3a2a1a"),
    dict(id="rollo", name="Rollo", kind="mascot", role="mascot", body="die", outfit="#fbf6ea", accent="#d7263d", eye="#1a1a1a"),
    dict(id="spade", name="Spade", kind="mascot", role="mascot", body="card", outfit="#f1ece0", accent="#1f2a44", eye="#1a1a1a"),
    dict(id="stacks", name="Stacks", kind="mascot", role="mascot", body="chips", outfit="#c8102e", accent="#d4a537", eye="#1a1a1a"),
]

# Pose settings: arm angle from straight down (radians, outward), brow sadness, smile bend (positive curls up), open mouth, head tilt
# (positive drops the chin).
POSES = {
    "idle": dict(arm=0.22, brow=0.0, smile=0.05, open=False, head=0.0),
    "win": dict(arm=2.75, brow=0.0, smile=0.10, open=True, head=-0.05),
    "lose": dict(arm=0.5, brow=0.3, smile=-0.07, open=False, head=0.12),
}


def shade(h, f):
    h = h.lstrip("#")
    return "#" + "".join(f"{min(255, int(int(h[i:i + 2], 16) * f)):02x}" for i in (0, 2, 4))


def finish(src):
    from PIL import Image

    os.makedirs(ASSETS, exist_ok=True)
    for spec in CAST:
        for pose in POSE_NAMES:
            im = Image.open(os.path.join(src, f"{spec['id']}-{pose}.png")).convert("RGBA")
            for size in SIZES:
                # resize premultiplied, so the edges of the cut-out do not pick up a dark fringe
                out = im.convert("RGBa").resize((size, size), Image.LANCZOS).convert("RGBA")
                out.save(os.path.join(ASSETS, f"{spec['id']}-{pose}-{size}.webp"), "WEBP", quality=86, method=6)
            print("finished", spec["id"], pose, flush=True)


if "--finish" in argv:
    finish(argv[argv.index("--finish") + 1])
    raise SystemExit(0)

# ---- Blender side: everything below needs bpy, so plain Python never reaches it ----
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

MATS = {}


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


def srgb(h):
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (out[0], out[1], out[2], 1.0)


def mat(hexcol, rough=0.5):
    key = (hexcol, rough)
    if key not in MATS:
        m = bpy.data.materials.new(name=f"c{len(MATS)}")
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = srgb(hexcol)
        b.inputs["Roughness"].default_value = rough
        MATS[key] = m
    return MATS[key]


def clear():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes):
        bpy.data.meshes.remove(me)
    for cu in list(bpy.data.curves):
        bpy.data.curves.remove(cu)


def attach(ob, m, parent):
    ob.data.materials.append(m)
    if ob.type == "MESH":
        for p in ob.data.polygons:
            p.use_smooth = True
    if parent is not None:
        ob.parent = parent
        ob.matrix_parent_inverse = parent.matrix_world.inverted()
    return ob


def cube(loc, size, m, parent=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    ob = bpy.context.active_object
    ob.scale = size
    if bevel:
        mod = ob.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 4
    return attach(ob, m, parent)


def ball(loc, scale, m, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=24, ring_count=12, location=loc)
    ob = bpy.context.active_object
    ob.scale = scale
    return attach(ob, m, parent)


def sculpt_ball(loc, scale, m, parent=None):
    # a smooth sculpted form for the head, jaw, cheeks and hair: a finer sphere with one level of subdivision
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=40, ring_count=20, location=loc)
    ob = bpy.context.active_object
    ob.scale = scale
    mod = ob.modifiers.new("smooth", "SUBSURF")
    mod.levels = 1
    mod.render_levels = 2
    return attach(ob, m, parent)


def cylinder(loc, radius, depth, m, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, vertices=20, location=loc)
    return attach(bpy.context.active_object, m, parent)


def tube(points, radius, m, parent=None):
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for pt, c in zip(sp.points, points):
        pt.co = (c[0], c[1], c[2], 1.0)
    ob = bpy.data.objects.new("tube", cu)
    bpy.context.collection.objects.link(ob)
    return attach(ob, m, parent)


def ellipsoid(loc, axis, size, m, parent=None):
    # a subdivided ellipsoid: size is the (x, y, z) radii in a frame whose z runs along the unit vector `axis`
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=32, ring_count=16, location=tuple(loc))
    ob = bpy.context.active_object
    ob.scale = size
    ob.rotation_euler = Vector((0, 0, 1)).rotation_difference(axis).to_euler()
    mod = ob.modifiers.new("smooth", "SUBSURF")
    mod.levels = 1
    mod.render_levels = 2
    return attach(ob, m, parent)


def mitten(tip, d, side, m):
    # a mitten at the wrist: an elongated, flattened ellipsoid along the arm, with a thumb on the outer side
    q = Vector((0, 0, 1)).rotation_difference(d)
    center = tip + d * 0.07
    ellipsoid(center, d, (0.08, 0.05, 0.12), m)
    thumb = center + q @ Vector((side * 0.065, -0.012, -0.04))
    ellipsoid(thumb, d, (0.032, 0.032, 0.055), m)


def limb(shoulder, arm_angle, side, length, radius, m, hand_m, mitt=False):
    # an arm is one tube from the shoulder, swung outward (side = 1 or -1) by arm_angle from straight down
    d = Vector((side * math.sin(arm_angle), 0.0, -math.cos(arm_angle))).normalized()
    start = Vector(shoulder)
    if mitt:
        # a rounded upper sleeve from the shoulder that steps down to a constant-radius forearm tube, and a mitten
        ellipsoid(start + d * 0.25, d, (0.11, 0.11, 0.26), m)
        seg = length - 0.36
        center = start + d * (0.36 + seg / 2)
        bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=seg, vertices=20, location=tuple(center))
        ob = bpy.context.active_object
        ob.rotation_euler = Vector((0, 0, 1)).rotation_difference(d).to_euler()
        attach(ob, m, None)
        mitten(start + d * length, d, side, hand_m)
        return
    center = start + d * (length / 2)
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=length, vertices=20, location=tuple(center))
    ob = bpy.context.active_object
    ob.rotation_euler = Vector((0, 0, 1)).rotation_difference(d).to_euler()
    attach(ob, m, None)
    hand = start + d * length
    ball(tuple(hand), (0.085, 0.085, 0.085), hand_m)


def smile(cx, y, z, half, bend, m, parent):
    pts = []
    for i in range(9):
        t = -1 + 2 * i / 8
        pts.append((cx + t * half, y, z + bend * t * t))
    return tube(pts, 0.016, m, parent)


def prism(outline, y, depth, m, parent=None):
    # a flat shape facing the camera: the (x, z) outline, `depth` thick about y
    n = len(outline)
    verts = [(x, y + side * depth / 2, z) for side in (-1, 1) for x, z in outline]
    faces = [list(range(n)), list(range(2 * n - 1, n - 1, -1))]
    faces += [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)]
    me = bpy.data.meshes.new("prism")
    me.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new("prism", me)
    bpy.context.collection.objects.link(ob)
    attach(ob, m, parent)
    for p in me.polygons:
        p.use_smooth = False
    return ob


def grin(cx, y, z, half, lift, drop, m, teeth_m, parent):
    # one open mouth: an upturned top lip over a round bottom, with a strip of teeth under the top lip
    ts = [-1 + 2 * i / 20 for i in range(21)]
    top = [(cx + t * half, z + lift * t * t) for t in ts]
    low = [(cx + t * half, z + lift * t * t - drop * math.sqrt(1 - t * t)) for t in ts[1:-1]]
    prism(top + low[::-1], y, 0.03, m, parent)
    tt = [t * 0.72 for t in ts]
    upper = [(cx + t * half, z + lift * t * t - 0.004) for t in tt]
    prism(upper + [(x, zz - drop * 0.27) for x, zz in upper[::-1]], y - 0.018, 0.012, teeth_m, parent)


def spade(cx, y, cz, size, m):
    # a playing-card spade, about 2.1 * size wide and 2.1 * size high: an upside-down heart curve on a flared stem
    k = size / 15
    outline = []
    for i in range(48):
        t = 2 * math.pi * i / 48
        hx = 16 * math.sin(t) ** 3
        hy = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        outline.append((cx + k * hx, cz - k * hy))
    prism(outline, y, 0.03, m)
    prism([(cx - k * 2, cz - k * 3), (cx + k * 2, cz - k * 3), (cx + k * 7, cz - k * 17), (cx - k * 7, cz - k * 17)], y, 0.03, m)


def pivot(z):
    bpy.ops.object.empty_add(type="PLAIN_AXES", location=(0, 0, z))
    ob = bpy.context.active_object
    bpy.context.view_layer.update()
    return ob


def person(s, pose):
    p = POSES[pose]
    W = BODY_W[s["body"]]
    tone = TONES[s["tone"]]
    skin = mat(tone, 0.5)
    blush = mat("#e08a78", 0.6)
    hair = mat(s["hair"], 0.55)
    outfit = mat(s["outfit"], 0.6)
    dark_outfit = mat(shade(s["outfit"], 0.72), 0.6)
    trim = mat(s["accent"], 0.35)
    shirt = mat("#f5f2ec", 0.6)
    ink = mat("#1a1412", 0.4)
    white = mat("#ffffff", 0.3)
    iris = mat(s["eye"], 0.3)
    brows = mat(shade(s["hair"], 0.6), 0.55)
    # torso and uniform: subdivided forms with a shoulder yoke, so the body is rounded and not a box
    up = Vector((0, 0, 1))
    ellipsoid((0, 0, 0.66), up, (0.4 * W, 0.18, 0.34), shirt)
    if s["wear"] == "vest":
        ellipsoid((0, 0, 0.9), up, (0.43 * W, 0.16, 0.13), shirt)
        cube((0, -0.14, 0.64), (0.78 * W, 0.16, 0.6), outfit, bevel=0.06)
        sleeve = shirt
    else:
        ellipsoid((0, 0, 0.9), up, (0.43 * W, 0.18, 0.13), outfit)
        ellipsoid((0, -0.005, 0.66), up, (0.43 * W, 0.19, 0.34), outfit)
        cube((0, -0.2, 0.8), (0.14, 0.03, 0.3), shirt)
        for sx in (-1, 1):
            lapel = cube((0.1 * sx, -0.2, 0.82), (0.08, 0.04, 0.36), dark_outfit)
            lapel.rotation_euler.y = 0.2 * sx
        sleeve = outfit
    # a white shirt collar standing above the vest or jacket, so the neck does not run into the uniform
    for sx in (-1, 1):
        collar = cube((0.1 * sx, -0.15, 1.05), (0.12, 0.04, 0.2), shirt)
        collar.rotation_euler.z = sx * 0.35
    if s["tie"] == "bow":
        # the bow sits on the collar, just clear of the vest's front edge, so it reads in the picture
        ball((-0.07, -0.25, 1.0), (0.07, 0.035, 0.05), trim)
        ball((0.07, -0.25, 1.0), (0.07, 0.035, 0.05), trim)
        ball((0, -0.28, 1.0), (0.038, 0.038, 0.038), trim)
    elif s["tie"] == "tie":
        cube((0, -0.25, 0.8), (0.08, 0.03, 0.42), trim)
    # neck and arms: a rounded sleeve over each shoulder, a forearm that steps down from it, and a mitten hand
    cylinder((0, 0, 1.11), 0.12, 0.32, skin)
    for side in (-1, 1):
        limb((side * (0.4 * W + 0.05), 0, 0.9), p["arm"], side, 0.95, 0.09, sleeve, skin, mitt=True)
    # head, hair and face, turned by the pose's head tilt about a pivot at the neck
    piv = pivot(1.2)
    # the skull and a jaw that narrows to the chin, both sculpted, so the head reads as a head and not a ball
    sculpt_ball((0, 0, 1.56), (0.31, 0.36, 0.42), skin, piv)
    sculpt_ball((0, 0.03, 1.4), (0.25, 0.29, 0.26), skin, piv)
    for sx in (-1, 1):
        ball((0.32 * sx, 0, 1.52), (0.06, 0.07, 0.09), skin, piv)
        ball((0.13 * sx, -0.335, 1.6), (0.065, 0.035, 0.05), white, piv)
        ball((0.13 * sx, -0.357, 1.6), (0.032, 0.02, 0.032), iris, piv)
        # tilted about the view axis: a positive brow lifts the inner ends
        cube((0.13 * sx, -0.345, 1.675), (0.14, 0.03, 0.03), brows, piv).rotation_euler.y = sx * p["brow"]
        ball((0.2 * sx, -0.3, 1.45), (0.05, 0.03, 0.04), blush, piv)
    ball((0, -0.36, 1.5), (0.045, 0.05, 0.06), mat(shade(tone, 0.9), 0.5), piv)
    if p["open"]:
        grin(0, -0.335, 1.365, 0.12, 0.035, 0.1, ink, white, piv)
    else:
        # on the deepest tones a dark line is lost, so the closed mouth is drawn in a lip color
        smile(0, -0.335, 1.37, 0.12, p["smile"], mat("#c9786c", 0.45) if s["tone"] >= 8 else ink, piv)
    style = s["style"]
    if style != "shaved":
        # a full head of hair: a dome that stands clear of the skull over the top and back, a fringe that
        # comes down to the hairline above the brows, and volume above each ear, so silver or grey hair reads as hair
        sculpt_ball((0, 0.05, 1.8), (0.35, 0.4, 0.3), hair, piv)
        sculpt_ball((0, -0.22, 1.8), (0.3, 0.14, 0.09), hair, piv)
        for sx in (-1, 1):
            sculpt_ball((0.31 * sx, 0.02, 1.6), (0.08, 0.18, 0.22), hair, piv)
    if style == "bun":
        ball((0, 0.3, 1.95), (0.15, 0.15, 0.15), hair, piv)
    elif style == "bob":
        cube((0, 0.1, 1.45), (0.66, 0.26, 0.5), hair, piv)
        for sx in (-1, 1):
            cube((0.31 * sx, -0.02, 1.5), (0.07, 0.12, 0.4), hair, piv)
    elif style == "long":
        cube((0, 0.12, 1.2), (0.62, 0.24, 0.9), hair, piv)
    elif style == "curly":
        for k in range(9):
            a = k * 2 * math.pi / 9
            ball((0.3 * math.cos(a), 0.05 + 0.3 * math.sin(a), 1.9), (0.15, 0.15, 0.15), hair, piv)
    piv.rotation_euler.x = p["head"]
    return piv


def mascot(s, pose):
    p = POSES[pose]
    F = 1.0  # the face scale; the chip stack sets its own larger one below
    body = mat(s["outfit"], 0.4)
    ink = mat("#1a1a1a", 0.4)
    white = mat("#ffffff", 0.3)
    accent = mat(s["accent"], 0.35)
    if s["body"] == "die":
        cube((0, 0, 1.2), (0.92, 0.92, 0.92), body, bevel=0.17)
        face_y, cz, ew = -0.47, 1.22, 0.2
        for k in range(2):  # two red pips on the front, as a die shows them
            ball((-0.2 + 0.4 * k, -0.47, 0.9), (0.05, 0.03, 0.05), accent)
        arm_m, arm_base, shoulder_z = body, 1.05, 1.05
        half_w = 0.46
    elif s["body"] == "card":
        cube((0, 0, 1.2), (0.92, 0.06, 1.36), body, bevel=0.03)
        cube((0, 0.01, 1.2), (0.97, 0.05, 1.41), accent, bevel=0.02)  # a navy edge, so the card shows on a white page
        spade(-0.23, -0.045, 1.65, 0.16, ink)
        face_y, cz, ew = -0.08, 1.2, 0.2
        arm_m, arm_base, shoulder_z = white, 1.0, 1.0
        half_w = 0.47
    else:  # chips: a stack of five, the face on an ivory disc with a gold rim across the upper ones
        for i, c in enumerate(("#c8102e", "#1f7a4a", "#d4a537", "#1a1a1a", "#c8102e")):
            cylinder((0, 0, 0.35 + 0.2 * i), 0.5, 0.2, mat(c, 0.3))
        # the face disc is wider and the features scale with it (F), so the face fills the top of the stack
        for radius, y, hexcol in ((0.46, -0.49, s["accent"]), (0.42, -0.5, "#fbf6ea")):
            cylinder((0, y, 0.92), radius, 0.06, mat(hexcol, 0.4)).rotation_euler.x = math.pi / 2
        face_y, cz, ew, F = -0.53, 0.92, 0.18, 1.45
        arm_m, arm_base, shoulder_z = white, 0.8, 0.8
        half_w = 0.5
    for side in (-1, 1):
        limb((side * half_w, 0, shoulder_z), p["arm"], side, 0.8, 0.09, arm_m, white)
    piv = pivot(1.1)
    for sx in (-1, 1):
        # an ink rim so the white of the eye shows on a white body, then the pupil and its glint, each in front of the last
        ex = ew * F * sx
        ball((ex, face_y - 0.008, cz + 0.06 * F), (0.084 * F, 0.03, 0.099 * F), ink, piv)
        ball((ex, face_y - 0.02, cz + 0.06 * F), (0.07 * F, 0.035, 0.085 * F), white, piv)
        ball((ex, face_y - 0.05, cz + 0.05 * F), (0.042 * F, 0.02, 0.054 * F), ink, piv)
        ball((ex + 0.014 * F, face_y - 0.072, cz + 0.072 * F), (0.015 * F, 0.01, 0.015 * F), white, piv)
        ball((ex * 1.5, face_y - 0.02, cz - 0.1 * F), (0.05 * F, 0.03, 0.035 * F), mat("#f08a7a", 0.6), piv)
    if p["open"]:
        grin(0, face_y - 0.02, cz - 0.09 * F, 0.15 * F, 0.04 * F, 0.11 * F, ink, white, piv)
    else:
        smile(0, face_y - 0.02, cz - 0.11 * F, 0.16 * F, p["smile"] * 1.6, ink, piv)
    return piv  # a mascot's face does not tilt: the body stays upright


def stage():
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 3.0
    cam = bpy.data.objects.new("cam", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = (0, -10, 1.2)
    cam.rotation_euler = (math.radians(90), 0, 0)
    bpy.context.scene.camera = cam
    world = bpy.context.scene.world
    if world is None:
        world = bpy.data.worlds.new("cast-world")
        bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (1.0, 1.0, 1.0, 1.0)
    bg.inputs[1].default_value = 0.45
    for name, rot, energy, color in (
        ("key", (math.radians(55), 0, math.radians(-25)), 2.4, (1.0, 0.96, 0.9)),
        ("fill", (math.radians(25), 0, math.radians(150)), 0.9, (0.85, 0.9, 1.0)),
        ("rim", (math.radians(-25), 0, math.radians(20)), 1.2, (1.0, 0.98, 0.95)),
    ):
        ld = bpy.data.lights.new(name, "SUN")
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(lo)
        lo.rotation_euler = rot


def render_all(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    only = opt("--only", "")
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = int(opt("--samples", "48"))
    sc.cycles.use_denoising = False
    width = int(opt("--width", "512"))
    sc.render.resolution_x = width
    sc.render.resolution_y = width
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    for spec in CAST:
        if only and spec["id"] not in only.split(","):
            continue
        for pose in POSE_NAMES:
            clear()
            stage()
            if spec["kind"] == "person":
                person(spec, pose)
            else:
                mascot(spec, pose)
            sc.render.filepath = os.path.join(out_dir, f"{spec['id']}-{pose}.png")
            bpy.ops.render.render(write_still=True)
            print("wrote", sc.render.filepath, flush=True)


if "--out" in argv:
    render_all(opt("--out", "."))
else:
    print("usage: blender -b -P tools/assets/cast.py -- --out DIR  |  python3 tools/assets/cast.py --finish DIR")
