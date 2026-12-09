# Dice backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; this is the first, bg-dice).
# A violet velvet dice tray seen from above at a slant: a gold-rimmed tray, a warm spotlight from above, and three lit
# dice at the bottom corners and the top right, so the middle of the picture stays dark for the game's text and dice.
# Rendered with Cycles at 1280 x 800 (or 2560 x 1600 with hd); the screen draws it with `cover`. Deterministic: no random numbers.
#
# Run from the repo root:   blender -b --python tools/assets/dice-backdrop.py -- assets/bg-dice-1280.png
#                           blender -b --python tools/assets/dice-backdrop.py -- assets/bg-dice-2560.png hd
# Blender 4.0 (apt: blender). Then tools/assets/dice-backdrop-webp.py writes the WebP copies.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/bg-dice.png'))
HD = 'hd' in argv  # hd renders 2560 x 1600, the same frame, for screens at 2 device pixels per pixel
W, H = (2560, 1600) if HD else (1280, 800)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 96
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.film_transparent = False
scene.view_settings.view_transform = 'Filmic'
scene.view_settings.look = 'Medium High Contrast'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.05, 0.02, 0.10, 1.0)
bg.inputs['Strength'].default_value = 0.4


def material(name, colour, roughness=0.5, emission=None, strength=0.0, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Roughness'].default_value = roughness
    p.inputs['Metallic'].default_value = metallic
    if emission:
        p.inputs['Emission Color'].default_value = emission
        p.inputs['Emission Strength'].default_value = strength
    return m


def add_cube(name, loc, size, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=size, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    bev = o.modifiers.new('bevel', 'BEVEL')
    bev.width = size * 0.12
    bev.segments = 4
    bpy.ops.object.shade_smooth()
    return o


# the velvet floor and the gold rim of the tray
velvet = material('velvet', (0.33, 0.10, 0.78, 1.0), roughness=0.85)
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
floor = bpy.context.active_object
floor.name = 'floor'
floor.data.materials.append(velvet)

gold = material('gold', (1.0, 0.78, 0.30, 1.0), roughness=0.2, metallic=1.0, emission=(1.0, 0.72, 0.28, 1.0), strength=0.3)
bpy.ops.mesh.primitive_torus_add(major_radius=7.6, minor_radius=0.22, location=(0, 0, 0.12))
rim = bpy.context.active_object
rim.name = 'rim'
rim.scale = (1.0, 0.62, 1.0)
rim.data.materials.append(gold)

# three lit dice: ivory, bevelled, at the bottom corners and the top right
ivory = material('ivory', (0.95, 0.92, 0.84, 1.0), roughness=0.35)
pips = material('pips', (0.55, 0.05, 0.12, 1.0), roughness=0.3)
dice = [
    ((-4.2, -2.4, 0.55), 1.1, (0.3, 0.2, 0.5)),
    ((4.6, -2.1, 0.55), 1.1, (0.7, -0.1, 1.2)),
    ((3.2, 2.8, 0.55), 1.1, (-0.2, 0.6, 2.4)),
]
# pip layouts on a face, as (u, v) in units of the face half-size: a die's six faces carry 1 to 6 pips (opposite faces sum to 7)
PIPS = {
    1: [(0, 0)],
    2: [(-0.5, 0.5), (0.5, -0.5)],
    3: [(-0.5, 0.5), (0, 0), (0.5, -0.5)],
    4: [(-0.5, 0.5), (0.5, 0.5), (-0.5, -0.5), (0.5, -0.5)],
    5: [(-0.5, 0.5), (0.5, 0.5), (0, 0), (-0.5, -0.5), (0.5, -0.5)],
    6: [(-0.5, 0.5), (0.5, 0.5), (-0.5, 0), (0.5, 0), (-0.5, -0.5), (0.5, -0.5)],
}
FACES = [  # (local normal, the two in-face axes, pip count)
    ((0, 0, 1), (1, 0, 0), (0, 1, 0), 1),
    ((0, 0, -1), (1, 0, 0), (0, 1, 0), 6),
    ((1, 0, 0), (0, 1, 0), (0, 0, 1), 2),
    ((-1, 0, 0), (0, 1, 0), (0, 0, 1), 5),
    ((0, 1, 0), (1, 0, 0), (0, 0, 1), 3),
    ((0, -1, 0), (1, 0, 0), (0, 0, 1), 4),
]


def add_die(name, loc, size, rot):
    body = add_cube(name, loc, size, ivory, rot)
    red = pips
    for normal, ua, va, count in FACES:
        n = Vector(normal)
        ua_v, va_v = Vector(ua), Vector(va)
        for (u, v) in PIPS[count]:
            pos = n * (size / 2 + 0.005) + ua_v * (u * size * 0.5) + va_v * (v * size * 0.5)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=size * 0.08, location=pos)
            pip = bpy.context.active_object
            pip.data.materials.append(red)
            pip.parent = body
            bpy.ops.object.shade_smooth()
    return body


for i, (loc, s, rot) in enumerate(dice):
    add_die(f'die{i}', loc, s, rot)

# lights: a warm spot from above, a cool fill from the back-left, and a rim light for the gold
bpy.ops.object.light_add(type='SPOT', location=(0.0, -1.5, 14.0))
spot = bpy.context.active_object
spot.data.energy = 2200
spot.data.spot_size = math.radians(48)
spot.data.spot_blend = 0.9
spot.data.color = (1.0, 0.78, 0.55)
spot.rotation_euler = (0.0, 0.0, 0.0)

bpy.ops.object.light_add(type='AREA', location=(-9.0, 9.0, 6.0))
fill = bpy.context.active_object
fill.data.energy = 260
fill.data.size = 8
fill.data.color = (0.55, 0.65, 1.0)
fill.rotation_euler = (math.radians(60), 0.0, math.radians(-40))

# the camera: a slant from the front and above, the tray filling the frame
bpy.ops.object.camera_add(location=(0.0, -15.5, 15.0))
cam = bpy.context.active_object
cam.rotation_euler = (math.radians(47), 0.0, 0.0)
cam.data.lens = 40
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
