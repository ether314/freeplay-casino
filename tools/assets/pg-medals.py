# The achievement medals on the progress page, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for
# the casino").
#
# The page drew them as flat CSS discs. These are struck medals seen face on: a beaded rim, a laurel, and a raised star in bronze, silver or gold;
# the locked one is pewter with a padlock. One sheet of four, cut by css/medalskin.css.
#
#   blender -b --python tools/assets/pg-medals.py -- [--samples 128] [--out assets/pieces]
# Writes pg-medals.webp (512 x 128: bronze, silver, gold, locked). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil for the WebP.
import math
import os
import subprocess
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'pieces')))
SAMPLES = int(opt('--samples', '128'))
STEP = 2.2  # the space between medals, in Blender units (a medal is 2 across)


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def metal(name, color, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Metallic'].default_value = 1.0
    b.inputs['Roughness'].default_value = rough
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 9.0
    n.inputs['Detail'].default_value = 3.0
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    nt.links.new(geo.outputs['Position'], n.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.12
    bump.inputs['Distance'].default_value = 0.03
    nt.links.new(n.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


def link(o, mat, bevel=0.0):
    o.data.materials.clear()
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.use_auto_smooth = True
    o.data.auto_smooth_angle = math.radians(40)
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments, mod.limit_method, mod.angle_limit = bevel, 3, 'ANGLE', math.radians(40)
        mod.use_clamp_overlap = False


def prism(points, z0, z1, mat, bevel):
    n = len(points)
    verts = [(x, y, z0) for x, y in points] + [(x, y, z1) for x, y in points]
    faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me = bpy.data.meshes.new('prism')
    me.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('prism', me)
    bpy.context.collection.objects.link(o)
    link(o, mat, bevel)
    return o


def cylinder(x, r, z0, z1, mat, bevel):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=z1 - z0, location=(x, 0, (z0 + z1) / 2))
    o = bpy.context.object
    link(o, mat, bevel)
    return o


def torus(x, y, z, major, minor, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=96, minor_segments=16, location=(x, y, z))
    o = bpy.context.object
    link(o, mat)
    return o


def ball(x, y, z, r, mat, scale=(1, 1, 1), angle=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=24, ring_count=12, location=(x, y, z))
    o = bpy.context.object
    o.scale = scale
    o.rotation_euler = (0, 0, angle)
    link(o, mat)
    return o


def medal(x, body, field, locked=False):
    cylinder(x, 1.0, -0.2, 0.06, body, 0.05)
    torus(x, 0, 0.07, 0.93, 0.06, body)
    cylinder(x, 0.82, 0.0, 0.075, field, 0.02)
    for i in range(44):  # the beading
        a = 2 * math.pi * i / 44
        ball(x + 0.82 * math.cos(a), 0.82 * math.sin(a), 0.08, 0.036, body)
    if locked:
        prism([(x + px, py) for px, py in ((-0.34, -0.45), (0.34, -0.45), (0.34, 0.06), (-0.34, 0.06))], 0.07, 0.25, body, 0.06)
        torus(x, 0.1, 0.15, 0.22, 0.075, body)
        cylinder(x, 0.07, 0.25, 0.262, metal('keyhole', '#2a2730', 0.5), 0.0).location.y = -0.16
        prism([(x - 0.03, -0.36), (x + 0.03, -0.36), (x + 0.03, -0.18), (x - 0.03, -0.18)], 0.25, 0.26, metal('keyslot', '#2a2730', 0.5), 0.0)
        return
    # a laurel: two sprays of leaves rising from the foot
    for side in (-1, 1):
        for k in range(8):
            a = math.radians(-90 + side * (16 + 17.5 * k))
            for lean, rad in ((0.55, 0.69), (-0.45, 0.56)):
                ball(x + rad * math.cos(a), rad * math.sin(a), 0.085, 0.105, body, (1.0, 0.42, 0.38), a + side * (math.pi / 2) + side * lean * -1)
    pts = []
    for i in range(10):
        r = 0.5 if i % 2 == 0 else 0.215
        a = math.pi / 2 + i * math.pi / 5
        pts.append((x + r * math.cos(a), r * math.sin(a) - 0.02))
    star = prism(pts, 0.07, 0.17, body, 0.03)
    # the star is struck to a point: lift a ridge to its center
    me = bpy.data.meshes.new('peak')
    top = [(px, py, 0.17) for px, py in pts] + [(x, -0.02, 0.3)]
    me.from_pydata(top, [], [(i, (i + 1) % 10, 10) for i in range(10)])
    peak = bpy.data.objects.new('peak', me)
    bpy.context.collection.objects.link(peak)
    me.materials.append(body)
    return star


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
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x, sc.render.resolution_y = 1024, 256
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 4 * STEP
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, 0, 10)
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.7
    nt.links.new(tc.outputs['Generated'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.36, (0.12, 0.1, 0.1, 1)
    el[1].position, el[1].color = 0.66, (1.5, 1.35, 1.15, 1)
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    looks = (('#d08a52', '#8a5230', False), ('#dfe3ea', '#8d94a4', False), ('#ffd36a', '#b9861f', False), ('#a8a6b4', '#6c6a78', True))
    for i, (body, field, locked) in enumerate(looks):
        medal((i - 1.5) * STEP, metal('body%d' % i, body, 0.24), metal('field%d' % i, field, 0.42), locked)
    sun(2.0, 45, 125, (1.0, 0.95, 0.86), 15)
    sun(0.6, 30, -35, (0.85, 0.9, 1.0), 35)
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'pg-medals.png')
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, 'pg-medals.webp')
    finish = 'import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert("RGBA").resize((512, 128), Image.LANCZOS).save(sys.argv[2], "WEBP", quality=90, alpha_quality=100, method=6)\n'
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, png, dst])
    print('WROTE', dst, os.path.getsize(dst))


main()
