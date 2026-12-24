# Dart Aim's board as a real one, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the casino"):
# bristle sisal in red, green, black and cream, a polished wire spider and a matte surround. It keeps the game's own geometry (rings of radius 30,
# 58 and 86 in a 200 box, twelve wedges from the top), so the lights js/games/dartaim.js draws still sit on the right cells. It replaces the board
# that tools/assets/game-pieces.py used to draw.
#
#   blender -b --python tools/assets/sisal-board.py -- [--samples 160] [--out assets/pieces]
# Writes dartboard.webp (600 x 600), transparent. Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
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


def rgb(hexa, k=1.0):
    h = hexa.lstrip('#')
    c = [min(1.0, int(h[i:i + 2], 16) / 255 * k) for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def sisal(color, speck=0.3, depth=0.6):
    """Cut bristle ends: a fine two-tone speckle with a grain bump."""
    m = bpy.data.materials.new('sisal')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.93
    b.inputs['Specular IOR Level'].default_value = 0.2
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    grain = nt.nodes.new('ShaderNodeTexVoronoi')
    grain.inputs['Scale'].default_value = 23
    nt.links.new(geo.outputs['Position'], grain.inputs['Vector'])
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(grain.outputs['Color'], sep.inputs['Color'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, rgb(color, 1 - speck)
    el[1].position, el[1].color = 1.0, rgb(color, 1 + speck)
    ramp.color_ramp.elements.new(0.5).color = rgb(color)
    nt.links.new(sep.outputs['Red'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = depth
    bump.inputs['Distance'].default_value = 0.06
    nt.links.new(grain.outputs['Distance'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


def metal(color, rough):
    m = bpy.data.materials.new('metal')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Metallic'].default_value = 1.0
    b.inputs['Roughness'].default_value = rough
    return m


def mesh(name, verts, faces, m):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def sector(r0, r1, n, m, z=0.0):
    """One cell of the board, in the picture's plane (x right, y up); wedge 0 starts at the top and they run clockwise, as the game counts them."""
    steps = 12
    angle = lambda j: math.radians(90 - n * 30 - 30 * j / steps)
    outer = [(r1 * math.cos(angle(j)), r1 * math.sin(angle(j)), z) for j in range(steps + 1)]
    inner = [(r0 * math.cos(angle(j)), r0 * math.sin(angle(j)), z) for j in range(steps, -1, -1)] if r0 else [(0.0, 0.0, z)]
    mesh('cell', outer + inner, [tuple(range(len(outer) + len(inner)))[::-1]], m)


def torus(r, minor, m, z):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=minor, major_segments=180, minor_segments=16, location=(0, 0, z))
    bpy.context.object.data.materials.append(m)
    bpy.ops.object.shade_smooth()


def rod(a, b, r, m):
    d = Vector(b) - Vector(a)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r, depth=d.length, location=(Vector(a) + d / 2))
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()


def lamp(loc, energy, size, color):
    d = bpy.data.lights.new('a', 'AREA')
    d.energy, d.size, d.color = energy, size, color
    o = bpy.data.objects.new('a', d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def build():
    # 20 of the game's box units to one of ours: the box is 10 across
    colors = {'red': sisal('#c11f26'), 'green': sisal('#127a42'), 'black': sisal('#1b181b', 0.45), 'cream': sisal('#e6d3a4', 0.16)}
    for n in range(12):
        odd = n % 2
        sector(0.0, 1.5, n, colors['green' if odd else 'red'])
        sector(1.5, 2.9, n, colors['cream' if odd else 'black'])
        sector(2.9, 4.3, n, colors['green' if odd else 'red'])
    surround = sisal('#141114', 0.3, 0.35)
    for n in range(12):
        sector(4.3, 4.82, n, surround, -0.002)
    wire = metal('#dfe3ea', 0.16)
    for r in (1.5, 2.9, 4.3):
        torus(r, 0.042, wire, 0.04)
    for n in range(12):
        a = math.radians(90 - n * 30)
        rod((0, 0, 0.055), (4.3 * math.cos(a), 4.3 * math.sin(a), 0.055), 0.03, wire)
    torus(0.085, 0.03, wire, 0.07)  # the spider's hub
    torus(4.64, 0.024, wire, 0.09)  # the number ring, without numbers: the wedges are the game's twelve
    for n in range(12):
        a = math.radians(75 - n * 30)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.075, location=(4.64 * math.cos(a), 4.64 * math.sin(a), 0.09))
        bpy.context.object.data.materials.append(wire)
        bpy.ops.object.shade_smooth()
    # the steel band round the rim
    torus(4.88, 0.09, metal('#8b9099', 0.3), 0.0)


def main():
    os.makedirs(OUT, exist_ok=True)
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'sisal-board.png')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x = sc.render.resolution_y = 1200
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    build()
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 10.0
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, 0, 20)
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = rgb('#aaa6b8')
    bg.inputs['Strength'].default_value = 0.75
    lamp((-5.5, 5.5, 6.0), 650, 2.0, (1.0, 0.95, 0.86))
    lamp((6.0, -3.0, 5.0), 160, 4.0, (0.82, 0.88, 1.0))
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    dst = os.path.join(OUT, 'dartboard.webp')
    finish = ('import sys\nfrom PIL import Image\n'
              'Image.open(sys.argv[1]).convert("RGBa").resize((600, 600), Image.LANCZOS).convert("RGBA").save(sys.argv[2], "WEBP", quality=80, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


main()
