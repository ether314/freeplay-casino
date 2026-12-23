# The Penalty Shootout goalkeeper: a grown athlete in a pink long-sleeved jersey, navy shorts, yellow socks, black boots and white gloves with fingers, in two poses (the ready
# stance, and a full-length dive toward the left of the picture; the dive to the right is that picture mirrored by the page). Art lane, 2026-12-15, queue item 11 made the first one a toy
# figure of egg shapes; 2026-12-23 gave it an athlete's proportions: each garment is a set of tapered limbs fused into one smooth surface.
#
#   blender -b -P tools/assets/penalty-keeper.py -- --out DIR [--size 512] [--samples 64] [--ss 2] [--only ready|dive]
#
# Both pictures are the same square frame, 180 by 180 units of the old SVG's 60 by 90 viewBox (x from -60 to 120, y from -45 to 135), seen straight on and orthographic, so js/keeperart.js can
# place either one at x = -60, y = -45, width = 180, height = 180 and the ready keeper stands exactly where the old figure did (feet on y = 88, the pelvis at 60). The dive turns the whole body
# about the pelvis, as the page's tilt did. Output: keeper-<pose>-raw.png (RGBA).
import math
import os
import sys

import bpy
from mathutils import Euler, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/penalty-keeper")
SIZE = int(opt("--size", "512"))
SAMPLES = int(opt("--samples", "64"))
SS = int(opt("--ss", "2"))
ONLY = opt("--only", "")
os.makedirs(OUT, exist_ok=True)

U = 0.02  # one unit of the old SVG, in Blender units: the 90-unit figure is 1.8 high


def P(x, y, d=0.0):
    """An SVG point (x right, y down) as a Blender point (x right, z up), with d the depth toward the viewer (negative y)."""
    return Vector(((x - 30) * U, -d * U, (88 - y) * U))


