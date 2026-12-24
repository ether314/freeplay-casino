# The brass rail the drawn lottery balls roll to, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets
# for the casino"): two polished rods on end posts with ball stoppers. css/lotteryskin.css lays the whole rail under the balls and the front rod
# over them, so a ball sits between the two.
#
#   blender -b --python tools/assets/lotto-rail.py -- [--samples 128] [--out assets/table]
# Writes lotto-rail.webp (back layer, with its shadow) and lotto-rail-front.webp (the front rod alone), both 760 x 88. Blender 4.0 (apt), Cycles on
# the CPU; needs python3-pil.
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
ELEV = math.radians(22)
ZR, HALF, ENDS = 0.30, 0.18, 1.85  # the rods' height, half the distance between them, and where the posts stand


def mat(name, color, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    h = color.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    b.inputs['Base Color'].default_value = tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)
    b.inputs['Metallic'].default_value = 1.0
    b.inputs['Roughness'].default_value = rough
    return m


def smooth(o, m):
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def rod(a, b, radius, m):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=radius, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.data.use_auto_smooth = True
    return smooth(o, m)


def ball(loc, radius, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=40, ring_count=20)
    return smooth(bpy.context.object, m)


def build():
    brass = mat('brass', '#e6c069', 0.17)
    dark = mat('brassdark', '#b1843a', 0.3)
    front, rest = [], []
    for y, bag in ((-HALF, front), (HALF, rest)):
        bag.append(rod((-ENDS, y, ZR), (ENDS, y, ZR), 0.034, brass))
        for s in (-1, 1):
            bag.append(ball((s * ENDS, y, ZR), 0.052, brass))
    for s in (-1, 1):
        x = s * ENDS
        rest.append(rod((x, -HALF, ZR - 0.07), (x, HALF, ZR - 0.07), 0.026, dark))
        for y in (-HALF, HALF):
            rest.append(rod((x, y, 0.02), (x, y, ZR), 0.022, dark))
            rest.append(rod((x, y, 0.0), (x, y, 0.035), 0.055, brass))
    return front, rest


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
    sc.render.resolution_x, sc.render.resolution_y = 1520, 176
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    front, rest = build()
    bpy.ops.mesh.primitive_plane_add(size=40)
    floor = bpy.context.object
    floor.is_shadow_catcher = True
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 3.8
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    d = Vector((0.0, -math.cos(ELEV), math.sin(ELEV)))
    co.location = Vector((0.0, 0.0, 0.292)) + d * 8
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 2.3
    nt.links.new(tc.outputs['Generated'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.36, (0.1, 0.08, 0.07, 1)
    el[1].position, el[1].color = 0.66, (1.4, 1.25, 1.05, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    sun(2.2, 50, -120, (1.0, 0.94, 0.84), 18)
    sun(0.8, 30, -30, (0.85, 0.9, 1.0), 35)
    os.makedirs(OUT, exist_ok=True)
    tmp = os.environ.get('TMPDIR', '/tmp')
    finish = 'import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert("RGBA").resize((760, 88), Image.LANCZOS).save(sys.argv[2], "WEBP", quality=90, alpha_quality=100, method=6)\n'
    for name in ('lotto-rail', 'lotto-rail-front'):
        if name.endswith('front'):
            floor.hide_render = True
            for o in rest:
                o.visible_camera = False
        png = os.path.join(tmp, name + '.png')
        sc.render.filepath = png
        bpy.ops.render.render(write_still=True)
        dst = os.path.join(OUT, name + '.webp')
        subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
        print('WROTE', dst, os.path.getsize(dst))


main()
