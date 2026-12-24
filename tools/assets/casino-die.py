# A casino die, rendered like a studio product shot: a polished cellulose cube with true square corners (a hair of bevel), drilled pips filled
# with paint flush to the surface, soft box lighting, and the contact shadow of a die on felt. The red and green dice are clear acetate, as casino
# dice are: the light goes through and the far pips show faintly in the depth; softboxes the camera never sees give the polished faces their sheen.
# Art lane, 2026-12-14, the owner's goal "use the same skills like blender or gimp to make the dice games way more hyper realistic", and
# 2026-12-22 ("make the assets hyper realistic ... roulette wheel, dice").
#
#   blender -b -P tools/assets/casino-die.py -- --out DIR [--size 384] [--samples 64] [--color red|ivory|green|all] [--set rest|tumble|face|all] [--only 3]
#   (--set face, with --color ivory: the top-down faces for the play screens; "all" does not include it)
#
# Pictures (PNG, transparent background, the shadow baked in by a shadow-catcher plane):
#   rest-<color>-<value>-<variant>.png   the die resting on felt, <value> up, three-quarter view; <variant> is the turn of the die on the felt (0..2),
#                                        so several dice on one screen are not copies of each other;
#   tumble-<color>-<n>.png               the die in the air at a random turn, motion-blurred and with a softer, farther shadow, for the roll.
# Opposite faces add up to 7 and the three faces on show (top, front, right) are in the order of a real right-handed die, so the sides agree with
# the top. Run with Blender 4.0 (apt blender); Cycles on the CPU, about 10 to 25 seconds a picture.
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Euler, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/casino-die")
SIZE = int(opt("--size", "384"))
SAMPLES = int(opt("--samples", "64"))
SS = int(opt("--ss", "2"))  # supersampling: render at SS times the size, then shrink: the noise averages out (no denoiser in this Blender build)
COLORS = ["red", "ivory", "green"] if opt("--color", "all") == "all" else [opt("--color", "all")]
SETS = ["rest", "tumble"] if opt("--set", "all") == "all" else [opt("--set", "all")]
ONLY = int(opt("--only", "0"))
# the camera's height above the felt, in degrees: the resting die is read from its top face, so the rest set is shot steeper (58) than the tumble set (36).
# --pitch sets one angle for both sets; without it each set gets its own (a run without the flag once shot the resting dice at 36).
PITCH = {s: float(opt("--pitch", d)) for s, d in (("rest", "58"), ("tumble", "36"))}
os.makedirs(OUT, exist_ok=True)

