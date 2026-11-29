# Gem Rush bet coin stack (art lane, 2026-11-29): a short stack of gold coins, rendered with Cycles as a transparent 256 x 256 picture.
# css/scene.css shows it beside the TOTAL BET amount on the Gem Rush screen (.machine-gem-rush .hud-cell.bet::before).
# The coins are the win coin of gemrush-coin.py (same bevel, same gold), stacked and turned a little, so the stack reads as a bet.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-stack.py -- assets/machine/coin-stack.png
# The render leaves the stack low in the frame; the picture is then cropped to its content and centred on the 256 square (a PIL step, see the
# art notes: the crop and centring are deterministic and run after this script).
# Blender 4.0 (apt: blender). Deterministic: fixed positions, no random numbers.
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/coin-stack.png')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def gold_material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (1.0, 0.68, 0.12, 1.0)
    p.inputs['Metallic'].default_value = 0.0
    p.inputs['Roughness'].default_value = 0.3
    p.inputs['Emission Color'].default_value = (1.0, 0.75, 0.35, 1.0)
    p.inputs['Emission Strength'].default_value = 0.22
    return mat


gold = gold_material('StackGold')
COINS = int(os.environ.get('STACK_COINS', '5'))  # the bet's stack shows 1, 3 or 5 coins by bet (round-sixty-one item PV); the default is the five-coin stack
for i in range(COINS):
    z = -0.6 + i * 0.22
    turn = math.radians(9 * ((i % 3) - 1))
    bpy.ops.mesh.primitive_cylinder_add(vertices=72, radius=1.0, depth=0.2, location=(0.0, 2.8, z))
    coin = bpy.context.active_object
    coin.rotation_euler = (0.0, 0.0, turn)
    coin.data.materials.append(gold)
    bevel = coin.modifiers.new('Bevel', 'BEVEL')
    bevel.width = 0.06
    bevel.segments = 4
    bevel.limit_method = 'ANGLE'
    bpy.ops.object.modifier_apply(modifier=bevel.name)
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


world = bpy.data.worlds.new('StackWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.07, 0.04, 0.015, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5
scene.world = world
area('Key', (-2.6, -1.6, 3.0), 3.0, 75, (1.0, 0.78, 0.4))
area('Rim', (2.6, 1.6, 2.2), 2.0, 60, (0.7, 0.8, 1.0))

cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = 3.8
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, -10.0, 8.0)
cam.rotation_euler = (math.radians(58), 0.0, 0.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 96
scene.cycles.use_denoising = False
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
