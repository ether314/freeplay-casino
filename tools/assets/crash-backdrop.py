# Crash backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-crash, the second).
# A night sky over a large violet planet on the horizon, a few stars, and a glowing amber curve climbing from the lower left to the
# upper right (the multiplier). The lower middle stays dark, so the chart's numbers and the cash-out button read.
# Rendered with Cycles at 1200 x 640 (or 2400 x 1280 with hd): the chart view draws it with `cover`. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/crash-backdrop.py -- assets/crash/bg-crash-1200.png
#                          blender -b --python tools/assets/crash-backdrop.py -- assets/crash/bg-crash-2400.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/crash/bg-crash-1200.png'))
W, H = (2400, 1280) if HD else (1200, 640)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 96
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Filmic'
scene.view_settings.look = 'Medium High Contrast'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.03, 0.01, 0.10, 1.0)
bg.inputs['Strength'].default_value = 0.5


def material(name, colour, roughness=0.8, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Roughness'].default_value = roughness
    if emission:
        p.inputs['Emission Color'].default_value = emission
        p.inputs['Emission Strength'].default_value = strength
    return m


# the planet: a big sphere low in the frame, with a warm rim light from the sun behind it
planet = material('planet', (0.18, 0.07, 0.36, 1.0), roughness=0.9)
bpy.ops.mesh.primitive_uv_sphere_add(radius=10.0, location=(0.0, 14.0, -13.0), segments=96, ring_count=48)
body = bpy.context.active_object
body.name = 'planet'
body.data.materials.append(planet)

# the curve: a bezier tube from the lower left to the upper right, with an amber emission
amber = material('amber', (1.0, 0.45, 0.08, 1.0), emission=(1.0, 0.42, 0.06, 1.0), strength=1.3)
curve = bpy.data.curves.new('multiplier', 'CURVE')
curve.dimensions = '3D'
curve.bevel_depth = 0.16
curve.bevel_resolution = 6
spline = curve.splines.new('BEZIER')
# the curve climbs in Z (the picture's height): x is across the picture, z up
spline.bezier_points.add(1)
p0, p1 = spline.bezier_points[0], spline.bezier_points[1]
p0.co = Vector((-16.0, 0.0, -7.0))
p1.co = Vector((16.0, 0.0, 8.0))
p0.handle_left = p0.co - Vector((6.0, 0, 0))
p0.handle_right = p0.co + Vector((5.0, 0, 0.5))
p1.handle_left = p1.co - Vector((5.0, 0, 2.0))
p1.handle_right = p1.co + Vector((6.0, 0, 0))
spline.bezier_points[0].handle_left_type = 'ALIGNED'
spline.bezier_points[1].handle_right_type = 'ALIGNED'
curve_obj = bpy.data.objects.new('multiplier', curve)
bpy.context.collection.objects.link(curve_obj)
curve_obj.data.materials.append(amber)


# stars: small emissive points in the upper half, from a fixed hash of the index so a re-run gives the same sky
def _hash(i, k):
    v = math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return v - math.floor(v)

star = material('star', (1.0, 0.95, 0.85, 1.0), emission=(1.0, 0.95, 0.85, 1.0), strength=6.0)
for i in range(40):
    x = -18.0 + 36.0 * _hash(i, 1)
    z = 1.5 + 7.5 * _hash(i, 2)
    if abs(x) < 7 and z < 4.5:
        continue  # keep the middle low clear of stars
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07 + 0.05 * (i % 3), location=(x, 14.0, z))
    bpy.context.active_object.data.materials.append(star)

# lights: a warm sun behind the planet's rim and a soft fill from the front
bpy.ops.object.light_add(type='AREA', location=(-12.0, 25.0, 12.0))
sun = bpy.context.active_object
sun.data.energy = 900
sun.data.size = 10
sun.data.color = (1.0, 0.7, 0.5)
sun.rotation_euler = (math.radians(70), 0.0, math.radians(-20))
bpy.ops.object.light_add(type='AREA', location=(0.0, -30.0, 6.0))
fill = bpy.context.active_object
fill.data.energy = 220
fill.data.size = 20
fill.data.color = (0.6, 0.5, 1.0)

# the camera: front-on, orthographic, framing the picture's width
bpy.ops.object.camera_add(location=(0.0, -40.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))  # looks along +Y: x across, z up
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 36.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