HALF = 1.0  # the cube is 2 units on a side (19 mm, so 1 unit is 9.5 mm)
PIP_R = 0.215  # a 4 mm pip
PIP_DEPTH = 0.12  # the dimple: how far the sphere's centre sits above the face
EDGE = 0.17 if opt("--set", "all") == "face" else 0.06  # the edges: rounder on the top-down faces, where the light on them is the only depth
P = 0.52
PIPS = {
    1: [(0, 0)],
    2: [(-P, -P), (P, P)],
    3: [(-P, -P), (0, 0), (P, P)],
    4: [(-P, -P), (P, -P), (-P, P), (P, P)],
    5: [(-P, -P), (P, -P), (0, 0), (-P, P), (P, P)],
    6: [(-P, -P), (P, -P), (-P, 0), (P, 0), (-P, P), (P, P)],
}
# (normal, u axis, v axis) of each face value on the die in its home turn: 1 up, 6 down, 2 and 5 on the x axis, 3 and 4 on the y axis
FACES = {
    1: (Vector((0, 0, 1)), Vector((1, 0, 0)), Vector((0, 1, 0))),
    6: (Vector((0, 0, -1)), Vector((1, 0, 0)), Vector((0, -1, 0))),
    2: (Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))),
    5: (Vector((-1, 0, 0)), Vector((0, -1, 0)), Vector((0, 0, 1))),
    3: (Vector((0, 1, 0)), Vector((-1, 0, 0)), Vector((0, 0, 1))),
    4: (Vector((0, -1, 0)), Vector((1, 0, 0)), Vector((0, 0, 1))),
}
# the turn that brings value n to the top (z up) from the home turn
UP = {
    1: Euler((0, 0, 0)),
    6: Euler((math.pi, 0, 0)),
    2: Euler((0, -math.pi / 2, 0)),   # +x face to +z
    5: Euler((0, math.pi / 2, 0)),
    3: Euler((math.pi / 2, 0, 0)),    # +y face to +z
    4: Euler((-math.pi / 2, 0, 0)),
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat_die(color):
    m = bpy.data.materials.new("die-" + color)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    if color == "red":
        base, sss, sss_r = (0.42, 0.004, 0.008, 1), 0.3, (1.0, 0.1, 0.08)
    elif color == "green":
        # a deep emerald cellulose, translucent like the red (the light goes in and comes out green), white pips: the felt-casino set (2026-12-15)
        base, sss, sss_r = (0.003, 0.105, 0.03, 1), 0.35, (0.05, 1.0, 0.25)
    else:
        base, sss, sss_r = (0.93, 0.88, 0.74, 1), 0.45, (0.9, 0.7, 0.45)
    b.inputs["Base Color"].default_value = base
    b.inputs["Roughness"].default_value = 0.045
    if color in ("red", "green"):
        # precision dice are clear acetate: the light goes through, and the far pips show faintly in the depth
        b.inputs["Transmission Weight"].default_value = 0.5
        b.inputs["Base Color"].default_value = (0.68, 0.008, 0.016, 1) if color == "red" else (0.008, 0.30, 0.09, 1)
    b.inputs["IOR"].default_value = 1.49
    b.inputs["Subsurface Weight"].default_value = sss
    b.inputs["Subsurface Radius"].default_value = sss_r
    b.inputs["Subsurface Scale"].default_value = 0.22
    b.inputs["Coat Weight"].default_value = 0.6
    b.inputs["Coat Roughness"].default_value = 0.03
    b.inputs["Specular IOR Level"].default_value = 0.55
    # a whisper of surface waviness, as polished plastic has, so highlights are not CG-perfect
    noise = m.node_tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 28
    noise.inputs["Detail"].default_value = 3
    bump = m.node_tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.0015
    m.node_tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    m.node_tree.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def mat_paint(color):
    m = bpy.data.materials.new("paint")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.94, 0.93, 0.9, 1) if color in ("red", "green") else (0.02, 0.02, 0.025, 1)
    b.inputs["Roughness"].default_value = 0.42
    b.inputs["Specular IOR Level"].default_value = 0.3
    return m


