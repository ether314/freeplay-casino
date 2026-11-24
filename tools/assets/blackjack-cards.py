# The Blackjack tile's card, in 3D (art lane, 2026-11-24): one ivory playing card, a rounded slab with a little thickness, tilted so its edge reads,
# with a soft shadow on a transparent backdrop. The card's rank and suit stay HTML text on top (`miniCard3d` in js/lobby.js), so the picture is the card's body only.
#
# The picture is 110 x 146 css px at four pixels per css px: the card is 74 x 106 in the middle, with an 18 px margin on the sides and top and a 22 px margin
# below for the shadow. css/scene.css puts the picture behind each card with that margin (`inset: -18px -18px -22px -18px`).
#
# Run from the repo root:   blender -b --python tools/assets/blackjack-cards.py -- assets/machine/blackjack-card.png
# Blender 4.0 (apt: blender). Deterministic: Cycles with a fixed seed, so a re-run gives the same picture.
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/blackjack-card.png')

PX = 4                      # render pixels per css px
W, H = 110, 146             # the picture, in css px (the card 74 x 106 inside it)
# the outline is a little smaller than the card drawn on the picture: the bevel and the smoothing grow the silhouette by about 3 px (measured on the render: 78 x 109.5 for 74 x 106)
CARD_W, CARD_H, RADIUS = 70.2, 105.1, 8.5
THICK = 2.6                 # half the slab's thickness: the rounded edge's radius

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 128
scene.cycles.seed = 7
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_x = W * PX
scene.render.resolution_y = H * PX
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
scene.world = bpy.data.worlds.new('world')
scene.world.use_nodes = True
bg = scene.world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.9, 0.9, 0.95, 1.0)
bg.inputs['Strength'].default_value = 0.6

# the rounded card: a rounded outline, filled top and bottom, its sides closed, then bevelled so the edges are round
import bmesh

def rounded_outline(w, h, r, steps=6):
    pts = []
    corners = [(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]
    for cx, cy, a0 in corners:
        for i in range(steps + 1):
            a = math.radians(a0 + 90 * i / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts[:-1]  # the last point repeats the first

outline = rounded_outline(CARD_W, CARD_H, RADIUS)
mesh = bpy.data.meshes.new('card')
bm = bmesh.new()
top = [bm.verts.new((x, y, THICK)) for x, y in outline]
bot = [bm.verts.new((x, y, -THICK)) for x, y in outline]
n = len(outline)
bm.faces.new(top)
bm.faces.new(list(reversed(bot)))
for i in range(n):
    j = (i + 1) % n
    bm.faces.new([top[i], top[j], bot[j], bot[i]])
bm.normal_update()
bm.to_mesh(mesh)
bm.free()
mesh.update()
card = bpy.data.objects.new('card', mesh)
scene.collection.objects.link(card)
bev = card.modifiers.new('round', 'BEVEL')
bev.width = THICK * 0.8
bev.segments = 4
bev.limit_method = 'ANGLE'
sub = card.modifiers.new('smooth', 'SUBSURF')
sub.levels = 1
sub.render_levels = 2

mat = bpy.data.materials.new('ivory')
mat.use_nodes = True
pbsdf = mat.node_tree.nodes['Principled BSDF']
pbsdf.inputs['Base Color'].default_value = (0.97, 0.95, 0.90, 1.0)
pbsdf.inputs['Roughness'].default_value = 0.38
pbsdf.inputs['Specular IOR Level'].default_value = 0.5 if 'Specular IOR Level' in pbsdf.inputs else 0.5
card.data.materials.append(mat)

# tilted back about its x axis, so the slab's edge reads and the card stands a little away from the viewer
card.rotation_euler = (math.radians(-16), 0.0, 0.0)  # a tilt of 16 degrees: the edge reads; the outline's height is set so the drawn card stays 106 css px tall (the tilt shortens it)
card.location = (0.0, 2.0, 0.0)  # the card's centre sits 2 px above the picture's middle (the shadow margin is below it)

# the shadow catcher: a floor behind the card, so only the shadow shows on the transparent backdrop
bpy.ops.mesh.primitive_plane_add(size=900, location=(0, 0, -26), rotation=(0, 0, 0))
floor = bpy.context.active_object
floor.is_shadow_catcher = True

# the lights and the camera. The card faces +Z, so the camera looks down from above it.
target = bpy.data.objects.new('aim', None)
scene.collection.objects.link(target)
target.location = (0.0, 0.0, 0.0)

def aimed_light(kind, location, size, energy):
    bpy.ops.object.light_add(type=kind, location=location)
    light = bpy.context.active_object
    light.data.size = size
    light.data.energy = energy
    con = light.constraints.new('TRACK_TO')
    con.target = target
    con.track_axis = 'TRACK_NEGATIVE_Z'
    con.up_axis = 'UP_Y'
    return light

# a soft key light from the top left, large so its shadow is soft, and a dim fill from the front
aimed_light('AREA', (-80.0, -50.0, 400.0), 170.0, 600000.0)
aimed_light('AREA', (0.0, -200.0, 200.0), 260.0, 120000.0)

# an orthographic camera straight down the z axis: one unit is one css px, and the picture's height is the ortho scale
bpy.ops.object.camera_add(location=(0.0, 0.0, 400.0), rotation=(0.0, 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = H
scene.camera = cam

scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
