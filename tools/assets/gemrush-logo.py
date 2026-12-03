# Gem Rush logo (art lane, 2026-11-24): "GEM RUSH" as beveled gold lettering, rendered with Cycles as a transparent 1024 x 256
# picture. The plaque's title is still text in the page (for screen readers); the picture is its background.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-logo.py -- assets/machine/logo-gem-rush.png
# The Boost plaque:        blender -b --python tools/assets/gemrush-logo.py -- assets/machine/logo-gem-rush-boost.png 'GEM RUSH BOOST'
# Blender 4.0 (apt: blender). Deterministic: no random numbers, so a re-run gives the same picture.
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/logo-gem-rush.png')
# the words on the plaque: the base machine's 'GEM RUSH' (the default), or the Boost machine's 'GEM RUSH BOOST' (queue 320, 2026-12-03)
TEXT = argv[1] if len(argv) > 1 else 'GEM RUSH'

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# the lettering: Blender's built-in font, extruded and beveled so each letter has a gold edge
bpy.ops.object.text_add(location=(0.0, 0.0, 0.0))
text = bpy.context.active_object
text.data.body = TEXT
text.data.align_x = 'CENTER'
text.data.align_y = 'CENTER'
text.data.extrude = 0.06
text.data.bevel_depth = 0.035
text.data.bevel_resolution = 4
text.data.size = 1.0
text.data.space_character = 1.0
# the base 'GEM RUSH' keeps size 1.0 (its picture is unchanged); any other words are scaled to 4.9 units of the 5.2-unit frame, so they fit
if TEXT != 'GEM RUSH':
    bpy.context.view_layer.update()
    text.data.size = 4.9 / text.dimensions.x

gold = bpy.data.materials.new('LogoGold')
gold.use_nodes = True
p = gold.node_tree.nodes['Principled BSDF']
p.inputs['Base Color'].default_value = (1.0, 0.66, 0.2, 1.0)
p.inputs['Metallic'].default_value = 1.0
p.inputs['Roughness'].default_value = 0.2
text.data.materials.append(gold)

world = bpy.data.worlds.new('LogoWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.3, 0.16, 0.05, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
scene.world = world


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


area('Key', (-2.0, -2.0, 4.0), 4.0, 260, (1.0, 0.8, 0.5))
area('Rim', (3.0, 1.5, 2.5), 2.0, 120, (0.7, 0.8, 1.0))
area('Fill', (0.0, 0.0, 6.0), 5.0, 60, (1.0, 0.9, 0.7))

# the camera looks straight down at the lettering; the width of the text sets the frame
cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = 5.2
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, 0.0, 10.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 96
scene.cycles.use_denoising = False
# Standard, not AgX: AgX would bleach the gold toward white
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = 1024
scene.render.resolution_y = 256
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
