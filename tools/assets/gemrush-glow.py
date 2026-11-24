# Gem Rush WIN counter glow (art lane, 2026-11-24): a soft gold glow, brightest at the centre and fading to nothing at the edges,
# rendered with Cycles as a transparent 512 x 256 picture. The WIN cell of the HUD shows it behind the amount as the coins land.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-glow.py -- assets/machine/glow-ring.png
# Blender 4.0 (apt: blender). Deterministic: no random numbers, so a re-run gives the same picture.
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/glow-ring.png')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# a flat panel the shape of the picture (2 : 1)
bpy.ops.mesh.primitive_plane_add(size=2.0, location=(0.0, 0.0, 0.0))
panel = bpy.context.active_object
panel.scale = (2.0, 1.0, 1.0)

mat = bpy.data.materials.new('WinGlow')
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out = nt.nodes.new('ShaderNodeOutputMaterial')
mix = nt.nodes.new('ShaderNodeMixShader')
transparent = nt.nodes.new('ShaderNodeBsdfTransparent')
emission = nt.nodes.new('ShaderNodeEmission')
# a strength below 1 keeps the gold out of clipping: above 1 every channel saturates and the glow reads as white
emission.inputs['Color'].default_value = (1.0, 0.7, 0.2, 1.0)
emission.inputs['Strength'].default_value = 1.0

# the falloff: a radial gradient from the centre of the panel, through a colour ramp that is white at the centre and black at the rim
coords = nt.nodes.new('ShaderNodeTexCoord')
mapping = nt.nodes.new('ShaderNodeMapping')
mapping.inputs['Location'].default_value = (-1.0, -1.0, 0.0)
mapping.inputs['Scale'].default_value = (2.0, 2.0, 1.0)
grad = nt.nodes.new('ShaderNodeTexGradient')
grad.gradient_type = 'SPHERICAL'
# the spherical gradient is 1 at the centre and 0 at a radius of 1, so the ramp runs black at the rim to white at the centre
ramp = nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position = 0.2
ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
ramp.color_ramp.elements[1].position = 0.5
ramp.color_ramp.elements[1].color = (0.45, 0.45, 0.45, 1.0)

nt.links.new(coords.outputs['Generated'], mapping.inputs['Vector'])
nt.links.new(mapping.outputs['Vector'], grad.inputs['Vector'])
nt.links.new(grad.outputs['Fac'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], mix.inputs['Fac'])
nt.links.new(transparent.outputs['BSDF'], mix.inputs[1])
nt.links.new(emission.outputs['Emission'], mix.inputs[2])
nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
panel.data.materials.append(mat)

cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = 2.0
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, 0.0, 6.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 64
scene.cycles.use_denoising = False
# Standard, not AgX: AgX would bleach the gold toward white
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = 512
scene.render.resolution_y = 256
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
