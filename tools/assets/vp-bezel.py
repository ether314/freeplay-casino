# The video poker machine's bezel round the pay table, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender
# assets for the casino").
#
# The pay table was a navy box with a flat gold line. This is the front of a machine seen straight on: a black lacquer surround, a fat chrome
# bead, a thin brass inlay at the glass and a chrome screw in each corner. css/vpskin.css cuts it nine ways (`border-image`), so it reuses
# table-rail.py's sweep, lights and camera.
#
#   blender -b --python tools/assets/vp-bezel.py -- [--samples 96] [--out assets/table]
# Writes vp-bezel.webp (384 px, slice 96). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil for the WebP.
import importlib.util
import math
import os
import subprocess
import sys

import bpy

if '--' not in sys.argv:
    sys.argv.append('--')
sys.argv += ['--only', 'vpbezel']  # table-rail.py renders its own rails when loaded; this name matches none, so we only get its parts
spec = importlib.util.spec_from_file_location('rail', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'table-rail.py'))
rail = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rail)

rail.SIZE, rail.SLICE, rail.MIDDLE = 384, 96, 192
rail.INSET, rail.OUTER = 2.0, 80.0
WALL = 80


def profile(t, s):
    if t < 34:
        return rail.dome(t, 0, 34, 4, 16, 3.0), 0  # the lacquer surround
    if t < 68:
        return rail.dome(t, 34, 68, 6, 26, 2.2), 1  # the chrome bead
    if t < 71:
        return 4.0, 0
    return rail.dome(t, 71, WALL, 3, 8), 2  # the brass inlay at the glass


def screw(corner, chrome, dark):
    fx, fy = corner
    x, y = 34.0, 34.0
    at = lambda z: rail.world(rail.SIZE - x if fx else x, rail.SIZE - y if fy else y, z)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=12 * rail.U, location=at(27), segments=32, ring_count=16)
    head = bpy.context.object
    head.scale = (1, 1, 0.45)
    head.data.materials.append(chrome)
    bpy.ops.object.shade_smooth()
    for turn in (0.0, math.pi / 2):  # a cross slot
        bpy.ops.mesh.primitive_cube_add(size=1, location=at(32.2))
        slot = bpy.context.object
        slot.scale = (15 * rail.U, 3 * rail.U, 2 * rail.U)
        slot.rotation_euler = (0, 0, math.radians(25 + 40 * fx + 70 * fy) + turn)
        slot.data.materials.append(dark)


def build():
    lacquer = rail.material('lacquer', rail.rgb('#0b0b12'), 0.22, coat=1.0, coat_rough=0.04)[0]
    chrome = rail.material('chrome', rail.rgb('#d7dbe3'), 0.14, metal=1.0)[0]
    rail.sweep(WALL, profile, [lacquer, chrome, rail.brass()], smooth={0, 1, 2})
    dark = rail.material('slot', (0.03, 0.03, 0.04, 1), 0.5, metal=1.0)[0]
    for corner in ((0, 0), (1, 0), (0, 1), (1, 1)):
        screw(corner, chrome, dark)


rail.render('vp-bezel', build)

# cut the picture to the bezel's own rounded outline, so the shadow catcher leaves nothing outside it
subprocess.run(['/usr/bin/python3', '-I', '-c', (
    'from PIL import Image, ImageChops, ImageDraw; import sys\n'
    'im = Image.open(sys.argv[1]).convert("RGBA")\n'
    'mask = Image.new("L", (im.width * 4,) * 2, 0)\n'
    'ImageDraw.Draw(mask).rounded_rectangle([8, 8, im.width * 4 - 9, im.width * 4 - 9], radius=320, fill=255)\n'
    'im.putalpha(ImageChops.multiply(im.getchannel("A"), mask.resize(im.size, Image.LANCZOS)))\n'
    'im.save(sys.argv[1], "WEBP", quality=90, alpha_quality=100, method=6)\n'), os.path.join(rail.OUT, 'vp-bezel.webp')], check=True)
