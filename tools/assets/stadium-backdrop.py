# Stadium backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-stadium, the eighth).
# A night penalty pitch seen from the spot: a striped green pitch with the penalty box lines, a white goal at the far end,
# dark stands on both sides and four floodlight towers glowing over the top. Rendered with Cycles at 1100 x 1000
# (or 2200 x 2000 with hd), perspective. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/stadium-backdrop.py -- assets/stadium/bg-stadium-1100.png
#                          blender -b --python tools/assets/stadium-backdrop.py -- assets/stadium/bg-stadium-2200.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/stadium/bg-stadium-1100.png'))
W, H = (2200, 2000) if HD else (1100, 1000)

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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.008, 0.006, 0.03, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6


def material(name, colour, roughness=0.6, emission=None, strength=0.0):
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


# the pitch: green with mown stripes from a wave texture, and the penalty box lines
pitch = bpy.data.materials.new('pitch')
pitch.use_nodes = True
pn = pitch.node_tree.nodes
pb = pn['Principled BSDF']
pb.inputs['Roughness'].default_value = 0.9
coord = pn.new('ShaderNodeTexCoord')
wave = pn.new('ShaderNodeTexWave')
wave.wave_type = 'BANDS'
wave.bands_direction = 'Y'
wave.inputs['Scale'].default_value = 9.0
wave.inputs['Distortion'].default_value = 0.0
ramp = pn.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color = (0.025, 0.17, 0.08, 1.0)
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[1].color = (0.05, 0.29, 0.13, 1.0)
ramp.color_ramp.elements[1].position = 1.0
pitch.node_tree.links.new(coord.outputs['Object'], wave.inputs['Vector'])
pitch.node_tree.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
pitch.node_tree.links.new(ramp.outputs['Color'], pb.inputs['Base Color'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
p = bpy.context.active_object
p.scale = (60, 60, 1)
p.data.materials.append(pitch)

white = material('white', (0.92, 0.92, 0.9, 1.0), roughness=0.5, emission=(0.9, 0.9, 0.85, 1.0), strength=0.25)
# the penalty box (18 by 40 yards, scaled) and the spot, as thin white strips on the pitch
box((0, 9.5, 0.02), (18, 0.14, 0.02), white)  # the penalty box's far line
box((-9, 0.0, 0.02), (0.14, 19.5, 0.02), white)
box((9, 0.0, 0.02), (0.14, 19.5, 0.02), white)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.16, location=(0, -5.4, 0.03), segments=16, ring_count=8)
bpy.context.active_object.data.materials.append(white)

# the goal: white frame at the far end of the pitch, with a dark net behind
GOAL_Y = 9.5
for x in (-3.66, 3.66):
    box((x, GOAL_Y, 1.22), (0.12, 0.12, 1.22), white)
box((0, GOAL_Y, 2.44), (3.66, 0.12, 0.12), white)
net = material('net', (0.02, 0.03, 0.05, 1.0), roughness=0.9)
box((0, GOAL_Y + 1.0, 1.22), (3.6, 0.04, 1.2), net)

# dark stands on both sides, in tiers
stand = material('stand', (0.035, 0.03, 0.06, 1.0), roughness=0.95)
for side in (-1, 1):
    for tier in range(4):
        box((side * (22 + tier * 3.2), 10.0, 1.0 + tier * 1.4), (2.6, 36.0, 1.0 + tier * 1.4), stand)

# the floodlights: four towers with glowing heads
tower = material('tower', (0.05, 0.05, 0.06, 1.0), roughness=0.5)
glow = material('glow', (1.0, 0.95, 0.85, 1.0), roughness=0.3, emission=(1.0, 0.8, 0.5, 1.0), strength=1.6)
for x, y in ((-24, -6), (24, -6), (-24, 26), (24, 26)):
    box((x, y, 14), (0.35, 0.35, 14), tower)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.5, location=(x, y, 28.5), segments=24, ring_count=12)
    bpy.context.active_object.data.materials.append(glow)

# the camera: at the penalty spot, looking along +Y towards the goal
bpy.ops.object.light_add(type='AREA', location=(0.0, 4.0, 40.0))
floodpool = bpy.context.active_object
floodpool.data.energy = 2600
floodpool.data.size = 40
floodpool.data.color = (1.0, 0.95, 0.85)

bpy.ops.object.camera_add(location=(0.0, -30.0, 9.0), rotation=(math.radians(99), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.lens = 28
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
