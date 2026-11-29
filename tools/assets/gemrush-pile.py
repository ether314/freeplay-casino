# Gem Rush coin pile (art lane, 2026-11-24): a heap of gold coins with a few rubies on top, rendered with Cycles as a transparent
# 512 x 256 picture. The WIN counter shows it at its bottom right on a big win (css/motion.css, .big-win).
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-pile.py -- assets/machine/coin-pile.png
# Blender 4.0 (apt: blender). Deterministic: the coins sit on a fixed golden-angle pattern, so a re-run gives the same picture.
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/coin-pile.png')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def gold_material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (1.0, 0.66, 0.2, 1.0)
    p.inputs['Metallic'].default_value = 1.0
    p.inputs['Roughness'].default_value = 0.22
    return mat


def ruby_material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.7, 0.03, 0.12, 1.0)
    p.inputs['Roughness'].default_value = 0.05
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Coat Roughness'].default_value = 0.02
    return mat


gold = gold_material('PileGold')
ruby = ruby_material('PileRuby')

# the coins: each a flat cylinder with a bevelled rim, laid on a heap. Positions follow a golden-angle spiral, so the heap
# is fuller at its middle and each coin tilts a little differently, with no random numbers
# the heap's size: a second argument picks the tier (2026-11-29): 's' for a small win (6 coins), 'm' for a medium one (10 coins); the default, 'l' (16 coins),
# is the picture the big win has always shown. The WIN cell chooses the tier by the win's multiple (js/games/slots.js, the pile-s/m/l classes).
TIER = argv[1] if len(argv) > 1 else 'l'
COINS = {'s': 6, 'm': 10, 'l': 16}[TIER]
GOLDEN = math.pi * (3.0 - math.sqrt(5.0))
for i in range(COINS):
    r = 0.9 * math.sqrt((i + 0.5) / COINS)
    a = i * GOLDEN
    x = r * math.cos(a)
    y = 0.42 * r * math.sin(a)
    z = 0.12 + 0.11 * (1.0 - r) * (i % 3) * 0.5 + 0.02 * (i % 4)
    tilt_x = 0.18 * math.sin(i * 1.7)
    tilt_y = 0.18 * math.cos(i * 1.3)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.2, depth=0.07, location=(x, y, z))
    coin = bpy.context.active_object
    coin.rotation_euler = (math.radians(90) + tilt_x, tilt_y, a)
    coin.data.materials.append(gold)
    bevel = coin.modifiers.new('Bevel', 'BEVEL')
    bevel.width = 0.018
    bevel.segments = 3
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    bpy.ops.object.shade_smooth()

# a few rubies on top of the heap, the way a win's gems would show
for i, (x, y) in enumerate([(-0.25, 0.05), (0.18, -0.08), (0.02, 0.22)]):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.1, segments=24, ring_count=12, location=(x, y, 0.5 + 0.05 * i))
    gem = bpy.context.active_object
    gem.scale = (1.0, 1.0, 0.55)
    gem.data.materials.append(ruby)
    bpy.ops.object.shade_smooth()


def area(name, loc, size, energy, color):
    data = bpy.data.lights.new(name, 'AREA')
    data.size = size
    data.energy = energy
    data.color = color
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    bpy.context.collection.objects.link(obj)
    direction = Vector((0.0, 0.0, 0.0)) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return obj


world = bpy.data.worlds.new('PileWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.2, 0.1, 0.04, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5
scene.world = world
area('Key', (-2.0, -2.0, 4.0), 3.0, 180, (1.0, 0.8, 0.5))
area('Rim', (2.6, 1.6, 2.4), 2.0, 80, (0.7, 0.8, 1.0))
area('Fill', (0.0, 0.0, 6.0), 4.0, 50, (1.0, 0.9, 0.7))

# an orthographic camera tilted to see the heap's top
cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = 2.4
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, -4.9, 3.4)  # on the line through the origin at this tilt
cam.rotation_euler = (math.radians(55), 0.0, 0.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 128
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
