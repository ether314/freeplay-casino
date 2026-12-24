# The Keno ball blower, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the casino").
#
# A clear globe full of numbered balls, some caught in the air, on a black lacquer plinth with chrome fittings, and a clear tube that lifts the
# drawn ball to a cup on top. It stands beside the Keno board on a wide screen (css/kenoblowerskin.css); it is decoration, so the draw still comes
# from the game.
#
#   blender -b --python tools/assets/keno-blower.py -- [--samples 128] [--out assets/pieces]
# Writes keno-blower.webp (440 x 580, transparent, a soft contact shadow baked in). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
import math
import os
import random
import subprocess
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'pieces')))
SAMPLES = int(opt('--samples', '128'))

R = 1.0
C = Vector((0.0, 0.0, 1.62))
BR = 0.15


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(name, color, metallic=0.0, rough=0.35, coat=0.0, transmission=0.0, ior=1.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.05
    b.inputs['Transmission Weight'].default_value = transmission
    b.inputs['IOR'].default_value = ior
    return m


def smooth(o, m):
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def sphere(loc, radius, m, segments=48, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=segments, ring_count=segments // 2)
    o = bpy.context.object
    o.scale = scale
    return smooth(o, m)


def cylinder(z0, z1, radius, m, bevel=0.02, x=0.0, y=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=radius, depth=z1 - z0, location=(x, y, (z0 + z1) / 2))
    o = bpy.context.object
    o.data.use_auto_smooth = True
    smooth(o, m)
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments, mod.limit_method = bevel, 4, 'ANGLE'
    return o


def torus(z, major, minor, m, x=0.0, y=0.0):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=128, minor_segments=16, location=(x, y, z))
    return smooth(bpy.context.object, m)


def pile(n, seed):
    """Balls resting in the bottom of the globe, each at the lowest free spot of many tries."""
    random.seed(seed)
    placed = []
    inner = R - BR - 0.03
    for _ in range(n):
        best = None
        for _ in range(1400):
            x, y = random.uniform(-inner, inner), random.uniform(-inner, inner)
            h2 = inner * inner - x * x - y * y
            if h2 <= 0:
                continue
            z = -math.sqrt(h2)
            for px, py, pz in placed:
                d2 = (x - px) ** 2 + (y - py) ** 2
                if d2 < 4 * BR * BR:
                    z = max(z, pz + math.sqrt(4 * BR * BR - d2))
            if x * x + y * y + z * z <= inner * inner + 1e-6 and (best is None or z < best[2]):
                best = (x, y, z)
        if best:
            placed.append(best)
    return placed


def build():
    lacquer = mat('lacquer', '#0b0b12', rough=0.2, coat=0.7)
    chrome = mat('chrome', '#dfe3ea', metallic=1.0, rough=0.12)
    brass = mat('brass', '#e3bb62', metallic=1.0, rough=0.2)
    glass = mat('glass', '#f4f9ff', rough=0.0, transmission=1.0, ior=1.14)
    ivory = mat('ivory', '#f3ecdb', rough=0.16, coat=0.7)
    gold = mat('gold', '#f0b21c', rough=0.16, coat=0.7)
    red = mat('red', '#c9202c', rough=0.16, coat=0.7)
    blue = mat('blue', '#1d57d0', rough=0.16, coat=0.7)
    ink = mat('ink', '#1b1230', rough=0.4)
    balls = [ivory, ivory, gold, ivory, red, ivory, blue]

    def numbered(p, i):
        sphere(p, BR, balls[i % len(balls)], 36)
        d = Vector((random.uniform(-0.45, 0.45), random.uniform(-1.0, -0.5), random.uniform(-0.2, 0.7))).normalized()
        o = sphere(p + d * (BR * 0.86), BR * 0.44, ivory, 24, (1, 1, 0.42))
        o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        dot = sphere(p + d * (BR * 1.04), BR * 0.14, ink, 16, (1, 1, 0.4))
        dot.rotation_euler = o.rotation_euler

    for i, q in enumerate(pile(30, 3)):
        numbered(C + Vector(q), i)
    random.seed(21)
    flying = 0
    while flying < 9:  # caught in the air
        q = Vector((random.uniform(-0.7, 0.7), random.uniform(-0.6, 0.6), random.uniform(-0.15, 0.68)))
        if q.length < R - BR - 0.08:
            numbered(C + q, flying * 2 + 1)
            flying += 1
    # the globe: thin glass, a chrome band at its waist and collars at the foot and crown
    globe = sphere(C, R, glass, 128)
    torus(C.z, R * 1.004, 0.022, chrome)
    torus(C.z - R * 0.9, R * 0.47, 0.06, chrome)
    cylinder(C.z - R * 1.14, C.z - R * 0.93, 0.5, chrome, 0.03)
    cylinder(C.z + R * 0.955, C.z + R * 1.08, 0.24, chrome, 0.025)
    # the lift tube and the cup with the drawn ball
    top = C.z + R * 1.08
    cylinder(top, top + 0.42, 0.175, glass, 0.0)
    numbered(Vector((0.0, 0.0, top + 0.19)), 4)
    torus(top + 0.43, 0.19, 0.035, chrome)
    cylinder(top + 0.44, top + 0.5, 0.22, brass, 0.015)
    sphere((0.0, 0.0, top + 0.56), 0.09, brass)
    # the plinth
    cylinder(0.1, C.z - R * 1.12, 0.72, lacquer, 0.06)
    cylinder(0.0, 0.12, 0.9, lacquer, 0.05)
    torus(0.12, 0.84, 0.028, chrome)
    torus(C.z - R * 1.12, 0.7, 0.03, brass)
    # a brass name plate on the front, with three little lamps
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.0, -0.722, 0.31))
    plate = bpy.context.object
    plate.scale = (0.52, 0.03, 0.17)
    plate.data.materials.append(brass)
    plate.modifiers.new('bevel', 'BEVEL').width = 0.012
    for k, m in enumerate((red, gold, blue)):
        sphere(((k - 1) * 0.14, -0.748, 0.31), 0.04, m, 24)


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
    sc.cycles.transparent_max_bounces = 24
    sc.cycles.film_transparent_glass = True
    sc.cycles.film_transparent_roughness = 0.1
    sc.render.resolution_x, sc.render.resolution_y = 880, 1160
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    build()
    bpy.ops.mesh.primitive_plane_add(size=40)
    floor = bpy.context.object
    floor.is_shadow_catcher = True
    cam = bpy.data.cameras.new('cam')
    cam.lens = 90
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    elev, azim = math.radians(14), math.radians(-90 + 10)
    aim = Vector((0.0, 0, 1.6))
    d = Vector((math.cos(elev) * math.cos(azim), math.cos(elev) * math.sin(azim), math.sin(elev)))
    co.location = aim + d * 10.2
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 2.1
    nt.links.new(tc.outputs['Generated'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.36, (0.16, 0.13, 0.14, 1)
    el[1].position, el[1].color = 0.66, (1.25, 1.14, 1.0, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    sun(2.2, 46, -125, (1.0, 0.94, 0.84), 16)
    sun(1.0, 30, -25, (0.84, 0.9, 1.0), 30)
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'keno-blower.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    # a quick second picture without the floor tells the machine's own pixels from the shadow on the floor
    floor.hide_render, sc.cycles.samples = True, 16
    mask = os.path.join(os.path.dirname(png), 'keno-blower-mask.png')
    sc.render.filepath = mask
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, 'keno-blower.webp')
    # outside the machine's own pixels only the shadow is left: keep it in an oval under the plinth and drop the faint shade the floor paints elsewhere
    finish = ('import sys, math\nfrom PIL import Image\n'
              'im = Image.open(sys.argv[1]).convert("RGBA").resize((440, 580), Image.LANCZOS)\n'
              'own = Image.open(sys.argv[3]).convert("RGBA").resize((440, 580), Image.LANCZOS).getchannel("A").load()\n'
              'px = im.load()\n'
              'for y in range(580):\n    for x in range(440):\n'
              '        m = own[x, y]\n'
              '        if m >= 254: continue\n'
              '        r, g, b, a = px[x, y]\n'
              '        shade = max(0.0, (a - m) / (255.0 - m) * 255 - 6)\n'
              '        d = math.hypot((x - 220) / 200.0, (y - 530) / 52.0)\n'
              '        shade *= max(0.0, min(1.0, (1.08 - d) / 0.45))\n'
              '        px[x, y] = (r, g, b, round(m + (255 - m) * shade / 255))\n'
              'im.save(sys.argv[2], "WEBP", quality=88, alpha_quality=92, method=6)\nprint("box", im.getchannel("A").getbbox())\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst, mask])
    print('WROTE', dst, os.path.getsize(dst))


main()
