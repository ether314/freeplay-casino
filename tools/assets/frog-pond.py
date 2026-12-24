# Frog Pond's cast, path-traced (art lane, 2026-12-24; the owner: "keep generating hyper realistic blender assets for the casino"): a red-eyed tree
# frog, a veined lily pad (green, and gilt for the pad the frog lands on) and a mossy stump for the bank. css/frogpondskin.css.
#
#   blender -b --python tools/assets/frog-pond.py -- [--samples 160] [--out assets/pieces]
# Writes frog.webp (128 x 128) and lilypads.webp (384 x 96: pad, gilt pad, bank; 128 x 96 each), transparent. Blender 4.0 (apt), Cycles on the CPU;
# needs python3-pil.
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
SAMPLES = int(opt('--samples', '160'))


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def mat(name, color, rough, metallic=0.0, coat=0.0, sss=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.04
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Scale'].default_value = 0.1
    return m


def paint(m, stops, coord='Z', lo=0.0, hi=1.0, mottle=0.0, scale=6.0):
    """Color the material along an object axis through `stops` [(position, hex)], with a little mottling."""
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Position'], sep.inputs['Vector'])
    rng = nt.nodes.new('ShaderNodeMapRange')
    rng.inputs['From Min'].default_value, rng.inputs['From Max'].default_value = lo, hi
    nt.links.new(sep.outputs[coord], rng.inputs['Value'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    nt.links.new(geo.outputs['Position'], noise.inputs['Vector'])
    add = nt.nodes.new('ShaderNodeMath')
    add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = mottle
    nt.links.new(noise.outputs['Fac'], add.inputs[0])
    nt.links.new(rng.outputs['Result'], add.inputs[2])
    off = nt.nodes.new('ShaderNodeMath')
    off.operation = 'SUBTRACT'
    off.inputs[1].default_value = mottle * 0.5
    nt.links.new(add.outputs['Value'], off.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], rgb(stops[0][1])
    el[1].position, el[1].color = stops[-1][0], rgb(stops[-1][1])
    for pos, col in stops[1:-1]:
        ramp.color_ramp.elements.new(pos).color = rgb(col)
    nt.links.new(off.outputs['Value'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m


def ball(loc, scale, m, rot=(0, 0, 0), smooth=True):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, location=loc, rotation=tuple(math.radians(a) for a in rot))
    o = bpy.context.object
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    if smooth:
        bpy.ops.object.shade_smooth()
    return o


def skin(objs, voxel=0.028, soften=8):
    """Join the parts into one skin: a voxel remesh, then a gentle smooth."""
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = objs[0]
    re = o.modifiers.new('union', 'REMESH')
    re.mode, re.voxel_size, re.use_smooth_shade = 'VOXEL', voxel, True
    sm = o.modifiers.new('soft', 'SMOOTH')
    sm.iterations, sm.factor = soften, 0.6
    return o


def frog():
    body = paint(mat('skin', '#35c23a', 0.28, coat=0.5, sss=0.2), [(0.0, '#f4eeb8'), (0.3, '#c9e85a'), (0.48, '#3ec833'), (1.0, '#178a2a')], 'Z', 0.0, 1.5, 0.22, 5)
    # trunk, head and haunches in one skin; it faces the camera (-Y)
    parts = [ball((0, 0.18, 0.55), (0.66, 0.72, 0.48), body, (-18, 0, 0)), ball((0, -0.3, 0.82), (0.62, 0.5, 0.38), body),
             ball((0, -0.62, 0.74), (0.44, 0.34, 0.24), body)]
    for s in (-1, 1):
        parts += [ball((s * 0.36, -0.3, 1.08), (0.25, 0.25, 0.2), body),  # the brow under each eye
                  ball((s * 0.68, 0.32, 0.36), (0.3, 0.6, 0.28), body, (0, 0, s * 28)),  # thigh
                  ball((s * 0.86, -0.02, 0.2), (0.16, 0.46, 0.15), body, (0, 0, -s * 30)),  # shin
                  ball((s * 0.44, -0.5, 0.45), (0.16, 0.18, 0.34), body, (0, s * 22, 0)),  # upper arm
                  ball((s * 0.54, -0.68, 0.18), (0.13, 0.26, 0.11), body, (0, 0, s * 26))]  # forearm
    skin(parts)
    flank = mat('flank', '#2f6fe0', 0.35, coat=0.4)
    for s in (-1, 1):
        ball((s * 0.585, 0.02, 0.55), (0.06, 0.36, 0.11), flank, (-14, 0, 0))
    # the eyes: big, red, with a black slit and a wet highlight from the coat
    red = mat('iris', '#e2240f', 0.08, coat=1.0)
    black = mat('pupil', '#07070a', 0.05, coat=1.0)
    lid = mat('lid', '#2fae34', 0.3, coat=0.5)
    for s in (-1, 1):
        ball((s * 0.4, -0.43, 1.17), (0.225, 0.215, 0.225), red)
        ball((s * 0.425, -0.64, 1.175), (0.042, 0.03, 0.155), black)
        ball((s * 0.4, -0.36, 1.27), (0.245, 0.215, 0.16), lid)
        ball((s * 0.11, -0.93, 0.83), (0.028, 0.02, 0.022), black)  # nostril
    # the mouth: a long shallow curve
    cu = bpy.data.curves.new('mouth', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', 0.012, 4
    sp = cu.splines.new('POLY')
    sp.points.add(24)
    for i, p in enumerate(sp.points):
        t = -1 + i / 12
        p.co = (0.42 * t, -0.955 + 0.34 * t * t, 0.69 + 0.07 * t * t, 1)
    o = bpy.data.objects.new('mouth', cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(mat('line', '#0f4a1a', 0.5))
    # orange toes with round pads
    orange = mat('toe', '#ff8a1c', 0.25, coat=0.6, sss=0.2)
    for s in (-1, 1):
        for base, spread, reach in (((s * 0.62, -0.84, 0.1), 0.3, 0.26), ((s * 1.02, -0.38, 0.1), 0.34, 0.3)):
            toes = []
            for k in (-1, 0, 1):
                a = math.radians(-90 + s * 18 + k * 30)
                for j in range(1, 6):
                    r = reach * j / 5
                    toes.append(ball((base[0] + math.cos(a) * r, base[1] + math.sin(a) * r, base[2] - 0.04 * j / 5),
                                     ((0.05 if j < 5 else 0.075),) * 3, orange))
            toes.append(ball(base, (0.11, 0.11, 0.08), orange))
            skin(toes, 0.022, 4)


def pad(gilt):
    """A lily pad: a shallow dish with a wedge cut out, raised veins fanning from the stalk and a lip at the rim."""
    rings, spokes = 40, 180
    notch = math.radians(17)
    start = math.radians(-58)
    verts, faces = [], []
    rnd = random.Random(4)
    wob = [1 + 0.022 * math.sin(a * 0.31) + rnd.uniform(-0.008, 0.008) for a in range(spokes + 1)]
    for i in range(spokes + 1):
        a = start + notch + (2 * math.pi - 2 * notch) * i / spokes
        for j in range(rings + 1):
            r = j / rings
            vein = max(0.0, math.cos(a * 13 + math.sin(r * 5) * 0.5)) ** 24 * 0.028 * min(1, r * 4) * (1 - r * 0.6)
            z = 0.11 * r ** 3 + 0.06 * max(0.0, r - 0.9) * 10 * 0.6 + vein
            rr = r * (wob[i] if j == rings else 1)
            verts.append((rr * math.cos(a), rr * math.sin(a), z))
    for i in range(spokes):
        for j in range(rings):
            a = i * (rings + 1) + j
            b = (i + 1) * (rings + 1) + j
            faces.append((a, a + 1, b + 1, b))
    me = bpy.data.meshes.new('pad')
    me.from_pydata(verts, [], faces)
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new('pad', me)
    bpy.context.collection.objects.link(o)
    so = o.modifiers.new('thick', 'SOLIDIFY')
    so.thickness, so.offset = 0.06, -1
    m = mat('leaf', '#2f9a48', 0.3, 0.75 if gilt else 0.0, 0.6)
    stops = [(0.0, '#fff0a8'), (0.5, '#f4c24a'), (0.92, '#dca028'), (1.0, '#a8701a')] if gilt else [(0.0, '#c2dc52'), (0.22, '#46a840'), (0.8, '#1f7a3c'), (1.0, '#6a5a24')]
    nt = m.node_tree
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    length = nt.nodes.new('ShaderNodeVectorMath')
    length.operation = 'MULTIPLY'
    length.inputs[1].default_value = (1, 1, 0)
    nt.links.new(geo.outputs['Position'], length.inputs[0])
    dist = nt.nodes.new('ShaderNodeVectorMath')
    dist.operation = 'LENGTH'
    nt.links.new(length.outputs['Vector'], dist.inputs[0])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 7
    add = nt.nodes.new('ShaderNodeMath')
    add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = 0.3
    add.inputs[2].default_value = -0.15
    nt.links.new(noise.outputs['Fac'], add.inputs[0])
    total = nt.nodes.new('ShaderNodeMath')
    nt.links.new(dist.outputs['Value'], total.inputs[0])
    nt.links.new(add.outputs['Value'], total.inputs[1])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], rgb(stops[0][1])
    el[1].position, el[1].color = stops[-1][0], rgb(stops[-1][1])
    for pos, col in stops[1:-1]:
        ramp.color_ramp.elements.new(pos).color = rgb(col)
    nt.links.new(total.outputs['Value'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    o.data.materials.append(m)
    # water drops
    water = mat('drop', '#eaffff', 0.0)
    water.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 1.0
    water.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.33
    for x, y, r in ((-0.42, -0.3, 0.085), (-0.3, -0.44, 0.045), (0.5, 0.3, 0.06)):
        ball((x, y, 0.11 * (x * x + y * y) ** 1.5 + r * 0.55), (r, r, r * 0.75), water)


def stump():
    bark = paint(mat('bark', '#6a4424', 0.75), [(0.2, '#2a1708'), (0.5, '#6a4424'), (0.8, '#8a6234')], 'X', -1, 1, 0.9, 9)
    wood = mat('wood', '#c99a5c', 0.5, coat=0.3)
    n = 72
    rnd = random.Random(2)
    rad = [0.92 + 0.07 * math.sin(i * 0.7) + rnd.uniform(-0.035, 0.035) for i in range(n)]
    verts = [(rad[i] * math.cos(2 * math.pi * i / n) * k, rad[i] * math.sin(2 * math.pi * i / n) * k, z) for k, z in ((1.08, 0.0), (1.0, 0.45)) for i in range(n)]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me = bpy.data.meshes.new('side')
    me.from_pydata(verts, [], faces)
    me.materials.append(bark)
    bpy.context.collection.objects.link(bpy.data.objects.new('side', me))
    bpy.ops.mesh.primitive_circle_add(vertices=n, radius=0.9, fill_type='NGON', location=(0, 0, 0.45))
    bpy.context.object.data.materials.append(wood)
    for r in (0.2, 0.36, 0.52, 0.68):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.014, location=(0.04, 0.02, 0.452))
        bpy.context.object.data.materials.append(mat('ring', '#8a5c2e', 0.6))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.92, minor_radius=0.075, location=(0, 0, 0.45))
    bpy.context.object.data.materials.append(bark)
    moss = mat('moss', '#4f9a2a', 0.9, sss=0.2)
    for _ in range(240):
        a = rnd.uniform(2.2, 4.3)
        r = rnd.uniform(0.62, 1.0)
        s = rnd.uniform(0.03, 0.085)
        ball((r * math.cos(a), r * math.sin(a), 0.45 + s * 0.4 - max(0, r - 0.9) * 1.2), (s, s, s * 0.8), moss, smooth=False)


def lamp(loc, energy, size, color=(1, 1, 1)):
    d = bpy.data.lights.new('a', 'AREA')
    d.energy, d.size, d.color = energy, size, color
    o = bpy.data.objects.new('a', d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector((0, 0, 0.3)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def shoot(build, size, ortho, elev, aim, png):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    build()
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = ortho
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    e = math.radians(elev)
    d = Vector((0.0, -math.cos(e), math.sin(e)))
    co.location = Vector(aim) + d * 12
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = rgb('#9fb4c8')
    bg.inputs['Strength'].default_value = 0.75
    lamp((-2.4, -2.0, 3.4), 140, 1.2, (1.0, 0.96, 0.9))
    lamp((2.8, 0.6, 1.6), 45, 1.4, (0.84, 0.9, 1.0))
    sc.render.filepath = png
    bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = os.environ.get('TMPDIR', '/tmp')
    png = lambda n: os.path.join(tmp, 'pond-%s.png' % n)
    shoot(frog, (384, 384), 2.78, 20, (0, -0.1, 0.6), png('frog'))
    shoot(lambda: pad(False), (384, 288), 2.16, 48, (0, 0, 0.05), png('pad'))
    shoot(lambda: pad(True), (384, 288), 2.16, 48, (0, 0, 0.05), png('gilt'))
    shoot(stump, (384, 288), 2.3, 42, (0, 0, 0.22), png('bank'))
    frog_out, pads_out = os.path.join(OUT, 'frog.webp'), os.path.join(OUT, 'lilypads.webp')
    finish = ('import sys\nfrom PIL import Image\n'
              'load = lambda p, s: Image.open(p).convert("RGBa").resize(s, Image.LANCZOS).convert("RGBA")\n'
              'load(sys.argv[3], (128, 128)).save(sys.argv[1], "WEBP", quality=90, alpha_quality=95, method=6)\n'
              'W = Image.new("RGBA", (384, 96), (0, 0, 0, 0))\n'
              'for i, p in enumerate(sys.argv[4:]):\n'
              '    W.alpha_composite(load(p, (128, 96)), (i * 128, 0))\n'
              'W.save(sys.argv[2], "WEBP", quality=90, alpha_quality=95, method=6)\n')
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', finish, frog_out, pads_out, png('frog'), png('pad'), png('gilt'), png('bank')])
    print('WROTE', frog_out, os.path.getsize(frog_out))
    print('WROTE', pads_out, os.path.getsize(pads_out))


main()
