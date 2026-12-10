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

def halo_plane(name, colour, strength, radius, loc):
    """A soft glow: a plane whose emission fades to transparent at its edge (Object coordinates)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nd = nt.nodes
    nd.clear()
    out = nd.new('ShaderNodeOutputMaterial')
    tc = nd.new('ShaderNodeTexCoord')
    grad = nd.new('ShaderNodeTexGradient')
    grad.gradient_type = 'SPHERICAL'
    fade = nd.new('ShaderNodeMapRange')
    fade.clamp = True
    fade.inputs['From Min'].default_value = 0.5
    fade.inputs['From Max'].default_value = 1.0
    fade.inputs['To Min'].default_value = 0.0
    fade.inputs['To Max'].default_value = 1.0
    trans = nd.new('ShaderNodeBsdfTransparent')
    em = nd.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*colour, 1.0)
    em.inputs['Strength'].default_value = strength
    mix = nd.new('ShaderNodeMixShader')
    nt.links.new(tc.outputs['Object'], grad.inputs['Vector'])
    nt.links.new(grad.outputs['Fac'], fade.inputs['Value'])
    nt.links.new(fade.outputs['Result'], mix.inputs['Fac'])
    nt.links.new(trans.outputs['BSDF'], mix.inputs[1])
    nt.links.new(em.outputs['Emission'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    p = bpy.context.active_object
    p.scale = (radius * 2, radius * 2, 1.0)
    p.data.materials.append(m)
    p.visible_shadow = False  # a glow must not shade the felt under its own square edge


# two soft glow planes over the felt centre, so the table reads as lit from above rather than only shaded
# two overlapping glows make one pool of light; the second sits a little higher, so the two squares never share a depth
halo_plane('table_glow_a', (1.0, 0.92, 0.72), 0.14, 5.0, (-2.2, 0.0, 3.0))
halo_plane('table_glow_b', (1.0, 0.92, 0.72), 0.14, 5.0, (2.2, 0.0, 3.6))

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
