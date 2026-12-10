# Breaker backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-breaker, the seventeenth).
# A retro sunset: a violet sky that warms towards the horizon, a large sun cut by horizontal bars, and a dark floor below
# the horizon. The breaker's blocks sit in front of it. Straight on and orthographic at 720 by 1080 (1440 by 2160 with hd).
# Rendered with Cycles, no lamps: everything is emissive. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/breaker-backdrop.py -- assets/breaker/bg-breaker-720.png
#                          blender -b --python tools/assets/breaker-backdrop.py -- assets/breaker/bg-breaker-1440.png hd
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/breaker/bg-breaker-720.png'))
W, H = (1440, 2160) if HD else (720, 1080)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.01, 0.05, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.2


def emit_mat(name, colour, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Emission Color'].default_value = colour
    p.inputs['Emission Strength'].default_value = strength
    return m


# the sky: a vertical gradient, warm pink at the horizon (bottom) to deep violet at the top
sky = bpy.data.materials.new('sky')
sky.use_nodes = True
nt = sky.node_tree
nd = nt.nodes
nd.clear()
out = nd.new('ShaderNodeOutputMaterial')
texc = nd.new('ShaderNodeTexCoord')
sep = nd.new('ShaderNodeSeparateXYZ')
ramp = nd.new('ShaderNodeValToRGB')
cr = ramp.color_ramp
cr.elements[0].position = 0.0
cr.elements[0].color = (0.42, 0.09, 0.42, 1.0)
cr.elements[1].position = 1.0
cr.elements[1].color = (0.02, 0.01, 0.06, 1.0)
for pos, col in ((0.3, (0.16, 0.03, 0.40, 1.0)), (0.6, (0.07, 0.02, 0.22, 1.0))):
    e = cr.elements.new(pos)
    e.color = col
emis = nd.new('ShaderNodeEmission')
nt.links.new(texc.outputs['Generated'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Y'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], emis.inputs['Color'])
nt.links.new(emis.outputs['Emission'], out.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
skyp = bpy.context.active_object
skyp.scale = (7.2, 10.8, 1.0)
skyp.data.materials.append(sky)

# the sun: a warm disc at the horizon, centre (0, -3.0), radius 2.4 units
sun = emit_mat('sun', (1.0, 0.6, 0.3, 1.0), 0.7)
bpy.ops.mesh.primitive_cylinder_add(radius=2.4, depth=0.05, location=(0.0, 5.0, -3.0), rotation=(math.radians(90), 0, 0), vertices=96)
bpy.context.active_object.data.materials.append(sun)

# the bars across the lower sun: sky-coloured stripes that thicken towards the horizon
bar = emit_mat('bar', (0.14, 0.03, 0.30, 1.0), 0.6)
for k, (z, h) in enumerate([(-2.05, 0.03), (-2.35, 0.05), (-2.7, 0.07), (-3.1, 0.09), (-3.55, 0.11), (-4.05, 0.13)]):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.0, 4.5, z))
    o = bpy.context.active_object
    o.scale = (4.8, 0.1, h)
    o.data.materials.append(bar)

# the floor: dark violet below the horizon, in front of the sun's lower edge (smaller y is nearer the camera)
floor = emit_mat('floor', (0.05, 0.015, 0.16, 1.0), 0.5)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0.0, 4.8, -4.3), rotation=(math.radians(90), 0, 0))
f = bpy.context.active_object
f.scale = (7.2, 2.2, 1.0)
f.data.materials.append(floor)

# the camera: straight on and orthographic, the frame 2 by 3
bpy.ops.object.camera_add(location=(0.0, -20.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 10.8
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
