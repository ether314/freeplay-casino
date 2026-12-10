# Keno backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-keno, the fourth).
# A dark teal stage with a glass draw globe in the upper left, holding a cluster of lit balls, and a few balls resting in the lower
# corners. A warm spot lights the globe; the middle of the stage stays dark for the number board. Rendered with Cycles at 1000 x 800
# (or 2000 x 1600 with hd), camera front-on. Deterministic (hashed ball positions).
#
# Run from the repo root:  blender -b --python tools/assets/keno-backdrop.py -- assets/keno/bg-keno-1000.png
#                          blender -b --python tools/assets/keno-backdrop.py -- assets/keno/bg-keno-2000.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/keno/bg-keno-1000.png'))
W, H = (2000, 1600) if HD else (1000, 800)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 192
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Filmic'
scene.view_settings.look = 'Medium High Contrast'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.06, 0.06, 1.0)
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


teal = material('teal', (0.02, 0.09, 0.09, 1.0), roughness=0.7)
ball_cols = [(0.95, 0.85, 0.45, 1.0), (0.45, 0.95, 0.80, 1.0), (1.0, 0.55, 0.35, 1.0), (0.85, 0.80, 1.0, 1.0)]
balls = [material(f'ball{k}', c, roughness=0.25, emission=c, strength=0.9) for k, c in enumerate(ball_cols)]

# the stage: a dark teal floor
bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, 0))
bpy.context.active_object.data.materials.append(teal)

# the draw globe: glass, upper left, with a cluster of lit balls inside
glass = bpy.data.materials.new('glass')
glass.use_nodes = True
gn = glass.node_tree.nodes
gn.clear()
out = gn.new('ShaderNodeOutputMaterial')
gl = gn.new('ShaderNodeBsdfGlass')
gl.inputs['IOR'].default_value = 1.45
gl.inputs['Roughness'].default_value = 0.02
glass.node_tree.links.new(gl.outputs['BSDF'], out.inputs['Surface'])
globe_c = Vector((-3.6, 0.0, 3.4))
bpy.ops.mesh.primitive_uv_sphere_add(radius=2.6, location=globe_c, segments=64, ring_count=32)
globe = bpy.context.active_object
globe.data.materials.append(glass)
for k in range(12):
    d = Vector((_hash(k, 7) - 0.5, _hash(k, 8) - 0.5, _hash(k, 9) - 0.5)).normalized() * 1.6 * _hash(k, 10)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.42, location=globe_c + d)
    bpy.context.active_object.data.materials.append(balls[k % len(balls)])

# no loose balls: the number board covers the stage, and a lit ball behind a cell drops the cell's text contrast below AA

# lights: a warm spot on the globe from above and a cool fill from the front-left
bpy.ops.object.light_add(type='SPOT', location=(-6.0, -4.0, 16.0))
spot = bpy.context.active_object
spot.data.energy = 1500
spot.data.spot_size = math.radians(40)
spot.data.spot_blend = 0.9
spot.data.color = (1.0, 0.85, 0.6)
spot.rotation_euler = (math.radians(20), 0.0, math.radians(-25))
bpy.ops.object.light_add(type='AREA', location=(-10.0, -12.0, 9.0))
fill = bpy.context.active_object
fill.data.energy = 120
fill.data.size = 10
fill.data.color = (0.6, 0.9, 1.0)

# the camera: front-on, orthographic, the stage across the picture
bpy.ops.object.camera_add(location=(0.0, -30.0, 9.0), rotation=(math.radians(72), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 20.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
