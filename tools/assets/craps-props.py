# The stickman's things on the craps felt, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the
# casino"): the long rattan stick with its hooked end and leather grip, and the walnut bowl that holds the spare red dice.
# css/crapspropskin.css lays them on the felt on a wide screen.
#
#   blender -b --python tools/assets/craps-props.py -- [--samples 128] [--only stick|bowl] [--out assets/table]
# Writes craps-stick.webp (440 x 160) and craps-bowl.webp (300 x 220), transparent, with a soft contact shadow baked in. Blender 4.0 (apt), Cycles
# on the CPU; needs python3-pil.
import math
import os
import random
import subprocess
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'table')))
SAMPLES = int(opt('--samples', '128'))
ONLY = opt('--only', '')


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(name, color, metallic=0.0, rough=0.35, coat=0.0, transmission=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.06
    b.inputs['Transmission Weight'].default_value = transmission
    b.inputs['IOR'].default_value = 1.49
    return m


def grained(name, dark, light, scale, rough=0.32, coat=0.6):
    m = mat(name, light, rough=rough, coat=coat)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = scale
    nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.5
    n.inputs['Detail'].default_value = 4.0
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.36, rgb(dark)
    el[1].position, el[1].color = 0.64, rgb(light)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m


def link(o, m, bevel=0.0):
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.use_auto_smooth = True
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments, mod.limit_method = bevel, 4, 'ANGLE'
    return o


def tube(points, radius, m):
    """A rod along a smooth path, rounded at both ends."""
    cu = bpy.data.curves.new('c', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', radius, 8, True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(points) - 1)
    for p, co in zip(sp.bezier_points, points):
        p.co = co
        p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('tube', cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(m)
    for co in (points[0], points[-1]):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=co, segments=24, ring_count=12)
        link(bpy.context.object, m)
    return o


def stick():
    rattan = grained('rattan', '#7a4a1c', '#d9a65a', (14.0, 14.0, 14.0), rough=0.24, coat=0.8)
    leather = mat('leather', '#1a1012', rough=0.55)
    brass = mat('brass', '#e3bb62', metallic=1.0, rough=0.2)
    z = 0.085
    # the shaft runs along x, bends at the far end into the hook that drags the dice back
    shaft = [Vector((-2.35, 0.0, z)), Vector((-0.6, 0.02, z)), Vector((1.25, 0.04, z)), Vector((1.82, 0.08, z)), Vector((2.1, 0.3, z)),
             Vector((2.05, 0.6, z)), Vector((1.76, 0.66, z))]
    tube(shaft, 0.072, rattan)
    for x in (-1.45, -0.35, 0.75):  # the cane's knuckles
        bpy.ops.mesh.primitive_torus_add(major_radius=0.074, minor_radius=0.016, location=(x, 0.02, z), rotation=(0, math.radians(90), 0))
        link(bpy.context.object, rattan)
    tube([Vector((-2.38, 0.0, z)), Vector((-1.62, 0.008, z))], 0.094, leather)
    for x in (-1.62, -2.36):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.094, minor_radius=0.022, location=(x, 0.0, z), rotation=(0, math.radians(90), 0))
        link(bpy.context.object, brass)


def die(center, turn, faces, mats):
    red, white = mats
    s = 0.19
    bpy.ops.mesh.primitive_cube_add(size=2 * s, location=center)
    o = bpy.context.object
    o.rotation_euler = turn
    link(o, red, 0.045)
    bpy.context.view_layer.update()
    M = Matrix.Translation(Vector(center)) @ turn.to_matrix().to_4x4()
    spots = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)],
             5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
    axes = [((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)), ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
            ((-1, 0, 0), (0, -1, 0), (0, 0, 1)), ((0, 1, 0), (-1, 0, 0), (0, 0, 1)), ((0, 0, -1), (1, 0, 0), (0, -1, 0))]
    for n, (nrm, u, v) in zip(faces, axes):
        N, U, V = Vector(nrm), Vector(u), Vector(v)
        for a, b in spots[n]:
            p = M @ (N * (s * 0.985) + U * (a * s * 0.52) + V * (b * s * 0.52))
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.033, location=p, segments=20, ring_count=10)
            dot = bpy.context.object
            dot.rotation_euler = (M.to_3x3() @ N).to_track_quat('Z', 'Y').to_euler()
            dot.scale = (1, 1, 0.3)
            link(dot, white)


def oval(z, rx, ry, minor, m):
    bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=minor, major_segments=128, minor_segments=20, location=(0, 0, z))
    o = bpy.context.object
    me = o.data
    for v in me.vertices:  # stretch the ring, not its round section
        a = math.atan2(v.co.y, v.co.x)
        v.co.x += math.cos(a) * (rx - 1.0)
        v.co.y += math.sin(a) * (ry - 1.0)
    return link(o, m)