def build_die(color):
    # the cube, with a bevel too small to see as a roundness but enough to catch a highlight on every edge
    bpy.ops.mesh.primitive_cube_add(size=2 * HALF)
    cube = bpy.context.object
    cube.name = "die"
    bev = cube.modifiers.new("bevel", "BEVEL")
    bev.width = EDGE
    bev.segments = 4
    bev.limit_method = "ANGLE"
    bpy.ops.object.modifier_apply(modifier="bevel")
    bpy.ops.object.shade_smooth()
    # the pip spheres: a sphere per pip whose centre sits PIP_DEPTH above the face, so it drills a shallow round dimple
    spheres = []
    for val, (n, u, v) in FACES.items():
        for (a, b) in PIPS[val]:
            c = n * (HALF + PIP_DEPTH) + u * (a * HALF) + v * (b * HALF)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=PIP_R * 1.0 + 0.0, segments=40, ring_count=20, location=c)
            s = bpy.context.object
            s.scale = (1, 1, 1)
            spheres.append(s)
    # a sphere of radius r centred d above the face cuts a dimple of radius sqrt(r^2 - d^2) on the face: set r so the dimple is PIP_R wide
    r = math.sqrt(PIP_R ** 2 + PIP_DEPTH ** 2)
    for s in spheres:
        s.scale = (r / PIP_R,) * 3
    bpy.ops.object.select_all(action="DESELECT")
    for s in spheres:
        s.select_set(True)
    bpy.context.view_layer.objects.active = spheres[0]
    bpy.ops.object.join()
    pips = bpy.context.object
    pips.name = "pips"
    # a copy of the whole cube, a hair smaller, to cut the paint to (made before the drill: the paint is the pips' volume inside the solid cube)
    shrink = cube.copy()
    shrink.data = cube.data.copy()
    bpy.context.collection.objects.link(shrink)
    shrink.scale = (0.9985, 0.9985, 0.9985)
    # the dimples: cube minus pips
    bpy.context.view_layer.objects.active = cube
    bpy.ops.object.select_all(action="DESELECT")
    cube.select_set(True)
    mod = cube.modifiers.new("drill", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = pips
    mod.solver = "EXACT"
    bpy.ops.object.modifier_apply(modifier="drill")
    # the paint: the same spheres cut to the cube's own volume (a hair inside), so it fills each dimple flush with the face
    paint = pips
    paint.name = "paint"
    mod = paint.modifiers.new("fill", "BOOLEAN")
    mod.operation = "INTERSECT"
    mod.object = shrink
    mod.solver = "EXACT"
    bpy.context.view_layer.objects.active = paint
    bpy.ops.object.modifier_apply(modifier="fill")
    bpy.data.objects.remove(shrink)
    # the joined paint object's origin is at its first pip: put both objects' origins at the die's centre, or they turn about different points
    bpy.context.scene.cursor.location = (0, 0, 0)
    for o in (cube, paint):
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        bpy.ops.object.shade_smooth()
        o.data.use_auto_smooth = True  # Blender 4.0: smooth the dimples and the bevel, keep the flat faces flat
        o.data.auto_smooth_angle = math.radians(32)
    cube.data.materials.append(mat_die(color))
    paint.data.materials.append(mat_paint(color))
    return cube, paint


def aim(sc, which):
    pitch = math.radians(PITCH[which])
    dist = 15.5
    cam = sc.camera
    cam.location = (0, -dist * math.cos(pitch), dist * math.sin(pitch) + 0.9)
    cam.rotation_euler = (Vector((0, 0, 0.75)) - cam.location).to_track_quat("-Z", "Y").to_euler()


def build_scene():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False  # this Blender build has no OpenImageDenoise: the samples carry it
    sc.cycles.max_bounces = 8
    sc.cycles.transmission_bounces = 6
    sc.cycles.sample_clamp_indirect = 8
    sc.render.film_transparent = True
    sc.render.resolution_x = SIZE * SS
    sc.render.resolution_y = SIZE * SS
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Filmic" if "Filmic" in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items.keys() else "Standard"
    sc.view_settings.look = "None"
    # the world: a dim warm room, so the die's dark sides do not go black
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.20, 0.19, 0.21, 1)
    bg.inputs["Strength"].default_value = 0.5
    # a shadow-catcher plane: invisible to the camera, takes the die's shadow
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    catcher = bpy.context.object
    catcher.name = "catcher"
    catcher.is_shadow_catcher = True
    # the felt that lights the die from below: seen only by reflections and bounce light, not by the camera
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.002))
    felt = bpy.context.object
    felt.name = "felt"
    fm = bpy.data.materials.new("felt")
    fm.use_nodes = True
    fb = fm.node_tree.nodes["Principled BSDF"]
    fb.inputs["Base Color"].default_value = (0.02, 0.2, 0.1, 1)
    fb.inputs["Roughness"].default_value = 0.95
    felt.data.materials.append(fm)
    felt.visible_camera = False
    felt.visible_shadow = False
    # lights: a big soft key from the upper left front, a cool fill from the right, a strip light behind for the rim, a small hard sun for crisp highlights
    def area(name, loc, size, energy, color, shape="RECTANGLE", size_y=None):
        bpy.ops.object.light_add(type="AREA", location=loc)
        L = bpy.context.object
        L.name = name
        L.data.shape = shape
        L.data.size = size
        if size_y:
            L.data.size_y = size_y
        L.data.energy = energy
        L.data.color = color
        d = Vector((0, 0, 0.6)) - Vector(loc)
        L.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        return L
    area("key", (-5.5, -6.0, 8.5), 7.0, 620, (1.0, 0.96, 0.9), size_y=5.0)
    area("fill", (7.0, -4.0, 4.0), 6.0, 150, (0.85, 0.92, 1.0))
    area("rim", (1.5, 8.0, 5.0), 8.0, 300, (1.0, 1.0, 1.0), size_y=1.6).visible_glossy = False  # its mirror image was a hard white cap on the top face
    area("top", (0, 0, 9.0), 4.0, 70, (1.0, 1.0, 1.0))
    # softboxes the camera never sees: they are what the polished faces reflect
    def softbox(name, loc, w_, h_, strength, color, soft=False):
        me = bpy.data.meshes.new(name)
        me.from_pydata([(-w_ / 2, -h_ / 2, 0), (w_ / 2, -h_ / 2, 0), (w_ / 2, h_ / 2, 0), (-w_ / 2, h_ / 2, 0)], [], [(0, 1, 2, 3)])
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (Vector((0, 0, 0.8)) - Vector(loc)).to_track_quat("Z", "Y").to_euler()
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.remove(nt.nodes["Principled BSDF"])
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = (*color, 1)
        em.inputs["Strength"].default_value = strength
        nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
        if soft:
            # brightest in the middle, gone at the edge, so its reflection is a sheen and not a shape
            tc = nt.nodes.new("ShaderNodeTexCoord")
            sc_ = nt.nodes.new("ShaderNodeMapping")
            sc_.inputs["Scale"].default_value = (2 / w_, 2 / h_, 1)
            ln = nt.nodes.new("ShaderNodeVectorMath")
            ln.operation = "LENGTH"
            mr = nt.nodes.new("ShaderNodeMapRange")
            mr.interpolation_type = "SMOOTHSTEP"
            mr.inputs["From Min"].default_value = 1.0
            mr.inputs["From Max"].default_value = 0.0
            mr.inputs["To Min"].default_value = 0.0
            mr.inputs["To Max"].default_value = strength
            nt.links.new(tc.outputs["Object"], sc_.inputs["Vector"])
            nt.links.new(sc_.outputs["Vector"], ln.inputs[0])
            nt.links.new(ln.outputs["Value"], mr.inputs["Value"])
            nt.links.new(mr.outputs["Result"], em.inputs["Strength"])
        me.materials.append(m)
        o.visible_camera = False
        o.visible_shadow = False
        o.visible_diffuse = False
        return o
    softbox("box-back", (-2.6, 5.6, 8.2), 11.0, 7.0, 1.1, (1.0, 0.95, 0.86), soft=True)
    softbox("box-left", (-8.0, -1.0, 3.0), 1.6, 6.0, 2.4, (0.86, 0.92, 1.0))
    softbox("box-right", (8.0, 1.5, 3.5), 0.9, 6.0, 2.0, (1.0, 0.86, 0.72))
    softbox("box-front", (-1.0, -9.0, 2.0), 7.0, 0.7, 1.2, (1.0, 0.98, 0.95))
    # camera: 85 mm, three-quarter view from the front (aim() sets its height for each set)
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    cam.data.lens = 85
    cam.data.sensor_width = 36
    sc.camera = cam
    return sc


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    if SS > 1:
        img = bpy.data.images.load(path)
        img.scale(SIZE, SIZE)
        img.filepath_raw = path
        img.file_format = "PNG"
        img.save()
        bpy.data.images.remove(img)


