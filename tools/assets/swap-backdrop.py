# Swap backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-swap, the fourteenth).
# A calm underwater light: deep teal water that brightens towards the top, with a web of light caustics across it.
# The caustics are a Voronoi pattern shaped into thin bright lines and emitted, so no lamp or shadow is needed. Straight on
# and orthographic at 1200 by 800 (2400 by 1600 with hd). Rendered with Cycles. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/swap-backdrop.py -- assets/swap/bg-swap-1200.png
#                          blender -b --python tools/assets/swap-backdrop.py -- assets/swap/bg-swap-2400.png hd
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/swap/bg-swap-1200.png'))
W, H = (2400, 1600) if HD else (1200, 800)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 64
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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.0, 0.02, 0.03, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.2

# the water: a dark teal base, and caustic rings from a Voronoi pattern, mixed between two emissions
water = bpy.data.materials.new('water')
water.use_nodes = True
nt = water.node_tree
nd = nt.nodes
nd.clear()
out = nd.new('ShaderNodeOutputMaterial')
texc = nd.new('ShaderNodeTexCoord')
vor = nd.new('ShaderNodeTexVoronoi')
vor.feature = 'F1'
vor.inputs['Scale'].default_value = 6.0
vor2 = nd.new('ShaderNodeTexVoronoi')
vor2.feature = 'F2'
vor2.inputs['Scale'].default_value = 6.0
edge = nd.new('ShaderNodeMath')
edge.operation = 'SUBTRACT'  # F2 minus F1 is near zero along the cell edges: those are the caustic lines
ramp = nd.new('ShaderNodeValToRGB')
cr = ramp.color_ramp
cr.elements[0].position = 0.0
cr.elements[0].color = (1.0, 1.0, 1.0, 1.0)
cr.elements[1].position = 0.035
cr.elements[1].color = (0.0, 0.0, 0.0, 1.0)
base = nd.new('ShaderNodeEmission')
base.inputs['Color'].default_value = (0.01, 0.09, 0.11, 1.0)
base.inputs['Strength'].default_value = 1.0
light = nd.new('ShaderNodeEmission')
light.inputs['Color'].default_value = (0.55, 1.0, 0.92, 1.0)
light.inputs['Strength'].default_value = 0.22
mix = nd.new('ShaderNodeMixShader')
# warp the cell coordinates with a noise field, so the caustic edges wander like light on water, not a net
noise = nd.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 2.5
noise.inputs['Detail'].default_value = 3.0
scale_v = nd.new('ShaderNodeVectorMath')
scale_v.operation = 'SCALE'
scale_v.inputs['Scale'].default_value = 0.35
warp = nd.new('ShaderNodeVectorMath')
warp.operation = 'ADD'
nt.links.new(texc.outputs['Object'], noise.inputs['Vector'])
nt.links.new(noise.outputs['Color'], scale_v.inputs[0])
nt.links.new(texc.outputs['Object'], warp.inputs[0])
nt.links.new(scale_v.outputs['Vector'], warp.inputs[1])
nt.links.new(warp.outputs['Vector'], vor.inputs['Vector'])
nt.links.new(warp.outputs['Vector'], vor2.inputs['Vector'])
nt.links.new(vor2.outputs['Distance'], edge.inputs[0])
nt.links.new(vor.outputs['Distance'], edge.inputs[1])
nt.links.new(edge.outputs['Value'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], mix.inputs['Fac'])
nt.links.new(base.outputs['Emission'], mix.inputs[1])
nt.links.new(light.outputs['Emission'], mix.inputs[2])
nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])

bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0), rotation=(3.14159265 / 2, 0, 0))
plane = bpy.context.active_object
plane.scale = (15.0, 10.0, 1.0)
plane.data.materials.append(water)

# the camera: straight on and orthographic, 3 to 2
bpy.ops.object.camera_add(location=(0.0, -20.0, 0.0), rotation=(3.14159265 / 2, 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 15.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
