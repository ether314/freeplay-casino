# Tile Match's eight tiles, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the casino"):
# ivory tiles with a gilt inlay, each carrying a domed circle or a beveled square block in red, blue or green lacquer, or solid gold.
# css/tilematchskin.css cuts them out of one sheet by the tile's data-face (color * 2 + shape).
#
#   blender -b --python tools/assets/tmt-tiles.py -- [--samples 128] [--out assets/pieces]
# Writes tmt-tiles.webp (704 x 440: four colors across, circle above square), transparent. Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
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
TILT = math.radians(14)
CW, CH = 1.024, 1.28  # a cell of the sheet, in scene units


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(name, color, metallic=0.0, rough=0.4, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.04
    return m


def shade(o, m):
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.use_auto_smooth = True
    return o


def slab(x, y, z, w, h, d, corner, edge, m):
    """A rounded rectangle pushed up into a slab: round corners in plan (corner), a soft top and bottom edge (edge)."""
    pts = []
    for cx, cy, a0 in ((w / 2 - corner, h / 2 - corner, 0), (-w / 2 + corner, h / 2 - corner, 90), (-w / 2 + corner, -h / 2 + corner, 180), (w / 2 - corner, -h / 2 + corner, 270)):
        for i in range(13):
            a = math.radians(a0 + i * 7.5)
            pts.append((cx + corner * math.cos(a), cy + corner * math.sin(a)))
    n = len(pts)
    verts = [(px, py, -d / 2) for px, py in pts] + [(px, py, d / 2) for px, py in pts]
    faces = [list(range(n - 1, -1, -1)), list(range(n, 2 * n))] + [[i, (i + 1) % n, (i + 1) % n + n, i + n] for i in range(n)]
    me = bpy.data.meshes.new('slab')
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('slab', me)
    bpy.context.collection.objects.link(o)
    o.location = (x, y, z)
    shade(o, m)
    mod = o.modifiers.new('bevel', 'BEVEL')
    mod.width, mod.segments, mod.limit_method = edge, 5, 'ANGLE'
    return o


def tile(x, y, lacquer, shape, mats):
    ivory, gilt = mats
    slab(x, y, 0, 0.96, 1.21, 0.2, 0.14, 0.05, ivory)
    # the gilt inlay: a thin frame set just proud of the face
    slab(x, y, 0.1, 0.86, 1.11, 0.006, 0.1, 0.002, gilt)
    slab(x, y, 0.1025, 0.825, 1.075, 0.006, 0.085, 0.002, ivory)
    sy = y + 0.17
    if shape == 'circle':
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.28, location=(x, sy, 0.108), segments=64, ring_count=32)
        o = shade(bpy.context.object, lacquer)
        o.scale = (1, 1, 0.56)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.295, minor_radius=0.017, major_segments=72, location=(x, sy, 0.112))
        shade(bpy.context.object, gilt)
    else:
        slab(x, sy, 0.17, 0.48, 0.48, 0.15, 0.09, 0.07, lacquer)
        slab(x, sy, 0.108, 0.53, 0.53, 0.014, 0.085, 0.006, gilt)


def sun(energy, elev, azim, color, angle):
    d = bpy.data.lights.new('s', 'SUN')
    d.energy, d.color, d.angle = energy, color, math.radians(angle)
    o = bpy.data.objects.new('s', d)
    bpy.context.collection.objects.link(o)
    e, a = math.radians(elev), math.radians(azim)
    o.rotation_euler = (-Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))).to_track_quat('-Z', 'Y').to_euler()


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 6
    sc.render.resolution_x, sc.render.resolution_y = 1408, 880
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    ivory = mat('ivory', '#f3ecda', rough=0.28, coat=0.5)
    gilt = mat('gilt', '#e3b750', metallic=1.0, rough=0.2)
    lacquers = [mat('red', '#c20f1d', rough=0.07, coat=1.0), mat('blue', '#1c4ed0', rough=0.07, coat=1.0),
                mat('green', '#0f8344', rough=0.07, coat=1.0), mat('gold', '#e0a52c', metallic=1.0, rough=0.16)]
    for i, lacquer in enumerate(lacquers):
        for j, shape in enumerate(('circle', 'square')):
            tile((i - 1.5) * CW, (0.5 - j) * CH / math.cos(TILT), lacquer, shape, (ivory, gilt))
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 4 * CW
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    d = Vector((0.0, -math.sin(TILT), math.cos(TILT)))
    co.location = d * 12
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.5
    n.inputs['Detail'].default_value = 0.0
    nt.links.new(tc.outputs['Generated'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.4, (0.16, 0.14, 0.13, 1)
    el[1].position, el[1].color = 0.68, (1.0, 0.93, 0.84, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    sun(1.7, 52, 122, (1.0, 0.95, 0.86), 24)
    sun(0.5, 40, -35, (0.84, 0.89, 1.0), 40)
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'tmt-tiles.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, 'tmt-tiles.webp')
    finish = ('import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGBA").resize((704, 440), Image.LANCZOS)\n'
              'im.save(sys.argv[2], "WEBP", quality=88, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


main()
