# Builds the die: an ivory cube with gold bevelled edges and violet gem pips, lit like a studio product shot. It renders two pictures
# of each face value (six values, so twelve 384 px PNGs with transparent backgrounds):
#   assets/dice/die-N.png  the three-quarter view, for the lobby tiles (the die reads as a solid object);
#   assets/dice/face-N.png the head-on top face, for the play screens (only the value on top shows, so a roll reads at a glance).
# The head-on picture hides the pips of the other faces, so no side pip shows past the outline of the top face.
# Art lane, 2026-11-29 (the owner asked for dice that look more like dice). Run with Python that has the bpy package installed, for example:
#   python tools/assets/die.py        (bpy 5.x; Cycles renders on the CPU, a 384 px frame takes a few seconds)
import os

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "..", "..", "assets", "dice")
SIZE = int(os.environ.get("DIE_PX", "384"))
SAMPLES = int(os.environ.get("DIE_SAMPLES", "96"))
HALF = 1.0  # the cube is 2 units on a side

# Pips on each face, as (x, y) in the face's own frame, scaled by HALF * 0.56.
P = 0.5
PIPS = {
    1: [(0, 0)],
    2: [(-P, -P), (P, P)],
    3: [(-P, -P), (0, 0), (P, P)],
    4: [(-P, -P), (P, -P), (-P, P), (P, P)],
    5: [(-P, -P), (P, -P), (0, 0), (-P, P), (P, P)],
    6: [(-P, -P), (P, -P), (-P, 0), (P, 0), (-P, P), (P, P)],
}
# The outward normal of each value's face, before the die is turned. Opposite faces add up to 7.
NORMAL = {
    1: Vector((0, 0, 1)),
    6: Vector((0, 0, -1)),
    2: Vector((1, 0, 0)),
    5: Vector((-1, 0, 0)),
    3: Vector((0, 1, 0)),
    4: Vector((0, -1, 0)),
}
# The in-face axes (u, v) for each value's pips, so the pattern sits the right way up on that face.
FRAME = {
    1: (Vector((1, 0, 0)), Vector((0, 1, 0))),
    6: (Vector((1, 0, 0)), Vector((0, -1, 0))),
    2: (Vector((0, -1, 0)), Vector((0, 0, 1))),
    5: (Vector((0, 1, 0)), Vector((0, 0, 1))),
    3: (Vector((1, 0, 0)), Vector((0, 0, 1))),
    4: (Vector((-1, 0, 0)), Vector((0, 0, 1))),
}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, color, roughness, metallic=0.0, specular=0.5, sss=0.0, coat=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True  # bpy 5 deprecates this for new materials; it still works
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Specular IOR Level"].default_value = specular
    if sss:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        bsdf.inputs["Subsurface Radius"].default_value = (0.8, 0.5, 0.3)
    if coat:
        # A clear lacquer over the ivory and the pips: the wet, glossy look of a good die.
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.06
    return mat


IVORY = material("Ivory", (0.97, 0.90, 0.72), 0.30, specular=0.6, sss=0.05, coat=0.45)
VIOLET = material("Violet pip", (0.13, 0.04, 0.30), 0.14, specular=0.9, coat=0.5)
GOLD = material("Gold edge", (1.0, 0.80, 0.42), 0.16, metallic=1.0)

# 1. The body: a cube with its edges rounded, so the bevel catches the key light along every edge.
bpy.ops.mesh.primitive_cube_add(size=2 * HALF)
body = bpy.context.active_object
body.name = "Die body"
bev = body.modifiers.new("Bevel", "BEVEL")
bev.width = 0.20
bev.segments = 6
bev.limit_method = "ANGLE"
bpy.ops.object.shade_smooth()
bpy.ops.object.shade_auto_smooth()  # Blender 4.1 and later: a smooth-by-angle modifier keeps the flat faces flat
bpy.ops.object.modifier_apply(modifier="Bevel")
# The flat faces stay ivory and the rounded edges turn to gold: a polygon whose normal is not along an axis is a bevel face.
body.data.materials.append(IVORY)
body.data.materials.append(GOLD)
for poly in body.data.polygons:
    n = poly.normal
    poly.material_index = 0 if max(abs(n.x), abs(n.y), abs(n.z)) > 0.995 else 1

