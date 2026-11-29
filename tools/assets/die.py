# Builds the ivory die: a bevelled cube with raised violet pips, lit like a studio product shot. It renders one picture per face value
# (assets/dice/die-1.png to die-6.png): each picture has the face's pips turned to the top, on a transparent background, so the tiles
# and the play screens can show the real die in place of the Unicode die glyphs. Art lane, 2026-11-29 (the owner asked for dice that look
# more like dice). Run with Python that has the bpy package installed, for example:  python tools/assets/die.py
# bpy renders with Cycles on the CPU; a 384 px frame takes a few seconds.
import math
import os

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "..", "..", "assets", "dice")
SIZE = int(os.environ.get("DIE_PX", "384"))
SAMPLES = int(os.environ.get("DIE_SAMPLES", "96"))
HALF = 1.0  # the cube is 2 units on a side

# Pips on each face, as (x, y) in the face's own plane, from -0.56 to 0.56 of the half side.
P = 0.5
PIPS = {
    1: [(0, 0)],
    2: [(-P, -P), (P, P)],
    3: [(-P, -P), (0, 0), (P, P)],
    4: [(-P, -P), (P, -P), (-P, P), (P, P)],
    5: [(-P, -P), (P, -P), (0, 0), (-P, P), (P, P)],
    6: [(-P, -P), (P, -P), (-P, 0), (P, 0), (-P, P), (P, P)],
}
# Which way each value's face points before the die is turned (opposite faces add up to 7).
NORMAL = {
    1: Vector((0, 0, 1)),
    6: Vector((0, 0, -1)),
    2: Vector((1, 0, 0)),
    5: Vector((-1, 0, 0)),
    3: Vector((0, 1, 0)),
    4: Vector((0, -1, 0)),
}
# The pip layout on each face: a 2D frame (u, v) on the face, with the outward normal.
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
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Specular IOR Level"].default_value = specular
    if coat:
        # A clear lacquer over the ivory and the pips: the wet, glossy look of a good die.
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.06
    if sss:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        bsdf.inputs["Subsurface Radius"].default_value = (0.8, 0.5, 0.3)
    return mat


IVORY = material("Ivory", (0.97, 0.90, 0.72), 0.30, specular=0.6, sss=0.05, coat=0.45)
VIOLET = material("Violet pip", (0.13, 0.04, 0.30), 0.14, specular=0.9, coat=0.5)
GOLD = material("Gold edge", (1.0, 0.80, 0.42), 0.16, metallic=1.0)

# 1. The body: a cube with its edges rounded. The bevel is wide enough to catch the key light along every edge.
bpy.ops.mesh.primitive_cube_add(size=2 * HALF)
body = bpy.context.active_object
body.name = "Die"
bev = body.modifiers.new("Bevel", "BEVEL")
bev.width = 0.20
bev.segments = 6
bev.limit_method = "ANGLE"
bpy.ops.object.shade_smooth()
bpy.ops.object.shade_auto_smooth()  # Blender 4.1 and later: a smooth-by-angle modifier keeps the flat faces flat
bpy.ops.object.modifier_apply(modifier="Bevel")
# The flat faces stay ivory and the rounded edges turn to gold: every polygon whose normal is not exactly along an axis is a bevel face.
body.data.materials.append(IVORY)
body.data.materials.append(GOLD)
for poly in body.data.polygons:
    n = poly.normal
    poly.material_index = 0 if max(abs(n.x), abs(n.y), abs(n.z)) > 0.995 else 1

# 2. The pips: a flattened gem on each pip, pressed a little into the face so it reads as a set-in stone.
pip_parts = []
for value, pts in PIPS.items():
    n = NORMAL[value]
    u, v = FRAME[value]
    for (x, y) in pts:
        centre = n * (HALF - 0.02) + u * (x * HALF * 0.56) + v * (y * HALF * 0.56)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.19, segments=48, ring_count=24, location=centre)
        pip = bpy.context.active_object
        pip.scale = (1.0, 1.0, 1.0)
        pip.data.materials.append(VIOLET)
        # Flatten each pip along its face normal, so it is a lens and not a ball.
        pip.rotation_mode = "QUATERNION"
        pip.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(n)
        pip.scale = (1.0, 1.0, 0.45)
        pip_parts.append(pip)
bpy.ops.object.shade_smooth()

# A single die object for turning: the body with its pips joined onto it, so one rotation turns the whole die.
bpy.ops.object.select_all(action="DESELECT")
for obj in [body] + pip_parts:
    obj.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
die = bpy.context.active_object
die.name = "Die with pips"

# 3. The studio: a dark velvet background that is transparent in the render, a warm key light, a violet rim and a soft fill.
world = bpy.data.worlds.new("Studio")
scene.world = world
world.use_nodes = True
# The film is transparent, so this world only lights the die: a warm amber sky, so the gold edges reflect gold and not grey.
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

cam_data = bpy.data.cameras.new("Camera")
cam_data.lens = 58
cam = bpy.data.objects.new("Camera", cam_data)
bpy.context.collection.objects.link(cam)
scene.camera = cam
cam.location = (0.0, -3.5, 5.3)  # looking down onto the top face, so the value on top reads at once
cam.rotation_euler = (Vector((0, 0, 0)) - Vector(cam.location)).to_track_quat("-Z", "Y").to_euler()

# 4. Render settings: Cycles on the CPU, a transparent film so the picture drops onto any tile, and the denoiser.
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
    # Turn the die so this value's face points up (+Z) with its pips the right way round.
    n = NORMAL[value]
    die.rotation_mode = "QUATERNION"
    die.rotation_quaternion = n.rotation_difference(Vector((0, 0, 1)))
    scene.render.filepath = os.path.join(OUT_DIR, f"die-{value}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", scene.render.filepath)
