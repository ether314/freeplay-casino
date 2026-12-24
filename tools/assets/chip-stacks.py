# The croupier's chips on the roulette stage, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for
# the casino"): stacks of clay chips with inlaid centers and edge stripes, in the same five colors as the chip buttons, and the long walnut rake
# that pulls them in. css/chipstackskin.css stands them on the stage on a wide screen.
#
#   blender -b --python tools/assets/chip-stacks.py -- [--samples 128] [--out assets/table]
# Writes chip-stacks.webp (420 x 280), transparent, with a soft contact shadow baked in. Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
import math
import os
import random
import subprocess
import sys

import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'table')))
SAMPLES = int(opt('--samples', '128'))
CR, CH = 0.5, 0.11  # a chip


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(name, color, metallic=0.0, rough=0.4, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.08
    return m


def shade(o, m, bevel=0.0):
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.use_auto_smooth = True
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments, mod.limit_method = bevel, 3, 'ANGLE'
    return o


def cylinder(loc, radius, depth, m, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=72, radius=radius, depth=depth, location=loc)
    return shade(bpy.context.object, m, bevel)


def box(loc, size, turn, m, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale, o.rotation_euler = size, (0, 0, turn)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return shade(o, m, bevel)


def stack(x, y, n, body, stripe, brass, mats_cache):
    for k in range(n):
        z = k * (CH + 0.002) + CH / 2
        px, py = x + random.uniform(-0.025, 0.025), y + random.uniform(-0.025, 0.025)
        turn = random.uniform(0, math.pi)
        cylinder((px, py, z), CR, CH, body, 0.022)
        for i in range(6):  # the edge stripes, set flush into the rim
            a = turn + i * math.pi / 3
            box((px + (CR - 0.028) * math.cos(a), py + (CR - 0.028) * math.sin(a), z), (0.07, 0.17, CH * 1.012), a, stripe, 0.008)
    top = n * (CH + 0.002)
    tx, ty = px, py
    bpy.ops.mesh.primitive_torus_add(major_radius=CR * 0.62, minor_radius=0.018, major_segments=72, location=(tx, ty, top))
    shade(bpy.context.object, brass)
    cylinder((tx, ty, top), CR * 0.5, 0.008, stripe)
    cylinder((tx, ty, top + 0.004), CR * 0.34, 0.008, body)
    for i in range(6):
        a = turn + i * math.pi / 3
        box((tx + CR * 0.81 * math.cos(a), ty + CR * 0.81 * math.sin(a), top), (0.14, 0.13, 0.006), a, stripe)


def build():
    random.seed(9)
    stripe = mat('stripe', '#f3eee2', rough=0.45)
    brass = mat('brass', '#e3bb62', metallic=1.0, rough=0.22)
    colors = {k: mat(k, c, rough=0.42, coat=0.15) for k, c in (('red', '#b4121f'), ('green', '#12703c'), ('blue', '#1a4fb8'), ('violet', '#5b21b6'), ('black', '#17151c'))}
    for x, y, n, c in ((-1.35, 0.55, 9, 'green'), (-0.2, 0.75, 12, 'black'), (0.95, 0.62, 7, 'violet'), (-0.75, -0.42, 6, 'red'), (0.42, -0.38, 4, 'blue')):
        stack(x, y, n, colors[c], stripe, brass, None)
    # one chip left leaning against the red stack
    o = cylinder((-1.42, -0.62, CR * 0.82), CR, CH, colors['red'], 0.022)
    o.rotation_euler = (math.radians(12), math.radians(62), math.radians(8))
    # the rake: a long walnut handle and a flat walnut head bound in brass
    walnut = mat('walnut', '#4a2a14', rough=0.25, coat=0.9)
    a, b = Vector((-2.35, -1.35, 0.09)), Vector((1.55, -1.02, 0.09))
    d = b - a
    handle = cylinder((a + b) / 2, 0.068, d.length, walnut)
    handle.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    turn = math.atan2(d.y, d.x)
    cylinder(a, 0.085, 0.02, brass).rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    box((b.x + 0.06, b.y + 0.005, 0.1), (0.2, 0.92, 0.17), turn, walnut, 0.06)
    box((b.x + 0.175, b.y + 0.015, 0.1), (0.035, 0.94, 0.12), turn, brass, 0.012)
    box((b.x - 0.07, b.y - 0.005, 0.1), (0.16, 0.16, 0.14), turn, brass, 0.03)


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
    sc.render.resolution_x, sc.render.resolution_y = 840, 560
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    build()
    bpy.ops.mesh.primitive_plane_add(size=40)
    floor = bpy.context.object
    floor.is_shadow_catcher = True
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 4.7
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    elev = math.radians(40)
    d = Vector((0.0, -math.cos(elev), math.sin(elev)))
    co.location = Vector((-0.3, -0.2, 0.45)) + d * 12
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.9
    nt.links.new(tc.outputs['Generated'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.38, (0.11, 0.09, 0.09, 1)
    el[1].position, el[1].color = 0.68, (1.05, 0.95, 0.82, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    sun(2.6, 48, 130, (1.0, 0.94, 0.84), 18)
    sun(0.8, 30, -45, (0.82, 0.88, 1.0), 40)
    tmp = os.environ.get('TMPDIR', '/tmp')
    png, mask = os.path.join(tmp, 'chip-stacks.png'), os.path.join(tmp, 'chip-stacks-mask.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    floor.hide_render, sc.cycles.samples = True, 16
    sc.render.filepath = mask
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, 'chip-stacks.webp')
    finish = ('import sys\nfrom PIL import Image\nW, H = 420, 280\n'
              'im = Image.open(sys.argv[1]).convert("RGBA").resize((W, H), Image.LANCZOS)\n'
              'own = Image.open(sys.argv[3]).convert("RGBA").resize((W, H), Image.LANCZOS).getchannel("A").load()\n'
              'px = im.load()\nbase = max(px[x, y][3] for x, y in ((2, 2), (W - 3, 2), (2, H - 3), (W - 3, H - 3))) + 4\n'
              'for y in range(H):\n    for x in range(W):\n'
              '        m = own[x, y]\n        if m >= 254: continue\n'
              '        r, g, b, a = px[x, y]\n'
              '        shade = max(0.0, (a - m) / (255.0 - m) * 255 - base) * 255 / (255 - base)\n'
              '        shade *= min(1.0, min(x, y, W - 1 - x, H - 1 - y) / 16.0)\n'
              '        px[x, y] = (r, g, b, round(m + (255 - m) * shade / 255))\n'
              'im.save(sys.argv[2], "WEBP", quality=88, alpha_quality=92, method=6)\nprint("box", im.getchannel("A").getbbox())\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst, mask])
    print('WROTE', dst, os.path.getsize(dst))


main()
