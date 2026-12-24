# Dice backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; this is the first, bg-dice).
# A violet velvet dice tray seen from above at a slant: velvet with a pile, a brass bead, a padded leather rail with a row of
# stitches, and a warm spotlight from above that leaves the middle dark for the game's text and dice. No dice are in the picture
# (2026-12-24): the three it had sat behind the games' own dice and could read as part of a throw.
# Rendered with Cycles at 1280 x 800 (or 2560 x 1600 with hd; `preview` is a quick 640 x 400 look); the screen draws it with `cover`. Deterministic.
#
# Run from the repo root:   blender -b --python tools/assets/dice-backdrop.py -- assets/bg-dice-1280.png
#                           blender -b --python tools/assets/dice-backdrop.py -- assets/bg-dice-2560.png hd
# Blender 4.0 (apt: blender). Then tools/assets/dice-backdrop-webp.py writes the WebP copies.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(next((a for a in argv if a not in ('hd', 'preview')), 'assets/bg-dice.png'))
HD = 'hd' in argv  # hd renders 2560 x 1600, the same frame, for screens at 2 device pixels per pixel
W, H = (2560, 1600) if HD else (640, 400) if 'preview' in argv else (1280, 800)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24 if 'preview' in argv else 256
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.film_transparent = False
scene.view_settings.view_transform = 'Filmic'
scene.view_settings.look = 'Medium High Contrast'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.05, 0.02, 0.10, 1.0)
bg.inputs['Strength'].default_value = 0.28


def material(name, colour, roughness=0.5, emission=None, strength=0.0, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Roughness'].default_value = roughness
    p.inputs['Metallic'].default_value = metallic
    if emission:
        p.inputs['Emission Color'].default_value = emission
        p.inputs['Emission Strength'].default_value = strength
    return m


def grain(m, scale, strength, distance):
    """A noise bump, for the velvet's pile and the leather's grain."""
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 2.0
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    bump.inputs['Distance'].default_value = distance
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], nt.nodes['Principled BSDF'].inputs['Normal'])
    return m


def oval(name, a, b, z, radius, mat, squash=1.0):
    """A round bar bent into an ellipse of half-axes a and b."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 10
    sp = cu.splines.new('POLY')
    n = 256
    sp.points.add(n - 1)
    for k in range(n):
        t = k / n * math.tau
        sp.points[k].co = (a * math.cos(t), b * math.sin(t), z / squash, 1.0)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(o)
    o.scale = (1.0, 1.0, squash)
    cu.materials.append(mat)
    return o


# the velvet floor, a brass bead and a padded leather rail
velvet = grain(material('velvet', (0.30, 0.09, 0.70, 1.0), roughness=0.95), 9.0, 0.16, 0.05)
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
floor = bpy.context.active_object
floor.name = 'floor'
floor.data.materials.append(velvet)

gold = material('gold', (0.72, 0.53, 0.22, 1.0), roughness=0.5, metallic=1.0)
leather = grain(material('leather', (0.075, 0.018, 0.10, 1.0), roughness=0.55), 4.5, 0.28, 0.08)
thread = material('thread', (0.34, 0.25, 0.14, 1.0), roughness=0.85)
oval('bead', 7.45, 4.62, 0.14, 0.2, gold)
oval('rail', 8.15, 5.32, 0.30, 0.62, leather, squash=0.82)
oval('outer-bead', 8.86, 6.03, 0.14, 0.2, gold)
# stitches along the top of the rail, spaced by arc length. The brass is satin and the thread muted on purpose: bright hairlines shimmered when
# a browser shrank the picture to a lobby tile (tools/playtest/tile-sweep.cjs, 36 dB)
pts = [(8.15 * math.cos(k / 2000 * math.tau), 5.32 * math.sin(k / 2000 * math.tau)) for k in range(2001)]
lengths = [0.0]
for k in range(1, 2001):
    lengths.append(lengths[-1] + math.dist(pts[k - 1], pts[k]))
count, k = int(lengths[-1] / 0.42), 0
for i in range(count):
    want = (i + 0.5) / count * lengths[-1]
    while lengths[k + 1] < want:
        k += 1
    (x0, y0), (x1, y1) = pts[k], pts[k + 1]
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(x0, y0, 0.30 + 0.62 * 0.82), segments=12, ring_count=8)
    st = bpy.context.active_object
    st.scale = (0.15, 0.055, 0.02)
    st.rotation_euler = (0.0, 0.0, math.atan2(y1 - y0, x1 - x0))
    st.data.materials.append(thread)

# lights: a warm spot from above, a cool fill from the back-left, and a rim light for the gold
bpy.ops.object.light_add(type='SPOT', location=(0.0, -1.5, 14.0))
spot = bpy.context.active_object
spot.data.energy = 1750
spot.data.spot_size = math.radians(48)
spot.data.spot_blend = 0.9
spot.data.color = (1.0, 0.78, 0.55)
spot.rotation_euler = (0.0, 0.0, 0.0)

bpy.ops.object.light_add(type='AREA', location=(-9.0, 9.0, 6.0))
fill = bpy.context.active_object
fill.data.energy = 260
fill.data.size = 8
fill.data.color = (0.55, 0.65, 1.0)
fill.rotation_euler = (math.radians(60), 0.0, math.radians(-40))

# two soft cards that the leather and the brass reflect
for loc, energy, size, colour in (((-12.0, -6.0, 8.0), 420, 6.0, (1.0, 0.86, 0.70)), ((12.0, 3.0, 7.0), 300, 6.0, (0.70, 0.62, 1.0))):
    data = bpy.data.lights.new('card', 'AREA')
    data.energy, data.size, data.color = energy, size, colour
    card = bpy.data.objects.new('card', data)
    scene.collection.objects.link(card)
    card.location = loc
    card.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()

# the camera: a slant from the front and above, the tray filling the frame
bpy.ops.object.camera_add(location=(0.0, -15.5, 15.0))
cam = bpy.context.active_object
cam.rotation_euler = (math.radians(47), 0.0, 0.0)
cam.data.lens = 40
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
