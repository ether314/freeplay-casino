# Combo Lock's dial buttons, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the casino"): a brass
# key with a violet lacquer face and a raised gold arrow, one pointing up and one down.
#
#   blender -b --python tools/assets/combo-keys.py -- [--samples 128] [--out assets/pieces]
# Writes combo-keys.webp (336 x 132: up, then down; a key is 56 x 44 on the page). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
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


def mat(color, rough, metallic=0.0, coat=0.0):
    m = bpy.data.materials.new(color)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.03
    return m


def slab(points, thick, soft, z, m, x=0.0):
    """A flat shape with rounded edges: a filled 2D curve, extruded and bevelled."""
    cu = bpy.data.curves.new('slab', 'CURVE')
    cu.dimensions, cu.fill_mode = '2D', 'BOTH'
    cu.extrude, cu.bevel_depth, cu.bevel_resolution = thick, soft, 8
    cu.offset = -soft  # the bevel grows the outline: pull it back in
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for p, q in zip(sp.points, points):
        p.co = (q[0], q[1], 0, 1)
    sp.use_cyclic_u = True
    cu.materials.append(m)
    o = bpy.data.objects.new('slab', cu)
    bpy.context.collection.objects.link(o)
    o.location = (x, 0, z)


def rounded(w, h, r):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a0 + a)), cy + r * math.sin(math.radians(a0 + a))) for a in range(0, 91, 10)]
    return pts


def rim(points, r, m, x):
    """A rounded brass bead along an outline."""
    cu = bpy.data.curves.new('rim', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', r, 12
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for p, q in zip(sp.points, points):
        p.co = (q[0] + x, q[1], 0.12, 1)
    sp.use_cyclic_u = True
    cu.materials.append(m)
    bpy.context.collection.objects.link(bpy.data.objects.new('rim', cu))


def pyramid(points, height, z, m, x):
    """A low pyramid on a triangle: its three faces each catch the light their own way."""
    mid = [sum(p[i] for p in points) / 3 for i in (0, 1)]
    verts = [(p[0] + x, p[1], z) for p in points] + [(mid[0] + x, mid[1], z + height)]
    faces = [(0, 1, 3), (1, 2, 3), (2, 0, 3)]
    me = bpy.data.meshes.new('arrow')
    me.from_pydata(verts, [], faces)
    me.update()
    me.materials.append(m)
    o = bpy.data.objects.new('arrow', me)
    bpy.context.collection.objects.link(o)
    o.modifiers.new('soft', 'BEVEL').width = 0.03


def main():
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    w, h = 336, 132
    sc.render.resolution_x, sc.render.resolution_y = w * 2, h * 2
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    brass, lacquer, gold = mat('#e2b24e', 0.18, 1.0), mat('#2b1a60', 0.35), mat('#f4cf6e', 0.2, 1.0)
    lacquer.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.08  # the face mirrors the sky head on: keep its violet
    for x, way in ((-1.4, 1), (1.4, -1)):
        slab(rounded(2.5, 1.9, 0.42), 0.1, 0.08, 0, lacquer, x)
        rim(rounded(2.5, 1.9, 0.42), 0.17, brass, x)
        pts = [(-0.66, -0.4 * way), (0.66, -0.4 * way), (0, 0.56 * way)]
        pyramid(pts if way > 0 else pts[::-1], 0.17, 0.2, gold, x)
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 5.6
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, 0, 20)
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Strength'].default_value = 1.0
    # bright overhead and dim at the sides: a flat brass face mirrors the sky straight up, so it shines, and the rounded edges fall off darker
    nt = world.node_tree
    where = nt.nodes.new('ShaderNodeTexCoord')
    split = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(where.outputs['Generated'], split.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.25, rgb('#57506a')
    el[1].position, el[1].color = 1.0, rgb('#fff3da')
    nt.links.new(split.outputs['Z'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    for direction, strength, color in (((-0.3, 0.7, 0.65), 2.6, (1.0, 0.95, 0.86)), ((0.55, -0.6, 0.6), 0.8, (0.82, 0.88, 1.0))):
        d = bpy.data.lights.new('s', 'SUN')
        d.energy, d.color, d.angle = strength, color, math.radians(20)
        o = bpy.data.objects.new('s', d)
        bpy.context.collection.objects.link(o)
        o.rotation_euler = (-Vector(direction)).to_track_quat('-Z', 'Y').to_euler()
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'combo-keys.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    finish = ('import sys\nfrom PIL import Image\n'
              'im = Image.open(sys.argv[1]).convert("RGBa").resize((336, 132), Image.LANCZOS).convert("RGBA")\n'
              'im.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    dst = os.path.join(OUT, 'combo-keys.webp')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


main()
