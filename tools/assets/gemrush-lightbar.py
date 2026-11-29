# Gem Rush reel-top light bar (art lane, 2026-11-29): a row of warm lamps along the top of the reel window, rendered with Cycles as a
# transparent 1024 x 48 picture (css/scene.css puts it on .machine-gem-rush .reels::before). Seventeen lamps, one per reel gap and edge.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-lightbar.py -- assets/machine/lightbar.png
# Blender 4.0 (apt: blender). Deterministic: the lamps sit on fixed positions, no random numbers.
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/lightbar.png')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

LAMPS = 17
WIDTH = 16.0          # the picture is 16 units wide, so a lamp is about 0.94 units apart
HEIGHT = WIDTH * 48 / 1024


def lamp_material(name, strength):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (1.0, 0.55, 0.15, 1.0)
    p.inputs['Emission Color'].default_value = (1.0, 0.6, 0.2, 1.0)
    p.inputs['Emission Strength'].default_value = strength
    return mat


core = lamp_material('LampCore', 1.1)
for i in range(LAMPS):
    x = -WIDTH / 2 + (i + 0.5) * WIDTH / LAMPS
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.3, segments=32, ring_count=16, location=(x, 0.0, 0.0))
    bpy.context.active_object.data.materials.append(core)
    bpy.ops.object.shade_smooth()

# a dark backing so the lamps are seen against the backdrop, then the camera straight on
cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = WIDTH
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, -10.0, 0.0)
cam.rotation_euler = (1.5707963, 0.0, 0.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

world = bpy.data.worlds.new('LampWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.0, 0.0, 0.0, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
scene.world = world

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 64
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 2
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = 1024
scene.render.resolution_y = 48
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
