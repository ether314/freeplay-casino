# Gem Rush win coin (art lane, 2026-11-23): a gold coin with a bevelled rim and a ruby set in its face, rendered with Cycles as a
# transparent square. The coin flight (js/games/slots.js, flyCoins) draws it as a picture instead of the flat lobby coin.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-coin.py -- assets/machine/coin-gold.png
# Blender 4.0 (apt: blender). Deterministic: no random numbers, so a re-run gives the same picture.
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/coin-gold.png')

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
    p.inputs['Emission Color'].default_value = (0.7, 0.03, 0.12, 1.0)
    p.inputs['Emission Strength'].default_value = 0.2
    return mat


# the coin: a short cylinder (its face points at the camera along Z), bevelled so the rim catches the light
bpy.ops.mesh.primitive_cylinder_add(vertices=72, radius=1.0, depth=0.26, location=(0.0, 0.0, 0.0))
coin = bpy.context.active_object
coin.data.materials.append(gold_material('CoinGold'))
bevel = coin.modifiers.new('Bevel', 'BEVEL')
bevel.width = 0.07
bevel.segments = 5
bevel.limit_method = 'ANGLE'
bpy.ops.object.modifier_apply(modifier=bevel.name)
bpy.ops.object.shade_smooth()

# a raised ring around the face, and a ruby set in the middle
bpy.ops.mesh.primitive_torus_add(major_radius=0.7, minor_radius=0.05, location=(0.0, 0.0, 0.16))
ring = bpy.context.active_object
ring.data.materials.append(gold_material('CoinRing'))
bpy.ops.object.shade_smooth()

bpy.ops.mesh.primitive_uv_sphere_add(radius=0.36, segments=48, ring_count=24, location=(0.0, 0.0, 0.16))
gem = bpy.context.active_object
gem.scale = (1.0, 1.0, 0.45)
gem.data.materials.append(ruby_material('CoinRuby'))
bpy.ops.object.shade_smooth()

# the lights: a warm key from the top left, a cool rim from the right, a fill from above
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


world = bpy.data.worlds.new('CoinWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.2, 0.1, 0.04, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5
scene.world = world
area('Key', (-2.0, -1.8, 3.0), 3.0, 120, (1.0, 0.8, 0.5))
area('Rim', (2.6, 1.6, 2.2), 2.0, 60, (0.7, 0.8, 1.0))
area('Fill', (0.0, 0.0, 5.0), 4.0, 40, (1.0, 0.9, 0.7))

cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = 2.6
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, 0.0, 8.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 128
scene.cycles.use_denoising = False
# Standard, not AgX: AgX washes the gold toward white
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = 256
scene.render.resolution_y = 256
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
