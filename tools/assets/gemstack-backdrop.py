# Gem stack backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-gemstack, the sixteenth).
# A portrait night sky over the tower of gems: a deep violet gradient, two aurora ribbons (teal and magenta) that
# wave across the frame, a crescent moon and a scatter of stars. Straight on and orthographic at 720 by 1080 (1440 by
# 2160 with hd). Rendered with Cycles. The curtains and stars give their own light; the moon is lit by one sun, so its crescent is a real shadow. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/gemstack-backdrop.py -- assets/gemstack/bg-gemstack-720.png
#                          blender -b --python tools/assets/gemstack-backdrop.py -- assets/gemstack/bg-gemstack-1440.png hd
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/gemstack/bg-gemstack-720.png'))
W, H = (1440, 2160) if HD else (720, 1080)


def _hash(i, k):
    v = math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return v - math.floor(v)


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 64
scene.cycles.use_denoising = False  # this Blender build has no OpenImageDenoiser
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.01, 0.05, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.2


def emit_mat(name, colour, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Emission Color'].default_value = colour
    p.inputs['Emission Strength'].default_value = strength
    return m


# the sky: a vertical violet gradient as emission, the lightest band near the horizon
sky = bpy.data.materials.new('sky')
sky.use_nodes = True
nt = sky.node_tree
nd = nt.nodes
nd.clear()
out = nd.new('ShaderNodeOutputMaterial')
texc = nd.new('ShaderNodeTexCoord')
sep = nd.new('ShaderNodeSeparateXYZ')
ramp = nd.new('ShaderNodeValToRGB')
cr = ramp.color_ramp
cr.elements[0].position = 0.0
cr.elements[0].color = (0.02, 0.01, 0.06, 1.0)
cr.elements[1].position = 1.0
cr.elements[1].color = (0.05, 0.03, 0.20, 1.0)
mid = cr.elements.new(0.55)
mid.color = (0.08, 0.05, 0.28, 1.0)
emis = nd.new('ShaderNodeEmission')
nt.links.new(texc.outputs['Generated'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Y'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], emis.inputs['Color'])
nt.links.new(emis.outputs['Emission'], out.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
skyp = bpy.context.active_object
skyp.scale = (7.2, 10.8, 1.0)
skyp.data.materials.append(sky)


def curtain(name, low, high, strength, centre, amp, tall, phase, y):
    """An aurora curtain: it starts sharply along a wavy lower edge and fades upward, combed into vertical rays; `low` is its color at the edge and `high` at the top.
    It only adds light, so the sky and the stars show through."""
    n = 160
    verts, faces, uvs = [], [], []
    for i in range(n + 1):
        t = i / n
        x = -3.9 + 7.8 * t
        z = centre + amp * math.sin(t * 6.0 + phase) + 0.08 * math.sin(t * 23.0 + phase * 3)
        h = tall * (0.75 + 0.35 * math.sin(t * 8.0 + phase * 2))
        verts.append((x, y, z - 0.16))
        verts.append((x + 0.12, y, z + h))
    for i in range(n):
        a = 2 * i
        faces.append((a, a + 2, a + 3, a + 1))
        u0, u1 = i / n, (i + 1) / n
        uvs += [(u0, 0.0), (u1, 0.0), (u1, 1.0), (u0, 1.0)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    layer = mesh.uv_layers.new(name='uv')
    for k, loop in enumerate(layer.data):
        loop.uv = uvs[k]
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    m = bpy.data.materials.new(name + '_m')
    m.use_nodes = True
    nt = m.node_tree
    nd = nt.nodes
    nd.clear()
    out = nd.new('ShaderNodeOutputMaterial')
    uv = nd.new('ShaderNodeUVMap')
    sep = nd.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'], sep.inputs['Vector'])

    def curve(stops, source):
        r = nd.new('ShaderNodeValToRGB')
        els = r.color_ramp.elements
        while len(els) < len(stops):
            els.new(0.5)
        for el, (pos, col) in zip(els, stops):
            el.position = pos
            el.color = col
        nt.links.new(source, r.inputs['Fac'])
        return r

    colour = curve(((0.05, (*low, 1)), (0.75, (*high, 1))), sep.outputs['Y'])
    fade = curve(((0.0, (0, 0, 0, 1)), (0.09, (1, 1, 1, 1)), (0.2, (0.62, 0.62, 0.62, 1)), (0.45, (0.25, 0.25, 0.25, 1)), (1.0, (0, 0, 0, 1))), sep.outputs['Y'])
    scale = nd.new('ShaderNodeMapping')
    scale.inputs['Scale'].default_value = (70.0, 0.7, 1.0)
    nt.links.new(uv.outputs['UV'], scale.inputs['Vector'])
    rays = nd.new('ShaderNodeTexNoise')
    rays.inputs['Scale'].default_value = 1.0
    rays.inputs['Detail'].default_value = 3.0
    rays.inputs['Roughness'].default_value = 0.6
    nt.links.new(scale.outputs['Vector'], rays.inputs['Vector'])
    comb = curve(((0.34, (0.18, 0.18, 0.18, 1)), (0.68, (1.35, 1.35, 1.35, 1))), rays.outputs['Fac'])
    power = nd.new('ShaderNodeMath')
    power.operation = 'MULTIPLY'
    nt.links.new(fade.outputs['Color'], power.inputs[0])
    nt.links.new(comb.outputs['Color'], power.inputs[1])
    gain = nd.new('ShaderNodeMath')
    gain.operation = 'MULTIPLY'
    gain.inputs[1].default_value = strength
    nt.links.new(power.outputs['Value'], gain.inputs[0])
    emis = nd.new('ShaderNodeEmission')
    nt.links.new(colour.outputs['Color'], emis.inputs['Color'])
    nt.links.new(gain.outputs['Value'], emis.inputs['Strength'])
    through = nd.new('ShaderNodeBsdfTransparent')
    add = nd.new('ShaderNodeAddShader')
    nt.links.new(through.outputs['BSDF'], add.inputs[0])
    nt.links.new(emis.outputs['Emission'], add.inputs[1])
    nt.links.new(add.outputs['Shader'], out.inputs['Surface'])
    obj.data.materials.append(m)
    return obj


scene.cycles.transparent_max_bounces = 32
curtain('aurora_teal', (0.05, 0.75, 0.42), (0.1, 0.22, 0.6), 0.85, 1.9, 0.75, 2.3, 0.0, 5.5)
curtain('aurora_teal2', (0.04, 0.45, 0.45), (0.08, 0.16, 0.5), 0.4, 2.55, 0.55, 1.6, 2.2, 5.65)
curtain('aurora_pink', (0.68, 0.12, 0.55), (0.24, 0.1, 0.62), 0.55, -0.75, 0.62, 1.7, 1.1, 5.6)

# the moon: a ball of pale rock, cratered, lit from the right so that the crescent is its own shadow and the night side is barely there
rock = bpy.data.materials.new('moon_rock')
rock.use_nodes = True
nt = rock.node_tree
pr = nt.nodes['Principled BSDF']
pr.inputs['Roughness'].default_value = 1.0
pr.inputs['Specular IOR Level'].default_value = 0.0
tc = nt.nodes.new('ShaderNodeTexCoord')
seas = nt.nodes.new('ShaderNodeTexNoise')
seas.inputs['Scale'].default_value = 3.2
seas.inputs['Detail'].default_value = 8.0
seas.inputs['Roughness'].default_value = 0.65
nt.links.new(tc.outputs['Object'], seas.inputs['Vector'])
grey = nt.nodes.new('ShaderNodeValToRGB')
grey.color_ramp.elements[0].position = 0.4
grey.color_ramp.elements[0].color = (0.34, 0.28, 0.21, 1)
grey.color_ramp.elements[1].position = 0.64
grey.color_ramp.elements[1].color = (1.0, 0.92, 0.72, 1)
nt.links.new(seas.outputs['Fac'], grey.inputs['Fac'])
nt.links.new(grey.outputs['Color'], pr.inputs['Base Color'])
normal = None
for scale_, dist, strength_ in ((3.1, 0.05, 0.45), (8.0, 0.025, 0.35), (21.0, 0.012, 0.25)):
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.inputs['Scale'].default_value = scale_
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
    bowl = nt.nodes.new('ShaderNodeValToRGB')  # a crater: low in the middle, a raised lip, then flat
    els = bowl.color_ramp.elements
    els[0].position, els[0].color = 0.0, (0.1, 0.1, 0.1, 1)
    els[1].position, els[1].color = 0.62, (0.55, 0.55, 0.55, 1)
    lip = els.new(0.42)
    lip.color = (1, 1, 1, 1)
    nt.links.new(vor.outputs['Distance'], bowl.inputs['Fac'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = dist
    bump.inputs['Strength'].default_value = strength_
    nt.links.new(bowl.outputs['Color'], bump.inputs['Height'])
    if normal is not None:
        nt.links.new(normal.outputs['Normal'], bump.inputs['Normal'])
    normal = bump
nt.links.new(normal.outputs['Normal'], pr.inputs['Normal'])
pr.inputs['Emission Color'].default_value = (0.055, 0.04, 0.2, 1.0)  # earthshine: the sky's own violet, a little over it
pr.inputs['Emission Strength'].default_value = 1.0
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.66, location=(-2.1, 5.0, 3.4), segments=128, ring_count=64)
bpy.context.active_object.data.materials.append(rock)
bpy.ops.object.shade_smooth()
bpy.ops.object.light_add(type='SUN', location=(0, 0, 0))
sun = bpy.context.active_object
sun.data.energy = 6.4
sun.data.color = (1.0, 0.95, 0.82)
sun.data.angle = math.radians(1.0)
sun.rotation_euler = Vector((-0.93, 0.3, -0.2)).to_track_quat('-Z', 'Y').to_euler()

# a soft glow round the moon
glow = bpy.data.materials.new('halo')
glow.use_nodes = True
nt = glow.node_tree
nd = nt.nodes
nd.clear()
out = nd.new('ShaderNodeOutputMaterial')
tc = nd.new('ShaderNodeTexCoord')
ln = nd.new('ShaderNodeVectorMath')
ln.operation = 'LENGTH'
nt.links.new(tc.outputs['Object'], ln.inputs[0])
ramp2 = nd.new('ShaderNodeValToRGB')
els = ramp2.color_ramp.elements
els[0].position, els[0].color = 0.25, (0.14, 0.14, 0.14, 1)
els[1].position, els[1].color = 1.0, (0, 0, 0, 1)
mid2 = els.new(0.5)
mid2.color = (0.04, 0.04, 0.04, 1)
nt.links.new(ln.outputs['Value'], ramp2.inputs['Fac'])
emis = nd.new('ShaderNodeEmission')
emis.inputs['Color'].default_value = (0.55, 0.6, 0.9, 1)
nt.links.new(ramp2.outputs['Color'], emis.inputs['Strength'])
through = nd.new('ShaderNodeBsdfTransparent')
add = nd.new('ShaderNodeAddShader')
nt.links.new(through.outputs['BSDF'], add.inputs[0])
nt.links.new(emis.outputs['Emission'], add.inputs[1])
nt.links.new(add.outputs['Shader'], out.inputs['Surface'])
bpy.ops.mesh.primitive_circle_add(radius=1.0, fill_type='NGON', vertices=64, location=(-2.1, 5.45, 3.4), rotation=(math.radians(90), 0, 0))
halo = bpy.context.active_object
halo.scale = (1.7, 1.7, 1.7)
halo.data.materials.append(glow)

# stars: small points across the upper sky
star = emit_mat('star', (1.0, 1.0, 1.0, 1.0), 2.0)
for i in range(46):
    x = (_hash(i, 1) - 0.5) * 7.0
    z = _hash(i, 2) * 10.0 - 3.0
    r = 0.012 + _hash(i, 3) * 0.02
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, 5.8, z), segments=8, ring_count=4)
    bpy.context.active_object.data.materials.append(star)

# a handful of the brighter ones flare into four points
for x, z, r in ((0.9, 4.2, 0.2), (2.6, 3.0, 0.13), (-2.9, 0.9, 0.12), (1.7, -2.2, 0.15), (-1.2, 4.9, 0.11)):
    t = r * 0.09
    pts = [(r, 0), (t, t), (0, r), (-t, t), (-r, 0), (-t, -t), (0, -r), (t, -t)]
    mesh = bpy.data.meshes.new('flare')
    mesh.from_pydata([(x + px, 5.75, z + pz) for px, pz in pts], [], [tuple(range(8))])
    obj = bpy.data.objects.new('flare', mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(star)

# the camera: straight on and orthographic, 2 to 3, the whole frame in view
bpy.ops.object.camera_add(location=(0.0, -20.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 10.8
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
