# Marbles backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-marbles, the twenty-first).
# A dark violet shaft: a wall that lightens towards the top, and a pale cone of light falling from above the
# marble run. Portrait 2 by 3 at 720 by 1080 (1440 by 2160 with hd), straight on and orthographic.
# Rendered with Cycles, no lamps: everything is emissive. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/marbles-backdrop.py -- assets/marbles/bg-marbles-720.png
#                          blender -b --python tools/assets/marbles-backdrop.py -- assets/marbles/bg-marbles-1440.png hd
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/marbles/bg-marbles-720.png'))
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


def ramp_emission(name, stops, strength, axis='Y'):
    """An emission material whose colour runs along one axis of the Generated coordinates: stops are (position, colour) pairs."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nd = nt.nodes
    nd.clear()
    out = nd.new('ShaderNodeOutputMaterial')
    texc = nd.new('ShaderNodeTexCoord')
    sep = nd.new('ShaderNodeSeparateXYZ')
    ramp = nd.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position = stops[0][0]
    cr.elements[0].color = stops[0][1]
    cr.elements[1].position = stops[-1][0]
    cr.elements[1].color = stops[-1][1]
    for pos, col in stops[1:-1]:
        e = cr.elements.new(pos)
        e.color = col
    emis = nd.new('ShaderNodeEmission')
    emis.inputs['Strength'].default_value = strength
    nt.links.new(texc.outputs['Generated'], sep.inputs['Vector'])
    nt.links.new(sep.outputs[axis], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], emis.inputs['Color'])
    nt.links.new(emis.outputs['Emission'], out.inputs['Surface'])
    return m


# the wall: near-black at the bottom, lighter violet towards the top (as the svg had it)
wall = ramp_emission('wall', [
    (0.0, (0.03, 0.02, 0.09, 1.0)),
    (0.5, (0.07, 0.04, 0.18, 1.0)),
    (1.0, (0.18, 0.11, 0.45, 1.0)),
], 1.0)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
wp = bpy.context.active_object
wp.scale = (8.0, 12.0, 1.0)
wp.data.materials.append(wall)

# the light cone: a trapezoid from above the run, narrow at the top and wide at the bottom, brightest at the top
verts = [(-1.2, 4.6, 5.4), (1.2, 4.6, 5.4), (2.6, 4.6, -5.4), (-2.6, 4.6, -5.4)]
mesh = bpy.data.meshes.new('cone')
mesh.from_pydata(verts, [], [(0, 1, 2, 3)])
mesh.update()
cone = bpy.data.objects.new('cone', mesh)
bpy.context.collection.objects.link(cone)
# the cone adds light to the wall rather than replacing it: a Transparent shader mixed with an emissive one,
# fading in from the bottom (Generated Z 0) to the top (Generated Z 1)
cm = bpy.data.materials.new('cone')
cm.use_nodes = True
nt = cm.node_tree
nd = nt.nodes
nd.clear()
cout = nd.new('ShaderNodeOutputMaterial')
ctexc = nd.new('ShaderNodeTexCoord')
csep = nd.new('ShaderNodeSeparateXYZ')
ctrans = nd.new('ShaderNodeBsdfTransparent')
cemit = nd.new('ShaderNodeEmission')
cemit.inputs['Color'].default_value = (0.55, 0.45, 0.95, 1.0)
cemit.inputs['Strength'].default_value = 0.42
cmix = nd.new('ShaderNodeMixShader')
nt.links.new(ctexc.outputs['Generated'], csep.inputs['Vector'])
nt.links.new(csep.outputs['Z'], cmix.inputs['Fac'])
nt.links.new(ctrans.outputs['BSDF'], cmix.inputs[1])
nt.links.new(cemit.outputs['Emission'], cmix.inputs[2])
nt.links.new(cmix.outputs['Shader'], cout.inputs['Surface'])
cone.data.materials.append(cm)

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
