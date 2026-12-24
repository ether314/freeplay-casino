# The four suits as lacquered pips on porcelain tiles, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender
# assets for the casino"): each tile ivory with a gold rim while waiting and solid gilt once chosen, its pip domed enamel, red or black.
# css/suittileskin.css puts them on Pick a Suit's four buttons.
#
#   blender -b --python tools/assets/suit-tiles.py -- [--samples 128] [--out assets/pieces]
# Writes suit-tiles.webp (512 x 288: spades, hearts, diamonds, clubs across; ivory above, gilt below), transparent. Blender 4.0 (apt), Cycles on
# the CPU; needs python3-pil.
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


def mat(name, color, rough, metallic=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.03
    return m


def prism(name, outline, z0, z1, m):
    """A flat outline (counterclockwise or not) pulled up from z0 to z1."""
    n = len(outline)
    verts = [(x, y, z0) for x, y in outline] + [(x, y, z1) for x, y in outline]
    faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def heart(cx, cy, s, flip=1):
    pts = []
    for i in range(96):
        t = 2 * math.pi * i / 96
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t) + 2.5
        pts.append((cx + x * s / 16, cy + flip * y * s / 16))
    return pts


def stem(cx, top, bottom):
    """A spade's or club's foot: narrow at the top, spreading in two curves."""
    left = [(cx - 0.07 - 0.3 * (k / 12) ** 2.2, top - (top - bottom) * k / 12) for k in range(13)]
    return left + [(2 * cx - x, y) for x, y in reversed(left)]


def circle(cx, cy, r):
    return [(cx + r * math.cos(2 * math.pi * i / 64), cy + r * math.sin(2 * math.pi * i / 64)) for i in range(64)]


def diamond():
    corners = [(0.0, 0.86), (0.64, 0.0), (0.0, -0.86), (-0.64, 0.0)]
    pts = []
    for k in range(4):
        a, b = corners[k], corners[(k + 1) % 4]
        ctrl = ((a[0] + b[0]) * 0.4, (a[1] + b[1]) * 0.4)
        for i in range(16):
            t = i / 16
            pts.append(tuple((1 - t) ** 2 * a[j] + 2 * t * (1 - t) * ctrl[j] + t * t * b[j] for j in (0, 1)))
    return pts


def pip(suit, m):
    z0, z1 = 0.0, 0.22
    parts = {
        'spade': [heart(0, 0.14, 0.7, -1), stem(0, -0.02, -0.86)],
        'heart': [heart(0, -0.02, 0.76)],
        'diamond': [diamond()],
        'club': [circle(0, 0.42, 0.36), circle(-0.41, -0.14, 0.36), circle(0.41, -0.14, 0.36), circle(0, 0.02, 0.2), stem(0, 0.0, -0.86)],
    }[suit]
    objs = [prism(suit, p, z0, z1 + 0.002 * i, m) for i, p in enumerate(parts)]
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = objs[0]
    # one skin over the parts, then rounded off: the domed look of poured enamel
    re = o.modifiers.new('union', 'REMESH')
    re.mode, re.voxel_size, re.use_smooth_shade = 'VOXEL', 0.014, True
    sm = o.modifiers.new('round', 'SMOOTH')
    sm.iterations, sm.factor = 90, 0.65


def slab(name, w, h, r, z0, z1, bevel, m):
    pts = []
    for cx, cy, start in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(13):
            a = math.radians(start + i * 90 / 12)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    o = prism(name, pts, z0, z1, m)
    b = o.modifiers.new('bevel', 'BEVEL')
    b.width, b.segments, b.limit_method = bevel, 6, 'ANGLE'
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.use_auto_smooth = True
    return o


def lamp(loc, energy, size, color=(1, 1, 1)):
    d = bpy.data.lights.new('a', 'AREA')
    d.energy, d.size, d.color = energy, size, color
    o = bpy.data.objects.new('a', d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def stage(res_x, res_y, ortho):
    """An empty lit scene looking down on a tile, `ortho` units tall."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x, sc.render.resolution_y = res_x, res_y
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.sensor_fit = 'VERTICAL'
    cam.ortho_scale = ortho
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    elev = math.radians(74)
    d = Vector((0.0, -math.cos(elev), math.sin(elev)))
    co.location = Vector((0, -0.04, -0.1)) + d * 10
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = rgb('#b6aec2')
    bg.inputs['Strength'].default_value = 0.76
    lamp((-2.4, 2.2, 3.0), 120, 0.9, (1.0, 0.97, 0.92))
    lamp((2.6, -0.6, 2.0), 22, 1.6, (0.86, 0.9, 1.0))
    return sc


def render(suit, gilt, png):
    sc = stage(256, 288, 2.62)
    gold = mat('gold', '#f0c25a', 0.22, 1.0)
    face = mat('gilt-face', '#ffd368', 0.34, 0.75, 0.6) if gilt else mat('porcelain', '#f6eedc', 0.2, 0.0, 1.0)
    slab('rim', 2.16, 2.44, 0.34, -0.42, -0.06, 0.09, gold)
    slab('face', 1.92, 2.2, 0.24, -0.2, 0.0, 0.05, face)
    red = suit in ('heart', 'diamond')
    pip(suit, mat('enamel', '#c4101f' if red else '#14121c', 0.14, 0.0, 1.0))
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = os.environ.get('TMPDIR', '/tmp')
    pngs = []
    for gilt in (False, True):
        for suit in ('spade', 'heart', 'diamond', 'club'):
            png = os.path.join(tmp, 'suit-%s-%d.png' % (suit, gilt))
            render(suit, gilt, png)
            pngs.append(png)
    dst = os.path.join(OUT, 'suit-tiles.webp')
    finish = ('import sys\nfrom PIL import Image\nW = Image.new("RGBA", (512, 288), (0, 0, 0, 0))\n'
              'for i, p in enumerate(sys.argv[2:]):\n'
              '    W.alpha_composite(Image.open(p).convert("RGBa").resize((128, 144), Image.LANCZOS).convert("RGBA"), ((i % 4) * 128, (i // 4) * 144))\n'
              'W.save(sys.argv[1], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, dst] + pngs)
    print('WROTE', dst, os.path.getsize(dst))


if __name__ == '__main__':
    main()
