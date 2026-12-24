# Ropes and Slides' squares and marker, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the
# casino"): walnut squares with a thin inlay (plain, sea green for the start, gilt for the finish), a solid gilt square for where the pawn
# stands, and a red glass pawn. css/ropeslidesskin.css lays them on the board.
#
#   blender -b --python tools/assets/rsl-board.py -- [--samples 128] [--out assets/pieces]
# Writes rsl-tiles.webp (384 x 96: plain, start, finish, stood on) and rsl-pawn.webp (64 x 96), transparent. Blender 4.0 (apt), Cycles on the
# CPU; needs python3-pil.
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


def mat(name, color, rough=0.3, coat=0.0, metallic=0.0, transmission=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.05
    b.inputs['Transmission Weight'].default_value = transmission
    b.inputs['IOR'].default_value = 1.5
    return m


def walnut():
    m = mat('walnut', '#5a3018', rough=0.3, coat=0.6)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.1, 9.0, 9.0)
    nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.6
    n.inputs['Detail'].default_value = 5.0
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.38, rgb('#241006')
    el[1].position, el[1].color = 0.66, rgb('#6e3d1c')
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m


def smooth(o, m):
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.use_auto_smooth = True
    return o


def slab(x, y, z, w, h, d, corner, edge, m):
    pts = []
    for cx, cy, a0 in ((w / 2 - corner, h / 2 - corner, 0), (-w / 2 + corner, h / 2 - corner, 90), (-w / 2 + corner, -h / 2 + corner, 180), (w / 2 - corner, -h / 2 + corner, 270)):
        for i in range(11):
            a = math.radians(a0 + i * 9)
            pts.append((cx + corner * math.cos(a), cy + corner * math.sin(a)))
    n = len(pts)
    verts = [(px, py, -d / 2) for px, py in pts] + [(px, py, d / 2) for px, py in pts]
    faces = [list(range(n - 1, -1, -1)), list(range(n, 2 * n))] + [[i, (i + 1) % n, (i + 1) % n + n, i + n] for i in range(n)]
    me = bpy.data.meshes.new('slab')
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('slab', me)
    bpy.context.collection.objects.link(o)
    o.location = (x, y, z)
    smooth(o, m)
    mod = o.modifiers.new('bevel', 'BEVEL')
    mod.width, mod.segments, mod.limit_method = edge, 5, 'ANGLE'
    return o


def tiles():
    wood = walnut()
    gilt = mat('gilt', '#e8bd58', rough=0.22, metallic=1.0)
    sea = mat('sea', '#63d6c4', rough=0.12, coat=1.0)
    gold = mat('goldface', '#f0c254', rough=0.3, metallic=1.0)
    for i, inlay in enumerate((None, sea, gilt, gilt)):
        x = (i - 1.5) * 1.0
        slab(x, 0, 0, 0.96, 0.96, 0.18, 0.15, 0.05, gold if i == 3 else wood)
        frame = inlay or mat('dim', '#8a5a2c', rough=0.35, coat=0.4)
        width = 0.035 if i in (1, 2) else 0.018
        slab(x, 0, 0.09, 0.82, 0.82, 0.008, 0.1, 0.002, frame)
        slab(x, 0, 0.093, 0.82 - 2 * width, 0.82 - 2 * width, 0.008, 0.09, 0.002, gold if i == 3 else wood)


def pawn():
    glass = mat('ruby', '#d8142c', rough=0.04, coat=1.0, transmission=0.7)
    gilt = mat('gilt', '#e8bd58', rough=0.2, metallic=1.0)
    profile = [(0.0, 0.0), (0.42, 0.0), (0.45, 0.08), (0.42, 0.16), (0.3, 0.2), (0.2, 0.42), (0.14, 0.72), (0.24, 0.8), (0.25, 0.86), (0.13, 0.9), (0.0, 0.9)]
    me = bpy.data.meshes.new('pawn')
    n = 64
    verts = [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for r, z in profile for k in range(n)]
    faces = [[j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k] for j in range(len(profile) - 1) for k in range(n)]
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('pawn', me)
    bpy.context.collection.objects.link(o)
    smooth(o, glass)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.25, location=(0, 0, 1.08), segments=48, ring_count=24)
    smooth(bpy.context.object, glass)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.43, minor_radius=0.028, major_segments=64, location=(0, 0, 0.085))
    smooth(bpy.context.object, gilt)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.22, minor_radius=0.03, major_segments=48, location=(0, 0, 0.83))
    smooth(bpy.context.object, gilt)


def sun(energy, elev, azim, color, angle):
    d = bpy.data.lights.new('s', 'SUN')
    d.energy, d.color, d.angle = energy, color, math.radians(angle)
    o = bpy.data.objects.new('s', d)
    bpy.context.collection.objects.link(o)
    e, a = math.radians(elev), math.radians(azim)
    o.rotation_euler = (-Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))).to_track_quat('-Z', 'Y').to_euler()


def render(name, build, size, ortho, aim, tilt, floor_shadow=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 6
    sc.render.resolution_x, sc.render.resolution_y = size[0] * 2, size[1] * 2
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    build()
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = ortho
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    d = Vector((0.0, -math.sin(tilt), math.cos(tilt)))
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
    n.inputs['Scale'].default_value = 1.8
    nt.links.new(tc.outputs['Generated'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.4, (0.12, 0.1, 0.1, 1)
    el[1].position, el[1].color = 0.68, (1.0, 0.92, 0.82, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    sun(1.9, 50, 124, (1.0, 0.95, 0.86), 26)
    sun(0.6, 36, -30, (0.84, 0.89, 1.0), 40)
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), name + '.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, name + '.webp')
    finish = ('import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGBA").resize((int(sys.argv[3]), int(sys.argv[4])), Image.LANCZOS)\n'
              'im.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst, str(size[0]), str(size[1])])
    print('WROTE', dst, os.path.getsize(dst))


render('rsl-tiles', tiles, (384, 96), 4.0, (0, 0, 0), math.radians(10))
render('rsl-pawn', pawn, (64, 96), 1.5, (0, 0, 0.66), math.radians(66))
