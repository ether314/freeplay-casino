# The racing lanes of Dice Race and Track Pick, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for
# the casino"): a polished brass rim, a walnut lane with an inlaid brass step mark, and gold and violet lacquer rods for the progress. They stretch
# and repeat in css/racelaneskin.css.
#
#   blender -b --python tools/assets/race-lanes.py -- [--samples 160] [--out assets/pieces]
# Writes lane-rim.webp (96 x 64, a nine-slice with a clear middle), lane-wood.webp (64 x 64, one step of lane), lane-rod-gold.webp and
# lane-rod-violet.webp (96 x 32, nine-slices). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
import math
import os
import subprocess
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'pieces')))
SAMPLES = int(opt('--samples', '160'))
UNIT = 32  # picture pixels to a unit


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(name, color, rough, metallic=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.04
    return m


def lamp(loc, energy, size, color=(1, 1, 1)):
    d = bpy.data.lights.new('a', 'AREA')
    d.energy, d.size, d.color = energy, size, color
    o = bpy.data.objects.new('a', d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def tube(points, r, m, cyclic=False):
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', r, 10, True
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for p, q in zip(sp.points, points):
        p.co = (*q, 1)
    sp.use_cyclic_u = cyclic
    cu.materials.append(m)
    o = bpy.data.objects.new('tube', cu)
    bpy.context.collection.objects.link(o)
    return o


def rim():
    """A capsule of brass tube, 3 by 2 units; its middle is left clear for the lane."""
    r, half = 0.82, 0.5
    pts = [(half + r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), 0) for a in range(-90, 91, 5)]
    pts += [(-half + r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), 0) for a in range(90, 271, 5)]
    tube(pts, 0.17, mat('brass', '#e2b24e', 0.18, 1.0), cyclic=True)


def wood():
    """One step of the lane, 2 by 2 units: walnut with its grain running along, and a brass mark at the far end."""
    m = mat('walnut', '#3a2214', 0.35, 0.0, 0.5)
    nt = m.node_tree
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    stretch = nt.nodes.new('ShaderNodeVectorMath')
    stretch.operation = 'MULTIPLY'
    stretch.inputs[1].default_value = (0.0, 5.0, 1.0)  # no change along x, so the step tiles without a seam
    nt.links.new(geo.outputs['Position'], stretch.inputs[0])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 1.6
    noise.inputs['Detail'].default_value = 7
    nt.links.new(stretch.outputs['Vector'], noise.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.36, rgb('#1d0f08')
    el[1].position, el[1].color = 0.64, rgb('#5c3820')
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    bpy.ops.mesh.primitive_plane_add(size=4)
    bpy.context.object.data.materials.append(m)
    tube([(0.93, -0.66, 0.02), (0.93, 0.66, 0.02)], 0.07, mat('mark', '#e2b24e', 0.25, 1.0))


def rod(color):
    """A lacquer rod with rounded ends, 3 by 1 units."""
    def build():
        m = mat('lacquer', color, 0.15, 0.55, 1.0)
        tube([(-1.04, 0, 0), (1.04, 0, 0)], 0.44, m)
        for s in (-1, 1):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.44, segments=48, ring_count=24, location=(s * 1.04, 0, 0))
            bpy.context.object.data.materials.append(m)
            bpy.ops.object.shade_smooth()
    return build


def shoot(build, w, h, png):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x, sc.render.resolution_y = w * 4, h * 4
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    build()
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = max(w, h) / UNIT
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, 0, 10)
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = rgb('#8d86a0')
    bg.inputs['Strength'].default_value = 0.8
    lamp((-0.4, 2.2, 2.0), 70, 1.2, (1.0, 0.95, 0.86))
    lamp((1.2, -2.4, 2.2), 20, 1.8, (0.82, 0.88, 1.0))
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = os.environ.get('TMPDIR', '/tmp')
    finish = ('import sys\nfrom PIL import Image\n'
              'im = Image.open(sys.argv[1]).convert("RGBa").resize((int(sys.argv[3]), int(sys.argv[4])), Image.LANCZOS).convert("RGBA")\n'
              'im.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    for name, build, w, h in (('lane-rim', rim, 96, 64), ('lane-wood', wood, 64, 64), ('lane-rod-gold', rod('#f0b83c'), 96, 32), ('lane-rod-violet', rod('#8a4fe0'), 96, 32)):
        png = os.path.join(tmp, name + '.png')
        shoot(build, w, h, png)
        dst = os.path.join(OUT, name + '.webp')
        subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst, str(w), str(h)])
        print('WROTE', dst, os.path.getsize(dst))


main()
