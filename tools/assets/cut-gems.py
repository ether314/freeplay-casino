# Three cut stones seen from above, path-traced with real refraction (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender
# assets for the casino"): a round ruby, a trillion sapphire and a step-cut square emerald, each in a gold bezel of its own shape. The shapes are
# Color Runs' color-blind cue, so they stay: circle, triangle, square. css/gemcutskin.css lays them on the row.
#
#   blender -b --python tools/assets/cut-gems.py -- [--samples 256] [--out assets/pieces]
# Writes cut-gems.webp (384 x 128: ruby, sapphire, emerald), transparent. Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
# `--set more` writes cut-gems-more.webp instead: a rhombus topaz, a star amethyst and a cross aquamarine, for the boards that have more than three
# shapes (css/shapegemskin.css: Cluster Pop and Pair Flip).
import math
import os
import random
import subprocess
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'pieces')))
SAMPLES = int(opt('--samples', '256'))
PITCH = 2.4


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(name, color, rough=0.0, metallic=0.0, transmission=0.0, ior=1.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Transmission Weight'].default_value = transmission
    b.inputs['IOR'].default_value = ior
    return m


def obj(name, verts, faces, m, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    for p in me.polygons:
        p.use_smooth = smooth
    return o


def outline(kind):
    """The stone's girdle as points in plan, counterclockwise."""
    if kind == 'round':
        return [(math.cos(2 * math.pi * i / 16), math.sin(2 * math.pi * i / 16)) for i in range(16)]
    if kind == 'trillion':
        corners = [(math.cos(math.radians(a)) * 1.22, math.sin(math.radians(a)) * 1.22 - 0.14) for a in (90, 210, 330)]
        pts = []
        for k in range(3):
            a, b = Vector(corners[k]), Vector(corners[(k + 1) % 3])
            mid = (a + b) / 2
            out = Vector((mid.x, mid.y + 0.14)).normalized()
            for i in range(5):
                t = i / 5
                p = a.lerp(b, 0.04 + 0.92 * t) + out * (math.sin(math.pi * t) * 0.14)
                pts.append((p.x, p.y))
        return pts
    if kind in ('rhombus', 'star', 'cross'):
        if kind == 'rhombus':
            corners = [(0, 1.04), (-0.8, 0), (0, -1.04), (0.8, 0)]
        elif kind == 'star':
            corners = [(math.cos(math.radians(90 + 36 * k)) * (1.06 if k % 2 == 0 else 0.56),
                        math.sin(math.radians(90 + 36 * k)) * (1.06 if k % 2 == 0 else 0.56) - 0.06) for k in range(10)]
        else:
            a, w = 0.99, 0.39
            corners = [(w, a), (-w, a), (-w, w), (-a, w), (-a, -w), (-w, -w), (-w, -a), (w, -a), (w, -w), (a, -w), (a, w), (w, w)]
        cuts = 1 if kind == 'star' else 2
        return [(p[0] + (q[0] - p[0]) * t / cuts, p[1] + (q[1] - p[1]) * t / cuts) for p, q in zip(corners, corners[1:] + corners[:1]) for t in range(cuts)]
    s, c = 0.86, 0.26  # a square with cut corners
    return [(s, -s + c), (s, s - c), (s - c, s), (-s + c, s), (-s, s - c), (-s, -s + c), (-s + c, -s), (s - c, -s)]


def stone(x, kind, color, foil):
    rim = outline(kind)
    n = len(rim)
    step = kind in ('square', 'cross')
    rings = [(1.0, 0.0, 0.0), (0.84, 0.17, 0.0 if step else 0.5), (0.66, 0.3, 0.0), (0.46, 0.34, 0.0 if step else 0.5)] if not step else \
            [(1.0, 0.0, 0.0), (0.86, 0.15, 0.0), (0.7, 0.26, 0.0), (0.52, 0.33, 0.0)]
    under = [(0.74, -0.24, 0.0 if step else 0.5), (0.46, -0.42, 0.0), (0.2, -0.54, 0.0 if step else 0.5)]

    def ring(scale, z, half):
        pts = []
        for i in range(n):
            a, b = rim[i], rim[(i + 1) % n]
            pts.append((x + (a[0] + (b[0] - a[0]) * half) * scale, (a[1] + (b[1] - a[1]) * half) * scale, z))
        return pts

    layers = [ring(*r) for r in reversed(under)] + [ring(*r) for r in rings]
    verts = [p for layer in layers for p in layer]
    faces = []
    for j in range(len(layers) - 1):
        for i in range(n):
            a, b, c, d = j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i
            faces += [[a, b, c, d]] if step else [[a, b, c], [a, c, d]]
    top = (len(layers) - 1) * n
    faces.append([top + i for i in range(n)])  # the table
    culet = len(verts)
    verts.append((x, 0.0, -0.62))
    faces += [[culet, (i + 1) % n, i] for i in range(n)]
    obj(kind, verts, faces, mat(kind, color, rough=0.0, transmission=1.0, ior=1.82))
    # the foil behind: a faceted mirror dish, so light comes back through the stone in pieces
    rnd = random.Random(len(kind) * 7)
    back = [(x + px * 1.02, py * 1.02, -0.1) for px, py in rim]
    deep = [(x + px * 0.5 + rnd.uniform(-0.06, 0.06), py * 0.5 + rnd.uniform(-0.06, 0.06), -0.74 + rnd.uniform(-0.05, 0.05)) for px, py in rim]
    fverts = back + deep + [(x, 0.0, -0.66)]
    ffaces = []
    for i in range(n):
        j = (i + 1) % n
        ffaces += [[i, j, n + j], [i, n + j, n + i], [n + i, n + j, 2 * n]]
    obj('foil', fverts, ffaces, mat('foil' + kind, foil, rough=0.08, metallic=1.0))
    # the gold bezel
    gilt = mat('gilt' + kind, '#f0c25a', rough=0.2, metallic=1.0)
    cu = bpy.data.curves.new('bezel', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', 0.085, 8
    sp = cu.splines.new('POLY')
    band = [(math.cos(2 * math.pi * i / 96) * 0.99, math.sin(2 * math.pi * i / 96) * 0.99) for i in range(96)] if kind == 'round' else rim
    sp.points.add(len(band) - 1)
    for p, (px, py) in zip(sp.points, band):
        p.co = (x + px * 1.05, py * 1.05, 0.01, 1)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new('bezel', cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(gilt)


def lamp(loc, energy, size, color=(1, 1, 1)):
    d = bpy.data.lights.new('a', 'AREA')
    d.energy, d.size, d.color = energy, size, color
    o = bpy.data.objects.new('a', d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def main():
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
    sc.render.resolution_x, sc.render.resolution_y = 768, 256
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    more = opt('--set', 'first') == 'more'
    for x, (kind, color, foil) in zip((-PITCH, 0.0, PITCH),
                                      (('rhombus', '#f5a000', '#ffc940'), ('star', '#9a22d8', '#c055ff'), ('cross', '#35d6e8', '#8ff3ff')) if more else
                                      (('round', '#ea0f2e', '#ff3b52'), ('trillion', '#1c4cf0', '#4a7dff'), ('square', '#07a552', '#2fd884'))):
        stone(x, kind, color, foil)
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 3 * PITCH
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, 0, 12)
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vor = nt.nodes.new('ShaderNodeTexVoronoi')  # a studio of small bright panels: each facet catches its own
    vor.inputs['Scale'].default_value = 3.4
    nt.links.new(tc.outputs['Generated'], vor.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.35, (0.03, 0.03, 0.04, 1)
    el[1].position, el[1].color = 0.75, (1.7, 1.66, 1.6, 1)
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    nt.links.new(vor.outputs['Color'], bw.inputs['Color'])
    nt.links.new(bw.outputs['Val'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    for x in (-PITCH, 0.0, PITCH):
        lamp((x - 1.4, 1.5, 2.6), 38, 0.5)
        lamp((x + 1.3, -1.0, 2.2), 14, 0.9, (0.85, 0.9, 1.0))
    name = 'cut-gems-more' if more else 'cut-gems'
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), name + '.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, name + '.webp')
    finish = ('import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGBA").resize((384, 128), Image.LANCZOS)\n'
              'im.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


main()
