# The betting chips, modeled in Blender and seen from straight above (art lane, 2026-12-22, the owner: "use blender to make the assets hyper
# realistic for the casino"): a clay chip with a rounded edge, six striped edge spots that wrap over the rim, a ring of small molded diamonds, a
# gold foil ring and a matte paper inlay, in the four values' colors. The value (₿1, ₿5 ...) stays page text on top of the inlay (css/app.css).
#
#   blender -b --python tools/assets/casino-chips.py -- [--only c100] [--out assets/chips]
# Writes chip-<class>.png (180 px: a 60 CSS px chip at 3x) and chip-<class>.webp beside it. Blender 4.0 (apt: blender); needs cwebp.
import math
import os
import subprocess
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'chips')))
ONLY = opt('--only', '')
SIZE = 180
SS = 4
# class -> (color, the denomination's CSS color in css/app.css)
COLORS = {'c100': '#2563eb', 'c500': '#c1202f', 'c1000': '#15803d', 'c5000': '#6d28d9'}
SEG = 360  # one-degree steps around, so the spot stripes are exact
SPOTS = 6
# the profile, from the center of the top face out to the edge and down the side: (radius, height, zone)
PROFILE = [
    (0.000, 0.205, 'inlay'), (0.600, 0.205, 'inlay'), (0.605, 0.190, 'foil'), (0.660, 0.190, 'foil'), (0.668, 0.212, 'clay'),
    (0.720, 0.222, 'clay'), (0.920, 0.222, 'clay'), (0.955, 0.214, 'clay'), (0.980, 0.192, 'clay'), (0.994, 0.160, 'clay'),
    (1.000, 0.120, 'clay'), (1.000, 0.000, 'clay'),
]


def linear(hexcolor, k=1.0):
    def ch(v):
        s = v / 255
        return s / 12.92 if s <= 0.04045 else ((s + 0.055) / 1.055) ** 2.4
    return tuple(ch(int(hexcolor[i:i + 2], 16)) * k for i in (1, 3, 5))


def material(name, color, rough, metallic=0.0, grain=0.0, spec=0.4):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Specular IOR Level'].default_value = spec
    if grain:
        noise = nt.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 34
        noise.inputs['Detail'].default_value = 4
        coords = nt.nodes.new('ShaderNodeTexCoord')
        nt.links.new(coords.outputs['Object'], noise.inputs['Vector'])
        bump = nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = grain
        bump.inputs['Distance'].default_value = 0.05
        nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


def spot_slot(deg):
    """Which material the clay has at this angle: 1 the white of a spot, 0 the chip's color. Each spot is two white bars with color between."""
    a = (deg + 11) % (360 / SPOTS)
    return 1 if a < 8 or 14 <= a < 22 else 0


def body(mats):
    verts, faces, slots = [], [], []
    n = len(PROFILE)
    for i in range(SEG):
        a = math.radians(i)
        for r, h, _ in PROFILE:
            verts.append((r * math.sin(a), r * math.cos(a), h))
    for i in range(SEG):
        k = (i + 1) % SEG
        for j in range(n - 1):
            faces.append((i * n + j, i * n + j + 1, k * n + j + 1, k * n + j))
            r0, _, zone = PROFILE[j]
            next_zone = PROFILE[j + 1][2]
            if zone == 'foil' or next_zone == 'foil':
                slots.append(2)
            elif next_zone == 'inlay':
                slots.append(3)
            else:
                slots.append(spot_slot(i + 0.5) if r0 >= 0.71 else 0)
    me = bpy.data.meshes.new('chip')
    me.from_pydata(verts, [], faces)
    me.update()
    for m in mats:
        me.materials.append(m)
    for p, s in zip(me.polygons, slots):
        p.material_index = s
        p.use_smooth = True
    me.use_auto_smooth = True
    me.auto_smooth_angle = math.radians(50)
    o = bpy.data.objects.new('chip', me)
    bpy.context.collection.objects.link(o)
    return o


