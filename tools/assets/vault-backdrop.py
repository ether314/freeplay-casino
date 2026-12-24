# Vault backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-vault, the sixth).
# A bank vault door low in a dark steel room: a stepped door of circle-brushed steel in a brass frame, its locking
# bars across the gap, hex bolts, a six-handled brass wheel, a marked combination dial and two hinges, lit amber from
# above with a cool rim behind. Rendered with Cycles at 1200 x 800 (or 2400 x 1600 with hd; `preview` is a quick
# 600 x 400 look), front-on orthographic. Deterministic. Remodeled 2026-12-24: it was a flat black disc with a glowing ring.
#
# Run from the repo root:  blender -b --python tools/assets/vault-backdrop.py -- assets/vault/bg-vault-1200.png
#                          blender -b --python tools/assets/vault-backdrop.py -- assets/vault/bg-vault-2400.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD, PREVIEW = 'hd' in argv, 'preview' in argv
OUT = os.path.abspath(next((a for a in argv if a not in ('hd', 'preview')), 'assets/vault/bg-vault-1200.png'))
W, H = (2400, 1600) if HD else (600, 400) if PREVIEW else (1200, 800)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32 if PREVIEW else 160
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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.015, 0.012, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.3


def material(name, colour, roughness=0.5, metallic=0.0, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Roughness'].default_value = roughness
    p.inputs['Metallic'].default_value = metallic
    if emission:
        p.inputs['Emission Color'].default_value = emission
        p.inputs['Emission Strength'].default_value = strength
    return m


def _hash(i, k):
    v = math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return v - math.floor(v)


wall = material('wall', (0.06, 0.042, 0.032, 1.0), roughness=0.85)
gold = material('gold', (1.0, 0.72, 0.28, 1.0), roughness=0.22, metallic=1.0)
bronze = material('bronze', (0.55, 0.36, 0.14, 1.0), roughness=0.34, metallic=1.0)
chrome = material('chrome', (0.62, 0.63, 0.66, 1.0), roughness=0.18, metallic=1.0)
ink = material('ink', (0.012, 0.01, 0.009, 1.0), roughness=0.4)
satin = material('satin', (0.78, 0.76, 0.72, 1.0), roughness=0.5, metallic=0.55)
iron = material('iron', (0.15, 0.155, 0.17, 1.0), roughness=0.38, metallic=1.0)
glint = material('glint', (1.0, 0.86, 0.6, 1.0), roughness=0.3, emission=(1.0, 0.72, 0.36, 1.0), strength=1.4)


def brushed(name, colour, low, high):
    """Steel machined in circles: the roughness changes from ring to ring round the door's axis (object z)."""
    m = material(name, colour, roughness=low, metallic=1.0)
    nt = m.node_tree
    nd = nt.nodes
    tc = nd.new('ShaderNodeTexCoord')
    sep = nd.new('ShaderNodeSeparateXYZ')
    flat = nd.new('ShaderNodeCombineXYZ')
    length = nd.new('ShaderNodeVectorMath')
    length.operation = 'LENGTH'
    run = nd.new('ShaderNodeCombineXYZ')
    noise = nd.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 7.0
    noise.inputs['Detail'].default_value = 0.0
    fade = nd.new('ShaderNodeMapRange')
    fade.inputs['From Min'].default_value = 0.35
    fade.inputs['From Max'].default_value = 0.65
    fade.inputs['To Min'].default_value = low
    fade.inputs['To Max'].default_value = high
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['X'], flat.inputs['X'])
    nt.links.new(sep.outputs['Z'], flat.inputs['Y'])  # the lathed meshes turn round world y
    nt.links.new(flat.outputs['Vector'], length.inputs[0])
    nt.links.new(length.outputs['Value'], run.inputs['X'])
    nt.links.new(run.outputs['Vector'], noise.inputs['Vector'])
    nt.links.new(noise.outputs['Fac'], fade.inputs['Value'])
    nt.links.new(fade.outputs['Result'], nd['Principled BSDF'].inputs['Roughness'])
    return m


steel = brushed('steel', (0.30, 0.31, 0.33, 1.0), 0.3, 0.4)
steel_dark = brushed('steel_dark', (0.15, 0.155, 0.17, 1.0), 0.34, 0.44)


def mesh(name, verts, faces, mat_, loc, smooth_angle=35):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    o.location = loc
    me.materials.append(mat_)
    for poly in me.polygons:
        poly.use_smooth = True
    me.use_auto_smooth = True
    me.auto_smooth_angle = math.radians(smooth_angle)
    return o


