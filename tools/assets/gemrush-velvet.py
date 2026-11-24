# Gem Rush reel window (art lane, 2026-11-23): a violet velvet panel, rendered with Cycles. A sheen shader gives the soft
# edge light that velvet has, a fine noise bump gives the weave, and a spotlight from above gives the centre glow and a dark edge.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-velvet.py -- assets/machine/reel-velvet.png
#   (the 1024 px copy for wide screens: VELVET_RES=1024 blender -b --python ... -- assets/machine/reel-velvet-1024.png, then the same GIMP grain pass)
#   (the 768 px copy for a 3x phone, which the cabinet draws 285 CSS px wide: VELVET_RES=768 blender -b --python ... -- assets/machine/reel-velvet-768.png, then the same GIMP grain pass; art lane, 2026-11-24)
# Blender 4.0 (apt: blender). Deterministic: no random numbers, so a re-run gives the same picture.
import os
import sys

import bpy

# the size in pixels: 512 for the phone (the default), 1024 for the cabinet on wider screens (VELVET_RES=1024; art lane, 2026-11-24)
RES = int(os.environ.get('VELVET_RES', '512'))

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/reel-velvet.png')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

bpy.ops.mesh.primitive_plane_add(size=2.0, location=(0.0, 0.0, 0.0))
panel = bpy.context.active_object

mat = bpy.data.materials.new('Velvet')
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out = nt.nodes.new('ShaderNodeOutputMaterial')
mix = nt.nodes.new('ShaderNodeMixShader')
mix.inputs[0].default_value = 0.55
diffuse = nt.nodes.new('ShaderNodeBsdfDiffuse')
diffuse.inputs['Color'].default_value = (0.1, 0.03, 0.24, 1.0)
sheen = nt.nodes.new('ShaderNodeBsdfSheen')
sheen.inputs['Color'].default_value = (0.4, 0.18, 0.72, 1.0)
sheen.inputs['Roughness'].default_value = 0.45

# the weave: a fine noise pushed through a bump into both shaders' normals
noise = nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 260.0
noise.inputs['Detail'].default_value = 6.0
bump = nt.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 0.14
nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'], diffuse.inputs['Normal'])
nt.links.new(bump.outputs['Normal'], sheen.inputs['Normal'])

nt.links.new(diffuse.outputs['BSDF'], mix.inputs[1])
nt.links.new(sheen.outputs['BSDF'], mix.inputs[2])
nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
panel.data.materials.append(mat)

# a near-black room, and one spotlight straight down: the centre glows and the edges fall off into dark
world = bpy.data.worlds.new('VelvetWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.01, 0.05, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5
scene.world = world

spot_data = bpy.data.lights.new('Spot', 'SPOT')
spot_data.energy = 520.0
spot_data.spot_size = 1.35
spot_data.spot_blend = 0.9
spot_data.color = (1.0, 0.86, 0.7)
spot = bpy.data.objects.new('Spot', spot_data)
spot.location = (0.0, 0.0, 3.0)
bpy.context.collection.objects.link(spot)

cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = 2.0
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, 0.0, 6.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 96
scene.cycles.use_denoising = False
# Standard, not AgX: AgX would wash the violet toward grey
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = RES
scene.render.resolution_y = RES
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
