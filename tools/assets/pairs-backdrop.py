# Pairs backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-pairs, the twentieth).
# A maroon card table under a warm pool of light: a spherical gradient for the light, and faint diagonal bands in the
# cloth for the weave. Landscape 3 by 2 at 1200 by 800 (2400 by 1600 with hd), straight on and orthographic.
# Rendered with Cycles, no lamps: everything is emissive. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/pairs-backdrop.py -- assets/pairs/bg-pairs-1200.png
#                          blender -b --python tools/assets/pairs-backdrop.py -- assets/pairs/bg-pairs-2400.png hd
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/pairs/bg-pairs-1200.png'))
W, H = (2400, 1600) if HD else (1200, 800)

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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.01, 0.02, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.2

# the cloth: a spherical light pool at the centre, a dark maroon edge, and faint diagonal weave bands
cloth = bpy.data.materials.new('cloth')
cloth.use_nodes = True
nt = cloth.node_tree
nd = nt.nodes
nd.clear()
out = nd.new('ShaderNodeOutputMaterial')
texc = nd.new('ShaderNodeTexCoord')
mapping = nd.new('ShaderNodeMapping')
mapping.inputs['Location'].default_value = (-0.5, -0.5, 0.0)  # moves the pool's centre to the middle of the plane
grad = nd.new('ShaderNodeTexGradient')
grad.gradient_type = 'SPHERICAL'
pool = nd.new('ShaderNodeValToRGB')
pc = pool.color_ramp
pc.elements[0].position = 0.0
pc.elements[0].color = (0.025, 0.004, 0.012, 1.0)
pc.elements[1].position = 1.0
pc.elements[1].color = (0.30, 0.07, 0.14, 1.0)
for pos, col in ((0.35, (0.10, 0.02, 0.05, 1.0)), (0.7, (0.20, 0.04, 0.09, 1.0))):
    e = pc.elements.new(pos)
    e.color = col
wave = nd.new('ShaderNodeTexWave')
wave.wave_type = 'BANDS'
wave.bands_direction = 'DIAGONAL'
wave.inputs['Scale'].default_value = 60.0
wave.inputs['Distortion'].default_value = 0.0
mul = nd.new('ShaderNodeMixRGB')
mul.blend_type = 'MULTIPLY'
mul.inputs['Fac'].default_value = 0.22
emis = nd.new('ShaderNodeEmission')
emis.inputs['Strength'].default_value = 1.0
nt.links.new(texc.outputs['Generated'], mapping.inputs['Vector'])
nt.links.new(mapping.outputs['Vector'], grad.inputs['Vector'])
nt.links.new(grad.outputs['Fac'], pool.inputs['Fac'])
nt.links.new(pool.outputs['Color'], mul.inputs['Color1'])
nt.links.new(wave.outputs['Color'], mul.inputs['Color2'])
nt.links.new(mul.outputs['Color'], emis.inputs['Color'])
nt.links.new(emis.outputs['Emission'], out.inputs['Surface'])

bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
plane = bpy.context.active_object
plane.scale = (12.0, 8.0, 1.0)
plane.data.materials.append(cloth)

# the camera: straight on and orthographic, the frame 3 by 2 (ortho scale is the width)
bpy.ops.object.camera_add(location=(0.0, -20.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 12.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