def mat(name, base, rough=0.4, coat=0.0, sss=0.0, metallic=0.0, weave=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.1
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (1.0, 0.4, 0.25)
        b.inputs["Subsurface Scale"].default_value = 0.02
    if weave:  # cloth: soft creases and a fine grain
        tc = nt.nodes.new("ShaderNodeTexCoord")
        normal = None
        for scale, dist, strength in ((9.0, 0.03, weave), (90.0, 0.004, weave * 0.6)):
            nz = nt.nodes.new("ShaderNodeTexNoise")
            nz.inputs["Scale"].default_value = scale
            nz.inputs["Detail"].default_value = 3.0
            nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
            bump = nt.nodes.new("ShaderNodeBump")
            bump.inputs["Distance"].default_value = dist
            bump.inputs["Strength"].default_value = strength
            nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
            if normal is not None:
                nt.links.new(normal.outputs["Normal"], bump.inputs["Normal"])
            normal = bump
        nt.links.new(normal.outputs["Normal"], b.inputs["Normal"])
    return m


def fuse(name, parts, material, depth=1.0, voxel=0.0055, soften=6):
    """One smooth surface from tapered limbs: parts are (p0, p1, r0, r1) in Blender units; `depth` flattens it front to back."""
    made = []
    for p0, p1, r0, r1 in parts:
        p0, p1 = Vector(p0), Vector(p1)
        for c, r in ((p0, r0), (p1, r1)):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=c, segments=32, ring_count=16)
            made.append(bpy.context.object)
        d = p1 - p0
        if d.length > 1e-4:
            bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=r0, radius2=r1, depth=d.length, location=(p0 + p1) / 2)
            o = bpy.context.object
            o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
            made.append(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in made:
        o.select_set(True)
    bpy.context.view_layer.objects.active = made[0]
    bpy.ops.object.join()
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.name = name
    o.scale = (1.0, depth, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    rm = o.modifiers.new("remesh", "REMESH")
    rm.mode, rm.voxel_size, rm.use_smooth_shade = "VOXEL", voxel, True
    sm = o.modifiers.new("smooth", "SMOOTH")
    sm.factor, sm.iterations = 0.7, soften
    o.data.materials.clear()
    o.data.materials.append(material)
    return o


def ball(center, radii, material, rot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=48, ring_count=24, location=center)
    o = bpy.context.object
    o.scale = radii
    if rot is not None:
        o.rotation_euler = rot
    o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return o


# the joints of each pose, as points of the old SVG (x right, y down) with a depth toward the viewer: [left of the picture, right of the picture] where there are two
GROW = 1.07

POSES = {
    "ready": {
        "chest": (30, 30, 0), "waist": (30, 44, -0.5), "pelvis": (30, 51, -1), "neck": (30, 21, 0.5), "head": (30, 12.5, 1),
        "shoulder": [(20.5, 27, 0), (39.5, 27, 0)], "elbow": [(10.5, 36, 0), (49.5, 36, 0)], "wrist": [(7.5, 44, 6), (52.5, 44, 6)],
        "hip": [(24.8, 52, -0.5), (35.2, 52, -0.5)], "knee": [(19.5, 66.5, 4), (40.5, 66.5, 4)], "ankle": [(17.5, 82.5, 0), (42.5, 82.5, 0)],
        "toe": [(14.5, 86, 6), (45.5, 86, 6)], "turn": 0.0,
    },
    "dive": {  # arms stretched past the head, one leg driving and one bent; then the whole figure is laid over toward the left
        "chest": (30, 30, 0), "waist": (30, 44, -0.5), "pelvis": (30, 51, -1), "neck": (30, 21, 0.5), "head": (30, 12.5, 1),
        "shoulder": [(21, 25, 0), (39, 25, 0)], "elbow": [(20, 11, 1), (38, 11, 1)], "wrist": [(23, -2, 3), (34, -2, 3)],
        "hip": [(24.8, 52, -0.5), (35.2, 52, -0.5)], "knee": [(21, 68, 2), (41, 65, 6)], "ankle": [(17, 83, 0), (39, 79, -3)],
        "toe": [(14.5, 88, 3), (39.5, 86, -1)], "turn": -70.0,
    },
}


def build(pose):
    """Make the figure for a pose and return nothing: the scene holds it."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = SAMPLES
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = False
    scene.render.resolution_x = SIZE * SS
    scene.render.resolution_y = SIZE * SS
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = -0.62  # under the lamps below, Standard washes the kit out
    # the materials are made after the factory reset, which clears every datablock
    shirt = mat("shirt", (0.82, 0.045, 0.27), 0.62, weave=0.5)
    trim = mat("trim", (0.014, 0.012, 0.07), 0.55, weave=0.3)
    shorts = mat("shorts", (0.016, 0.015, 0.085), 0.6, weave=0.5)
    sock = mat("sock", (0.92, 0.56, 0.01), 0.7, weave=0.6)
    boot = mat("boot", (0.012, 0.011, 0.016), 0.22, coat=1.0)
    white = mat("white", (0.82, 0.82, 0.85), 0.5)
    skin = mat("skin", (0.62, 0.3, 0.17), 0.48, sss=0.5)
    lip = mat("lip", (0.36, 0.11, 0.09), 0.4)
    hair = mat("hair", (0.028, 0.013, 0.006), 0.45, coat=0.25, weave=1.0)
    eye = mat("eye", (0.01, 0.006, 0.006), 0.12, coat=1.0)
    palm = mat("palm", (0.86, 0.87, 0.9), 0.55, weave=0.25)
    grip = mat("grip", (1.0, 0.55, 0.0), 0.45, coat=0.4)

    J = POSES[pose]
    turn = math.radians(J["turn"])
    pivot = P(30, 60)

    def at(pt):
        v = P(30 + (pt[0] - 30) * GROW, 88 + (pt[1] - 88) * GROW, pt[2]) - pivot
        c, s = math.cos(turn), math.sin(turn)
        return Vector((v.x * c + v.z * s, v.y, -v.x * s + v.z * c)) + pivot

    def lerp(a, b, t):
        return a.lerp(b, t)

    def pair(key):
        return [at(J[key][0]), at(J[key][1])]

    chest, waist, pelvis, neck, hd = (at(J[k]) for k in ("chest", "waist", "pelvis", "neck", "head"))
    sh, el, wr, hip, kn, an, toe = (pair(k) for k in ("shoulder", "elbow", "wrist", "hip", "knee", "ankle", "toe"))
    u = U * GROW

    # the jersey: shoulders, chest and waist, with long sleeves to the wrists
    torso = [(sh[0], sh[1], 4.4 * u, 4.4 * u), (lerp(sh[0], chest, 0.4), lerp(sh[1], chest, 0.4), 6.2 * u, 6.2 * u), (chest, waist, 8.4 * u, 6.6 * u),
             (waist, lerp(waist, pelvis, 0.55), 6.6 * u, 6.9 * u), (neck, chest, 3.4 * u, 6.0 * u)]
    fuse("torso", torso, shirt, depth=0.72, soften=14)
    for k in (0, 1):
        fuse(f"sleeve{k}", [(sh[k], lerp(sh[k], el[k], 0.5), 4.3 * u, 3.7 * u), (lerp(sh[k], el[k], 0.5), el[k], 3.7 * u, 2.8 * u),
                            (el[k], lerp(el[k], wr[k], 0.3), 2.8 * u, 3.1 * u), (lerp(el[k], wr[k], 0.3), wr[k], 3.1 * u, 2.0 * u)], shirt, soften=8)
        fuse(f"cuff{k}", [(lerp(el[k], wr[k], 0.86), wr[k], 2.4 * u, 2.3 * u)], trim)
    up = (neck - chest).normalized()
    across = Vector((up.z, 0, -up.x))  # to the right of the picture when upright
    front = Vector((0, -1, 0))
    fuse("collar", [(neck - up * 0.8 * u + across * (i - 1) * 1.6 * u, neck - up * 0.8 * u + across * i * 1.6 * u, 2.9 * u, 2.9 * u) for i in (0, 1, 2)], trim, depth=0.95)
    # the shorts, to just over the knee, and the waistband
    for k in (0, 1):
        fuse(f"short{k}", [(lerp(waist, pelvis, 0.45), hip[k], 6.2 * u, 5.6 * u), (hip[k], lerp(hip[k], kn[k], 0.66), 5.6 * u, 4.2 * u)], shorts, depth=0.92, soften=8)
    fuse("band", [(lerp(waist, pelvis, 0.4) - across * 3.2 * u, lerp(waist, pelvis, 0.4) + across * 3.2 * u, 4.3 * u, 4.3 * u)], trim, depth=1.12)
    for k in (0, 1):
        fuse(f"knee{k}", [(lerp(hip[k], kn[k], 0.55), kn[k], 3.9 * u, 3.0 * u), (kn[k], lerp(kn[k], an[k], 0.14), 3.0 * u, 2.7 * u)], skin)
        fuse(f"sock{k}", [(lerp(kn[k], an[k], 0.13), lerp(kn[k], an[k], 0.36), 3.2 * u, 3.6 * u), (lerp(kn[k], an[k], 0.36), an[k], 3.6 * u, 1.9 * u)], sock)
        fuse(f"sockband{k}", [(lerp(kn[k], an[k], 0.16), lerp(kn[k], an[k], 0.22), 3.5 * u, 3.65 * u)], trim)
        heel = an[k] + (an[k] - kn[k]).normalized() * 2.2 * u
        fuse(f"boot{k}", [(an[k], heel, 2.3 * u, 2.6 * u), (heel, toe[k], 2.8 * u, 1.9 * u)], boot, soften=4)
        for t in (0.3, 0.46):  # the boot's two stripes
            c = lerp(heel, toe[k], t) + front * 2.5 * u
            ball(c, (0.55 * u, 0.5 * u, 1.9 * u), white, (0, turn + (0.5 if k else -0.5), 0))

    # the gloves: a palm, four fingers and a thumb, spread and facing the kicker, on a strapped wrist
    for k in (0, 1):
        side = 1 if k else -1
        along = (wr[k] - el[k]).normalized()
        if pose == "ready":
            along = (along * 0.35 + Vector((side * 0.7, 0, -0.55))).normalized()
        out = Vector((along.z, 0, -along.x)) * -side  # across the hand, toward the thumb
        root = wr[k] + along * 1.0 * u + front * 0.8 * u
        u = U * GROW * 1.22  # keepers' gloves are big
        fuse(f"palm{k}", [(root - out * 1.1 * u, root + along * 4.4 * u - out * 1.4 * u, 2.3 * u, 2.3 * u), (root + out * 1.1 * u, root + along * 4.4 * u + out * 1.4 * u, 2.3 * u, 2.3 * u),
                          (root, root + along * 3.0 * u, 2.9 * u, 3.0 * u)], palm, depth=0.8, voxel=0.0045, soften=4)
        for f, (off, length, spread) in enumerate(((-2.6, 4.0, -0.2), (-0.85, 4.9, -0.06), (0.9, 5.1, 0.07), (2.55, 4.5, 0.2))):
            base = root + along * 4.6 * u + out * off * u
            tip = base + (along + out * spread).normalized() * length * u
            fuse(f"finger{k}{f}", [(base, tip, 1.05 * u, 0.92 * u)], palm, voxel=0.004, soften=2)
            ball(tip - along * 0.5 * u + front * 0.75 * u, (0.6 * u, 0.4 * u, 1.1 * u), grip, (0, math.atan2(along.x, along.z), 0))
        t0 = root + along * 1.4 * u + out * 2.6 * u
        fuse(f"thumb{k}", [(t0, t0 + (along * 0.55 + out * 0.85).normalized() * 3.6 * u, 1.35 * u, 1.05 * u)], palm, voxel=0.004, soften=2)
        fuse(f"strap{k}", [(wr[k] - along * 0.4 * u, wr[k] + along * 1.3 * u, 2.5 * u, 2.7 * u)], grip)
        ball(root + along * 2.3 * u + front * 2.35 * u, (1.5 * u, 0.5 * u, 2.0 * u), grip, (0, math.atan2(along.x, along.z), 0))
        u = U * GROW

    # the neck and head: skull, jaw and chin, ears, nose, eyes under brows, a mouth, and short hair
    fuse("neck", [(lerp(chest, neck, 0.75), lerp(neck, hd, 0.55), 2.7 * u, 2.5 * u)], skin)
    up = (hd - neck).normalized()
    across = Vector((up.z, 0, -up.x))

    def face(x, z, d):
        return hd + across * x * u + up * z * u + front * d * u

    fuse("head", [(face(0, 1.4, 0), face(0, -0.4, 0.3), 5.3 * u, 5.0 * u), (face(0, -0.4, 0.3), face(0, -4.2, 1.6), 4.7 * u, 2.3 * u),
                  (face(-2.6, -2.2, 1.2), face(0, -4.6, 2.2), 2.0 * u, 1.6 * u), (face(2.6, -2.2, 1.2), face(0, -4.6, 2.2), 2.0 * u, 1.6 * u)], skin, depth=0.98, voxel=0.0045, soften=8)
    fuse("nose", [(face(0, 0.4, 4.9), face(0, -1.5, 5.6), 0.55 * u, 0.95 * u)], skin, voxel=0.003, soften=3)
    tilt = (0, math.atan2(up.x, up.z), 0)
    for s in (-1, 1):
        ball(face(s * 5.1, -0.4, -0.2), (0.9 * u, 1.1 * u, 1.7 * u), skin, tilt)
        ball(face(s * 1.95, 0.35, 4.65), (0.78 * u, 0.5 * u, 0.55 * u), eye, tilt)
        ball(face(s * 2.1, 1.5, 4.75), (1.45 * u, 0.55 * u, 0.42 * u), hair, tilt)
    ball(face(0, -2.85, 4.55), (1.75 * u, 0.6 * u, 0.5 * u), lip, tilt)
    fuse("hair", [(face(0, 2.5, -0.6), face(0, 4.0, 0.8), 5.55 * u, 3.9 * u), (face(-3.4, 2.0, 0.6), face(3.4, 2.0, 0.6), 2.3 * u, 2.3 * u),
                  (face(-4.4, 0.6, -1.4), face(4.4, 0.6, -1.4), 1.9 * u, 1.9 * u), (face(-1.6, 4.4, 2.6), face(2.4, 4.8, 2.0), 1.7 * u, 1.3 * u)], hair, depth=1.0, voxel=0.0045, soften=4)

    # ---- lights and camera -----------------------------------------------------------------------------------------------------------------------------------
    world = bpy.data.worlds.new("w")
    scene.world = world
    world.use_nodes = True
    bgn = world.node_tree.nodes["Background"]
    bgn.inputs["Color"].default_value = (0.62, 0.66, 0.85, 1)
    bgn.inputs["Strength"].default_value = 1.0
    bpy.ops.object.light_add(type="AREA", location=(-2.4, -3.0, 3.2))
    key = bpy.context.object
    key.data.energy = 620
    key.data.size = 2.6
    key.rotation_euler = (math.radians(58), 0, math.radians(-36))
    bpy.ops.object.light_add(type="AREA", location=(2.8, -2.4, 1.2))
    fill = bpy.context.object
    fill.data.energy = 170
    fill.data.size = 2.6
    fill.rotation_euler = (math.radians(78), 0, math.radians(50))
    bpy.ops.object.light_add(type="AREA", location=(0.6, 2.4, 2.6))
    rim = bpy.context.object
    rim.data.energy = 230
    rim.data.size = 2.0
    rim.rotation_euler = (math.radians(-125), 0, math.radians(10))
    bpy.ops.object.camera_add(location=(0, -10, (88 - 45) * U))
    cam = bpy.context.object
    cam.rotation_euler = (math.radians(90), 0, 0)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 180 * U
    scene.camera = cam


for pose in ("ready", "dive"):
    if ONLY and ONLY != pose:
        continue
    build(pose)
    path = os.path.join(OUT, f"keeper-{pose}-raw.png")
    bpy.context.scene.render.filepath = path
    bpy.context.scene.render.image_settings.file_format = "PNG"
    bpy.context.scene.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)
    print("wrote", path)
