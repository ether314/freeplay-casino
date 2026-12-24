# Race track backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-track, the seventh).
# A strip of turf for the horse-race lanes: real grass blades mown in bands that lean opposite ways, a white start line painted on the grass at the left, a painted
# black-and-white finish at the right, and a white running rail on posts along the far side with a winning post at the finish. 2026-12-23: the first one was a flat
# noise-green plane with a checker tile. The lane stretches the picture (background 100% 100%), so it is a long, thin frame: 1400 by 100 px (2800 by 200 with hd),
# seen from 35 degrees off the vertical, orthographic. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/track-backdrop.py -- assets/track/bg-track-1400.png
#                          blender -b --python tools/assets/track-backdrop.py -- assets/track/bg-track-2800.png hd
# then  python3 tools/assets/track-turf-light.py  (edge shading, stronger bands)  and  python3 tools/assets/backdrop-ladders.py track --write
import math
import os
import random
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/track/bg-track-1400.png'))
W, H = (2800, 200) if HD else (1400, 100)
LEN = 40.0
TILT = math.radians(35)
SEEN = LEN / 14.0                          # the strip's height on screen
DEEP = SEEN / math.cos(TILT) + 0.3         # the ground that fills it
BANDS = 14                                 # mown bands across, matching track-turf-light.py
FINISH = 3.0                               # the finish's width, as before
START_X, START_W = -LEN / 2 + 1.2, 0.22
CELL_X = FINISH / 4
CELL_Y = CELL_X / math.cos(TILT)           # square as seen

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 64
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'  # Filmic lifts the greens; Standard keeps the turf colours
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.5, 0.66, 0.9, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.55


def mat(name, color, rough=0.8, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = 0.25
    if emit:
        b.inputs['Emission Color'].default_value = (*color, 1.0)
        b.inputs['Emission Strength'].default_value = emit
    return m


def mesh(name, verts, faces, mats, idx):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set('material_index', idx)
    bpy.context.collection.objects.link(bpy.data.objects.new(name, me))


# 0-2 the lighter band's greens, 3-5 the darker band's, 6 painted white, 7 painted black, 8 soil
greens = [(0.03, 0.42, 0.09), (0.055, 0.48, 0.085), (0.02, 0.34, 0.085), (0.012, 0.24, 0.07), (0.025, 0.29, 0.068), (0.008, 0.19, 0.062)]
mats = [mat(f'blade{i}', c, 0.6, 0.05) for i, c in enumerate(greens)]
mats += [mat('paint-white', (0.82, 0.84, 0.78), 0.7, 0.12), mat('paint-black', (0.006, 0.008, 0.007), 0.8), mat('soil', (0.008, 0.12, 0.035), 0.95)]


def paint(x, y):
    """The paint at a spot, or None for grass."""
    if abs(x - START_X) <= START_W / 2:
        return 6
    if x >= LEN / 2 - FINISH:
        return 6 if (int((x - (LEN / 2 - FINISH)) / CELL_X) + int((y + DEEP / 2) / CELL_Y)) % 2 == 0 else 7
    return None


# the ground under the blades, in cells so the paint is on it too
gv, gf, gi = [], [], []
nx, ny = 1600, 24
for j in range(ny + 1):
    for i in range(nx + 1):
        gv.append((-LEN / 2 + LEN * i / nx, -DEEP / 2 + DEEP * j / ny, 0.0))
for j in range(ny):
    for i in range(nx):
        a = j * (nx + 1) + i
        gf.append((a, a + 1, a + nx + 2, a + nx + 1))
        p = paint(-LEN / 2 + LEN * (i + 0.5) / nx, -DEEP / 2 + DEEP * (j + 0.5) / ny)
        gi.append(8 if p is None else p)
mesh('ground', gv, gf, mats, gi)

rnd = random.Random(7)
bv, bf, bi = [], [], []
for _ in range(int(LEN * DEEP * 620)):
    x, y = rnd.uniform(-LEN / 2, LEN / 2), rnd.uniform(-DEEP / 2, DEEP / 2)
    band = int((x + LEN / 2) / (LEN / BANDS)) % 2
    p = paint(x, y)
    tall = rnd.uniform(0.04, 0.075) if p is not None else rnd.uniform(0.07, 0.15)
    lean = (0.075 if band else -0.075) * (0.3 if p is not None else 1.0) + rnd.uniform(-0.03, 0.03)
    turn = rnd.uniform(-math.pi / 3, math.pi / 3)
    wx, wy = 0.013 * math.cos(turn), 0.013 * math.sin(turn)
    k = len(bv)
    bv += [(x - wx, y - wy, 0.0), (x + wx, y + wy, 0.0), (x + lean, y + rnd.uniform(-0.04, 0.04), tall)]
    bf.append((k, k + 1, k + 2))
    bi.append(p if p is not None else (3 if band else 0) + rnd.randrange(3))
mesh('grass', bv, bf, mats, bi)

# the running rail on the far side, on posts, and the winning post at the finish
white = mat('rail', (0.85, 0.86, 0.84), 0.3, 0.08)
red = mat('post-red', (0.7, 0.012, 0.02), 0.35, 0.15)
RAIL_Y, RAIL_Z = 1.14, 0.52


def cyl(loc, r, depth, m, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    bpy.context.object.data.materials.append(m)


x = -LEN / 2 + 0.55
while x < LEN / 2:
    cyl((x, RAIL_Y, RAIL_Z / 2), 0.068, RAIL_Z, white)
    x += 2.15
cyl((0, RAIL_Y, RAIL_Z), 0.082, LEN, white, (0, math.pi / 2, 0))
post_x = LEN / 2 - FINISH - 0.1
cyl((post_x, RAIL_Y - 0.12, 0.34), 0.055, 0.68, white)
cyl((post_x, RAIL_Y - 0.16, 0.68), 0.125, 0.06, red, (TILT, 0, 0), 48)
cyl((post_x, RAIL_Y - 0.2, 0.68), 0.052, 0.06, white, (TILT, 0, 0), 32)

# a low sun from the upper left (blade and rail shadows), and the camera
bpy.ops.object.light_add(type='SUN', location=(0, 0, 10))
sun = bpy.context.active_object
sun.data.energy = 3.2
sun.data.angle = math.radians(6)
sun.data.color = (1.0, 0.93, 0.8)
sun.rotation_euler = Vector((0.45, -0.35, -0.82)).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.object.camera_add(location=(0.0, -20.0 * math.sin(TILT), 20.0 * math.cos(TILT)), rotation=(TILT, 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = LEN
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
