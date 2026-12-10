# Penalty pitch backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-pitch, the ninth).
# The turf of the penalty pitch seen from above: mown stripes, a white goal line at the top, the goal area and the penalty box,
# drawn where bg-pitch.svg (1200 by 400) draws them, so the game's own ball and keeper sit on the same lines. The stage
# stretches it to its box (100% by 100%). Rendered top-down with Cycles at 1500 x 500 (or 3000 x 1000 with hd). Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/pitch-backdrop.py -- assets/pitch/bg-pitch-1500.png
#                          blender -b --python tools/assets/pitch-backdrop.py -- assets/pitch/bg-pitch-3000.png hd
#                          blender -b --python tools/assets/pitch-backdrop.py -- assets/pitch/bg-pitch-400.png size=400x135
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
SIZE = next((a[5:] for a in argv if a.startswith('size=')), None)  # size=400x135: render at the stage's own box (queue 149)
OUT = os.path.abspath(next((a for a in argv if a != 'hd' and not a.startswith('size=')), 'assets/pitch/bg-pitch-1500.png'))
W, H = (3000, 1000) if HD else (1500, 500)
if SIZE:
    W, H = (int(v) for v in SIZE.split('x'))
SVG_W, SVG_H = 1200.0, 400.0
WORLD_W, WORLD_H = 60.0, 20.0


def to_world(px, py):
    """svg pixel (1200 by 400, y down) to world units, so the lines land where the svg draws them."""
    return Vector((px / SVG_W * WORLD_W - WORLD_W / 2, WORLD_H / 2 - py / SVG_H * WORLD_H, 0.0))


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 96
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'  # keeps the svg's turf greens
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.05, 0.03, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5

# the turf: green with mown stripes from a wave texture, darker towards the bottom edge
turf = bpy.data.materials.new('turf')
turf.use_nodes = True
nt = turf.node_tree
nd = nt.nodes
bsdf = nd['Principled BSDF']
bsdf.inputs['Roughness'].default_value = 0.9
coord = nd.new('ShaderNodeTexCoord')
wave = nd.new('ShaderNodeTexWave')
wave.wave_type = 'BANDS'
wave.bands_direction = 'X'
wave.inputs['Scale'].default_value = 20.0
wave.inputs['Distortion'].default_value = 0.0
ramp = nd.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color = (0.024, 0.21, 0.075, 1.0)
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[1].color = (0.032, 0.28, 0.100, 1.0)
ramp.color_ramp.elements[1].position = 1.0
nt.links.new(coord.outputs['Object'], wave.inputs['Vector'])
nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
pitch = bpy.context.active_object
pitch.scale = (WORLD_W, WORLD_H, 1)
pitch.data.materials.append(turf)

white = bpy.data.materials.new('white')
white.use_nodes = True
wb = white.node_tree.nodes['Principled BSDF']
wb.inputs['Base Color'].default_value = (1.0, 1.0, 0.97, 1.0)
wb.inputs['Roughness'].default_value = 0.5
wb.inputs['Emission Color'].default_value = (0.9, 0.9, 0.86, 1.0)
wb.inputs['Emission Strength'].default_value = 0.4


def line(p1, p2, width_px=5.0):
    """A white strip from p1 to p2 (svg pixels), about width_px svg pixels wide."""
    a, b = to_world(*p1), to_world(*p2)
    mid = (a + b) / 2
    d = b - a
    length = d.length
    ang = math.atan2(d.y, d.x)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(mid.x, mid.y, 0.02))
    o = bpy.context.active_object
    o.scale = (length / 2 + 0.05, width_px / SVG_H * WORLD_H / 2, 1)
    o.rotation_euler = (0, 0, ang)
    o.data.materials.append(white)


# the goal line along the top, then the goal area and the penalty box, as in bg-pitch.svg
line((0, 10), (1200, 10), 5)
line((460, 10), (436, 52), 4)
line((436, 52), (764, 52), 4)
line((764, 52), (740, 10), 4)
line((230, 10), (130, 214), 4)
line((130, 214), (1070, 214), 4)
line((1070, 214), (970, 10), 4)

# light from above and a top-down orthographic camera that frames the whole pitch
bpy.ops.object.light_add(type='AREA', location=(0.0, 0.0, 30.0))
soft = bpy.context.active_object
soft.data.energy = 2400
soft.data.size = 60
soft.data.color = (1.0, 0.97, 0.88)
bpy.ops.object.camera_add(location=(0.0, 0.0, 30.0), rotation=(0.0, 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = WORLD_W
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