def bowl():
    walnut = grained('walnut', '#2a1408', '#8a5327', (0.8, 9.0, 9.0), rough=0.3, coat=0.8)
    lining = mat('lining', '#0d2b1c', rough=0.9)
    brass = mat('brass', '#e3bb62', metallic=1.0, rough=0.2)
    red = mat('red', '#c3101c', rough=0.05, coat=0.6, transmission=0.55)
    white = mat('white', '#f6f2ea', rough=0.3)
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=1.0, depth=0.1, location=(0, 0, 0.05))
    o = bpy.context.object
    o.scale = (1.02, 0.68, 1.0)
    link(o, walnut, 0.02)
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=1.0, depth=0.012, location=(0, 0, 0.106))
    o = bpy.context.object
    o.scale = (0.9, 0.58, 1.0)
    link(o, lining)
    for z, mm in ((0.1, 0.12), (0.19, 0.11), (0.27, 0.1)):
        oval(z, 1.02, 0.68, mm, walnut)
    oval(0.375, 1.02, 0.68, 0.022, brass)
    random.seed(4)
    spots = [(-0.5, 0.08), (-0.06, -0.14), (0.42, 0.04), (-0.2, 0.26), (0.24, 0.24)]
    for i, (x, y) in enumerate(spots):
        turn = Matrix.Rotation(math.radians(random.uniform(0, 90)), 3, 'Z').to_euler()
        top = [5, 2, 6, 3, 4][i]
        rest = [f for f in (1, 2, 3, 4, 5, 6) if f not in (top, 7 - top)]
        die((x, y, 0.3), turn, [top, rest[0], rest[1], 7 - rest[1], 7 - rest[0], 7 - top], (red, white))


def sun(energy, elev, azim, color, angle):
    d = bpy.data.lights.new('s', 'SUN')
    d.energy, d.color, d.angle = energy, color, math.radians(angle)
    o = bpy.data.objects.new('s', d)
    bpy.context.collection.objects.link(o)
    e, a = math.radians(elev), math.radians(azim)
    o.rotation_euler = (-Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))).to_track_quat('-Z', 'Y').to_euler()


def render(name, build, turn, ortho, aim, out_size):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 6
    sc.render.resolution_x, sc.render.resolution_y = out_size[0] * 2, out_size[1] * 2
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    build()
    R = Matrix.Rotation(math.radians(turn), 4, 'Z')
    for o in bpy.context.collection.objects:
        o.matrix_world = R @ o.matrix_world
    bpy.ops.mesh.primitive_plane_add(size=40)
    floor = bpy.context.object
    floor.is_shadow_catcher = True
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = ortho
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    elev = math.radians(55)
    d = Vector((0.0, -math.cos(elev), math.sin(elev)))
    co.location = Vector(aim) + d * 12
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.9
    nt.links.new(tc.outputs['Generated'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.38, (0.1, 0.09, 0.09, 1)
    el[1].position, el[1].color = 0.68, (1.05, 0.95, 0.82, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    sun(2.5, 50, 128, (1.0, 0.94, 0.84), 22)
    sun(0.8, 34, -40, (0.82, 0.88, 1.0), 40)
    tmp = os.environ.get('TMPDIR', '/tmp')
    png, mask = os.path.join(tmp, name + '.png'), os.path.join(tmp, name + '-mask.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    # a second picture without the floor tells the things' own pixels from the shadow they throw
    floor.hide_render, sc.cycles.samples = True, 16
    sc.render.filepath = mask
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, name + '.webp')
    # the floor paints a faint shade to the picture's edges: take off what the corners show, keep the contact shadow
    finish = ('import sys\nfrom PIL import Image\nW, H = int(sys.argv[4]), int(sys.argv[5])\n'
              'im = Image.open(sys.argv[1]).convert("RGBA").resize((W, H), Image.LANCZOS)\n'
              'own = Image.open(sys.argv[3]).convert("RGBA").resize((W, H), Image.LANCZOS).getchannel("A").load()\n'
              'px = im.load()\nbase = max(px[x, y][3] for x, y in ((2, 2), (W - 3, 2), (2, H - 3), (W - 3, H - 3))) + 4\n'
              'for y in range(H):\n    for x in range(W):\n'
              '        m = own[x, y]\n        if m >= 254: continue\n'
              '        r, g, b, a = px[x, y]\n'
              '        shade = max(0.0, (a - m) / (255.0 - m) * 255 - base) * 255 / (255 - base)\n'
              '        shade *= min(1.0, min(x, y, W - 1 - x, H - 1 - y) / 14.0)\n'
              '        px[x, y] = (r, g, b, round(m + (255 - m) * shade / 255))\n'
              'im.save(sys.argv[2], "WEBP", quality=88, alpha_quality=92, method=6)\nprint("box", im.getchannel("A").getbbox())\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst, mask, str(out_size[0]), str(out_size[1])])
    print('WROTE', dst, os.path.getsize(dst))


if ONLY in ('', 'stick'):
    render('craps-stick', stick, 17, 4.9, (-0.1, 0.22, 0.05), (440, 190))
if ONLY in ('', 'bowl'):
    render('craps-bowl', bowl, -8, 2.7, (0.0, 0.0, 0.2), (300, 220))
