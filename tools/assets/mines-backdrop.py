# Mines backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-mines, the third).
# A square field of dark stone slabs seen from above, with thin violet seams between them, a warm lantern light over the middle and
# a few sparks in the corners. The grid of tiles sits on top, so the picture stays dark enough for the tiles to read.
# Rendered with Cycles at 800 x 800 (or 1600 x 1600 with hd) with the camera straight down. Deterministic (hashed heights).
#
# Run from the repo root:  blender -b --python tools/assets/mines-backdrop.py -- assets/mines/bg-mines-800.png
#                          blender -b --python tools/assets/mines-backdrop.py -- assets/mines/bg-mines-1600.png hd
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/mines/bg-mines-800.png'))
S = 1600 if HD else 800

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 96
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = S
scene.render.resolution_y = S
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Filmic'
scene.view_settings.look = 'Medium High Contrast'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.03, 0.01, 0.08, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.4


def material(name, colour, roughness=0.8, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Roughness'].default_value = roughness
    if emission:
        p.inputs['Emission Color'].default_value = emission
        p.inputs['Emission Strength'].default_value = strength
    return m


def _hash(i, k):
    v = math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return v - math.floor(v)


stone = material('stone', (0.20, 0.12, 0.34, 1.0), roughness=0.75)
seam = material('seam', (0.4, 0.25, 0.8, 1.0), emission=(0.4, 0.25, 0.8, 1.0), strength=0.22)
spark = material('spark', (1.0, 0.85, 0.5, 1.0), emission=(1.0, 0.8, 0.4, 1.0), strength=8.0)

# the slabs: an 8 by 8 field, each a little different in height (hashed), with a bevel so the light catches the edges
N, P, GAP = 8, 2.0, 0.12
for i in range(N):
    for j in range(N):
        k = i * N + j
        h = 0.25 + 0.2 * _hash(k, 3)
        x = (i - (N - 1) / 2) * P
        y = (j - (N - 1) / 2) * P
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, y, h / 2))
        o = bpy.context.active_object
        o.scale = (P - GAP, P - GAP, h)
        o.data.materials.append(stone)
        bev = o.modifiers.new('bevel', 'BEVEL')
        bev.width = 0.05
        bev.segments = 3

# the seams: thin glowing bars between the slabs, along both directions
half = N * P / 2
for i in range(N + 1):
    x = i * P - half
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, 0.0, 0.02))
    o = bpy.context.active_object
    o.scale = (GAP * 0.5, N * P, 0.02)
    o.data.materials.append(seam)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, x, 0.02))
    o = bpy.context.active_object
    o.scale = (N * P, GAP * 0.5, 0.02)
    o.data.materials.append(seam)

# sparks: a few small hot points near the corners, placed by the hash
for i in range(8):
    x = (_hash(i, 5) - 0.5) * N * P * 0.9
    y = (_hash(i, 6) - 0.5) * N * P * 0.9
    if abs(x) < 4 and abs(y) < 4:
        continue  # keep the middle dark for the tiles
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07 + 0.05 * (i % 3), location=(x, y, 0.4))
    bpy.context.active_object.data.materials.append(spark)

# the lantern: a warm point light over the middle, with a cool fill from the top-left
bpy.ops.object.light_add(type='POINT', location=(0.0, 0.0, 6.5))
lamp = bpy.context.active_object
lamp.data.energy = 520
lamp.data.shadow_soft_size = 2.0
lamp.data.color = (1.0, 0.72, 0.45)
bpy.ops.object.light_add(type='AREA', location=(-9.0, 9.0, 12.0))
fill = bpy.context.active_object
fill.data.energy = 160
fill.data.size = 10
fill.data.color = (0.6, 0.6, 1.0)

# the camera: straight down, orthographic, the whole field in frame
bpy.ops.object.camera_add(location=(0.0, 0.0, 20.0), rotation=(0.0, 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = N * P + 2.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
