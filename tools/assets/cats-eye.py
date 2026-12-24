# Marble Race's five marbles as glass cat's eyes, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for
# the casino"): three twisted vanes of color and two white threads inside a ball of clear, faintly tinted glass. One cell each, in the order of
# js/games/marbles.js's COLORS (red, gold, green, blue, violet). The game turns a cell as the marble rolls and lays the fixed highlight of
# assets/balls/marble.webp over it, so the light stays put while the vanes spin.
#
#   blender -b --python tools/assets/cats-eye.py -- [--samples 192] [--out assets/pieces]
# Writes cats-eye.webp (640 x 128: five 128 px marbles), transparent. Blender 4.0 (apt), Cycles on the CPU; needs python3-pil.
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
SAMPLES = int(opt('--samples', '192'))
COLORS = ['#ff2b44', '#ffb400', '#0fbf6a', '#18b4ee', '#8a4dff']


def rgb(hexa, k=1.0):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) * k for v in c) + (1.0,)


def mat(name, color, rough, transmission=0.0, ior=1.45, glow=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Transmission Weight'].default_value = transmission
    b.inputs['IOR'].default_value = ior
    if glow:
        b.inputs['Emission Color'].default_value = color
        b.inputs['Emission Strength'].default_value = glow
    return m


def vane(turn, reach, thick, m, twist=3.1):
    """A leaf-shaped ribbon standing on the marble's axis, twisted as it goes from one pole to the other."""
    n = 60
    verts, faces = [], []
    for i in range(n + 1):
        t = -1 + 2 * i / n
        z = t * 0.82
        w = reach * max(0.0, 1 - t * t) ** 0.6
        a = turn + twist * t
        for s, off in ((0.04, -thick), (w, -thick * 0.2), (w, thick * 0.2), (0.04, thick)):
            verts.append((s * math.cos(a) - off * math.sin(a), s * math.sin(a) + off * math.cos(a), z))
    for i in range(n):
        for j in range(4):
            a, b = i * 4 + j, i * 4 + (j + 1) % 4
            faces.append((a, b, b + 4, a + 4))
    me = bpy.data.meshes.new('vane')
    me.from_pydata(verts, [], faces)
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new('vane', me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    # the axis runs from upper left to lower right, tipped a little away
    o.rotation_euler = (math.radians(38), math.radians(40), 0)


def lamp(loc, energy, size):
    d = bpy.data.lights.new('a', 'AREA')
    d.energy, d.size = energy, size
    o = bpy.data.objects.new('a', d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def render(color, png):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 6
    sc.cycles.max_bounces = 16
    sc.cycles.transmission_bounces = 12
    sc.render.resolution_x = sc.render.resolution_y = 384
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=128, ring_count=64)
    ball = bpy.context.object
    bpy.ops.object.shade_smooth()
    tint = rgb(color)
    ball.data.materials.append(mat('glass', tuple(0.55 + 0.45 * c for c in tint[:3]) + (1,), 0.0, 1.0, 1.32))
    core = mat('vane', rgb(color), 0.25, glow=0.55)
    white = mat('thread', (0.9, 0.9, 0.86, 1), 0.3, glow=0.5)
    for k in range(3):
        vane(k * 2 * math.pi / 3, 0.46, 0.03, core)
    for k in range(2):
        vane(math.pi / 3 + k * math.pi, 0.55, 0.005, white)
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = 2.02
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, -10, 0)
    co.rotation_euler = (math.radians(90), 0, 0)
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    # what the glass shows: a deep shade of its own color below, a pale room above
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    add = nt.nodes.new('ShaderNodeMath')
    add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = 0.5
    add.inputs[2].default_value = 0.5
    nt.links.new(sep.outputs['Z'], add.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.28, rgb(color, 0.04)
    el[1].position, el[1].color = 0.95, (1.1, 1.08, 1.05, 1)
    ramp.color_ramp.elements.new(0.55).color = rgb(color, 0.22)
    nt.links.new(add.outputs['Value'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    lamp((-2.0, -2.6, 2.4), 45, 0.8)
    lamp((2.2, -1.0, -1.6), 18, 1.2)
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = os.environ.get('TMPDIR', '/tmp')
    pngs = []
    for i, color in enumerate(COLORS):
        png = os.path.join(tmp, 'eye-%d.png' % i)
        render(color, png)
        pngs.append(png)
    dst = os.path.join(OUT, 'cats-eye.webp')
    finish = ('import sys\nfrom PIL import Image\nW = Image.new("RGBA", (640, 128), (0, 0, 0, 0))\n'
              'for i, p in enumerate(sys.argv[2:]):\n'
              '    W.alpha_composite(Image.open(p).convert("RGBa").resize((128, 128), Image.LANCZOS).convert("RGBA"), (i * 128, 0))\n'
              'W.save(sys.argv[1], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, dst] + pngs)
    print('WROTE', dst, os.path.getsize(dst))


main()
