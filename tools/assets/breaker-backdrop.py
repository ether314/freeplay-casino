# Breaker backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-breaker, the seventeenth).
# A sunset over the sea: a violet sky that warms to the horizon, streaks of cloud lit from below, a large low sun and water whose waves carry its path toward the player.
# The breaker's bricks sit in front of the sky and its paddle in front of the water. 720 by 1080 (1440 by 2160 with hd), a real perspective camera, rendered with Cycles;
# the sky is the only light. Deterministic. (2026-12-23: it replaced a flat striped disc.)
#
# Run from the repo root:  blender -b --python tools/assets/breaker-backdrop.py -- assets/breaker/bg-breaker-720.png
#                          blender -b --python tools/assets/breaker-backdrop.py -- assets/breaker/bg-breaker-1440.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/breaker/bg-breaker-720.png'))
W, H = (1440, 2160) if HD else (720, 1080)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 64
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.cycles.filter_width = 1.5
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'

SUN = Vector((0.0, 1.0, 0.064)).normalized()
SUN_R = math.radians(4.6)

world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
nt = world.node_tree
nd = nt.nodes
nd.clear()
out = nd.new('ShaderNodeOutputWorld')
back = nd.new('ShaderNodeBackground')
tc = nd.new('ShaderNodeTexCoord')
sep = nd.new('ShaderNodeSeparateXYZ')
nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])


def ramp(stops, source):
    r = nd.new('ShaderNodeValToRGB')
    els = r.color_ramp.elements
    while len(els) < len(stops):
        els.new(0.5)
    for el, (pos, col) in zip(els, stops):
        el.position = pos
        el.color = (*col, 1)
    nt.links.new(source, r.inputs['Fac'])
    return r.outputs['Color']


def math_node(op, a, b=None):
    m = nd.new('ShaderNodeMath')
    m.operation = op
    for k, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            m.inputs[k].default_value = v
        else:
            nt.links.new(v, m.inputs[k])
    return m.outputs['Value']


def mix(fac, a, b, blend='MIX'):
    m = nd.new('ShaderNodeMixRGB')
    m.blend_type = blend
    for sock, v in ((m.inputs['Fac'], fac), (m.inputs['Color1'], a), (m.inputs['Color2'], b)):
        if isinstance(v, (int, float)):
            sock.default_value = v
        elif isinstance(v, tuple):
            sock.default_value = (*v, 1)
        else:
            nt.links.new(v, sock)
    return m.outputs['Color']


def grey(sock):
    s = nd.new('ShaderNodeSeparateColor')
    nt.links.new(sock, s.inputs['Color'])
    return s.outputs['Red']


# the sky by height above the horizon (the direction's z)
sky = ramp(((0.0, (1.0, 0.3, 0.07)), (0.035, (0.86, 0.16, 0.14)), (0.1, (0.46, 0.06, 0.27)), (0.22, (0.17, 0.03, 0.31)), (0.45, (0.05, 0.015, 0.19)), (0.9, (0.012, 0.006, 0.07))), sep.outputs['Z'])

# how far from the sun, as an angle
dot = nd.new('ShaderNodeVectorMath')
dot.operation = 'DOT_PRODUCT'
nt.links.new(tc.outputs['Generated'], dot.inputs[0])
dot.inputs[1].default_value = SUN
angle = math_node('ARCCOSINE', math_node('MINIMUM', dot.outputs['Value'], 0.999999))
# the glow round it
glow = ramp(((0.0, (0.85, 0.34, 0.08)), (0.14, (0.4, 0.11, 0.05)), (0.34, (0.09, 0.02, 0.03)), (0.7, (0.0, 0.0, 0.0))), math_node('DIVIDE', angle, 0.8))
sky = mix(1.0, sky, glow, 'ADD')

# clouds: noise drawn out sideways, only in a belt above the horizon; dark bodies, lit orange and pink near the sun
mapping = nd.new('ShaderNodeMapping')
mapping.inputs['Scale'].default_value = (2.2, 2.2, 17.0)
nt.links.new(tc.outputs['Generated'], mapping.inputs['Vector'])


def cloud_noise(scale, detail, lo, hi):
    n = nd.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = 0.62
    n.inputs['Distortion'].default_value = 0.35
    nt.links.new(mapping.outputs['Vector'], n.inputs['Vector'])
    return grey(ramp(((lo, (0, 0, 0)), (hi, (1, 1, 1))), n.outputs['Fac']))


