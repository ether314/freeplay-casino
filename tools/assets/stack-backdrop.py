# Stack backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-stack, the fifteenth).
# A night city at the edge of dusk: a violet sky that warms to orange at the horizon, a pale moon, a row of dark
# building silhouettes with lit windows along the bottom. The stacking tower sits in front of it. Straight on and
# orthographic at 1200 by 800 (2400 by 1600 with hd). Rendered with Cycles, no lamps. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/stack-backdrop.py -- assets/stack/bg-stack-1200.png
#                          blender -b --python tools/assets/stack-backdrop.py -- assets/stack/bg-stack-2400.png hd
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/stack/bg-stack-1200.png'))
W, H = (2400, 1600) if HD else (1200, 800)


def _hash(i, k):
    v = math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return v - math.floor(v)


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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.01, 0.05, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.2

# the sky: a vertical gradient from orange at the horizon, through violet, to indigo at the top, as emission
sky = bpy.data.materials.new('sky')
sky.use_nodes = True
nt = sky.node_tree
nd = nt.nodes
nd.clear()
out = nd.new('ShaderNodeOutputMaterial')
texc = nd.new('ShaderNodeTexCoord')
sep = nd.new('ShaderNodeSeparateXYZ')
ramp = nd.new('ShaderNodeValToRGB')
cr = ramp.color_ramp
stops = [(0.0, (1.0, 0.45, 0.22, 1.0)), (0.22, (0.66, 0.2, 0.55, 1.0)), (0.55, (0.24, 0.08, 0.5, 1.0)), (1.0, (0.03, 0.01, 0.12, 1.0))]
cr.elements[0].position = stops[0][0]
cr.elements[0].color = stops[0][1]
cr.elements[1].position = stops[-1][0]
cr.elements[1].color = stops[-1][1]
for pos, col in stops[1:-1]:
    e = cr.elements.new(pos)
    e.color = col
emis = nd.new('ShaderNodeEmission')
emis.inputs['Strength'].default_value = 1.0
nt.links.new(texc.outputs['Generated'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Y'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], emis.inputs['Color'])
nt.links.new(emis.outputs['Emission'], out.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
skyp = bpy.context.active_object
skyp.scale = (15.0, 10.0, 1.0)
skyp.data.materials.append(sky)


def solid(name, colour, roughness=0.9, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Roughness'].default_value = roughness
    if emission:
        p.inputs['Emission Color'].default_value = emission
        p.inputs['Emission Strength'].default_value = strength
    return m


def box(loc, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.scale = size
    o.data.materials.append(mat)
    return o


# the pale moon, upper right
moon = solid('moon', (1.0, 0.95, 0.8, 1.0), emission=(1.0, 0.95, 0.8, 1.0), strength=1.1)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.9, location=(4.2, 4.6, 2.7), segments=48, ring_count=24)
bpy.context.active_object.data.materials.append(moon)

# the skyline: dark silhouettes, baseline at the bottom, with lit windows
silhouette = solid('silhouette', (0.03, 0.01, 0.07, 1.0), roughness=0.95)
window = solid('window', (1.0, 0.8, 0.45, 1.0), emission=(1.0, 0.8, 0.45, 1.0), strength=2.0)
x = -7.6
i = 0
while x < 7.6:
    width = 0.7 + _hash(i, 1) * 1.1
    height = 1.2 + _hash(i, 2) * 3.4
    cx = x + width / 2
    box((cx, 2.0, -5.0 + height / 2), (width, 0.8, height), silhouette)
    rows = int(height / 0.55)
    for r in range(rows):
        for c in range(int(width / 0.4)):
            if _hash(i * 50 + r, c) > 0.62:
                wx = x + 0.2 + c * 0.4
                wz = -5.0 + 0.4 + r * 0.55
                if wx < cx + width / 2 - 0.1:
                    box((wx, 1.55, wz), (0.14, 0.04, 0.16), window)
    x += width + 0.04
    i += 1

# the camera: straight on and orthographic, 3 to 2
bpy.ops.object.camera_add(location=(0.0, -20.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 15.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
