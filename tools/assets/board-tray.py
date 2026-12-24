# The puzzle boards' walnut-and-brass tray (art lane, 2026-12-24).
#
# A square frame: a walnut band with a brass lip along its inner edge and a brass stud in each corner. It is drawn as a nine-slice border on the
# boards that share the flat slate panel (css/boardtrayskin.css, loaded by js/card-skin.js). The picture is 96 px square: the corners and the
# edge tile are 32 px, and the band fills exactly that third, so the edge tile repeats along each side.
#
#   blender -b --python tools/assets/board-tray.py -- [--samples 64] [--out assets/pieces]
# Writes board-tray.webp (96 x 96, transparent). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
# Run one render at a time: flock /tmp/hive-blender.lock blender -b --python tools/assets/board-tray.py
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
SAMPLES = int(opt('--samples', '64'))
PX = 288  # three render pixels for each pixel of the 96 px picture

BAND = 0.66   # walnut band width: a third of the 2.0 square
EDGE = BAND / 2 + 0.0
INNER = 1.0 - BAND  # the opening's half-width (0.34)
H = 0.14      # the band's height


def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def walnut():
    m = bpy.data.materials.new('walnut')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.45
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.inputs['Scale'].default_value = 3.0
    wave.inputs['Distortion'].default_value = 5.0
    wave.inputs['Detail'].default_value = 3.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (0.17, 0.09, 0.05, 1)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.30, 0.17, 0.09, 1)
    nt.links.new(wave.outputs['Color'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m


def brass():
    m = bpy.data.materials.new('brass')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.95, 0.76, 0.40, 1)
    b.inputs['Metallic'].default_value = 0.85
    b.inputs['Roughness'].default_value = 0.35
    return m


def bar(name, loc, size, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    o.data.materials.append(m)
    bv = o.modifiers.new('Bevel', 'BEVEL')
    bv.width = 0.02
    bv.segments = 3
    return o


def stud(name, loc, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.10, location=loc, segments=32, ring_count=16)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def build():
    wal, br = walnut(), brass()
    mid = 1.0 - BAND / 2  # the band's centre line, 0.67
    bar('band-top', (0, mid, H / 2), (2.0, BAND, H), wal)
    bar('band-bottom', (0, -mid, H / 2), (2.0, BAND, H), wal)
    bar('band-left', (-mid, 0, H / 2), (BAND, 2.0, H), wal)
    bar('band-right', (mid, 0, H / 2), (BAND, 2.0, H), wal)
    # the brass lip along the opening, raised above the walnut
    lip_c = INNER - 0.025
    lh = 0.16
    bar('lip-top', (0, lip_c, lh / 2), (2 * INNER, 0.05, lh), br)
    bar('lip-bottom', (0, -lip_c, lh / 2), (2 * INNER, 0.05, lh), br)
    bar('lip-left', (-lip_c, 0, lh / 2), (0.05, 2 * INNER, lh), br)
    bar('lip-right', (lip_c, 0, lh / 2), (0.05, 2 * INNER, lh), br)
    # a brass stud in the middle of each corner block
    for sx in (-1, 1):
        for sy in (-1, 1):
            stud(f'stud-{sx}-{sy}', (sx * mid, sy * mid, H), br)


def lights():
    sc = bpy.context.scene
    bpy.ops.object.light_add(type='SUN', location=(0, 0, 5))
    key = bpy.context.object
    key.data.energy = 3.0
    key.rotation_euler = (math.radians(35), 0, math.radians(-35))
    bpy.ops.object.light_add(type='SUN', location=(0, 0, 5))
    fill = bpy.context.object
    fill.data.energy = 0.8
    fill.rotation_euler = (math.radians(50), 0, math.radians(140))
    world = bpy.data.worlds.new('tray-world')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.9, 0.85, 0.78, 1)
    bg.inputs['Strength'].default_value = 0.7
    sc.world = world
    bpy.ops.object.camera_add(location=(0, 0, 5))
    cam = bpy.context.object
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 2.0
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
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'board-tray.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, 'board-tray.webp')
    finish = ('import sys\nfrom PIL import Image\n'
              'im = Image.open(sys.argv[1]).convert("RGBA").resize((96, 96), Image.LANCZOS)\n'
              'im.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n'
              'print("box", im.getchannel("A").getbbox())\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


main()