belt = grey(ramp(((0.015, (0, 0, 0)), (0.06, (1, 1, 1)), (0.2, (0.8, 0.8, 0.8)), (0.34, (0, 0, 0))), sep.outputs['Z']))
body = math_node('MULTIPLY', cloud_noise(1.5, 10.0, 0.5, 0.66), belt)
near = grey(ramp(((0.05, (1, 1, 1)), (0.55, (0, 0, 0))), angle))
body_col = mix(near, (0.085, 0.018, 0.14), (0.3, 0.045, 0.1))
sky = mix(body, sky, body_col)
rim = math_node('MULTIPLY', math_node('MULTIPLY', cloud_noise(1.5, 10.0, 0.475, 0.505), math_node('SUBTRACT', 1.0, cloud_noise(1.5, 10.0, 0.505, 0.55))), belt)
rim_col = mix(near, (0.5, 0.09, 0.28), (1.0, 0.52, 0.16))
sky = mix(math_node('MINIMUM', rim, 1.0), sky, rim_col)

# the sun itself: paler in the middle, deeper at the rim, with the clouds' thin streaks passing over its lower half
disc = grey(ramp(((0.94, (1, 1, 1)), (1.0, (0, 0, 0))), math_node('DIVIDE', angle, SUN_R)))
face = ramp(((0.0, (1.3, 0.8, 0.25)), (0.65, (1.2, 0.45, 0.07)), (1.0, (0.95, 0.17, 0.02))), math_node('DIVIDE', angle, SUN_R))
low = grey(ramp(((0.07, (1, 1, 1)), (0.11, (0, 0, 0))), sep.outputs['Z']))
streak = math_node('MULTIPLY', cloud_noise(3.4, 3.0, 0.5, 0.56), low)
face = mix(math_node('MULTIPLY', streak, 0.85), face, (0.62, 0.09, 0.09))
sky = mix(disc, sky, face)

nt.links.new(sky, back.inputs['Color'])
back.inputs['Strength'].default_value = 0.55  # dusk: the cream ball and the gold paddle must stand out in front of all of it
nt.links.new(back.outputs['Background'], out.inputs['Surface'])

# the sea: one dark glossy sheet to the horizon, its waves longer across than toward the player
water = bpy.data.materials.new('water')
water.use_nodes = True
wt = water.node_tree
p = wt.nodes['Principled BSDF']
p.inputs['Base Color'].default_value = (0.012, 0.004, 0.035, 1)
p.inputs['Roughness'].default_value = 0.09
p.inputs['IOR'].default_value = 1.45
p.inputs['Specular IOR Level'].default_value = 0.8
geo = wt.nodes.new('ShaderNodeNewGeometry')
normal = None
for sx, sy, dist, strength in ((0.11, 0.42, 0.62, 0.55), (0.5, 1.5, 0.16, 0.55), (1.9, 3.6, 0.045, 0.45)):
    mp = wt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (sx, sy, 1.0)
    wt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
    nz = wt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 1.0
    nz.inputs['Detail'].default_value = 2.0
    wt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
    bump = wt.nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = dist
    bump.inputs['Strength'].default_value = strength
    wt.links.new(nz.outputs['Fac'], bump.inputs['Height'])
    if normal is not None:
        wt.links.new(normal.outputs['Normal'], bump.inputs['Normal'])
    normal = bump
wt.links.new(normal.outputs['Normal'], p.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=6000, location=(0, 2900, 0))
bpy.context.active_object.data.materials.append(water)

# the camera: a little over the water, level, its frame shifted up so that the horizon sits about two thirds of the way down
bpy.ops.object.camera_add(location=(0.0, 0.0, 3.2), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.sensor_fit = 'VERTICAL'
cam.data.angle = math.radians(46)
cam.data.shift_y = 0.19
cam.data.clip_end = 20000
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)

# the water's grain costs more bytes than its waves: smooth it sideways only (the waves are level streaks, so they stay sharp)
import numpy as np  # noqa: E402

img = bpy.data.images.load(OUT)
px = np.empty(W * H * 4, dtype=np.float32)
img.pixels.foreach_get(px)
px = px.reshape(H, W, 4)
sea = int(H * (0.5 - cam.data.shift_y)) - 1  # rows count up from the bottom
kernel = np.array([1, 2, 3, 3, 3, 2, 1] if HD else [1, 2, 2, 2, 1], dtype=np.float32)
pad = len(kernel) // 2
wide = np.pad(px[:sea], ((1, 1), (pad, pad), (0, 0)), mode='edge')
across = sum(k * wide[:, i:i + W] for i, k in enumerate(kernel)) / kernel.sum()
px[:sea] = (across[:-2] + 2 * across[1:-1] + across[2:]) / 4
img.pixels.foreach_set(px.ravel())
img.file_format = 'PNG'
img.filepath_raw = OUT
img.save()
print('smoothed the water')
