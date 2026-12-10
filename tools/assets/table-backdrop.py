# Table felt backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-table, the fifth).
# A top-down view of green velvet cloth: a weave bump from a noise texture, a soft lamp pool over the middle and a dark
# vignette to the edges. The felt rim (wood) is painted in CSS (.felt), so the image is only the cloth.
# Rendered with Cycles at 1200 x 800 (or 2400 x 1600 with hd). Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/table-backdrop.py -- assets/table/bg-table-1200.png
#                          blender -b --python tools/assets/table-backdrop.py -- assets/table/bg-table-2400.png hd
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/table/bg-table-1200.png'))
W, H = (2400, 1600) if HD else (1200, 800)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 192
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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.01, 0.03, 0.02, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.3

# the cloth: green velvet with a fine weave bump and a sheen
cloth = bpy.data.materials.new('cloth')
cloth.use_nodes = True
nt = cloth.node_tree
nodes = nt.nodes
bsdf = nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.02, 0.17, 0.12, 1.0)
bsdf.inputs['Roughness'].default_value = 0.92
bsdf.inputs['Sheen Weight'].default_value = 0.55
bsdf.inputs['Sheen Tint'].default_value = (0.4, 0.9, 0.7, 1.0)
noise = nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 420.0
noise.inputs['Detail'].default_value = 12.0
noise.inputs['Roughness'].default_value = 0.6
bump = nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 0.5
bump.inputs['Distance'].default_value = 0.05
nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])

bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
bpy.context.active_object.data.materials.append(cloth)

# a soft lamp pool over the middle of the table
bpy.ops.object.light_add(type='AREA', location=(0.0, 0.0, 13.0))
lamp = bpy.context.active_object
lamp.data.energy = 700
lamp.data.size = 9
lamp.data.color = (1.0, 0.92, 0.72)

# a top-down orthographic camera, the cloth across the picture
bpy.ops.object.camera_add(location=(0.0, 0.0, 20.0), rotation=(0.0, 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 24.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