def diamonds(mat):
    """The mold's mark: small pressed diamonds on the clay between the spots."""
    for k in range(SPOTS):
        for j in (-1, 0, 1):
            a = math.radians(k * 360 / SPOTS + 30 + j * 9.0)  # the spots are centered on 0, 60 ...; these sit between them
            x, y = 0.83 * math.sin(a), 0.83 * math.cos(a)
            s = 0.052 if j == 0 else 0.038
            verts = [(0, s, 0), (s * 0.62, 0, 0), (0, -s, 0), (-s * 0.62, 0, 0), (0, 0, 0.012)]
            faces = [(1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)]
            me = bpy.data.meshes.new('mark')
            me.from_pydata(verts, [], faces)
            me.update()
            me.materials.append(mat)
            o = bpy.data.objects.new('mark', me)
            o.location = (x, y, 0.2225)
            o.rotation_euler = (0, 0, -a)
            bpy.context.collection.objects.link(o)


def render(cls, color):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    clay = material('clay', linear(color), 0.52, grain=0.22)
    white = material('white', linear('#f1ece0'), 0.50, grain=0.22)
    foil = material('foil', (0.90, 0.63, 0.24), 0.24, metallic=1.0)
    inlay = material('inlay', linear(color, 0.92), 0.62, grain=0.04, spec=0.25)
    body([clay, white, foil, inlay])
    diamonds(material('mark', linear(color, 1.35), 0.40))
    # the gold foil ring is a raised bead, so it is bright toward the light and dim away from it
    bpy.ops.mesh.primitive_torus_add(major_radius=0.632, minor_radius=0.030, major_segments=180, minor_segments=24, location=(0, 0, 0.190))
    bpy.context.object.data.materials.append(foil)
    bpy.ops.object.shade_smooth()
    # a thin foil line inside the inlay, as printed chips have
    bpy.ops.mesh.primitive_torus_add(major_radius=0.535, minor_radius=0.008, major_segments=180, location=(0, 0, 0.206))
    bpy.context.object.data.materials.append(foil)

    world = bpy.data.worlds.new('room')
    s.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.55, 0.52, 0.50, 1)
    bg.inputs['Strength'].default_value = 0.50

    def area(name, loc, size, energy, col):
        data = bpy.data.lights.new(name, 'AREA')
        data.size, data.energy, data.color = size, energy, col
        o = bpy.data.objects.new(name, data)
        o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        s.collection.objects.link(o)

    area('key', (-2.2, 2.4, 2.2), 1.6, 105, (1.0, 0.95, 0.86))
    area('fill', (3.0, -1.0, 2.2), 2.5, 16, (0.84, 0.90, 1.0))
    area('rim', (1.8, -2.8, 0.9), 1.2, 30, (1.0, 1.0, 1.0))

    cam_data = bpy.data.cameras.new('top')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 2.0
    cam = bpy.data.objects.new('top', cam_data)
    cam.location = (0, 0, 5)
    s.collection.objects.link(cam)
    s.camera = cam
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 48
    s.cycles.use_denoising = False
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'  # the chip keeps its denomination's color
    s.render.resolution_x = s.render.resolution_y = SIZE * SS
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    png = os.path.join(OUT, f'chip-{cls}.png')
    s.render.filepath = png
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(png)
    img.scale(SIZE, SIZE)
    img.filepath_raw = png
    img.file_format = 'PNG'
    img.save()
    webp = png[:-4] + '.webp'
    subprocess.run(['cwebp', '-quiet', '-near_lossless', '40', '-m', '6', png, '-o', webp], check=True)
    print('wrote', os.path.relpath(webp, ROOT), os.path.getsize(webp), 'bytes', flush=True)


if __name__ == '__main__':  # tools/assets/flagship-covers.py loads this file for body() and material()
    os.makedirs(OUT, exist_ok=True)
    for cls, color in COLORS.items():
        if not ONLY or ONLY == cls:
            render(cls, color)
