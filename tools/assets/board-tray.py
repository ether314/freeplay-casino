# The puzzle boards' walnut-and-brass tray (art lane, 2026-12-24).
#
# A rounded-square frame: walnut with its grain running along the sides, a thin brass bead outside, a raised brass lip inside and a brass stud in each
# corner. It is drawn as a nine-slice border image on the boards that share the flat slate panel (css/boardtrayskin.css, loaded by js/card-skin.js).
# The picture is 120 px square, two pixels for each CSS pixel: the corners and the edge tile are 40 px (20 CSS px). The band is 11 CSS px thick and its
# outer corner has a 20 px radius (the boards' 16 px plus the 4 px outset), so the whole arc sits inside the corner tile; the rest of each tile is
# transparent. The frame is one mesh of nested rounded rectangles: no parts overlap, and every edge tile is the same along its length.
#
#   blender -b --python tools/assets/board-tray.py -- [--samples 128] [--out assets/pieces]
# Writes board-tray.webp (120 x 120, transparent). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
# Run one render at a time: flock /tmp/hive-blender.lock blender -b -t 2 --python tools/assets/board-tray.py
import math
import os
import random
import subprocess
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'pieces')))
SAMPLES = int(opt('--samples', '128'))
PX = 360  # three render pixels for each pixel of the 120 px picture

# all sizes are CSS px as the stylesheet draws them: the picture is 60 of them square
HALF = 30.0
RADIUS = 20.0  # the outer corner's radius
BAND = 11.0    # the frame's thickness
SEG = 32       # segments round each corner


def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, metallic, roughness):
    """A surface colored by the mesh's own 'col' attribute."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = roughness
    col = nt.nodes.new('ShaderNodeAttribute')
    col.attribute_name = 'col'
    nt.links.new(col.outputs['Color'], b.inputs['Base Color'])
    return m


BRASS = (0.80, 0.52, 0.17, 1)


def walnut_at(rng):
    """One grain line's color: between the dark and the light walnut."""
    t = rng.random()
    return (0.070 + 0.120 * t, 0.028 + 0.058 * t, 0.012 + 0.024 * t, 1)


def profile():
    """The frame's cross-section from the outer edge inward: (depth, height, is brass)."""
    pts = [(0.0, 0.0, True), (0.35, 1.1, True), (0.8, 1.5, True), (1.2, 1.1, True)]  # the outer bead
    d = 1.3
    while d < 8.6:  # walnut, gently domed
        pts.append((d, 1.0 + 1.7 * math.sin(math.pi * (d - 1.3) / 7.6), False))
        d += 0.35
    pts += [(8.7, 1.2, True), (9.1, 2.6, True), (9.9, 3.1, True), (10.6, 2.4, True), (BAND, 0.0, True)]  # the lip
    return pts


def loop(depth, z):
    """One rounded rectangle `depth` in from the outer edge."""
    half, r = HALF - depth, RADIUS - depth
    out = []
    for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(SEG + 1):
            a = math.radians(a0 + 90 * i / SEG)
            out.append((cx * (half - r) + r * math.cos(a), cy * (half - r) + r * math.sin(a), z))
    return out


def frame():
    rng = random.Random(1907)
    pts = profile()
    verts, faces, colors, mats = [], [], [], []
    n = 4 * (SEG + 1)
    for depth, z, is_brass in pts:
        verts += loop(depth, z)
        colors += [BRASS if is_brass else walnut_at(rng)] * n
    for j in range(len(pts) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
            mats.append(1 if pts[j][2] and pts[j + 1][2] else 0)
    me = bpy.data.meshes.new('frame')
    me.from_pydata(verts, [], faces)
    attr = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(colors):
        attr.data[i].color = c
    me.materials.append(material('walnut', 0.0, 0.38))
    br = material('brass', 0.85, 0.32)
    me.materials.append(br)
    for p, m in zip(me.polygons, mats):
        p.material_index = m
        p.use_smooth = True
    me.update()
    ob = bpy.data.objects.new('frame', me)
    bpy.context.collection.objects.link(ob)
    return br


def stud(x, y, br):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=2.4, location=(x, y, 2.4), segments=32, ring_count=16)
    o = bpy.context.object
    o.scale = (1, 1, 0.7)
    o.data.materials.append(br)
    attr = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    for v in attr.data:
        v.color = BRASS
    bpy.ops.object.shade_smooth()


def build():
    br = frame()
    # a stud on each corner's diagonal, in the middle of the walnut
    mid = 5.0
    at = HALF - RADIUS + (RADIUS - mid) / math.sqrt(2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            stud(sx * at, sy * at, br)


def lights():
    sc = bpy.context.scene
    bpy.ops.object.light_add(type='SUN', location=(0, 0, 50))
    key = bpy.context.object
    key.data.energy = 3.0
    key.rotation_euler = (math.radians(35), 0, math.radians(-35))
    bpy.ops.object.light_add(type='SUN', location=(0, 0, 50))
    fill = bpy.context.object
    fill.data.energy = 0.8
    fill.rotation_euler = (math.radians(50), 0, math.radians(140))
    world = bpy.data.worlds.new('tray-world')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.9, 0.85, 0.78, 1)
    bg.inputs['Strength'].default_value = 0.7
    sc.world = world
    bpy.ops.object.camera_add(location=(0, 0, 100))
    cam = bpy.context.object
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 2 * HALF
    sc.camera = cam


def main():
    clean()
    build()
    lights()
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.render.resolution_x = PX
    sc.render.resolution_y = PX
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'  # the colors as given
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'board-tray.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, 'board-tray.webp')
    finish = ('import sys\nfrom PIL import Image\n'
              'im = Image.open(sys.argv[1]).convert("RGBA").resize((120, 120), Image.LANCZOS)\n'
              'im.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n'
              'print("box", im.getchannel("A").getbbox())\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


main()
