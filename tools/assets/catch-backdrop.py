# Catch backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-catch, the eighteenth).
# A crystal cave: a deep blue-violet wall, pale light shafts falling from the top, a caustic pool at the bottom
# and a few glowing orbs. Landscape 3 by 2 at 1200 by 800 (2400 by 1600 with hd), straight on and orthographic.
# Rendered with Cycles, no lamps: everything is emissive. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/catch-backdrop.py -- assets/catch/bg-catch-1200.png
#                          blender -b --python tools/assets/catch-backdrop.py -- assets/catch/bg-catch-2400.png hd
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/catch/bg-catch-1200.png'))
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


def vertical_ramp_mat(name, stops, strength):
    """An emission material whose colour runs along the object's local Y (dark at 0, pale at 1)."""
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
    nt.links.new(sep.outputs['Y'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], emis.inputs['Color'])
    nt.links.new(emis.outputs['Emission'], out.inputs['Surface'])
    return m


# the wall: a vertical gradient (deep violet at the top to a blue-violet glow low down) with a caustic
# cell pattern (F2 minus F1) that fades in over the lower third, so there is no edge to see
wall = bpy.data.materials.new('wall')
wall.use_nodes = True
nt = wall.node_tree
nd = nt.nodes
nd.clear()
out = nd.new('ShaderNodeOutputMaterial')
texc = nd.new('ShaderNodeTexCoord')
sep = nd.new('ShaderNodeSeparateXYZ')
grad = nd.new('ShaderNodeValToRGB')
gc = grad.color_ramp
gc.elements[0].position = 0.0
gc.elements[0].color = (0.10, 0.06, 0.22, 1.0)
gc.elements[1].position = 1.0
gc.elements[1].color = (0.01, 0.01, 0.05, 1.0)
for pos, col in ((0.45, (0.05, 0.03, 0.14, 1.0)),):
    e = gc.elements.new(pos)
    e.color = col
