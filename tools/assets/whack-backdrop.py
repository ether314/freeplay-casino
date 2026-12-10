# Whack backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-whack, the thirteenth).
# A night carnival booth: a striped awning in red and cream with a scalloped edge, a row of coloured bulbs under it, a
# violet wall with a soft light from the front, and a wooden counter with a gold rail along the bottom, where the moles pop
# up. Straight on and orthographic at 1200 by 800 (2400 by 1600 with hd). Rendered with Cycles. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/whack-backdrop.py -- assets/whack/bg-whack-1200.png
#                          blender -b --python tools/assets/whack-backdrop.py -- assets/whack/bg-whack-2400.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/whack/bg-whack-1200.png'))
W, H = (2400, 1600) if HD else (1200, 800)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 128
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Filmic'
scene.view_settings.look = 'Medium High Contrast'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.03, 0.01, 0.08, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5


def material(name, colour, roughness=0.7, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Roughness'].default_value = roughness
    if emission:
        p.inputs['Emission Color'].default_value = emission
        p.inputs['Emission Strength'].default_value = strength
    return m


def box(loc, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.scale = size
    o.data.materials.append(mat)
    return o


# the violet wall at the back
wall = material('wall', (0.14, 0.07, 0.30, 1.0), roughness=0.95, emission=(0.45, 0.25, 0.9, 1.0), strength=0.12)  # lit by its own glow: no lamp, so no shadows
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 4.0, 0), rotation=(math.radians(90), 0, 0))
bpy.context.active_object.data.materials.append(wall)

# the awning: red and cream stripes across the top, in front of the wall
red = material('red', (0.62, 0.06, 0.12, 1.0), roughness=0.6)  # Q9: diffuse, lit by the area light below
cream = material('cream', (0.92, 0.82, 0.62, 1.0), roughness=0.6)
bpy.ops.object.light_add(type='AREA', location=(0.0, -6.0, 9.0))
key = bpy.context.active_object
key.data.energy = 900
key.data.size = 10
key.data.color = (1.0, 0.9, 0.75)
key.rotation_euler = (math.radians(60), 0.0, 0.0)
for k in range(10):
    x = -7.5 + k * 1.5 + 0.75
    box((x, -1.0, 4.4), (0.75, 0.5, 0.6), red if k % 2 == 0 else cream)
# the scalloped edge under the awning: a half-disc per stripe, in the same colours
for k in range(10):
    x = -7.5 + k * 1.5 + 0.75
    bpy.ops.mesh.primitive_cylinder_add(radius=0.5, depth=0.3, location=(x, -1.4, 3.7), rotation=(math.radians(90), 0, 0), vertices=32)
    bpy.context.active_object.data.materials.append(red if k % 2 == 0 else cream)

# a row of coloured bulbs under the edge
bulb_cols = [(1.0, 0.85, 0.4), (1.0, 0.4, 0.75), (0.5, 0.9, 1.0)]
for k in range(19):
    x = -7.2 + k * 0.8
    col = bulb_cols[k % 3] + (1.0,)
    bulb = material(f'bulb{k}', col, emission=col, strength=4.0)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, location=(x, -1.2, 3.0), segments=16, ring_count=8)
    bpy.context.active_object.data.materials.append(bulb)

# the counter: wood along the bottom, with a gold rail on its top edge
wood = material('wood', (0.16, 0.07, 0.03, 1.0), roughness=0.55, emission=(0.16, 0.07, 0.03, 1.0), strength=0.3)
gold = material('gold', (1.0, 0.75, 0.3, 1.0), roughness=0.25, emission=(1.0, 0.7, 0.25, 1.0), strength=0.5)
box((0.0, -1.2, -4.4), (7.6, 1.6, 1.2), wood)
box((0.0, -1.8, -2.9), (7.6, 0.12, 0.12), gold)

# the camera: orthographic, straight on, the booth in frame at 3 to 2
bpy.ops.object.camera_add(location=(0.0, -20.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 15.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
