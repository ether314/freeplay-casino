# Gem Rush MEGA WIN ribbon (art lane, 2026-11-29): a crimson banner with gold tails, rendered with Cycles as a transparent 1024 x 256
# picture. The big-win banner puts it behind the title (css/app.css, .bw-inner::before), so the gold title has a shape to sit on.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-ribbon.py -- assets/machine/ribbon.png
# Blender 4.0 (apt: blender). Deterministic: fixed geometry, no random numbers.
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/ribbon.png')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, colour, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (colour[0], colour[1], colour[2], 1.0)
    p.inputs['Metallic'].default_value = metallic
    p.inputs['Roughness'].default_value = roughness
    return mat


crimson = material('Crimson', (0.6, 0.05, 0.1), 0.0, 0.42)
crimson.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (0.6, 0.05, 0.1, 1.0)
crimson.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.12
gold = material('RibbonGold', (1.0, 0.72, 0.3), 0.0, 0.3)
gold.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1.0, 0.75, 0.35, 1.0)
gold.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.35


def box(name, loc, scale, rot, mat):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.ops.object.shade_flat()
    return obj


# the band, centred, and a gold edge along its top and bottom
box('Band', (0.0, 0.0, 0.0), (6.4, 1.0, 1.0), (0.0, 0.0, 0.0), crimson)
box('EdgeTop', (0.0, 0.0, 0.52), (6.4, 1.02, 0.05), (0.0, 0.0, 0.0), gold)
box('EdgeBottom', (0.0, 0.0, -0.52), (6.4, 1.02, 0.05), (0.0, 0.0, 0.0), gold)
# two folded tails at the ends, angled down, so the ribbon reads as a banner
for side, x in (('L', -3.4), ('R', 3.4)):
    box('Tail' + side, (x, 0.0, -0.9), (1.3, 0.9, 0.8), (0.0, 0.0, math.radians(14 if side == 'R' else -14)), crimson)
    box('TailEdge' + side, (x, 0.0, -0.9), (1.32, 0.92, 0.06), (0.0, 0.0, math.radians(14 if side == 'R' else -14)), gold)

sun = bpy.data.lights.new('Sun', 'SUN')
sun.energy = 3.0
sun_obj = bpy.data.objects.new('Sun', sun)
sun_obj.rotation_euler = (math.radians(35), 0.0, math.radians(-30))
bpy.context.collection.objects.link(sun_obj)

cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = 8.0
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, -10.0, 0.0)
cam.rotation_euler = (math.radians(90), 0.0, 0.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

world = bpy.data.worlds.new('RibbonWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.0, 0.0, 0.0, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.4
scene.world = world

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 96
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 4
scene.view_settings.view_transform = 'Standard'
# the width in pixels: 1024 (the default) or RIBBON_RES, e.g. 1280 for a 3x phone, where the banner is drawn about 1260 device px wide
# (art lane, round one hundred and seventy-two, item CJ); the same aspect (4 : 1) at either size
RIBBON_RES = int(os.environ.get('RIBBON_RES', '1024'))
scene.render.resolution_x = RIBBON_RES
scene.render.resolution_y = RIBBON_RES // 4
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
