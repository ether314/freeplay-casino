# Whack backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-whack, the thirteenth).
# A night carnival booth: a sagging striped awning with a scalloped, gold-trimmed valance, bulbs in brass sockets, a draped
# violet curtain, turned wooden posts and a plank counter with a brass rail along the bottom, where the moles pop up.
# Straight on and orthographic at 1200 by 800 (2400 by 1600 with hd; `preview` is a quick 600 by 400 look). Cycles.
# Deterministic. Remodeled 2026-12-24: it was flat boxes on a flat wall.
#
# Run from the repo root:  blender -b --python tools/assets/whack-backdrop.py -- assets/whack/bg-whack-1200.png
#                          blender -b --python tools/assets/whack-backdrop.py -- assets/whack/bg-whack-2400.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD, PREVIEW = 'hd' in argv, 'preview' in argv
OUT = os.path.abspath(next((a for a in argv if a not in ('hd', 'preview')), 'assets/whack/bg-whack-1200.png'))
W, H = (2400, 1600) if HD else (600, 400) if PREVIEW else (1200, 800)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32 if PREVIEW else 192
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.03, 0.01, 0.08, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5


def material(name, colour, roughness=0.7, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Roughness'].default_value = roughness
    if emission:
        p.inputs['Emission Color'].default_value = emission
        p.inputs['Emission Strength'].default_value = strength
    return m


def add(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    me.materials.append(mat)
    if smooth:
        for poly in me.polygons:
            poly.use_smooth = True
    return o


def sheet(name, nu, nv, at, mat):
    """A cloth: at(u, v) gives each point, u and v running 0 to 1."""
    verts = [at(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    faces = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    return add(name, verts, faces, mat)


def cord(name, points, radius, mat):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 6
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for i, pt in enumerate(points):
        sp.points[i].co = (*pt, 1.0)
    o = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(o)
    cu.materials.append(mat)
    return o


def box(loc, size, mat, bevel=0.05):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    if not bevel:
        return o
    b = o.modifiers.new('bevel', 'BEVEL')
    b.width = bevel
    b.segments = 3
    return o


def cylinder(loc, radius, depth, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=loc, rotation=rot, vertices=48)
    o = bpy.context.active_object
    o.data.materials.append(mat)
    b = o.modifiers.new('bevel', 'BEVEL')
    b.width = min(0.04, radius * 0.3)
    b.segments = 3
    return o


def ball(loc, radius, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=32, ring_count=16)
    o = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o


def wooden(name, dark, light):
    """Wood: long streaks along x."""
    m = material(name, dark, roughness=0.42)
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.35, 3.0, 4.0)
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 1.6
    noise.inputs['Detail'].default_value = 3.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.38, dark
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.66, light
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], noise.inputs['Vector'])
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    return m


def metal(name, colour, roughness):
    m = material(name, colour, roughness=roughness)
    m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1.0
    return m


brass = metal('brass', (0.78, 0.55, 0.2, 1.0), 0.34)
trim = metal('trim', (0.5, 0.35, 0.13, 1.0), 0.55)  # satin and darker: bright hairlines shimmered in the lobby tile
dark_brass = metal('dark_brass', (0.3, 0.2, 0.08, 1.0), 0.4)

# the curtain at the back, hanging in folds; a little of its own light keeps the folds from going black
velvet = material('velvet', (0.15, 0.06, 0.32, 1.0), roughness=0.92, emission=(0.4, 0.2, 0.85, 1.0), strength=0.085)


def drape(u, v):
    x = -9.0 + 18.0 * u
    hang = 1.0 - 0.35 * v  # the folds open a little toward the floor
    y = 3.4 + hang * (0.34 * math.sin(x * 4.1) + 0.13 * math.sin(x * 9.7 + 1.3 + v))
    return (x, y, 6.0 - 12.0 * v)


sheet('curtain', 720, 8, drape, velvet)

# the awning: red and cream cloth sagging from the back to the front edge, then a scalloped valance with a gold cord
red = material('red', (0.55, 0.035, 0.09, 1.0), roughness=0.72)
cream = material('cream', (0.86, 0.74, 0.52, 1.0), roughness=0.72)
FRONT_Y, FRONT_Z, WIDE = -1.3, 4.05, 1.5
for k in range(12):
    x0 = -9.0 + k * WIDE
    mat = red if k % 2 == 0 else cream

    def cloth(u, v, x0=x0):
        belly = math.sin(math.pi * u)
        return (x0 + WIDE * u, 1.4 + (FRONT_Y - 1.4) * v - 0.12 * belly * v, 6.2 + (FRONT_Z - 6.2) * v - 0.28 * math.sin(math.pi * v) + 0.1 * belly)

    sheet(f'awning{k}', 16, 16, cloth, mat)

    def valance(u, v, x0=x0):
        belly = math.sin(math.pi * u)
        drop = 0.34 + 0.3 * math.sqrt(max(0.0, 1.0 - (2 * u - 1) ** 2))
        return (x0 + WIDE * u, FRONT_Y - 0.12 * belly - 0.04 * math.sin(math.pi * v), FRONT_Z + 0.1 * belly - drop * v)

    sheet(f'valance{k}', 24, 4, valance, mat)
    cord(f'trim{k}', [valance(i / 32, 1.0) for i in range(33)], 0.055, trim)
cord('front', [(-9.0 + 18.0 * i / 300, FRONT_Y - 0.12 * abs(math.sin(math.pi * (18.0 * i / 300) / WIDE)), FRONT_Z + 0.02 + 0.1 * abs(math.sin(math.pi * (18.0 * i / 300) / WIDE))) for i in range(301)], 0.085, trim)

# bulbs in brass sockets on a slack wire under the valance
bulb_cols = [(1.0, 0.66, 0.12), (1.0, 0.12, 0.5), (0.1, 0.68, 1.0)]
wire = []
for k in range(17):
    x = -8.0 + k * 1.0
    z = 3.12 - 0.05 * (k % 2)
    wire.append((x, -1.45, z + 0.14))
    cylinder((x, -1.45, z + 0.09), 0.095, 0.15, dark_brass)
    col = bulb_cols[k % 3] + (1.0,)
    ball((x, -1.45, z - 0.09), 0.17, material(f'bulb{k}', col, roughness=0.2, emission=col, strength=1.0))
cord('wire', wire, 0.022, dark_brass)

# two turned posts
post = wooden('post', (0.07, 0.025, 0.01, 1.0), (0.2, 0.09, 0.035, 1.0))
for x in (-6.75, 6.75):
    cylinder((x, -0.9, 0.0), 0.24, 8.4, post)
    for z, r in ((2.55, 0.34), (2.32, 0.29), (-2.35, 0.29), (-2.6, 0.34)):
        cylinder((x, -0.9, z), r, 0.14, trim)
    ball((x, -1.14, 0.1), 0.11, brass)

# the counter: three planks, a brass rail on brackets and a lip, on a dark backing so the curtain does not show between them
box((0.0, -0.7, -4.4), (18.0, 0.2, 2.7), material('backing', (0.02, 0.008, 0.004, 1.0), roughness=0.9), 0.0)
planks = wooden('planks', (0.085, 0.03, 0.012, 1.0), (0.27, 0.125, 0.045, 1.0))
box((0.0, -1.35, -3.02), (18.0, 0.9, 0.2), planks, 0.07)
for k in range(3):
    box((0.0, -1.2 + 0.06 * (k % 2), -3.45 - 0.62 * k), (18.0, 0.5, 0.58), planks, 0.06)
cylinder((0.0, -1.85, -2.82), 0.1, 18.0, trim, (0, math.radians(90), 0))
for x in (-6.0, -3.0, 0.0, 3.0, 6.0):
    cylinder((x, -1.72, -2.92), 0.055, 0.3, dark_brass, (math.radians(55), 0, 0))
    ball((x, -1.48, -3.45), 0.085, brass)

# light: a warm key from the upper left that shapes the folds and the cloth, a soft fill from the front
for loc, energy, size, colour in (((-9.0, -8.0, 7.0), 900, 7.0, (1.0, 0.88, 0.72)), ((8.0, -10.0, 0.0), 260, 10.0, (0.8, 0.75, 1.0)), ((0.0, -3.4, 2.4), 90, 8.0, (1.0, 0.8, 0.55))):
    data = bpy.data.lights.new('lamp', 'AREA')
    data.energy, data.size, data.color = energy, size, colour
    lamp = bpy.data.objects.new('lamp', data)
    scene.collection.objects.link(lamp)
    lamp.location = loc
    lamp.rotation_euler = (Vector((0.0, 1.0, loc[2] * 0.2)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()

# the camera: orthographic, straight on, the booth in frame at 3 to 2
bpy.ops.object.camera_add(location=(0.0, -20.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 15.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
