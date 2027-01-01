# The rope knot piece of Rope Knots (art lane, 2027-01-01): a trefoil of hemp rope, rendered head on in Cycles with a transparent background. The
# knot is the picture on each of the seven knot pieces of the deck (css/knotskin.css): an idle piece shows it dimmed, and a tied piece tints
# it with the two rope colors it joins (the tint is masked by this picture's alpha, so the shape is the knot's own).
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

OUT = os.path.abspath(opt('--out', ''))
SAMPLES = int(opt('--samples', '96'))
SIZE = int(opt('--size', '320'))
N = 192  # points along the curve


def trefoil(t):
    # a (2, 3) torus knot: three crossings seen from above, with the rope rising and falling through them
    r = 2 + math.cos(3 * t)
    return (0.3 * r * math.cos(2 * t), 0.3 * r * math.sin(2 * t), 0.3 * math.sin(3 * t))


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

# the rope: one closed poly curve, swept into a tube
curve = bpy.data.curves.new('Knot', 'CURVE')
curve.dimensions = '3D'
curve.bevel_depth = 0.085
curve.bevel_resolution = 5
curve.resolution_u = 12
curve.use_fill_caps = True
spline = curve.splines.new('POLY')
spline.points.add(N - 1)
for i in range(N):
    x, y, z = trefoil(2 * math.pi * i / N)
    spline.points[i].co = (x, y, z, 1.0)
spline.use_cyclic_u = True
obj = bpy.data.objects.new('Knot', curve)
bpy.context.collection.objects.link(obj)

# hemp: an ivory-tan fibre, with a fine noise bump for the lay of the strands
mat = bpy.data.materials.new('Hemp')
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.78, 0.66, 0.43, 1.0)
bsdf.inputs['Roughness'].default_value = 0.74
noise = nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 90.0
noise.inputs['Detail'].default_value = 6.0
bump = nt.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 0.18
nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
obj.data.materials.append(mat)

# light: a soft key from above left, a fill from the right, and a low sun for the rim
bpy.ops.object.light_add(type='AREA', location=(-2.5, -2.0, 5.0))
key = bpy.context.object
key.data.energy = 700
key.data.size = 4.0
bpy.ops.object.light_add(type='AREA', location=(3.5, 1.5, 3.0))
fill = bpy.context.object
fill.data.energy = 260
fill.data.size = 5.0
bpy.ops.object.light_add(type='SUN', location=(0, 0, 6))
sun = bpy.context.object
sun.data.energy = 1.6
sun.rotation_euler = (0.5, 0.2, 0.0)

# camera: straight down on the knot, orthographic so the picture is the knot and nothing else
bpy.ops.object.camera_add(location=(0, 0, 8))
cam = bpy.context.object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 2.6
scene.camera = cam

os.makedirs(OUT, exist_ok=True)
scene.render.filepath = os.path.join(OUT, 'knot.png')
bpy.ops.render.render(write_still=True)
print('rendered', scene.render.filepath)
