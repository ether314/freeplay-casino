# The rope knot piece of Rope Knots (art lane, 2027-01-01): a trefoil of hemp rope, rendered head on in Cycles with a transparent background. The
# knot is the picture on each of the seven knot pieces of the deck (css/knotskin.css): an untied piece shows it in plain hemp, and a tied piece
# colors it with the two rope colors it joins (the color layer is masked by this picture's alpha, so the shape is the knot's own).
#
#   flock /tmp/hive-blender.lock blender -b -t 2 -P tools/assets/rope-knot.py -- --out DIR [--samples 96] [--size 320]   (renders DIR/knot.png)
#   python3 -I tools/assets/rope-knot.py --web DIR                                                                      (writes assets/pieces/knot.webp)
# Blender 4.0 (apt), Cycles on the CPU; the web step needs python3-pil. Nothing is downloaded.
import math
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default


def to_web(src_dir):
    from PIL import Image
    im = Image.open(os.path.join(src_dir, 'knot.png')).convert('RGBA')
    im = im.resize((256, 256), Image.LANCZOS)
    out = os.path.join(ROOT, 'assets', 'pieces', 'knot.webp')
    im.save(out, 'WEBP', quality=92, method=6)
    print(out)


if '--web' in argv:
    to_web(opt('--web', ''))
    sys.exit(0)

import bpy  # noqa: E402  (Blender only)
from mathutils import Vector  # noqa: E402

OUT = os.path.abspath(opt('--out', ''))
SAMPLES = int(opt('--samples', '96'))
SIZE = int(opt('--size', '320'))
N = 720  # points along the curve
STRAND = 0.11  # radius of one of the three strands
LAY = 0.095  # how far each strand lies from the rope's center line
PITCH = 0.85  # length of rope in one turn of the lay


def trefoil(t):
    # a (2, 3) torus knot: three crossings seen from above, with the rope rising and falling through them
    r = 2 + math.cos(3 * t)
    return (0.3 * r * math.cos(2 * t), 0.3 * r * math.sin(2 * t), 0.33 * math.sin(3 * t))


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = False
scene.render.resolution_x = SIZE
scene.render.resolution_y = SIZE
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'

# hemp: a warm tan fibre, with a fine noise bump for the grain of each strand. Blender's colors are linear: this is sRGB #c89c5c.
mat = bpy.data.materials.new('Hemp')
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.578, 0.333, 0.107, 1.0)
bsdf.inputs['Roughness'].default_value = 0.82
noise = nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 40.0
noise.inputs['Detail'].default_value = 6.0
bump = nt.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 0.35
nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])

# the rope: three strands laid around the closed trefoil, each a poly curve swept into a tube. A whole number of turns, so each strand closes.
path = [Vector(trefoil(2 * math.pi * i / N)) for i in range(N)]
along = [0.0]
for i in range(1, N + 1):
    along.append(along[-1] + (path[i % N] - path[i - 1]).length)
turns = round(along[-1] / PITCH)
for k in range(3):
    curve = bpy.data.curves.new('Strand', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = STRAND
    curve.bevel_resolution = 5
    spline = curve.splines.new('POLY')
    spline.points.add(N - 1)
    for i in range(N):
        t = (path[(i + 1) % N] - path[i - 1]).normalized()
        n = t.cross(Vector((0, 0, 1))).normalized()  # the trefoil never runs straight up, so this frame never flips
        b = t.cross(n)
        a = 2 * math.pi * (turns * along[i] / along[-1] + k / 3)
        q = path[i] + LAY * (math.cos(a) * n + math.sin(a) * b)
        spline.points[i].co = (q.x, q.y, q.z, 1.0)
    spline.use_cyclic_u = True
    obj = bpy.data.objects.new('Strand', curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)

# light: a soft key from above left, a fill from the right, and a low sun for the rim
bpy.ops.object.light_add(type='AREA', location=(-2.5, -2.0, 5.0))
key = bpy.context.object
key.data.energy = 330
key.data.size = 4.0
bpy.ops.object.light_add(type='AREA', location=(3.5, 1.5, 3.0))
fill = bpy.context.object
fill.data.energy = 90
fill.data.size = 5.0
bpy.ops.object.light_add(type='SUN', location=(0, 0, 6))
sun = bpy.context.object
sun.data.energy = 1.4
sun.rotation_euler = (0.5, 0.2, 0.0)

# camera: straight down on the knot, orthographic so the picture is the knot and nothing else
bpy.ops.object.camera_add(location=(0, 0, 8))
cam = bpy.context.object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 2.32
scene.camera = cam

os.makedirs(OUT, exist_ok=True)
scene.render.filepath = os.path.join(OUT, 'knot.png')
bpy.ops.render.render(write_still=True)
print('rendered', scene.render.filepath)
