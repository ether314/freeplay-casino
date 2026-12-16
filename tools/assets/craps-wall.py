# Craps' back wall (art lane, 2026-12-15; item 3 of the queue after Roulette and Craps, "a rendered Craps table", done as the one part of a real table
# a flat felt does not have: the pyramid rubber on the far wall, where the dice are thrown).
#
# One seamless tile of black pyramid rubber seen straight on: four pyramids across, two down. The tile repeats along the top of the felt at any width
# (css/feltskin.css, `.craps-felt::after`). The scene is built six by four so the shadows of the neighbors fall into the tile's edges, and
# tools/assets/craps-wall-webp.py crops the middle four by two, so the repeat has no seam. Lights are suns (the same shading everywhere, whatever the
# position), with a green bounce from the felt on the lower faces.
#
# Run from the repo root:
#   blender -b --python tools/assets/craps-wall.py -- <work dir> [--samples 96] [--scale 100]
#   python3 -I tools/assets/craps-wall-webp.py <work dir>
# Output: <work dir>/craps-wall.png (624 x 416) -> assets/craps/wall.webp (176 x 88). Blender 4.0 (apt), Cycles on the CPU, fixed seed.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WORK = os.path.abspath(argv[0])
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
SAMPLES = int(opt('--samples', '96'))
SCALE = int(opt('--scale', '100'))
os.makedirs(WORK, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.seed = 3
sc.cycles.use_denoising = False
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.005
sc.cycles.max_bounces = 4
sc.render.resolution_x, sc.render.resolution_y = 624, 416
sc.render.resolution_percentage = SCALE
sc.render.film_transparent = False
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'None'

COLS, ROWS = 6, 4          # the scene; the middle 4 by 2 is the tile
H = 0.62                   # pyramid height, in pitches
bm = bmesh.new()
for i in range(COLS):
    for j in range(ROWS):
        x0, x1 = i - COLS / 2, i - COLS / 2 + 1
        z0, z1 = j - ROWS / 2, j - ROWS / 2 + 1
        c = [bm.verts.new((x, 0, z)) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]
        apex = bm.verts.new(((x0 + x1) / 2, -H, (z0 + z1) / 2))
        for k in range(4):
            bm.faces.new((c[k], c[(k + 1) % 4], apex))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('wall')
bm.to_mesh(me)
bm.free()
wall = bpy.data.objects.new('wall', me)
bpy.context.collection.objects.link(wall)
bpy.context.view_layer.objects.active = wall
wall.select_set(True)
bpy.ops.object.shade_flat()

m = bpy.data.materials.new('rubber')
m.use_nodes = True
nt = m.node_tree
b = nt.nodes['Principled BSDF']
b.inputs['Base Color'].default_value = (0.055, 0.055, 0.062, 1)
b.inputs['Roughness'].default_value = 0.52
b.inputs['Specular IOR Level'].default_value = 0.5
noise = nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 90
noise.inputs['Detail'].default_value = 6
bump = nt.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 0.12
bump.inputs['Distance'].default_value = 0.01
nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
wall.data.materials.append(m)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
bpy.context.collection.objects.link(cam)
cam.data.type = 'ORTHO'
cam.data.ortho_scale = COLS
cam.location = (0, -12, 0)
cam.rotation_euler = (math.pi / 2, 0, 0)
sc.camera = cam


def sun(name, energy, color, toward):
    """A sun that lights the wall from the direction `toward` (a vector from the wall to the light)."""
    o = bpy.data.objects.new(name, bpy.data.lights.new(name, 'SUN'))
    bpy.context.collection.objects.link(o)
    o.data.energy = energy
    o.data.color = color
    o.data.angle = math.radians(6)       # a soft edge on the shadows between pyramids
    o.rotation_euler = (-Vector(toward)).to_track_quat('-Z', 'Y').to_euler()
    return o


# Four faces, four tones. The camera looks along +Y and the pyramids point at it (-Y). A key high and a little left lights the top face most and the left one
# next; a faint fill from the right leaves the right face mid-dark; a green bounce from below (the felt) is all that reaches the bottom face.
sun('key', 5.0, (1.0, 0.95, 0.86), (-0.30, -0.70, 0.65))
sun('fill', 0.9, (0.9, 0.95, 1.0), (0.55, -0.80, 0.15))
sun('bounce', 1.6, (0.30, 0.95, 0.55), (0.25, -0.60, -0.75))
w = bpy.data.worlds.new('w')
sc.world = w
w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.06, 0.06, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6

sc.render.filepath = os.path.join(WORK, 'craps-wall.png')
bpy.ops.render.render(write_still=True)
print('wrote', sc.render.filepath)