# A pivot empty turns the whole die: the body and every pip are its children, so one rotation turns them together.
pivot = bpy.data.objects.new("Die", None)
bpy.context.collection.objects.link(pivot)
body.parent = pivot

# 2. The pips, one object each, kept apart so the play picture can hide the faces that are not on top.
pips_by_value = {}
for value, pts in PIPS.items():
    n = NORMAL[value]
    u, v = FRAME[value]
    pips_by_value[value] = []
    for (x, y) in pts:
        centre = n * (HALF - 0.02) + u * (x * HALF * 0.56) + v * (y * HALF * 0.56)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.19, segments=48, ring_count=24, location=centre)
        pip = bpy.context.active_object
        pip.name = f"Pip {value}"
        pip.data.materials.append(VIOLET)
        for poly in pip.data.polygons:
            poly.use_smooth = True
        # Flatten each pip along its face normal, so it is a lens set into the face and not a ball.
        pip.rotation_mode = "QUATERNION"
        pip.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(n)
        pip.scale = (1.0, 1.0, 0.45)
        pip.parent = pivot
        pips_by_value[value].append(pip)

# 3. The studio: a warm amber sky that lights the gold edges, a key light from above, a violet rim and a soft fill. The film is transparent,
#    so the sky shows only in the reflections.
world = bpy.data.worlds.new("Studio")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.62, 0.42, 0.22, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8


def light(name, kind, loc, energy, color, size=3.0):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    data.color = color
    if kind == "AREA":
        data.size = size
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return obj


light("Key", "AREA", (2.5, -3.5, 7.0), 1300, (1.0, 0.92, 0.78), size=6.0)
light("Rim", "AREA", (-4.5, 3.5, 3.5), 700, (0.72, 0.48, 1.0), size=4.0)
light("Fill", "AREA", (0.5, -6.0, 2.0), 220, (1.0, 0.96, 0.9), size=7.0)

# The three-quarter camera (the lobby picture): looks down onto the top face, so the value on top reads at once.
cam_data = bpy.data.cameras.new("Camera")
cam_data.lens = 58
cam = bpy.data.objects.new("Camera", cam_data)
bpy.context.collection.objects.link(cam)
cam.location = (0.0, -3.5, 5.3)
cam.rotation_euler = (Vector((0, 0, 0)) - Vector(cam.location)).to_track_quat("-Z", "Y").to_euler()

# The head-on camera (the play picture): orthographic and straight down, so only the top face shows.
head_data = bpy.data.cameras.new("Head-on")
head_data.type = "ORTHO"
head_data.ortho_scale = 2.75
head_cam = bpy.data.objects.new("Head-on", head_data)
bpy.context.collection.objects.link(head_cam)
head_cam.location = (0.0, 0.0, 9.0)  # the default camera looks down the -Z axis, so no rotation is needed

# 4. Render settings: Cycles on the CPU, a transparent film so a picture drops onto any tile, and the denoiser.
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = SIZE
scene.render.resolution_y = SIZE
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.compression = 60
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "None"
scene.view_settings.exposure = -0.35

os.makedirs(OUT_DIR, exist_ok=True)
for value in range(1, 7):
    # Turn the die so this value's face points up (+Z); the pips on that face are its pattern.
    pivot.rotation_mode = "QUATERNION"
    pivot.rotation_quaternion = NORMAL[value].rotation_difference(Vector((0, 0, 1)))

    # The lobby picture: every pip shows, from the three-quarter view.
    for pips in pips_by_value.values():
        for pip in pips:
            pip.hide_render = False
    scene.camera = cam
    scene.render.filepath = os.path.join(OUT_DIR, f"die-{value}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", scene.render.filepath)

    # The play picture: only this value's pips show, so no pip of another face can bulge past the outline of the top face.
    for other, pips in pips_by_value.items():
        for pip in pips:
            pip.hide_render = other != value
    scene.camera = head_cam
    scene.render.filepath = os.path.join(OUT_DIR, f"face-{value}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", scene.render.filepath)
