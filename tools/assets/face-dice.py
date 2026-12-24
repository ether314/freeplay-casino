# Six ivory dice seen face on, path-traced, for the buttons that ask you to pick a face (art lane, 2026-12-24; the owner: "keep generating hyper
# realistic blender assets for the casino"). The boards' dice are seen at an angle, where the face you choose is too small to read at button size.
#
#   blender -b --python tools/assets/face-dice.py -- [--samples 128] [--out assets/pieces]
# Writes face-dice.webp (576 x 96: faces 1 to 6 in a row), transparent. Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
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
TILT = math.radians(12)
PITCH = 1.16  # a die's cell
SPOTS = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)],
         5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(name, color, rough=0.3, coat=0.0, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.05
    return m


def die(x, value, ivory, pip, one):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, 0, 0))
    o = bpy.context.object
    o.data.materials.append(ivory)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.use_auto_smooth = True
    mod = o.modifiers.new('bevel', 'BEVEL')
    mod.width, mod.segments = 0.17, 8
    top = 0.5
    r = 0.15 if value == 1 else 0.102
    for a, b in SPOTS[value]:
        # a drilled pip: a dish pressed into the face, painted
        px, py = x + a * 0.25, b * 0.25
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(px, py, top - 0.004), segments=40, ring_count=20)
        d = bpy.context.object
        d.scale = (1, 1, 0.16)
        d.data.materials.append(one if value == 1 else pip)
        for p in d.data.polygons:
            p.use_smooth = True
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.012, major_segments=48, location=(px, py, top + 0.001))
        t = bpy.context.object
        t.data.materials.append(ivory)
        for p in t.data.polygons:
            p.use_smooth = True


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
    sc.render.resolution_x, sc.render.resolution_y = 1152, 192
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    ivory = mat('ivory', '#f4eedd', rough=0.24, coat=0.6)
    pip = mat('pip', '#17121c', rough=0.18, coat=0.8)
    one = mat('one', '#c00f22', rough=0.14, coat=0.8)
    for i in range(6):
        die((i - 2.5) * PITCH, i + 1, ivory, pip, one)
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 6 * PITCH
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    d = Vector((0.0, -math.sin(TILT), math.cos(TILT)))
    co.location = d * 12
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.42, 0.38, 0.36, 1.0)
    sun(1.9, 50, 124, (1.0, 0.95, 0.86), 30)
    sun(0.5, 38, -30, (0.84, 0.89, 1.0), 40)
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'face-dice.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, 'face-dice.webp')
    finish = ('import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGBA").resize((576, 96), Image.LANCZOS)\n'
              'im.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


main()
