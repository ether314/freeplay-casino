# Gem stack backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-gemstack, the sixteenth).
# A portrait night sky over the tower of gems: a deep violet gradient, two aurora ribbons (teal and magenta) that
# wave across the frame, a crescent moon and a scatter of stars. Straight on and orthographic at 720 by 1080 (1440 by
# 2160 with hd). Rendered with Cycles, no lamps: the ribbons and the moon are emissive. Deterministic.
#
# Run from the repo root:  blender -b --python tools/assets/gemstack-backdrop.py -- assets/gemstack/bg-gemstack-720.png
#                          blender -b --python tools/assets/gemstack-backdrop.py -- assets/gemstack/bg-gemstack-1440.png hd
import math
import os
import sys

import bpy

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


def ribbon(name, colour, strength, centre, amp, half_width, phase, y):
    """A wavy band across the frame, built as a quad strip along a sine path."""
    verts, faces = [], []
    n = 60
    for i in range(n + 1):
        t = i / n
        x = -3.9 + 7.8 * t
        z = centre + amp * math.sin(t * 6.0 + phase)
        verts.append((x, y, z + half_width * (0.6 + 0.4 * math.sin(t * 9.0 + phase))))
        verts.append((x, y, z - half_width * (0.6 + 0.4 * math.cos(t * 7.0 + phase))))
    for i in range(n):
        a = 2 * i
        faces.append((a, a + 2, a + 3, a + 1))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(emit_mat(name + '_m', colour, strength))
    return obj


ribbon('aurora_teal', (0.12, 0.55, 0.5, 1.0), 0.55, 2.2, 0.9, 0.7, 0.0, 5.5)
ribbon('aurora_pink', (0.55, 0.2, 0.6, 1.0), 0.45, -0.4, 0.7, 0.45, 1.1, 5.6)

# the moon: a cream crescent (a cream disc with a dark disc in front of it)
moon = emit_mat('moon', (1.0, 0.95, 0.75, 1.0), 1.2)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.55, location=(-2.1, 5.0, 3.4), segments=48, ring_count=24)
bpy.context.active_object.data.materials.append(moon)
dark = emit_mat('moon_mask', (0.04, 0.02, 0.12, 1.0), 0.0)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, location=(-1.8, 4.9, 3.6), segments=48, ring_count=24)
bpy.context.active_object.data.materials.append(dark)

# stars: small points across the upper sky
star = emit_mat('star', (1.0, 1.0, 1.0, 1.0), 2.0)
for i in range(46):
    x = (_hash(i, 1) - 0.5) * 7.0
    z = _hash(i, 2) * 10.0 - 3.0
    r = 0.012 + _hash(i, 3) * 0.02
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, 5.8, z), segments=8, ring_count=4)
    bpy.context.active_object.data.materials.append(star)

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
