# The Penalty Shootout goalkeeper, rendered like a studio product shot of a toy figure: a glossy pink kit, navy shorts, yellow socks and boots, big yellow gloves, in two poses (the ready
# stance, and a full-length dive toward the left of the picture; the dive to the right is that picture mirrored by the page). Art lane, 2026-12-15, queue item 11: the old keeper was a flat
# SVG that the page tilted by 52 degrees to dive, so the arms and legs never changed.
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


def mat(name, base, rough=0.4, coat=0.0, sss=0.0, sss_color=None, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.1
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (1.0, 0.4, 0.25)
    return m


def ellipsoid(name, center, radii, material, parent=None, rot=(0, 0, 0), segs=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=segs, ring_count=segs // 2, location=center)
    o = bpy.context.object
    o.name = name
    o.scale = radii
    o.rotation_euler = rot
    o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    if parent:
        o.parent = parent
    return o


def capsule(name, p0, p1, r, material, parent=None):
    """A smooth limb segment between two points: one stretched ellipsoid, so there is no seam where a cylinder meets its end caps."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=48, ring_count=24, location=(p0 + p1) / 2)
    o = bpy.context.object
    o.name = name
    o.scale = (r, r, d.length / 2 + r * 0.62)
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    if parent:
        o.parent = parent
    return [o]


def empty(name, loc, parent=None):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    o.location = loc
    if parent:
        o.parent = parent
    return o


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
    # the materials are made after the factory reset, which clears every datablock
    global SHIRT, SHORTS, SOCK, BAND, BOOT, SOLE, SKIN, HAIR, GLOVE, CUFF, EYE, WHITE
    SHIRT = mat("shirt", (0.92, 0.1, 0.36), 0.38, coat=0.7)
    SHORTS = mat("shorts", (0.018, 0.016, 0.1), 0.5, coat=0.3)
    SOCK = mat("sock", (0.95, 0.62, 0.02), 0.45, coat=0.2)
    BAND = mat("band", (0.03, 0.012, 0.1), 0.45)
    BOOT = mat("boot", (0.012, 0.01, 0.02), 0.3, coat=0.9)
    SOLE = mat("sole", (0.8, 0.8, 0.86), 0.4)
    SKIN = mat("skin", (0.9, 0.56, 0.36), 0.5, sss=0.35)
    HAIR = mat("hair", (0.03, 0.014, 0.008), 0.55, coat=0.3)
    GLOVE = mat("glove", (1.0, 0.62, 0.02), 0.35, coat=0.8)
    CUFF = mat("cuff", (0.9, 0.9, 0.95), 0.5)
    EYE = mat("eye", (0.008, 0.004, 0.02), 0.2, coat=1.0)
    WHITE = mat("white", (0.9, 0.9, 0.95), 0.45)

    pelvis = P(30, 60)
    root = empty("root", pelvis)

    # joint angles, in degrees about the picture's axis (positive swings a hanging limb toward the left of the picture)
    if pose == "ready":
        body = 0
        arm_l, arm_r = 52, -52      # arms out and down, as the old figure held them
        leg_l, leg_r = 6, -6
        elbow = 0
    else:  # dive, toward the left of the picture: the body turned 74 degrees (head to the left), arms stretched past the head, legs trailing and apart
        body = -70
        arm_l, arm_r = 160, 176
        leg_l, leg_r = 24, -18
        elbow = 0

    root.rotation_euler = Euler((0, math.radians(body), 0))

    # torso, neck, head
    ellipsoid("torso", P(30, 43, 0) - pelvis, Vector((15.5 * U, 8.6 * U, 19 * U)), SHIRT, root)
    ellipsoid("collar", P(30, 25.5, 0) - pelvis, Vector((7.8 * U, 5.2 * U, 2.0 * U)), WHITE, root)
    ellipsoid("neck", P(30, 23, 0) - pelvis, Vector((4.2 * U, 3.6 * U, 4.0 * U)), SKIN, root)
    ellipsoid("head", P(30, 14, 0) - pelvis, Vector((9.6 * U, 9.2 * U, 9.8 * U)), SKIN, root)
    ellipsoid("hair", P(30, 10.2, -0.8) - pelvis, Vector((10.1 * U, 9.6 * U, 6.9 * U)), HAIR, root)
    ellipsoid("earL", P(20.4, 15, 0) - pelvis, Vector((1.6 * U, 1.6 * U, 2.8 * U)), SKIN, root)
    ellipsoid("earR", P(39.6, 15, 0) - pelvis, Vector((1.6 * U, 1.6 * U, 2.8 * U)), SKIN, root)
    ellipsoid("eyeL", P(26.4, 14.8, 8.6) - pelvis, Vector((1.25 * U, 0.8 * U, 1.5 * U)), EYE, root)
    ellipsoid("eyeR", P(33.6, 14.8, 8.6) - pelvis, Vector((1.25 * U, 0.8 * U, 1.5 * U)), EYE, root)
    ellipsoid("mouth", P(30, 19.6, 8.6) - pelvis, Vector((2.6 * U, 0.6 * U, 0.7 * U)), EYE, root)
    ellipsoid("nose", P(30, 16.8, 9.6) - pelvis, Vector((1.1 * U, 1.1 * U, 1.1 * U)), SKIN, root)

    # arms: a pivot at each shoulder, a pink sleeve, a skin forearm below it, the cuff and the big glove
    for side, ang in ((-1, arm_l), (1, arm_r)):
        sx = 30 + side * 13.5
        piv = empty(f"shoulder{side}", P(sx, 29) - pelvis, root)
        piv.rotation_euler = Euler((0, math.radians(ang), 0))
        sleeve_end = Vector((0, 0, -9.5 * U))
        capsule(f"sleeve{side}", Vector((0, 0, 0)), sleeve_end, 4.6 * U, SHIRT, piv)
        capsule(f"arm{side}", sleeve_end, Vector((0, 0, -17 * U)), 3.3 * U, SKIN, piv)
        ellipsoid(f"cuff{side}", Vector((0, 0, -17.8 * U)), Vector((4.1 * U, 3.7 * U, 1.8 * U)), CUFF, piv)
        g = ellipsoid(f"glove{side}", Vector((0, 0, -23.6 * U)), Vector((6.6 * U, 4.8 * U, 7.3 * U)), GLOVE, piv)
        # finger ridges: three small dark grooves on the palm side
        for k in (-1, 0, 1):
            ellipsoid(f"groove{side}{k}", Vector((k * 2.6 * U, -4.4 * U, -23.0 * U)), Vector((0.45 * U, 0.5 * U, 4.2 * U)), BAND, piv)

    # legs: a pivot at each hip, navy shorts, then the yellow sock with its dark band, then the boot
    for side, ang in ((-1, leg_l), (1, leg_r)):
        hx = 30 + side * 6.8
        piv = empty(f"hip{side}", P(hx, 58) - pelvis, root)
        piv.rotation_euler = Euler((0, math.radians(ang), 0))
        capsule(f"short{side}", Vector((0, 0, 0)), Vector((0, 0, -9 * U)), 5.2 * U, SHORTS, piv)
        capsule(f"sock{side}", Vector((0, 0, -9 * U)), Vector((0, 0, -23 * U)), 4.1 * U, SOCK, piv)
        ellipsoid(f"band{side}", Vector((0, 0, -15.5 * U)), Vector((4.25 * U, 4.25 * U, 1.3 * U)), BAND, piv)
        ellipsoid(f"boot{side}", Vector((side * 0.8 * U, -1.4 * U, -27.2 * U)), Vector((5.6 * U, 6.6 * U, 3.5 * U)), BOOT, piv)
        ellipsoid(f"sole{side}", Vector((side * 0.8 * U, -1.4 * U, -29.8 * U)), Vector((5.7 * U, 6.7 * U, 0.9 * U)), SOLE, piv)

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
