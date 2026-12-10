# Race track backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-track, the seventh).
# A strip of mown turf for the horse-race lanes: green grass with fine mown stripes, a white start line at the left
# and a black-and-white checkered finish at the right. The lane stretches it (background 100% 100%), so it is a
# long, thin frame: rendered at 1400 by 100 px (and 2800 by 200 px with hd), top-down, orthographic. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/track-backdrop.py -- assets/track/bg-track-1400.png
#                          blender -b --python tools/assets/track-backdrop.py -- assets/track/bg-track-2800.png hd
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/track/bg-track-1400.png'))
W, H = (2800, 200) if HD else (1400, 100)
LEN = 40.0
THK = LEN / 14.0  # the strip's height, so the 14 to 1 frame is not distorted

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
scene.view_settings.view_transform = 'Standard'  # Filmic lifts the greens; Standard keeps the turf colours
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.1, 0.07, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5

# the turf: a green colour ramp over fine noise, with mown stripes from a wave texture
turf = bpy.data.materials.new('turf')
turf.use_nodes = True
nt = turf.node_tree
nd = nt.nodes
bsdf = nd['Principled BSDF']
bsdf.inputs['Roughness'].default_value = 0.85
coord = nd.new('ShaderNodeTexCoord')
noise = nd.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 90.0
noise.inputs['Detail'].default_value = 8.0
ramp = nd.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color = (0.006, 0.12, 0.06, 1.0)
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[1].color = (0.02, 0.24, 0.12, 1.0)
ramp.color_ramp.elements[1].position = 1.0
nt.links.new(coord.outputs['Object'], noise.inputs['Vector'])
nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
wave = nd.new('ShaderNodeTexWave')
wave.wave_type = 'BANDS'
wave.bands_direction = 'X'
wave.inputs['Scale'].default_value = 16.0
wave.inputs['Distortion'].default_value = 0.0
mix = nd.new('ShaderNodeMixRGB')
mix.blend_type = 'MULTIPLY'
mix.inputs['Fac'].default_value = 1.0
nt.links.new(wave.outputs['Fac'], mix.inputs['Color2'])  # stripe brightness, a grey band
mix.inputs['Color2'].default_value = (1, 1, 1, 1)
nt.links.new(ramp.outputs['Color'], mix.inputs['Color1'])
nt.links.new(coord.outputs['Object'], wave.inputs['Vector'])
stripe = nd.new('ShaderNodeMath')
stripe.operation = 'MULTIPLY_ADD'
stripe.inputs[1].default_value = 0.14
stripe.inputs[2].default_value = 0.9
nt.links.new(wave.outputs['Fac'], stripe.inputs[0])
nt.links.new(stripe.outputs['Value'], mix.inputs['Color2'])
nt.links.new(mix.outputs['Color'], bsdf.inputs['Base Color'])

bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
turf_obj = bpy.context.active_object
turf_obj.scale = (LEN, THK, 1)
turf_obj.data.materials.append(turf)

# the finish: a black and white checker strip on the right, three units wide
check = bpy.data.materials.new('checker')
check.use_nodes = True
cn = check.node_tree
cnd = cn.nodes
cb = cnd['Principled BSDF']
cb.inputs['Roughness'].default_value = 0.5
ck = cnd.new('ShaderNodeTexChecker')
ck.inputs['Scale'].default_value = 8.0
ck.inputs['Color1'].default_value = (0.95, 0.95, 0.92, 1.0)
ck.inputs['Color2'].default_value = (0.04, 0.04, 0.04, 1.0)
cn.links.new(ck.outputs['Color'], cb.inputs['Base Color'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(LEN / 2 - 1.5, 0, 0.01))
fin = bpy.context.active_object
fin.scale = (3.0, THK, 1)
fin.data.materials.append(check)

# the start line: a thin white band at the left
white = bpy.data.materials.new('white')
white.use_nodes = True
wb = white.node_tree.nodes['Principled BSDF']
wb.inputs['Base Color'].default_value = (0.96, 0.96, 0.92, 1.0)
wb.inputs['Emission Color'].default_value = (0.96, 0.96, 0.92, 1.0)
wb.inputs['Emission Strength'].default_value = 0.5
bpy.ops.mesh.primitive_plane_add(size=1, location=(-LEN / 2 + 1.2, 0, 0.02))
line = bpy.context.active_object
line.scale = (0.22, THK, 1)
line.data.materials.append(white)

# light and a top-down orthographic camera that frames the strip exactly
bpy.ops.object.light_add(type='SUN', location=(0, 0, 10))
sun = bpy.context.active_object
sun.data.energy = 3.5
sun.rotation_euler = (0.2, 0.0, 0.0)
bpy.ops.object.camera_add(location=(0.0, 0.0, 20.0), rotation=(0.0, 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = LEN
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
