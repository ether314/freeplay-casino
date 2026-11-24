# Roulette wheel for the lobby tile (art lane, 2026-11-24): a European wheel of 37 pockets (0 green, reds and blacks in the real
# order), a gold rim and a gold hub, rendered with Cycles as a transparent 384 x 384 picture from a little above the wheel, so the
# pockets read as a 3D wheel. The Roulette tiles show it in place of the flat CSS wheel (js/lobby.js, artRoulette).
#
# Run from the repo root:   blender -b --python tools/assets/roulette-wheel.py -- assets/machine/roulette-wheel.png
# Blender 4.0 (apt: blender). Deterministic: no random numbers, so a re-run gives the same picture.
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/roulette-wheel.png')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# the European wheel order, clockwise from 0
ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
RED = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}


def material(name, colour, metallic=0.0, roughness=0.4):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (colour[0], colour[1], colour[2], 1.0)
    p.inputs['Metallic'].default_value = metallic
    p.inputs['Roughness'].default_value = roughness
    return mat


RED_MAT = material('PocketRed', (0.78, 0.05, 0.08), roughness=0.35)
BLACK_MAT = material('PocketBlack', (0.03, 0.025, 0.035), roughness=0.4)
GREEN_MAT = material('PocketGreen', (0.04, 0.5, 0.2), roughness=0.35)
GOLD_MAT = material('Gold', (1.0, 0.68, 0.22), metallic=1.0, roughness=0.22)
BASE_MAT = material('WheelBase', (0.1, 0.05, 0.06), roughness=0.5)

# the wheel's base disc, then the rim
bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1.0, depth=0.12, location=(0.0, 0.0, -0.06))
base = bpy.context.active_object
base.data.materials.append(BASE_MAT)
bpy.ops.object.shade_smooth()

bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.07, location=(0.0, 0.0, 0.03))
rim = bpy.context.active_object
rim.data.materials.append(GOLD_MAT)
bpy.ops.object.shade_smooth()

# the 37 pockets on a ring: a shallow cylinder for each, coloured by its number, with a gold divider between them
POCKET_R = 0.78
for i, n in enumerate(ORDER):
    a = 2 * math.pi * i / len(ORDER)
    x = POCKET_R * math.cos(a)
    y = POCKET_R * math.sin(a)
    colour = GREEN_MAT if n == 0 else (RED_MAT if n in RED else BLACK_MAT)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.1, depth=0.08, location=(x, y, 0.02))
    pocket = bpy.context.active_object
    pocket.scale = (1.0, 1.0, 1.0)
    pocket.data.materials.append(colour)
    bpy.ops.object.shade_smooth()
    # a divider: a thin gold blade pointing outwards between this pocket and the next
    b = a + math.pi / len(ORDER)
    dx = 0.92 * math.cos(b)
    dy = 0.92 * math.sin(b)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(dx, dy, 0.05))
    blade = bpy.context.active_object
    blade.scale = (0.2, 0.012, 0.05)
    blade.rotation_euler = (0.0, 0.0, b + math.pi / 2)
    blade.data.materials.append(GOLD_MAT)

# the hub: a gold cone with a gold ball on top
bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.3, radius2=0.12, depth=0.16, location=(0.0, 0.0, 0.1))
hub = bpy.context.active_object
hub.data.materials.append(GOLD_MAT)
bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.1, segments=32, ring_count=16, location=(0.0, 0.0, 0.22))
ball = bpy.context.active_object
ball.data.materials.append(material('Ball', (0.95, 0.9, 0.7), metallic=0.3, roughness=0.15))
bpy.ops.object.shade_smooth()


def area(name, loc, size, energy, color):
    data = bpy.data.lights.new(name, 'AREA')
    data.size = size
    data.energy = energy
    data.color = color
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    bpy.context.collection.objects.link(obj)
    direction = Vector((0.0, 0.0, 0.0)) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return obj


world = bpy.data.worlds.new('WheelWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.06, 0.12, 0.09, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5
scene.world = world
area('Key', (-2.0, -2.0, 4.5), 3.0, 260, (1.0, 0.85, 0.6))
area('Rim', (2.6, 1.6, 2.4), 2.0, 90, (0.7, 0.8, 1.0))
area('Fill', (0.0, 0.0, 6.0), 4.0, 60, (1.0, 0.92, 0.8))

# the camera above and in front, looking down at the wheel at an angle, so the pockets stand up in perspective
cam_data = bpy.data.cameras.new('Camera')
cam_data.lens = 50
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, -2.2, 2.9)
cam.rotation_euler = (math.radians(37), 0.0, 0.0)  # looks at the origin from (0, -2.2, 2.9)
bpy.context.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 128
scene.cycles.use_denoising = False
# Standard, not AgX: AgX would bleach the reds toward pink
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = 576  # 180 css px at 3x is 540 device px: 576 keeps the render at or above the device size
scene.render.resolution_y = 576
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