gemit = nd.new('ShaderNodeEmission')
gemit.inputs['Strength'].default_value = 1.0
v1 = nd.new('ShaderNodeTexVoronoi')
v1.feature = 'F1'
v1.inputs['Scale'].default_value = 6.0
v2 = nd.new('ShaderNodeTexVoronoi')
v2.feature = 'F2'
v2.inputs['Scale'].default_value = 6.0
sub = nd.new('ShaderNodeMath')
sub.operation = 'SUBTRACT'
cramp = nd.new('ShaderNodeValToRGB')
cc = cramp.color_ramp
cc.elements[0].position = 0.0
cc.elements[0].color = (0.45, 0.70, 1.0, 1.0)  # the lines (small F2 minus F1) are bright
cc.elements[1].position = 0.035
cc.elements[1].color = (0.0, 0.0, 0.0, 1.0)
mask = nd.new('ShaderNodeValToRGB')
mc = mask.color_ramp
mc.elements[0].position = 0.0
mc.elements[0].color = (1.0, 1.0, 1.0, 1.0)
mc.elements[1].position = 0.4
mc.elements[1].color = (0.0, 0.0, 0.0, 1.0)
mul = nd.new('ShaderNodeMixRGB')
mul.blend_type = 'MULTIPLY'
mul.inputs['Fac'].default_value = 1.0
cemit = nd.new('ShaderNodeEmission')
cemit.inputs['Strength'].default_value = 0.4
add = nd.new('ShaderNodeAddShader')
nt.links.new(texc.outputs['Generated'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Y'], grad.inputs['Fac'])
nt.links.new(grad.outputs['Color'], gemit.inputs['Color'])
nt.links.new(texc.outputs['Generated'], v1.inputs['Vector'])
nt.links.new(texc.outputs['Generated'], v2.inputs['Vector'])
nt.links.new(v2.outputs['Distance'], sub.inputs[0])  # F2 minus F1: near zero along the cell edges (the caustic lines)
nt.links.new(v1.outputs['Distance'], sub.inputs[1])
nt.links.new(sub.outputs['Value'], cramp.inputs['Fac'])
nt.links.new(sep.outputs['Y'], mask.inputs['Fac'])
nt.links.new(cramp.outputs['Color'], mul.inputs['Color1'])
nt.links.new(mask.outputs['Color'], mul.inputs['Color2'])
nt.links.new(mul.outputs['Color'], cemit.inputs['Color'])
nt.links.new(gemit.outputs['Emission'], add.inputs[0])
nt.links.new(cemit.outputs['Emission'], add.inputs[1])
# a second, finer caustic layer (Voronoi scale 14, half the strength): the same F2 minus F1 chain and the same mask,
# added on top, so the wall has depth rather than one net of lines
f1 = nd.new('ShaderNodeTexVoronoi'); f1.feature = 'F1'; f1.inputs['Scale'].default_value = 14.0
f2 = nd.new('ShaderNodeTexVoronoi'); f2.feature = 'F2'; f2.inputs['Scale'].default_value = 14.0
fsub = nd.new('ShaderNodeMath'); fsub.operation = 'SUBTRACT'
fcr = nd.new('ShaderNodeValToRGB')
fc = fcr.color_ramp
fc.elements[0].position = 0.0
fc.elements[0].color = (0.45, 0.70, 1.0, 1.0)
fc.elements[1].position = 0.035
fc.elements[1].color = (0.0, 0.0, 0.0, 1.0)
fmul = nd.new('ShaderNodeMixRGB')
fmul.blend_type = 'MULTIPLY'
fmul.inputs['Fac'].default_value = 1.0
femit = nd.new('ShaderNodeEmission')
femit.inputs['Strength'].default_value = 0.2
fadd = nd.new('ShaderNodeAddShader')
nt.links.new(texc.outputs['Generated'], f1.inputs['Vector'])
nt.links.new(texc.outputs['Generated'], f2.inputs['Vector'])
nt.links.new(f2.outputs['Distance'], fsub.inputs[0])
nt.links.new(f1.outputs['Distance'], fsub.inputs[1])
nt.links.new(fsub.outputs['Value'], fcr.inputs['Fac'])
nt.links.new(fcr.outputs['Color'], fmul.inputs['Color1'])
nt.links.new(mask.outputs['Color'], fmul.inputs['Color2'])
nt.links.new(fmul.outputs['Color'], femit.inputs['Color'])
nt.links.new(add.outputs['Shader'], fadd.inputs[0])
nt.links.new(femit.outputs['Emission'], fadd.inputs[1])
nt.links.new(fadd.outputs['Shader'], out.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
bpy.context.active_object.scale = (12.0, 8.0, 1.0)
bpy.context.active_object.data.materials.append(wall)

# the light shafts: soft glowing beams (planes, not solid strips). Across the width, a bell (1 at the centre, 0 at the
# edges); along the length, brightest at the top and fading down. Both are on Object coordinates (unit plane, -0.5 to 0.5).
glow = bpy.data.materials.new('beam')
glow.use_nodes = True
gt = glow.node_tree
gn = gt.nodes
gn.clear()
gout = gn.new('ShaderNodeOutputMaterial')
gtc = gn.new('ShaderNodeTexCoord')
gsep = gn.new('ShaderNodeSeparateXYZ')
x2 = gn.new('ShaderNodeMath'); x2.operation = 'MULTIPLY'; x2.inputs[1].default_value = 2.0
xabs = gn.new('ShaderNodeMath'); xabs.operation = 'ABSOLUTE'
bell = gn.new('ShaderNodeMath'); bell.operation = 'SUBTRACT'; bell.inputs[0].default_value = 1.0
bell.use_clamp = True
ymap = gn.new('ShaderNodeMapRange'); ymap.clamp = True
ymap.inputs['From Min'].default_value = -0.5
ymap.inputs['From Max'].default_value = 0.5
ymap.inputs['To Min'].default_value = 0.0
ymap.inputs['To Max'].default_value = 1.0
fade = gn.new('ShaderNodeMath'); fade.operation = 'MULTIPLY'
gtrans = gn.new('ShaderNodeBsdfTransparent')
gem = gn.new('ShaderNodeEmission')
gem.inputs['Color'].default_value = (0.55, 0.66, 1.0, 1.0)
gem.inputs['Strength'].default_value = 0.42
gmix = gn.new('ShaderNodeMixShader')
gt.links.new(gtc.outputs['Object'], gsep.inputs['Vector'])
gt.links.new(gsep.outputs['X'], x2.inputs[0])
gt.links.new(x2.outputs['Value'], xabs.inputs[0])
gt.links.new(xabs.outputs['Value'], bell.inputs[1])
gt.links.new(gsep.outputs['Y'], ymap.inputs['Value'])
gt.links.new(bell.outputs['Value'], fade.inputs[0])
gt.links.new(ymap.outputs['Result'], fade.inputs[1])
gt.links.new(fade.outputs['Value'], gmix.inputs['Fac'])
gt.links.new(gtrans.outputs['BSDF'], gmix.inputs[1])
gt.links.new(gem.outputs['Emission'], gmix.inputs[2])
gt.links.new(gmix.outputs['Shader'], gout.inputs['Surface'])
for x, tilt, w, y in [(-4.2, -0.10, 0.38, 4.6), (-1.6, -0.08, 0.55, 4.4), (1.2, 0.07, 0.48, 4.5), (3.9, 0.11, 0.30, 4.7)]:
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, 0.4), rotation=(math.radians(90), 0, tilt))
    s = bpy.context.active_object
    s.scale = (w * 2.2, 9.0, 1.0)
    s.data.materials.append(glow)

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
