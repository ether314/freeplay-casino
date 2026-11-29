# Gem Rush SPIN button sheen (art lane, 2026-11-29): one soft diagonal glint, rendered with Cycles as a transparent 512 x 160 picture.
# css/scene.css lays it over the gold pill (.machine-gem-rush .btn-spin::after) and sweeps it across every few seconds.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-sheen.py -- assets/machine/spin-sheen.png
# Blender 4.0 (apt: blender). Deterministic: fixed geometry, no random numbers.
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/spin-sheen.png')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

mat = bpy.data.materials.new('Glint')
mat.use_nodes = True
p = mat.node_tree.nodes['Principled BSDF']
p.inputs['Base Color'].default_value = (1.0, 0.97, 0.85, 1.0)
p.inputs['Emission Color'].default_value = (1.0, 0.97, 0.85, 1.0)
p.inputs['Emission Strength'].default_value = 4.0

# a band of glint, tilted, with two thinner bands beside it so the sheen reads as light rather than a stripe
for name, x, w, strength in (('GlintCore', 0.0, 0.085, 1.0), ('GlintSide', -0.19, 0.03, 0.45), ('GlintSide2', 0.19, 0.03, 0.45)):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(x, 0.0, 0.0), rotation=(math.radians(90), 0.0, math.radians(20)))
    obj = bpy.context.active_object
    obj.scale = (w, 1.0, 1.0)
    m = mat.copy()
    m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 4.0 * strength
    obj.data.materials.append(m)

cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = 1.0
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, -6.0, 0.0)
cam.rotation_euler = (math.radians(90), 0.0, 0.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

world = bpy.data.worlds.new('SheenWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.0, 0.0, 0.0, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
scene.world = world

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 32
scene.cycles.use_denoising = False
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = 512
scene.render.resolution_y = 160
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
