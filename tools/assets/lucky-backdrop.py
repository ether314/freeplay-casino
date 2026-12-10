# Lucky backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-lucky, the twenty-second).
# A night-blue wall with a teal halo of light at the upper middle and a scatter of small sparkles above it. Portrait
# 2 by 3 at 720 by 1080 (1440 by 2160 with hd), straight on and orthographic. Rendered with Cycles, no lamps: everything
# is emissive, and the halo is added to the wall rather than replacing it. Deterministic (seeded).
#
# Run from the repo root:  blender -b --python tools/assets/lucky-backdrop.py -- assets/lucky/bg-lucky-720.png
#                          blender -b --python tools/assets/lucky-backdrop.py -- assets/lucky/bg-lucky-1440.png hd
import math
import os
import random
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/lucky/bg-lucky-720.png'))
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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.01, 0.01, 0.04, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.2


def emit_mat(name, colour, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Emission Color'].default_value = colour
    p.inputs['Emission Strength'].default_value = strength
    return m


# the wall (a vertical ramp, navy at the top and bottom, indigo in the middle) plus a teal halo (a spherical
# gradient centred at 50 per cent across and 35 per cent up the plane), added together by an Add shader
wall = bpy.data.materials.new('wall')
wall.use_nodes = True
nt = wall.node_tree
nd = nt.nodes
nd.clear()
out = nd.new('ShaderNodeOutputMaterial')
texc = nd.new('ShaderNodeTexCoord')
sep = nd.new('ShaderNodeSeparateXYZ')
vramp = nd.new('ShaderNodeValToRGB')
vc = vramp.color_ramp
vc.elements[0].position = 0.0
vc.elements[0].color = (0.02, 0.015, 0.09, 1.0)
vc.elements[1].position = 1.0
vc.elements[1].color = (0.015, 0.05, 0.08, 1.0)
for pos, col in ((0.5, (0.045, 0.04, 0.16, 1.0)),):
    e = vc.elements.new(pos)
    e.color = col
wallemit = nd.new('ShaderNodeEmission')
wallemit.inputs['Strength'].default_value = 1.0
mapping = nd.new('ShaderNodeMapping')
mapping.inputs['Location'].default_value = (-0.5, -0.35, 0.0)
halo = nd.new('ShaderNodeTexGradient')
halo.gradient_type = 'SPHERICAL'
hramp = nd.new('ShaderNodeValToRGB')
hc = hramp.color_ramp
hc.elements[0].position = 0.0
hc.elements[0].color = (0.0, 0.0, 0.0, 1.0)
hc.elements[1].position = 1.0
hc.elements[1].color = (0.05, 0.85, 0.60, 1.0)
hc.elements.new(0.45).color = (0.0, 0.0, 0.0, 1.0)
halemit = nd.new('ShaderNodeEmission')
halemit.inputs['Strength'].default_value = 0.7
add = nd.new('ShaderNodeAddShader')
nt.links.new(texc.outputs['Generated'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Y'], vramp.inputs['Fac'])
nt.links.new(vramp.outputs['Color'], wallemit.inputs['Color'])
nt.links.new(texc.outputs['Generated'], mapping.inputs['Vector'])
nt.links.new(mapping.outputs['Vector'], halo.inputs['Vector'])
nt.links.new(halo.outputs['Fac'], hramp.inputs['Fac'])
nt.links.new(hramp.outputs['Color'], halemit.inputs['Color'])
nt.links.new(wallemit.outputs['Emission'], add.inputs[0])
nt.links.new(halemit.outputs['Emission'], add.inputs[1])
nt.links.new(add.outputs['Shader'], out.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
wp = bpy.context.active_object
wp.scale = (8.0, 12.0, 1.0)
wp.data.materials.append(wall)

# the sparkles: small teal-white points in the upper half, from a fixed seed
rng = random.Random(5)
spark = emit_mat('spark', (0.70, 1.0, 0.90, 1.0), 2.0)
for _ in range(34):
    x = rng.uniform(-3.4, 3.4)
    z = rng.uniform(0.6, 5.0)
    r = rng.choice([0.02, 0.03, 0.045])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, 4.4, z), segments=12, ring_count=6)
    bpy.context.active_object.data.materials.append(spark)

# the camera: straight on and orthographic, the frame 2 by 3 (ortho scale is the height here)
bpy.ops.object.camera_add(location=(0.0, -20.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 10.8
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
