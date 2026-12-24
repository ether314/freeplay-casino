# Bucket Pick's pails, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the casino"): an enamel
# pail with a rolled brass rim, two pressed ribs and a bail handle folded back, in the four coats the game's buttons take: purple (waiting), gilt
# (where the ball landed), green (won) and iron (the pick that lost). css/bucketskin.css sets the payout on the pail's body.
#
#   blender -b --python tools/assets/pails.py -- [--samples 160] [--out assets/pieces]
# Writes pails.webp (480 x 140: four 120 x 140 cells: purple, gilt, green, iron), transparent. Blender 4.0 (apt), Cycles on the CPU; needs
# python3-pil.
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
PITCH = 2.46  # one cell's width in scene units
TOP, BOTTOM, HIGH = 1.08, 0.86, 2.05  # the pail: radius at the rim and at the foot, height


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
    b.inputs['Coat Roughness'].default_value = 0.04
    return m


def link(name, me, m):
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def revolve(x, profile, m, n=96):
    """A surface of revolution about the pail's axis from (radius, height) pairs."""
    verts = [(x + r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for r, z in profile for i in range(n)]
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(profile) - 1) for i in range(n)]
    me = bpy.data.meshes.new('rev')
    me.from_pydata(verts, [], faces)
    for p in me.polygons:
        p.use_smooth = True
    return link('rev', me, m)


def wire(points, radius, m, closed=False):
    cu = bpy.data.curves.new('wire', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', radius, 8
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (*co, 1)
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new('wire', cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(m)
    return o


def pail(x, coat, trim):
    r = lambda z: BOTTOM + (TOP - BOTTOM) * z / HIGH
    # the outside, with two ribs pressed out of it
    prof = [(BOTTOM - 0.1, 0.0), (BOTTOM, 0.05)]
    for k in range(1, 61):
        z = 0.05 + (HIGH - 0.05) * k / 60
        rib = sum(0.035 * math.exp(-((z - at) / 0.035) ** 2) for at in (0.36, HIGH - 0.34))
        prof.append((r(z) + rib, z))
    revolve(x, prof, coat)
    revolve(x, [(TOP - 0.05, HIGH), (r(1.0) - 0.07, 1.0), (0.0, 0.9)], mat('inside', '#140f20', 0.6))
    ring = lambda radius, z: [(x + radius * math.cos(2 * math.pi * i / 72), radius * math.sin(2 * math.pi * i / 72), z) for i in range(72)]
    wire(ring(TOP, HIGH), 0.085, trim, True)
    wire(ring(BOTTOM, 0.07), 0.05, trim, True)
    # the bail handle, folded back and resting high behind the rim, and its two ears
    lean = math.radians(62)
    arc = [(x + (TOP + 0.05) * math.cos(t), (TOP + 0.05) * math.sin(t) * math.sin(lean), HIGH - 0.12 + (TOP + 0.05) * math.sin(t) * math.cos(lean))
           for t in [math.pi * i / 40 for i in range(41)]]
    wire(arc, 0.045, trim)
    for side in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.14, location=(x + side * (r(HIGH - 0.12) + 0.03), 0, HIGH - 0.14), segments=32, ring_count=16)
        ear = bpy.context.object
        ear.data.materials.append(trim)
        bpy.ops.object.shade_smooth()


def lamp(loc, energy, size, color=(1, 1, 1), aim=(0, 0, 1.0)):
    d = bpy.data.lights.new('a', 'AREA')
    d.energy, d.size, d.color = energy, size, color
    o = bpy.data.objects.new('a', d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x, sc.render.resolution_y = 240, 280
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.sensor_fit = 'HORIZONTAL'
    cam.ortho_scale = PITCH
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    elev = math.radians(17)
    d = Vector((0.0, -math.cos(elev), math.sin(elev)))
    co.location = Vector((0, 0, 1.26)) + d * 14
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = rgb('#a89cc0')
    bg.inputs['Strength'].default_value = 0.75
    lamp((-2.2, -1.6, 2.8), 55, 0.5, (1.0, 0.97, 0.92))  # the bright stripe down the left flank
    lamp((2.0, -0.4, 1.4), 28, 0.9, (0.82, 0.86, 1.0))
    lamp((0.6, -4.0, 3.4), 30, 2.6)  # a broad softbox in front: the metals have something to mirror


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = os.environ.get('TMPDIR', '/tmp')
    pngs = []
    for i in range(4):
        scene()
        brass = mat('brass', '#eab84c', 0.22, 1.0)
        coat, trim = [(mat('purple', '#5c3fb0', 0.3, 0.15, 1.0), brass),
                      (mat('gilt', '#ffd86a', 0.34, 0.6, 0.8), mat('gilt-trim', '#fff0c4', 0.16, 1.0)),
                      (mat('green', '#52c884', 0.3, 0.1, 1.0), brass),
                      (mat('iron', '#453d52', 0.42, 0.7, 0.3), mat('pewter', '#9a94a8', 0.3, 1.0))][i]
        pail(0.0, coat, trim)
        png = os.path.join(tmp, 'pail-%d.png' % i)
        bpy.context.scene.render.filepath = png
        bpy.ops.render.render(write_still=True)
        pngs.append(png)
    dst = os.path.join(OUT, 'pails.webp')
    finish = ('import sys\nfrom PIL import Image\nW = Image.new("RGBA", (480, 140), (0, 0, 0, 0))\n'
              'for i, p in enumerate(sys.argv[2:]):\n'
              '    W.alpha_composite(Image.open(p).convert("RGBa").resize((120, 140), Image.LANCZOS).convert("RGBA"), (i * 120, 0))\n'
              'W.save(sys.argv[1], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, dst] + pngs)
    print('WROTE', dst, os.path.getsize(dst))


main()
