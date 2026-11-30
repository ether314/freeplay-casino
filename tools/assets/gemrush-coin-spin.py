# Gem Rush coin turning (art lane, 2026-11-29): the win coin of gemrush-coin.py, rendered at eight Y-turns, 45 degrees apart, as a frame
# sequence for one WebP strip (assets/machine/coin-spin.webp, 8 frames of 128 px: 1024 x 128; round one hundred and fifty, PN. The coin is drawn at
# 40 CSS px, so 128 px frames read at 3x and are 1.6 times at 2x; the 256 px frames were 3.2 and 2.1 times. The packed strip in the repo was resampled
# from its 256 px frames, because the frames are not kept; a rerun packs 128 px frames from these renders). The coin flight steps through them, so the coin turns over.
# Run from the repo root:  blender -b --python tools/assets/gemrush-coin-spin.py -- /path/to/frames     (then pack with the strip step in docs/lanes/art.md)
# Blender 4.0 (apt: blender). Deterministic.
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
FRAMES = os.path.abspath(argv[0] if argv else 'coin-frames')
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

# turn the coin about its vertical axis, one frame per 45 degrees, and render each frame
parts = [coin, ring, gem]
os.makedirs(FRAMES, exist_ok=True)
for k in range(8):
    for p in parts:
        p.rotation_euler = (0.0, math.radians(45 * k), 0.0)
    scene.render.filepath = os.path.join(FRAMES, "f%d.png" % k)
    bpy.ops.render.render(write_still=True)
print("wrote 8 frames to", FRAMES)
