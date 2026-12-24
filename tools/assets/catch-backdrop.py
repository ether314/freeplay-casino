# Catch backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-catch, the eighteenth).
# A crystal cave: a rock wall and side columns, stalactites, a stone floor and clusters of faceted crystals that light the
# rock around them, with two soft shafts from above. The middle stays dark and calm so the falling gems read clearly. The
# game shows the middle half on a phone (x within 3.9) and 5/6 on a desktop (x within 6.3). Landscape 3 by 2 at 1200 by
# 800 (2400 by 1600 with hd; `preview` is a quick 600 by 400 look). Rendered with Cycles. Deterministic (seeded).
# Remodeled 2026-12-24: it was a flat gradient with a net of lines.
#
# Run from the repo root:  blender -b --python tools/assets/catch-backdrop.py -- assets/catch/bg-catch-1200.png
#                          blender -b --python tools/assets/catch-backdrop.py -- assets/catch/bg-catch-2400.png hd
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector, noise

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD, PREVIEW = 'hd' in argv, 'preview' in argv
OUT = os.path.abspath(next((a for a in argv if a not in ('hd', 'preview')), 'assets/catch/bg-catch-1200.png'))
W, H = (2400, 1600) if HD else (600, 400) if PREVIEW else (1200, 800)
rnd = random.Random(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32 if PREVIEW else 192
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.cycles.sample_clamp_indirect = 4.0
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Filmic'
scene.view_settings.look = 'Medium High Contrast'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.01, 0.07, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0


def material(name, colour, roughness=0.8, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Roughness'].default_value = roughness
    if emission:
        p.inputs['Emission Color'].default_value = emission
        p.inputs['Emission Strength'].default_value = strength
    return m


rock = material('rock', (0.16, 0.10, 0.27, 1.0), roughness=0.74)
floor_rock = material('floor', (0.14, 0.09, 0.22, 1.0), roughness=0.55)


def grain(m, scale, strength, distance):
    nt = m.node_tree
    tc, tex, bump = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeTexNoise'), nt.nodes.new('ShaderNodeBump')
    tex.inputs['Scale'].default_value, tex.inputs['Detail'].default_value = scale, 4.0
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = strength, distance
    nt.links.new(tc.outputs['Object'], tex.inputs['Vector'])
    nt.links.new(tex.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], nt.nodes['Principled BSDF'].inputs['Normal'])


grain(rock, 1.7, 0.3, 0.35)
grain(floor_rock, 2.6, 0.5, 0.2)


def link(name, me, mat, smooth):
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    me.materials.append(mat)
    for poly in me.polygons:
        poly.use_smooth = smooth
    return o


def boulder(loc, size, seed, mat=rock, rough=0.34, smooth=False, sub=4):
    """A lumpy rock: an icosphere pushed in and out by noise, then stretched."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    off = Vector((seed * 7.3, seed * 3.1, seed * 5.7))
    for v in bm.verts:
        d = v.co.normalized()
        k = 1.0 + rough * noise.fractal(d * 1.7 + off, 0.9, 2.1, 3)
        v.co = Vector((d.x * k * size[0], d.y * k * size[1], d.z * k * size[2]))
    me = bpy.data.meshes.new('boulder')
    bm.to_mesh(me)
    bm.free()
    o = link('boulder', me, mat, smooth)
    o.location = loc
    return o


def surface(name, nu, nv, at, mat):
    verts = [at(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    faces = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    return link(name, me, mat, False)


# the back wall: broad ledges from stretched noise, flat shaded so the faces catch the light like broken stone
def wall(u, v):
    x, z = -12.0 + 24.0 * u, -8.0 + 16.0 * v
    return (x, 4.6 + 1.0 * noise.fractal(Vector((x * 0.34, z * 0.55, 0.0)), 0.9, 2.1, 4), z)


surface('wall', 260, 170, wall, rock)


def ground(u, v):
    x, y = -12.0 + 24.0 * u, -3.0 + 9.0 * v
    return (x, y, -5.05 + 0.75 * v + 0.28 * noise.fractal(Vector((x * 0.6, y * 0.6, 3.0)), 0.9, 2.1, 3))


surface('ground', 120, 46, ground, floor_rock)

# side columns (seen on a desktop), rocks at their feet and pebbles along the floor
for s, x in enumerate((-7.6, 7.6)):
    boulder((x, 2.2, -0.6), (1.9, 1.6, 4.6), 2 + s, rough=0.3, sub=5)
    boulder((x * 0.83, 1.4, -4.2), (1.5, 1.2, 1.1), 9 + s)
for s, (x, y, z, r) in enumerate(((-4.6, 0.3, -4.55, 0.8), (-2.5, 0.8, -4.8, 0.55), (2.6, 0.9, -4.75, 0.6), (4.8, 0.2, -4.5, 0.85), (-0.9, 2.6, -4.5, 0.6), (1.5, 2.9, -4.4, 0.45))):
    boulder((x, y, z), (r * 1.3, r, r * 0.62), 20 + s)
for i in range(70):
    r = rnd.uniform(0.05, 0.14)
    boulder((rnd.uniform(-7, 7), rnd.uniform(-1.6, 2.6), -4.78 + rnd.uniform(0.0, 0.4)), (r * 1.3, r, r * 0.7), 40 + i, mat=floor_rock, sub=2)


def spike(x, y, top, length, radius, seed):
    """A stalactite: a tapering, slightly wandering column of rings hanging from `top`."""
    rings, around = 14, 14
    verts = []
    for j in range(rings + 1):
        t = j / rings
        r = radius * (1 - t) ** 1.25 + 0.015
        bend = Vector((noise.noise(Vector((seed, t * 2.0, 0.0))), noise.noise(Vector((t * 2.0, seed, 1.0))), 0.0)) * 0.12 * t
        for i in range(around):
            a = 2 * math.pi * i / around
            k = 1.0 + 0.22 * noise.noise(Vector((math.cos(a) * 1.6 + seed, math.sin(a) * 1.6, t * 6.0)))
            verts.append((x + bend.x + math.cos(a) * r * k, y + bend.y + math.sin(a) * r * k, top - length * t))
    faces = [(j * around + i, j * around + (i + 1) % around, (j + 1) * around + (i + 1) % around, (j + 1) * around + i) for j in range(rings) for i in range(around)]
    me = bpy.data.meshes.new('spike')
    me.from_pydata(verts, [], faces)
    me.update()
    link('spike', me, rock, False)


# the roof: rocks along the top edge and stalactites, short over the middle
for i, x in enumerate((-7.0, -4.9, -2.8, -0.7, 1.4, 3.5, 5.6)):
    boulder((x, 1.6, 5.75 + 0.2 * (i % 2)), (1.5, 1.3, 0.95), 60 + i)
for i, (x, length, radius) in enumerate(((-6.4, 2.6, 0.55), (-4.7, 1.5, 0.34), (-3.5, 2.3, 0.45), (-2.9, 1.1, 0.24), (-1.6, 0.8, 0.22), (-0.2, 0.5, 0.17), (1.3, 0.9, 0.24), (2.8, 1.9, 0.4), (3.5, 1.0, 0.24), (4.9, 2.4, 0.5), (6.3, 1.6, 0.36))):
    spike(x, 1.0 + 0.4 * (i % 3), 5.45, length + 0.25, radius, i + 0.5)


def lamp(kind, loc, energy, colour, size=1.0, aim=None):
    data = bpy.data.lights.new('lamp', kind)
    data.energy, data.color = energy, colour
    if kind == 'AREA':
        data.size = size
    else:
        data.shadow_soft_size = size
    o = bpy.data.objects.new('lamp', data)
    scene.collection.objects.link(o)
    o.location = loc
    if aim:
        o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


def crystal(base, direction, length, radius, mat):
    """A six-sided quartz point: a slightly uneven prism with a pyramid tip, flat shaded so each facet shows."""
    turn = rnd.uniform(0, 1.0)
    ring = [(math.cos(turn + k * math.pi / 3) * rnd.uniform(0.85, 1.12), math.sin(turn + k * math.pi / 3) * rnd.uniform(0.85, 1.12)) for k in range(6)]
    shoulder = length * rnd.uniform(0.68, 0.8)
    verts = [(cx * radius * 0.82, cy * radius * 0.82, -0.2) for cx, cy in ring]
    verts += [(cx * radius, cy * radius, shoulder + rnd.uniform(-0.05, 0.05) * length) for cx, cy in ring]
    verts.append((rnd.uniform(-0.2, 0.2) * radius, rnd.uniform(-0.2, 0.2) * radius, length))
    faces = [(k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k) for k in range(6)] + [(6 + k, 6 + (k + 1) % 6, 12) for k in range(6)]
    me = bpy.data.meshes.new('crystal')
    me.from_pydata(verts, [], faces)
    me.update()
    o = link('crystal', me, mat, False)
    o.matrix_world = Matrix.Translation(base) @ Vector(direction).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()


def gemstone(name, colour, glow):
    m = material(name, colour, roughness=0.07, emission=colour, strength=glow)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Specular IOR Level'].default_value = 1.0
    nt = m.node_tree  # the glow is strongest at the root of each point and fades toward the tip
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    fall = nt.nodes.new('ShaderNodeMapRange')
    fall.inputs['From Min'].default_value, fall.inputs['From Max'].default_value = 0.0, 1.0
    fall.inputs['To Min'].default_value, fall.inputs['To Max'].default_value = glow * 2.4, glow * 0.35
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['Z'], fall.inputs['Value'])
    nt.links.new(fall.outputs['Result'], p.inputs['Emission Strength'])
    return m


amethyst = gemstone('amethyst', (0.42, 0.09, 0.8, 1.0), 0.22)
aqua = gemstone('aqua', (0.04, 0.45, 0.72, 1.0), 0.22)
rose = gemstone('rose', (0.8, 0.1, 0.4, 1.0), 0.2)


def cluster(at, mat, colour, size, count, up=(0.0, -0.15, 1.0), light=45.0):
    at = Vector(at)
    up = Vector(up).normalized()
    crystal(at, up, size * 1.7, size * 0.27, mat)
    for i in range(count - 1):
        a = 2 * math.pi * i / (count - 1) + rnd.uniform(-0.3, 0.3)
        lean = Vector((math.cos(a), math.sin(a) * 0.7, 0.0))
        lean -= up * lean.dot(up)
        direction = up + lean * rnd.uniform(0.5, 1.0)
        length = size * rnd.uniform(0.6, 1.25)
        crystal(at + lean * size * 0.3, direction, length, length * rnd.uniform(0.14, 0.19), mat)
    lamp('POINT', at + up * size * 0.9 + Vector((0.0, -size * 0.9, 0.0)), light * size, colour, 0.25)


violet, cyan, pink = (0.62, 0.25, 1.0), (0.2, 0.75, 1.0), (1.0, 0.25, 0.6)
cluster((-3.25, 0.2, -4.55), amethyst, violet, 1.25, 9, up=(0.25, -0.15, 1.0), light=60)
cluster((3.35, 0.4, -4.6), aqua, cyan, 1.1, 8, up=(-0.22, -0.15, 1.0), light=55)
cluster((-5.6, 1.0, -2.6), aqua, cyan, 0.85, 6, up=(0.9, -0.3, 0.55))
cluster((5.75, 1.1, -1.2), amethyst, violet, 1.0, 7, up=(-0.9, -0.3, 0.5))
cluster((-3.9, 4.0, 1.5), rose, pink, 0.6, 6, up=(0.5, -0.8, 0.5))
cluster((3.9, 3.9, 2.7), aqua, cyan, 0.5, 5, up=(-0.4, -0.8, -0.2))
cluster((0.5, 4.2, -2.6), amethyst, violet, 0.42, 5, up=(0.1, -0.8, 0.6), light=30)

# the light: a cool pool from the roof opening, a low violet fill from the front, a rim from the left
lamp('AREA', (0.0, -1.5, 7.5), 760, (0.62, 0.66, 1.0), size=5.0, aim=(0.0, 2.0, -2.0))
lamp('AREA', (0.0, -12.0, -1.0), 700, (0.55, 0.42, 1.0), size=12.0, aim=(0.0, 3.0, -1.0))
lamp('AREA', (-10.0, -4.0, 2.0), 260, (0.95, 0.55, 0.85), size=4.0, aim=(-2.0, 3.0, -1.0))


# two soft shafts: see-through planes that glow most along their middle and toward the roof
def shaft(x, lean, width, strength):
    m = bpy.data.materials.new('shaft')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    n = nt.nodes.new
    out, tc, sep = n('ShaderNodeOutputMaterial'), n('ShaderNodeTexCoord'), n('ShaderNodeSeparateXYZ')
    bell, fall, mul = n('ShaderNodeMapRange'), n('ShaderNodeMapRange'), n('ShaderNodeMath')
    centre = n('ShaderNodeMath')
    emit, through, both = n('ShaderNodeEmission'), n('ShaderNodeBsdfTransparent'), n('ShaderNodeAddShader')
    centre.operation = 'PINGPONG'
    centre.inputs[1].default_value = 0.5  # 0 at both edges, 0.5 along the middle
    bell.inputs['From Max'].default_value = 0.5
    bell.interpolation_type = 'SMOOTHERSTEP'
    mul.operation = 'MULTIPLY'
    emit.inputs['Color'].default_value = (0.45, 0.55, 1.0, 1.0)
    fall.inputs['To Min'].default_value, fall.inputs['To Max'].default_value = 0.0, strength
    nt.links.new(tc.outputs['UV'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['X'], centre.inputs[0])
    nt.links.new(centre.outputs[0], bell.inputs['Value'])
    nt.links.new(sep.outputs['Y'], fall.inputs['Value'])
    nt.links.new(bell.outputs['Result'], mul.inputs[0])
    nt.links.new(fall.outputs['Result'], mul.inputs[1])
    nt.links.new(mul.outputs[0], emit.inputs['Strength'])
    nt.links.new(through.outputs[0], both.inputs[0])
    nt.links.new(emit.outputs[0], both.inputs[1])
    nt.links.new(both.outputs[0], out.inputs['Surface'])
    top, foot = width * 0.45, width
    nu = nv = 40  # a grid, so the edge-to-edge coordinate follows the tapering shape
    o = surface('shaft', nu, nv, lambda u, v: (x + lean * (1 - v) + (2 * u - 1) * (foot + (top - foot) * v), 0.6, -4.6 + 10.6 * v), m)
    uv = o.data.uv_layers.new(name='uv')
    for loop in o.data.loops:
        uv.data[loop.index].uv = ((loop.vertex_index % (nu + 1)) / nu, (loop.vertex_index // (nu + 1)) / nv)
    o.visible_shadow = False


shaft(-1.7, -0.9, 1.3, 0.085)
shaft(1.9, 0.8, 1.0, 0.06)

# motes of light in the air
mote = material('mote', (0.8, 0.85, 1.0, 1.0), emission=(0.6, 0.7, 1.0, 1.0), strength=1.1)
for i in range(24):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rnd.uniform(0.012, 0.028), location=(rnd.uniform(-6, 6), rnd.uniform(0.5, 3.0), rnd.uniform(-2.8, 4.2)))
    bpy.context.active_object.data.materials.append(mote)

# the camera: a long lens, straight on; the picture is 15 units wide at the cave's front
bpy.ops.object.camera_add(location=(0.0, -29.17, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.lens = 70.0
cam.data.sensor_width = 36.0
# focus on the crystals in front: the far wall goes soft, so falling gems stand out and the copies stay small
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = 29.3
cam.data.dof.aperture_fstop = 0.085
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
