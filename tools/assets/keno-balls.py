# Keno's lottery balls (art lane, 2026-12-14; the second item of the queue after Roulette, "Keno: its board is a flat dark number grid").
#
# One sheet of four glossy balls, each with a white disc on its front for the number (the game's own text is drawn over the disc, so 80 numbers need one picture
# and the numerals stay real text a screen reader reads). Left to right, the four states of a Keno cell:
#   0  ivory      the plain, unpicked number
#   1  violet     a number you picked (the game's accent)
#   2  emerald    a drawn number that was one of your picks (a hit)
#   3  crimson    a drawn number that was not (a miss)
#
# Run from the repo root:
#   blender -b --python tools/assets/keno-balls.py -- <work dir> [--samples 96] [--scale 100]
#   python3 -I tools/assets/keno-balls-webp.py <work dir>
# Output: <work dir>/keno-balls.png (1024 x 256, transparent) -> assets/keno/balls.webp. Blender 4.0 (apt), Cycles on the CPU, fixed seed.
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WORK = os.path.abspath(argv[0])
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
SAMPLES = int(opt('--samples', '96'))
SCALE = int(opt('--scale', '100'))
os.makedirs(WORK, exist_ok=True)

# base color (linear), and how much light the enamel lets through at its edge
BALLS = [
    ('ivory',   (0.86, 0.72, 0.52, 1)),
    ('violet',  (0.30, 0.07, 0.90, 1)),
    ('emerald', (0.02, 0.55, 0.20, 1)),
    ('crimson', (0.62, 0.015, 0.05, 1)),
]
PITCH = 2.0          # ball centers, in units; the radius is 0.96, so a ball keeps a 2 percent margin
RADIUS = 0.96

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.seed = 5
sc.cycles.use_denoising = False
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.006
sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = 1024, 256
sc.render.resolution_percentage = SCALE
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'None'


def enamel(name, color):
    """Lacquered enamel with a white disc painted on the front (-Y): a mask from the object's own coordinates, so the disc is a true cap of the sphere."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes.new, nt.links.new
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.30
    b.inputs['Coat Weight'].default_value = 1.0
    b.inputs['Coat Roughness'].default_value = 0.03
    b.inputs['Specular IOR Level'].default_value = 0.5
    coord = N('ShaderNodeTexCoord')
    sep = N('ShaderNodeSeparateXYZ')
    L(coord.outputs['Object'], sep.inputs['Vector'])
    flat = N('ShaderNodeCombineXYZ')            # (x, 0, z): how far from the axis pointing at the camera
    L(sep.outputs['X'], flat.inputs['X'])
    L(sep.outputs['Z'], flat.inputs['Z'])
    ln = N('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    L(flat.outputs['Vector'], ln.inputs[0])
    edge = N('ShaderNodeMapRange')               # 1 inside 0.50, 0 outside 0.53: a crisp, slightly soft edge
    edge.inputs['From Min'].default_value = 0.53
    edge.inputs['From Max'].default_value = 0.50
    edge.inputs['To Min'].default_value = 0.0
    edge.inputs['To Max'].default_value = 1.0
    edge.clamp = True
    L(ln.outputs['Value'], edge.inputs['Value'])
    front = N('ShaderNodeMath')                  # only the camera's half
    front.operation = 'LESS_THAN'
    front.inputs[1].default_value = 0.0
    L(sep.outputs['Y'], front.inputs[0])
    mask = N('ShaderNodeMath')
    mask.operation = 'MULTIPLY'
    L(edge.outputs['Result'], mask.inputs[0])
    L(front.outputs['Value'], mask.inputs[1])
    mix = N('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = color
    mix.inputs['B'].default_value = (0.93, 0.93, 0.90, 1)
    L(mask.outputs['Value'], mix.inputs['Factor'])
    L(mix.outputs['Result'], b.inputs['Base Color'])
    bump = N('ShaderNodeBump')                   # the sticker stands a hair proud of the enamel
    bump.inputs['Strength'].default_value = 0.5
    bump.inputs['Distance'].default_value = 0.012
    L(mask.outputs['Value'], bump.inputs['Height'])
    L(bump.outputs['Normal'], b.inputs['Normal'])
    return m


for i, (name, color) in enumerate(BALLS):
    x = (i - 1.5) * PITCH
    bpy.ops.mesh.primitive_uv_sphere_add(radius=RADIUS, segments=96, ring_count=48, location=(x, 0, 0))
    ball = bpy.context.object
    ball.name = 'ball-' + name
    bpy.ops.object.shade_smooth()
    ball.data.materials.append(enamel(name, color))

# camera: orthographic, straight at the row
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
bpy.context.collection.objects.link(cam)
cam.data.type = 'ORTHO'
cam.data.ortho_scale = PITCH * 4
cam.location = (0, -12, 0)
cam.rotation_euler = (math.pi / 2, 0, 0)
sc.camera = cam


def area(name, size, size_y, energy, color, loc, look=(0, 0, 0)):
    o = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA'))
    bpy.context.collection.objects.link(o)
    o.data.shape = 'RECTANGLE'
    o.data.size, o.data.size_y = size, size_y
    o.data.energy = energy
    o.data.color = color
    o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


# a softbox high on the left (the big highlight), a cool strip low on the right (the rim), a warm bounce below
area('softbox', 7, 4, 900, (1.0, 0.97, 0.92), (-5.5, -7.0, 6.0))
area('rim', 8, 1.2, 420, (0.75, 0.88, 1.0), (7.0, -2.0, 2.5))
area('bounce', 9, 3, 90, (1.0, 0.82, 0.6), (0, -6.0, -6.0))
w = bpy.data.worlds.new('w')
sc.world = w
w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.52, 0.60, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.55

sc.render.filepath = os.path.join(WORK, 'keno-balls.png')
bpy.ops.render.render(write_still=True)
print('wrote', sc.render.filepath)