def lathe(name, profile, mat_, loc, steps=128):
    """A profile of (radius, how far it stands toward the camera) turned round the door's axis."""
    verts, faces = [], []
    for k in range(steps):
        a = k / steps * math.tau
        verts += [(r * math.cos(a), -d, r * math.sin(a)) for r, d in profile]
    n = len(profile)
    for k in range(steps):
        for i in range(n - 1):
            a0, a1 = k * n + i, ((k + 1) % steps) * n + i
            faces.append((a0, a1, a1 + 1, a0 + 1))
    return mesh(name, verts, faces, mat_, loc)


def rod(start, end, radius, mat_, verts=32, bevel=0.03):
    start, end = Vector(start), Vector(end)
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=(end - start).length, location=(start + end) / 2, vertices=verts)
    o = bpy.context.active_object
    o.rotation_euler = (end - start).to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(mat_)
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width = bevel
        b.segments = 3
    return o


def ball(at, radius, mat_):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=at, segments=32, ring_count=16)
    o = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat_)
    return o


def torus(at, major, minor, mat_):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, location=at, rotation=(math.radians(90), 0, 0), major_segments=128, minor_segments=16)
    o = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat_)
    return o


# the back wall: a dark steel room, facing the camera (camera looks along +Y)
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
bpy.context.active_object.data.materials.append(wall)

# the door, its axis along y, centre low in the frame: a stepped face that stands proud toward the middle
DOOR = Vector((0.0, 0.0, -1.2))


def at(r, deg, out):
    a = math.radians(deg)
    return DOOR + Vector((r * math.cos(a), -out, r * math.sin(a)))


lathe('door', [(5.02, -0.4), (5.02, 0.42), (4.9, 0.56), (4.12, 0.6), (4.06, 0.5), (3.9, 0.5), (3.84, 0.68), (3.02, 0.72), (2.94, 0.62), (2.8, 0.62), (2.74, 0.8), (0.0, 0.84)], steel, DOOR)
# the frame: a heavy brass ring with a steel lip, a shadow gap between it and the door
lathe('frame', [(5.45, -0.4), (5.45, 0.5), (5.58, 0.68), (6.02, 0.72), (6.16, 0.5), (6.3, 0.42), (6.34, -0.4)], bronze, DOOR)
torus(DOOR + Vector((0, -0.7, 0)), 5.62, 0.07, gold)
torus(DOOR + Vector((0, -0.62, 0)), 4.98, 0.06, gold)
for k in range(24):  # rivets round the frame
    ball(at(5.88, k * 15 + 7.5, 0.72), 0.09, gold)

# the locking bars that cross the gap from the door into the frame
for deg in (-45, -15, 15, 45, 135, 165, 195, 225, 75, 105):
    rod(at(4.6, deg, 0.34), at(5.55, deg, 0.34), 0.2, chrome)
    rod(at(4.55, deg, 0.5), at(4.9, deg, 0.5), 0.27, steel_dark, bevel=0.06)

# twelve hex bolts on the outer step
for k in range(12):
    deg = k * 30 + 15
    rod(at(4.5, deg, 0.55), at(4.5, deg, 0.66), 0.25, chrome, bevel=0.03)
    rod(at(4.5, deg, 0.66), at(4.5, deg, 0.84), 0.165, gold, verts=6, bevel=0.035)

# the wheel: a brass rim on six spokes, each ending in a turned handle
WHEEL = 1.62
torus(DOOR + Vector((0, -1.45, 0)), WHEEL, 0.17, gold)
for k in range(6):
    deg = k * 60 + 90
    rod(at(0.3, deg, 1.45), at(WHEEL, deg, 1.45), 0.11, gold)
    rod(at(WHEEL + 0.1, deg, 1.45), at(WHEEL + 0.55, deg, 1.45), 0.085, chrome)
    ball(at(WHEEL + 0.62, deg, 1.45), 0.2, gold)
rod(at(0.0, 0, 0.8), at(0.0, 0, 1.4), 0.46, chrome, verts=64, bevel=0.08)
lathe('hub', [(0.62, 1.34), (0.62, 1.52), (0.5, 1.64), (0.32, 1.68), (0.26, 1.82), (0.14, 1.9), (0.0, 1.92)], gold, DOOR, steps=64)

# the combination dial under the wheel: a chrome collar, an engraved ring of ticks and a fluted knob
DIAL = DOOR + Vector((0.0, 0.0, -3.45))
lathe('dial', [(0.95, 0.66), (0.95, 0.86), (0.86, 0.94), (0.8, 0.9)], chrome, DIAL, steps=96)
lathe('dialface', [(0.8, 0.9), (0.0, 0.92)], satin, DIAL, steps=96)
for k in range(40):
    a = k / 40 * math.tau
    inner = 0.56 if k % 5 == 0 else 0.66
    rod(DIAL + Vector((inner * math.cos(a), -0.94, inner * math.sin(a))), DIAL + Vector((0.76 * math.cos(a), -0.94, 0.76 * math.sin(a))),
        0.03 if k % 5 == 0 else 0.017, ink, verts=8, bevel=0)
