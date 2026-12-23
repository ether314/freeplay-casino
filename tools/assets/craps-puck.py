# The Craps puck, path-traced (art lane, 2026-12-23; the owner: "keep generating hyper realistic blender assets for the casino").
#
# Craps marks its point with a puck: black and OFF on the come-out, turned over to white and ON while a point is running. css/feltskin.css puts it
# beside the dice and turns it from what the roll log says. Two pictures, at the camera angle the resting dice are shot at (casino-die.py):
#   assets/table/puck-off.webp    assets/table/puck-on.webp
#
#   blender -b --python tools/assets/craps-puck.py -- [--samples 128] [--out assets/table]
# Blender 4.0 (apt), Cycles on the CPU; needs python3-pil for the WebP and fonts-dejavu-core for the lettering.
import math
import os
import subprocess
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'table')))
SAMPLES = int(opt('--samples', '128'))
SIZE, SS = 144, 3  # the picture's pixels, and how much larger it is rendered
PITCH = math.radians(58)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
RADIUS, THICK, BEVEL = 1.0, 0.34, 0.09


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def plastic(name, color, rough=0.16):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = 0.5
    b.inputs['Coat Roughness'].default_value = 0.04
    nt = m.node_tree
    noise = nt.nodes.new('ShaderNodeTexNoise')  # handled plastic is never perfectly flat
    noise.inputs['Scale'].default_value = 16
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.02
    bump.inputs['Distance'].default_value = 0.05
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


def ring(radius, tube, z, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=tube, major_segments=128, minor_segments=16, location=(0, 0, z))
    o = bpy.context.object
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()


def puck(word, body, ink):
    body_m, ink_m = plastic('body', rgb(body)), plastic('ink', rgb(ink), 0.3)
    bpy.ops.mesh.primitive_cylinder_add(vertices=160, radius=RADIUS, depth=THICK, location=(0, 0, THICK / 2))
    disc = bpy.context.object
    bev = disc.modifiers.new('bevel', 'BEVEL')
    bev.width, bev.segments, bev.limit_method = BEVEL, 6, 'ANGLE'
    disc.data.materials.append(body_m)
    bpy.ops.object.shade_smooth()
    disc.data.use_auto_smooth = True
    disc.data.auto_smooth_angle = math.radians(40)
    ring(RADIUS * 0.83, 0.026, THICK, ink_m)
    curve = bpy.data.curves.new('word', 'FONT')
    curve.body = word
    curve.align_x, curve.align_y = 'CENTER', 'CENTER'
    curve.size = 0.90 if len(word) == 2 else 0.68
    curve.extrude = 0.012
    if os.path.exists(FONT):
        curve.font = bpy.data.fonts.load(FONT)
    t = bpy.data.objects.new('word', curve)
    bpy.context.collection.objects.link(t)
    t.location = (0, 0, THICK + 0.001)
    t.data.materials.append(ink_m)


def area(loc, size, energy, color=(1, 1, 1)):
    d = bpy.data.lights.new('a', 'AREA')
    d.size, d.energy, d.color = size, energy, color
    o = bpy.data.objects.new('a', d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False


def render(word, body, ink, path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x = sc.render.resolution_y = SIZE * SS
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.3, 0.27, 0.26, 1)
    bg.inputs['Strength'].default_value = 0.7
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 2.4
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    sc.camera = co
    target = Vector((0, -0.06, THICK / 2))
    co.location = target + Vector((0, -math.cos(PITCH), math.sin(PITCH))) * 10
    co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
    puck(word, body, ink)
    bpy.ops.mesh.primitive_plane_add(size=20)
    bpy.context.object.is_shadow_catcher = True
    area((-2.4, -1.4, 3.0), 1.8, 90, (1.0, 0.95, 0.88))
    area((2.8, 0.2, 1.6), 1.0, 20, (0.86, 0.91, 1.0))
    area((0.4, 2.6, 1.4), 3.0, 34)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


FINISH = 'import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert("RGBA").resize((int(sys.argv[3]),) * 2, Image.LANCZOS).save(sys.argv[2], "WEBP", quality=92, method=6)\n'


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = bpy.app.tempdir or '/tmp/'
    for name, word, body, ink in (('puck-off', 'OFF', '#17151a', '#f2efe8'), ('puck-on', 'ON', '#ece8df', '#141218')):
        png = os.path.join(tmp, name + '.png')
        render(word, body, ink, png)
        dst = os.path.join(OUT, name + '.webp')
        subprocess.check_call(['/usr/bin/python3', '-I', '-c', FINISH, png, dst, str(SIZE)])
        print('WROTE', dst, os.path.getsize(dst))


main()
