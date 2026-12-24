# Horse Race's pick buttons, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the casino"): a domed
# enamel disc in a brass bezel for each of the six horses, in the game's own colours. Unpicked is black lacquer with a ring of the horse's colour;
# picked is the whole face in it. The number is the game's own text on top.
#
#   blender -b --python tools/assets/horse-picks.py -- [--samples 128] [--out assets/pieces]
# Writes horse-picks.webp (576 x 192: the unpicked row over the picked row, 96 px a disc). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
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
COLOURS = ('#ff5d6c', '#ffd24a', '#22d283', '#7be8ff', '#b07aff', '#ff9ac8')  # js/games/horses.js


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


def ring(major, minor, z, m):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, location=(0, 0, z), major_segments=128, minor_segments=32)
    bpy.context.object.data.materials.append(m)
    bpy.ops.object.shade_smooth()


def disc(x, y, color, picked):
    brass = mat('#e2b24e', 0.16, 1.0)
    before = set(bpy.data.objects)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.82, segments=96, ring_count=48)
    face = bpy.context.object
    face.scale = (1, 1, 0.34)
    enamel = mat(color, 0.22, 0.25, 1.0) if picked else mat('#171024', 0.2, 0.0, 1.0)
    if picked:  # a little light of its own, so the face keeps the game's colour and its dark number stays readable
        b = enamel.node_tree.nodes['Principled BSDF']
        b.inputs['Emission Color'].default_value = rgb(color)
        b.inputs['Emission Strength'].default_value = 0.22
        enamel.name = color + ' lit'
    face.data.materials.append(enamel)
    bpy.ops.object.shade_smooth()
    ring(0.86, 0.11, 0.02, brass)
    if not picked:
        ring(0.63, 0.065, 0.19, mat(color, 0.2, 0.55, 1.0))
    for o in set(bpy.data.objects) - before:
        o.location.x += x
        o.location.y += y


def sheet(name, w, h, faces):
    """Renders discs in a row or two: faces is a list of (column, row, colour, lit), 96 px a disc."""
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x, sc.render.resolution_y = w * 2, h * 2
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    cols, rows = w // 96, h // 96
    for col, row, colour, lit in faces:
        disc(col * 2 - (cols - 1), (rows - 1) - row * 2, colour, lit)
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = max(w, h) / 48
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, 0, 20)
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = rgb('#8d86a0')
    bg.inputs['Strength'].default_value = 0.75
    # suns, so every disc along the sheet is lit the same
    for direction, strength, color in (((-0.25, 0.72, 0.65), 2.6, (1.0, 0.95, 0.86)), ((0.55, -0.6, 0.6), 0.7, (0.82, 0.88, 1.0))):
        d = bpy.data.lights.new('s', 'SUN')
        d.energy, d.color, d.angle = strength, color, math.radians(14)
        o = bpy.data.objects.new('s', d)
        bpy.context.collection.objects.link(o)
        o.rotation_euler = (-Vector(direction)).to_track_quat('-Z', 'Y').to_euler()
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), name + '.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    finish = ('import sys\nfrom PIL import Image\n'
              'im = Image.open(sys.argv[1]).convert("RGBa").resize((int(sys.argv[3]), int(sys.argv[4])), Image.LANCZOS).convert("RGBA")\n'
              'im.save(sys.argv[2], "WEBP", quality=88, alpha_quality=95, method=6)\n')
    dst = os.path.join(OUT, name + '.webp')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst, str(w), str(h)])
    print('WROTE', dst, os.path.getsize(dst))


def main():
    sheet('horse-picks', 576, 192, [(i, row, c, row == 1) for i, c in enumerate(COLOURS) for row in (0, 1)])


if __name__ == "__main__":
    main()
