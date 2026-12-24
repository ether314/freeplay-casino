# Mirror Maze's mirrors, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the casino"): a curved
# silvered glass in a brass bead frame with a pivot at each end, once lying "/" and once "\", each lit from the upper left.
#
#   blender -b --python tools/assets/maze-mirrors.py -- [--samples 128] [--out assets/pieces]
# Writes mirror-slash.webp and mirror-back.webp (200 x 200: one grid cell of the board, 100 units). Blender 4.0 (apt), Cycles on the CPU; needs
# python3-pil.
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
SAMPLES = int(opt('--samples', '128'))


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(color, rough, metallic=1.0):
    m = bpy.data.materials.new(color)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    return m


def curve(points, depth, m, angle, z, cyclic=False, flat=1.0):
    cu = bpy.data.curves.new('c', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', depth, 16, True
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for p, q in zip(sp.points, points):
        p.co = (q[0], q[1], 0, 1)
    sp.use_cyclic_u = cyclic
    cu.materials.append(m)
    o = bpy.data.objects.new('c', cu)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = (0, 0, angle)
    o.location.z = z
    o.scale.z = flat
    return o


def mirror(angle):
    brass, silver = mat('#dcae4c', 0.16), mat('#e9f2ff', 0.03)
    half, wide = 3.95, 0.82
    curve([(-half, 0), (half, 0)], wide, silver, angle, 0, flat=0.45)  # the glass is gently rounded: it mirrors a window on one side and the dim room on the other
    frame = [(half * s, wide * t) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    # two slanting glints on the glass, the way a mirror catches a window
    glint = bpy.data.materials.new('glint')
    glint.use_nodes = True
    g = glint.node_tree.nodes['Principled BSDF']
    g.inputs['Base Color'].default_value = (1, 1, 1, 1)
    g.inputs['Emission Color'].default_value = (1, 1, 1, 1)
    g.inputs['Emission Strength'].default_value = 1.2
    ca, sa = math.cos(angle), math.sin(angle)
    for at, r in ((-1.7, 0.09), (-1.2, 0.045)):
        ends = [(at - 0.7, -0.85), (at + 0.7, 0.85)]
        curve([(x * ca - y * sa, x * sa + y * ca) for x, y in ends], r, glint, 0, 0.6, flat=0.2)
    curve(frame, 0.24, brass, angle, 0.2, cyclic=True)
    for s in (-1, 1):
        x, y = s * (half + 0.3) * math.cos(angle), s * (half + 0.3) * math.sin(angle)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.62, segments=48, ring_count=24, location=(x, y, 0.1))
        o = bpy.context.object
        o.scale.z = 0.7
        o.data.materials.append(brass)
        bpy.ops.object.shade_smooth()


def shoot(angle, name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x = sc.render.resolution_y = 400
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    mirror(angle)
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 10
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, 0, 20)
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    where = nt.nodes.new('ShaderNodeTexCoord')
    # a room to mirror: bands of light and dark from the ceiling down, tipped a little so the two sides of the glass differ
    tip = nt.nodes.new('ShaderNodeVectorMath')
    tip.operation = 'DOT_PRODUCT'
    tip.inputs[1].default_value = (-0.22, 0.34, 1.0)
    nt.links.new(where.outputs['Generated'], tip.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, rgb('#1d1830')
    el[1].position, el[1].color = 1.0, rgb('#b4ccf0')
    for pos, col in ((0.45, '#3c3760'), (0.8, '#7f93c4'), (0.9, '#f4f9ff')):
        e = el.new(pos)
        e.color = rgb(col)
    nt.links.new(tip.outputs['Value'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], nt.nodes['Background'].inputs['Color'])
    for direction, strength, color in (((-0.45, 0.6, 0.66), 3.0, (1.0, 0.95, 0.86)), ((0.6, -0.55, 0.55), 0.8, (0.82, 0.88, 1.0))):
        d = bpy.data.lights.new('s', 'SUN')
        d.energy, d.color, d.angle = strength, color, math.radians(10)
        o = bpy.data.objects.new('s', d)
        bpy.context.collection.objects.link(o)
        o.rotation_euler = (-Vector(direction)).to_track_quat('-Z', 'Y').to_euler()
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), name + '.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    finish = ('import sys\nfrom PIL import Image\n'
              'im = Image.open(sys.argv[1]).convert("RGBa").resize((200, 200), Image.LANCZOS).convert("RGBA")\n'
              'im.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    dst = os.path.join(OUT, name + '.webp')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


os.makedirs(OUT, exist_ok=True)
shoot(math.radians(45), 'mirror-slash')
shoot(math.radians(-45), 'mirror-back')
