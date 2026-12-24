# The bingo caller's brass cage, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the casino").
#
# A wire drum of brass full of numbered-ball colors, on two posts over a walnut base, with a crank on its axle. It stands beside the card on a
# wide screen (css/bingocageskin.css); it is decoration, so the numbers called still come from the game.
#
#   blender -b --python tools/assets/bingo-cage.py -- [--samples 128] [--out assets/pieces]
# Writes bingo-cage.webp (440 x 480, transparent, a soft contact shadow baked in). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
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

R = 1.0          # the drum's radius
C = Vector((0.0, 0.0, 1.62))  # its center
BR = 0.17        # a ball


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(name, color, metallic=0.0, rough=0.35, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.05
    return m


def wood(name):
    m = mat(name, '#4a2a15', rough=0.32, coat=0.8)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.8, 9.0, 9.0)
    nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.4
    n.inputs['Detail'].default_value = 4.0
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.34, rgb('#241208')
    el[1].position, el[1].color = 0.66, rgb('#8a5327')
    mid = ramp.color_ramp.elements.new(0.5)
    mid.color = rgb('#4f2c14')
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m


def smooth(o, m):
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def torus(loc, major, minor, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=128, minor_segments=12, location=loc, rotation=rot)
    return smooth(bpy.context.object, m)


def rod(a, b, radius, m):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=radius, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.data.use_auto_smooth = True
    return smooth(o, m)


def ball(loc, radius, m, segments=40):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=segments, ring_count=segments // 2)
    return smooth(bpy.context.object, m)


def box(loc, size, m, bevel=0.05):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    mod = o.modifiers.new('bevel', 'BEVEL')
    mod.width, mod.segments = bevel, 4
    return o


def drop_balls(n):
    """Where n balls come to rest at the bottom of the drum: each takes the lowest free spot of many tries."""
    random.seed(5)
    placed = []
    inner = R - BR - 0.035
    for _ in range(n):
        best = None
        for _ in range(1600):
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
    brass = mat('brass', '#e3bb62', metallic=1.0, rough=0.2)
    dark = mat('brassdark', '#b88a35', metallic=1.0, rough=0.3)
    walnut = wood('walnut')
    # the drum: wire hoops through the two poles (the axle runs left to right), and three rings round it
    for k in range(9):
        torus(C, R, 0.016, brass, (math.radians(20 * k), 0, 0))
    for off, mm in ((0.0, 0.028), (0.55, 0.018), (-0.55, 0.018)):
        torus(C + Vector((off, 0, 0)), math.sqrt(R * R - off * off), mm, brass, (0, math.radians(90), 0))
    for s in (-1, 1):
        ball(C + Vector((s * R, 0, 0)), 0.11, dark)
        torus(C + Vector((s * R * 0.985, 0, 0)), 0.19, 0.035, brass, (0, math.radians(90), 0))
    # the balls
    colors = ['#1e5bd6', '#d31f2d', '#f2efe6', '#16934a', '#f2b705']
    mats = [mat('ball%d' % i, c, rough=0.16, coat=0.7) for i, c in enumerate(colors)]
    disc = mat('disc', '#fbf8ef', rough=0.3, coat=0.5)
    for i, (x, y, z) in enumerate(drop_balls(38)):
        p = C + Vector((x, y, z))
        ball(p, BR - 0.004, mats[(i * 3 + i // 4) % 5])
        # the number's white spot, turned a different way on every ball
        d = Vector((random.uniform(-0.5, 0.5), random.uniform(-1.0, -0.4), random.uniform(0.0, 0.8))).normalized()
        o = ball(p + d * (BR * 0.83), BR * 0.42, disc, 24)
        o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        o.scale = (1, 1, 0.45)
    # the axle, the posts and their feet
    rod(C + Vector((-R - 0.2, 0, 0)), C + Vector((-R, 0, 0)), 0.05, brass)
    rod(C + Vector((R, 0, 0)), C + Vector((R + 0.34, 0, 0)), 0.05, brass)
    for s in (-1, 1):
        x = s * (R + 0.13)
        for y in (-0.42, 0.42):
            rod((x, y, 0.34), (x, 0.0, C.z), 0.055, brass)
            ball((x, y, 0.36), 0.085, dark)
        ball((x, 0, C.z), 0.12, brass)
    # the crank
    end = C + Vector((R + 0.34, 0, 0))
    hand = end + Vector((0.0, -0.16, -0.46))
    rod(end, hand, 0.042, brass)
    rod(hand, hand + Vector((0.3, 0, 0)), 0.03, brass)
    rod(hand + Vector((0.06, 0, 0)), hand + Vector((0.34, 0, 0)), 0.09, walnut)
    ball(hand + Vector((0.36, 0, 0)), 0.08, brass)
    ball(end, 0.09, dark)
    # the walnut base with a brass lip, and one called ball waiting in its dish
    box((0.06, 0, 0.17), (2.9, 1.25, 0.34), walnut, 0.08)
    box((0.06, 0, 0.355), (2.5, 0.86, 0.03), brass, 0.012)
    torus((0.0, -0.3, 0.39), 0.2, 0.035, brass)
    ball((0.0, -0.3, 0.39 + BR * 0.9), BR, mats[1])
    o = ball((0.02, -0.3 - BR * 0.84, 0.39 + BR * 1.0), BR * 0.46, disc, 24)
    o.rotation_euler = (math.radians(90), 0, 0)
    o.scale = (1, 1, 0.4)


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
    sc.render.resolution_x, sc.render.resolution_y = 880, 960
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    build()
    bpy.ops.mesh.primitive_plane_add(size=40)
    bpy.context.object.is_shadow_catcher = True
    cam = bpy.data.cameras.new('cam')
    cam.lens = 90
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    elev, azim = math.radians(17), math.radians(-90 + 17)
    aim = Vector((0.1, 0, 1.36))
    d = Vector((math.cos(elev) * math.cos(azim), math.cos(elev) * math.sin(azim), math.sin(elev)))
    co.location = aim + d * 9.6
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
    el[0].position, el[0].color = 0.36, (0.16, 0.12, 0.10, 1)
    el[1].position, el[1].color = 0.66, (1.25, 1.12, 0.96, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    sun(2.2, 48, -130, (1.0, 0.94, 0.84), 18)
    sun(0.9, 30, -20, (0.84, 0.9, 1.0), 35)
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'bingo-cage.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, 'bingo-cage.webp')
    # the shadow catcher leaves a faint box of shade: fade the near-black, part-clear pixels (the shadow, not the brass) with an oval under the base
    finish = ('import sys, math\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGBA").resize((440, 480), Image.LANCZOS)\n'
              'px = im.load()\n'
              'for y in range(480):\n    for x in range(440):\n'
              '        r, g, b, a = px[x, y]\n'
              '        if a == 0 or a > 235 or max(r, g, b) > 48: continue\n'
              '        d = math.hypot((x - 222) / 212.0, (y - 408) / 76.0)\n'
              '        k = max(0.0, min(1.0, (1.08 - d) / 0.45))\n'
              '        v = max(0, round((a - 6) * k))\n'
              '        px[x, y] = (r, g, b, v)\n'
              'im.save(sys.argv[2], "WEBP", quality=88, alpha_quality=92, method=6)\nprint("box", im.getchannel("A").getbbox())\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


main()
