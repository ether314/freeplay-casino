# The floor's four loose gems, path-traced with real refraction (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets
# for the casino"): a brilliant cut seen a little from above, in diamond, citrine gold, ruby and emerald. They replace the flat-shaded sprites of
# game-pieces.py under the same names, sizes and framing, so Gem Catch, Gem Dig, Gem Pairs, Whack-a-Gem and Bracket Pick take them as they are.
#
#   blender -b --python tools/assets/gems-refract.py -- [--samples 256] [--out assets/pieces]
# Writes gem-diamond.webp and gem-gold.webp (144 x 144), gem-ruby.webp and gem-emerald.webp (80 x 80). Blender 4.0 (apt), Cycles on the CPU;
# needs python3-pil.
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
SAMPLES = int(opt('--samples', '256'))
# name: (color, index of refraction, size, the box the old sprite filled)
GEMS = {
    'gem-diamond': ('#8fc8ff', 2.42, 144, (6, 13, 138, 125)),
    'gem-gold': ('#ffb200', 1.9, 144, (6, 13, 138, 125)),
    'gem-ruby': ('#c20018', 1.77, 80, (3, 7, 77, 70)),
    'gem-emerald': ('#04843a', 1.6, 80, (3, 7, 77, 70)),
}


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def cut(color, ior):
    """A brilliant: the table on top, two crown rows, a thin girdle, two pavilion rows down to the point. Flat faces, so each one flashes."""
    n = 16
    rows = [(0.2, -0.93, 0.5), (0.58, -0.6, 0.0), (1.0, -0.04, 0.5), (1.0, 0.04, 0.5), (0.86, 0.22, 0.0), (0.68, 0.37, 0.5), (0.52, 0.41, 0.0)]
    rim = [(math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n)) for i in range(n)]
    verts = []
    for scale, z, half in rows:
        for i in range(n):
            a, b = rim[i], rim[(i + 1) % n]
            verts.append(((a[0] + (b[0] - a[0]) * half) * scale, (a[1] + (b[1] - a[1]) * half) * scale, z))
    faces = []
    for j in range(len(rows) - 1):
        for i in range(n):
            a, b, c, d = j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i
            faces += [[a, b, c], [a, c, d]] if (i + j) % 2 == 0 else [[a, b, d], [b, c, d]]
    top = (len(rows) - 1) * n
    faces.append([top + i for i in range(n)])
    culet = len(verts)
    verts.append((0.0, 0.0, -1.08))
    faces += [[culet, (i + 1) % n, i] for i in range(n)]
    me = bpy.data.meshes.new('gem')
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('gem', me)
    bpy.context.collection.objects.link(o)
    m = bpy.data.materials.new('stone')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = 0.0
    b.inputs['Transmission Weight'].default_value = 1.0
    b.inputs['IOR'].default_value = ior
    o.data.materials.append(m)
    o.rotation_euler = (0, 0, math.radians(8))


def lamp(loc, energy, size, color=(1, 1, 1)):
    d = bpy.data.lights.new('a', 'AREA')
    d.energy, d.size, d.color = energy, size, color
    o = bpy.data.objects.new('a', d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def render(name):
    color, ior, size, box = GEMS[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.cycles.max_bounces = 24
    sc.cycles.transmission_bounces = 20
    sc.cycles.glossy_bounces = 16
    sc.render.resolution_x, sc.render.resolution_y = 576, 576
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.exposure = 0.45 if size < 100 else 0.0  # the small ones read darker on a screen
    cut(color, ior)
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 2.3
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    elev = math.radians(17)
    d = Vector((0.0, -math.cos(elev), math.sin(elev)))
    co.location = Vector((0, 0, -0.3)) + d * 12
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vor = nt.nodes.new('ShaderNodeTexVoronoi')  # a studio of small bright panels, so each face catches its own
    vor.inputs['Scale'].default_value = 3.0
    nt.links.new(tc.outputs['Generated'], vor.inputs['Vector'])
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    nt.links.new(vor.outputs['Color'], bw.inputs['Color'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.34, (0.015, 0.016, 0.024, 1)
    el[1].position, el[1].color = 0.74, (2.1, 2.06, 2.0, 1)
    # a middle tone in the stone's own color keeps the colored stones deep where a gray studio washed them out
    tint = rgb(color)
    mid = ramp.color_ramp.elements.new(0.54)
    mid.color = (0.05 + tint[0] * 0.9, 0.05 + tint[1] * 0.9, 0.05 + tint[2] * 0.9, 1)
    nt.links.new(bw.outputs['Val'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    lamp((-2.2, -2.0, 2.4), 60, 0.6)
    lamp((2.4, -1.4, 0.4), 25, 0.8, (0.85, 0.9, 1.0))
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), name + '.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, name + '.webp')
    # trim to the stone and set it in the box the old sprite filled, so nothing on any screen moves
    finish = ('import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGBA")\n'
              'size, l, t, r, b = (int(v) for v in sys.argv[3:8])\n'
              'im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox())\n'
              'k = min((r - l) / im.width, (b - t) / im.height)\n'
              'w, h = round(im.width * k), round(im.height * k)\n'
              'out = Image.new("RGBA", (size, size), (0, 0, 0, 0))\n'
              'out.alpha_composite(im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA"), (round((l + r - w) / 2), round((t + b - h) / 2)))\n'
              'out.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst, str(size)] + [str(v) for v in box])
    print('WROTE', dst, os.path.getsize(dst))


for key in GEMS:
    render(key)