def main():
    for color in COLORS:
        reset()
        sc = build_scene()
        cube, paint = build_die(color)
        parent = bpy.data.objects.new("holder", None)
        bpy.context.collection.objects.link(parent)
        cube.parent = parent
        paint.parent = parent
        if "rest" in SETS:
            aim(sc, "rest")
            for value in range(1, 7):
                if ONLY and value != ONLY:
                    continue
                for variant, yaw in enumerate((-24, 10, 33)):
                    # the die turned to put `value` on top (about its own centre), then turned on the felt by `yaw`, and lifted to rest on it
                    parent.rotation_euler = Euler((0, 0, 0))
                    cube.rotation_euler = UP[value]
                    paint.rotation_euler = UP[value]
                    parent.rotation_euler = Euler((0, 0, math.radians(yaw)))
                    parent.location = (0, 0, HALF)
                    render(os.path.join(OUT, f"rest-{color}-{value}-{variant}.png"))
                    print("rendered", color, value, variant, flush=True)
        if "face" in SETS:
            # straight down on the resting die, so only the value on top shows: the die boxes and the face pickers of the play screens
            # (assets/dice/face-N, js/dice-faces.js). No ground shadow; the overhead light's square mirror image is kept off the top face.
            cam = sc.camera
            cam.location = (0, 0, 2 * HALF + 4.93)  # a perspective lens, so the reflections shift across the face; the sides stay out of sight
            cam.rotation_euler = Euler((0, 0, 0))
            sc.view_settings.exposure = 0.3
            skin = cube.data.materials[0].node_tree.nodes["Principled BSDF"]  # a little satin, so the glow has no hard edge
            skin.inputs["Roughness"].default_value, skin.inputs["Coat Roughness"].default_value = 0.2, 0.22
            sheen = bpy.data.lights.new("sheen", "AREA")  # the soft glow the top face mirrors, up and to the left
            sheen.size, sheen.energy, sheen.color = 2.2, 28, (1.0, 0.97, 0.92)
            sheen.shape = "DISK"
            lamp = bpy.data.objects.new("sheen", sheen)
            bpy.context.collection.objects.link(lamp)
            lamp.location = (-1.25, 1.25, 8.5)
            lamp.rotation_euler = (Vector((0, 0, 2.0)) - lamp.location).to_track_quat("-Z", "Y").to_euler()
            bpy.data.objects["catcher"].hide_render = True
            for name in ("top", "key", "fill"):  # their mirror images are hard shapes on a face seen straight on
                bpy.data.objects[name].visible_glossy = False
            for value in range(1, 7):
                if ONLY and value != ONLY:
                    continue
                cube.rotation_euler = UP[value]
                paint.rotation_euler = UP[value]
                paint.location = (0, 0, -0.055)  # the paint sits below the face, so each pip shows the wall of its dimple
                parent.rotation_euler = Euler((0, 0, 0))
                parent.location = (0, 0, HALF)
                render(os.path.join(OUT, f"face-{value}.png"))
                print("rendered face", color, value, flush=True)
        if "tumble" in SETS:
            aim(sc, "tumble")
            rnd = random.Random(7)
            sc.render.use_motion_blur = True
            sc.render.motion_blur_shutter = 0.6
            for n in range(8):
                if ONLY and n >= ONLY:
                    continue
                a0 = Euler((rnd.uniform(0, 6.28), rnd.uniform(0, 6.28), rnd.uniform(0, 6.28)))
                a1 = Euler((a0.x + rnd.uniform(0.9, 1.4), a0.y + rnd.uniform(0.7, 1.2), a0.z + rnd.uniform(0.5, 1.1)))
                lift = 1.0 + 0.55 + rnd.uniform(0.0, 1.0)
                for o in (cube, paint):
                    o.rotation_euler = Euler((0, 0, 0))
                parent.rotation_euler = a0
                parent.location = (rnd.uniform(-0.25, 0.25), 0, lift)
                parent.keyframe_insert("rotation_euler", frame=1)
                parent.rotation_euler = a1
                parent.keyframe_insert("rotation_euler", frame=2)
                sc.frame_set(1)
                render(os.path.join(OUT, f"tumble-{color}-{n}.png"))
                print("rendered tumble", color, n, flush=True)
                parent.animation_data_clear()


main()
