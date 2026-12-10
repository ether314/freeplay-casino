# Pegs backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-pegs, the tenth).
# The night backdrop of the Plinko board and the Pachinko board: a violet wall in the dark, a light pool from above, a warm
# pool at the bottom, coloured bokeh in the foreground (real depth of field, the wall in focus), a few glints and a vignette.
# The games draw their pins over it. Rendered with Cycles at 1200 x 1000 (2400 x 2000 with hd), perspective. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/pegs-backdrop.py -- assets/pegs/bg-pegs-1200.png
#                          blender -b --python tools/assets/pegs-backdrop.py -- assets/pegs/bg-pegs-2400.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/pegs/bg-pegs-1200.png'))
W, H = (2400, 2000) if HD else (1200, 1000)
WALL_Y = 12.0
CAM = Vector((0.0, -22.0, 0.0))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 160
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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.01, 0.05, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.4


def material(name, colour, roughness=0.9, emission=None, strength=0.0):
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


# the back wall, violet, facing the camera
wall = material('wall', (0.10, 0.05, 0.26, 1.0), roughness=0.95)
bpy.ops.mesh.primitive_plane_add(size=120, location=(0, WALL_Y, 0), rotation=(math.radians(90), 0, 0))
bpy.context.active_object.data.materials.append(wall)

# a light pool from above onto the wall, lavender
bpy.ops.object.light_add(type='SPOT', location=(0.0, -6.0, 30.0))
top = bpy.context.active_object
top.data.energy = 5200
top.data.spot_size = math.radians(48)
top.data.spot_blend = 0.85
top.data.color = (0.86, 0.76, 1.0)
top.rotation_euler = (math.radians(40), 0.0, 0.0)

# a warm pool at the bottom, low and in front
bpy.ops.object.light_add(type='AREA', location=(0.0, -12.0, -10.0))
warm = bpy.context.active_object
warm.data.energy = 380
warm.data.size = 24
warm.data.color = (1.0, 0.84, 0.5)
warm.rotation_euler = (math.radians(-70), 0.0, 0.0)

# bokeh: soft coloured discs in front of the wall, out of focus through the lens
bokeh = [(0.55, 0.95, 1.0), (1.0, 0.45, 0.76), (0.72, 0.5, 1.0), (0.4, 0.9, 1.0), (1.0, 0.45, 0.76), (0.72, 0.5, 1.0)]
for i in range(16):
    x = (_hash(i, 1) - 0.5) * 7.0
    z = (_hash(i, 2) - 0.5) * 7.0
    y = -10.0 - _hash(i, 3) * 6.0
    r = 0.12 + _hash(i, 4) * 0.4
    col = bokeh[i % len(bokeh)] + (1.0,)
    m = material(f"bokeh{i}", (0.02, 0.01, 0.05, 1.0), emission=col, strength=0.9)
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=0.02, location=(x, y, z), rotation=(math.radians(90), 0, 0), vertices=48)
    bpy.context.active_object.data.materials.append(m)

# a few glints: small warm points near the lower edge
glint = material('glint', (1.0, 0.9, 0.6, 1.0), emission=(1.0, 0.9, 0.6, 1.0), strength=12.0)
for i in range(7):
    x = (_hash(i, 7) - 0.5) * 6.0
    z = -2.5 - _hash(i, 8) * 3.5
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(x, -8.5, z), segments=12, ring_count=6)
    bpy.context.active_object.data.materials.append(glint)

# the camera: perspective, looking along +Y at the wall, the wall in focus and the bokeh blurred
bpy.ops.object.camera_add(location=CAM, rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.lens = 50
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = WALL_Y - CAM.y
cam.data.dof.aperture_fstop = 0.9
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