lathe('knob', [(0.42, 0.9), (0.42, 1.14), (0.34, 1.22), (0.0, 1.24)], steel_dark, DIAL, steps=18)
ball(DIAL + Vector((0, -1.24, 0)), 0.11, gold)
rod(DIAL + Vector((0, -0.95, 1.04)), DIAL + Vector((0, -0.95, 0.82)), 0.06, glint, verts=3, bevel=0)

# two hinges on the left, each a barrel on a strap that reaches onto the door
for z in (2.3, -2.3):
    for dz in (-0.55, 0.55):
        rod(DOOR + Vector((-6.55, -0.55, z + dz - 0.46)), DOOR + Vector((-6.55, -0.55, z + dz + 0.46)), 0.36, chrome, bevel=0.1)
    bpy.ops.mesh.primitive_cube_add(size=1, location=DOOR + Vector((-5.35, -0.72, z)))
    strap = bpy.context.active_object
    strap.scale = (2.2, 0.24, 0.62)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    strap.data.materials.append(iron)
    b = strap.modifiers.new('bevel', 'BEVEL')
    b.width = 0.1
    b.segments = 3
    for x in (-5.9, -4.8):
        ball(DOOR + Vector((x, -0.88, z)), 0.11, gold)


def halo_plane(name, colour, strength, radius, loc):
    """A soft warm glow behind the door: a plane whose emission fades to transparent at its edge (Object coordinates)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nd = nt.nodes
    nd.clear()
    out = nd.new('ShaderNodeOutputMaterial')
    tc = nd.new('ShaderNodeTexCoord')
    grad = nd.new('ShaderNodeTexGradient')
    grad.gradient_type = 'SPHERICAL'
    fade = nd.new('ShaderNodeMapRange')
    fade.clamp = True
    fade.inputs['From Min'].default_value = 0.5
    fade.inputs['From Max'].default_value = 1.0
    fade.inputs['To Min'].default_value = 0.0
    fade.inputs['To Max'].default_value = 1.0
    trans = nd.new('ShaderNodeBsdfTransparent')
    em = nd.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*colour, 1.0)
    em.inputs['Strength'].default_value = strength
    mix = nd.new('ShaderNodeMixShader')
    nt.links.new(tc.outputs['Object'], grad.inputs['Vector'])
    nt.links.new(grad.outputs['Fac'], fade.inputs['Value'])
    nt.links.new(fade.outputs['Result'], mix.inputs['Fac'])
    nt.links.new(trans.outputs['BSDF'], mix.inputs[1])
    nt.links.new(em.outputs['Emission'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=(math.radians(90), 0, 0))
    p = bpy.context.active_object
    p.scale = (radius * 2, radius * 2, 1.0)
    p.data.materials.append(m)


# a warm glow behind the door: a soft halo plane between the door and the wall, so the door sits in light
halo_plane('door_glow', (1.0, 0.6, 0.25), 0.45, 4.6, (DOOR.x, 5.5, DOOR.z))

# light: a warm spot from above the door, a cool rim from behind the wall, and an amber lamp low in front
bpy.ops.object.light_add(type='SPOT', location=(0.0, -10.0, 16.0))
spot = bpy.context.active_object
spot.data.energy = 3400
spot.data.spot_size = math.radians(55)
spot.data.spot_blend = 0.9
spot.data.color = (1.0, 0.78, 0.45)
spot.rotation_euler = (math.radians(25), 0.0, 0.0)
bpy.ops.object.light_add(type='AREA', location=(0.0, 8.0, 6.0))
rim = bpy.context.active_object
rim.data.energy = 240
rim.data.size = 14
rim.data.color = (0.6, 0.75, 1.0)
rim.rotation_euler = (math.radians(90), 0, 0)
bpy.ops.object.light_add(type='POINT', location=(0.0, 4.2, 3.0))
lamp = bpy.context.active_object
lamp.data.energy = 700
lamp.data.color = (1.0, 0.6, 0.25)

# a broad soft card from the upper left and a low strip in front: what the steel and brass reflect
for loc, energy, size, colour in (((-13.0, -12.0, 10.0), 1500, 9.0, (1.0, 0.9, 0.75)), ((11.0, -12.0, -3.0), 420, 6.0, (0.7, 0.8, 1.0))):
    data = bpy.data.lights.new('card', 'AREA')
    data.energy, data.size, data.color = energy, size, colour
    card = bpy.data.objects.new('card', data)
    scene.collection.objects.link(card)
    card.location = loc
    card.rotation_euler = (DOOR - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()

# the camera: front-on, orthographic, looking along +Y
bpy.ops.object.camera_add(location=(0.0, -30.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 24.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
