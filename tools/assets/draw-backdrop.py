# Draw backdrop (art lane, manager decision 2026-12-09: game backdrops, one per ship; bg-draw, the nineteenth).
# A dusk over two layers of ridge silhouettes: a violet sky that warms to orange at the horizon, a low sun behind the
# near ridge, and a scatter of stars above. Landscape 3 by 2 at 1200 by 800 (2400 by 1600 with hd), straight on and
# orthographic. Rendered with Cycles, no lamps: everything is emissive. Deterministic (seeded).
#
# Run from the repo root:  blender -b --python tools/assets/draw-backdrop.py -- assets/draw/bg-draw-1200.png
#                          blender -b --python tools/assets/draw-backdrop.py -- assets/draw/bg-draw-2400.png hd
import math
import os
import random
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HD = 'hd' in argv
OUT = os.path.abspath(next((a for a in argv if a != 'hd'), 'assets/draw/bg-draw-1200.png'))
W, H = (2400, 1600) if HD else (1200, 800)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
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
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.01, 0.01, 0.04, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.2


def emit_mat(name, colour, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = colour
    p.inputs['Emission Color'].default_value = colour
    p.inputs['Emission Strength'].default_value = strength
    return m


# the sky: a vertical ramp, orange at the horizon (bottom) to a deep indigo at the top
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
cr.elements[0].color = (0.95, 0.46, 0.30, 1.0)
cr.elements[1].position = 1.0
cr.elements[1].color = (0.03, 0.02, 0.13, 1.0)
for pos, col in ((0.18, (0.62, 0.20, 0.42, 1.0)), (0.42, (0.22, 0.08, 0.44, 1.0)), (0.7, (0.08, 0.03, 0.24, 1.0))):
    e = cr.elements.new(pos)
    e.color = col
emis = nd.new('ShaderNodeEmission')
nt.links.new(texc.outputs['Generated'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Y'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], emis.inputs['Color'])
nt.links.new(emis.outputs['Emission'], out.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 6.0, 0), rotation=(math.radians(90), 0, 0))
skyp = bpy.context.active_object
skyp.scale = (12.0, 8.0, 1.0)
skyp.data.materials.append(sky)

# the sun: a warm disc low in the sky, half hidden by the near ridge, with a soft halo behind it
halo = emit_mat('halo', (1.0, 0.55, 0.42, 1.0), 0.07)
bpy.ops.mesh.primitive_cylinder_add(radius=2.0, depth=0.05, location=(0.6, 5.1, -1.4), rotation=(math.radians(90), 0, 0), vertices=96)
bpy.context.active_object.data.materials.append(halo)
sun = emit_mat('sun', (1.0, 0.86, 0.56, 1.0), 1.1)
bpy.ops.mesh.primitive_cylinder_add(radius=1.3, depth=0.05, location=(0.6, 5.0, -1.4), rotation=(math.radians(90), 0, 0), vertices=96)
bpy.context.active_object.data.materials.append(sun)


def ridge(name, seed, y, base, amp, colour, strength):
    """A ridge silhouette: a jagged top edge over a flat bottom, as one strip of quads in the plane y."""
    rnd = random.Random(seed)
    n = 72
    xs = [-6.4 + 12.8 * i / (n - 1) for i in range(n)]
    tops = []
    for i, x in enumerate(xs):
        peak = base + amp * (0.6 * math.sin(x * 0.9 + seed) + 0.4 * math.sin(x * 2.3 + seed * 1.7))
        peak += rnd.uniform(-0.05, 0.05) * amp
        tops.append(peak)
    verts = [(x, y, z) for x, z in zip(xs, tops)] + [(x, y, -4.6) for x in xs]
    faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(emit_mat(name + '_mat', colour, strength))
    return obj


# the far ridge (lighter, behind) and the near ridge (darkest, in front of the sun)
ridge('far_ridge', 3.1, 4.6, -1.9, 0.55, (0.20, 0.07, 0.30, 1.0), 0.8)
ridge('near_ridge', 7.4, 4.0, -2.9, 0.45, (0.05, 0.02, 0.10, 1.0), 0.7)

# the stars: small white points high above the ridges, from a fixed seed
star_rng = random.Random(21)
star_mat = emit_mat('star', (0.95, 0.95, 1.0, 1.0), 1.6)
for _ in range(38):
    x = star_rng.uniform(-5.6, 5.6)
    z = star_rng.uniform(-0.2, 3.9)
    r = star_rng.choice([0.015, 0.02, 0.028])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, 5.7, z), segments=12, ring_count=6)
    bpy.context.active_object.data.materials.append(star_mat)

# the camera: straight on and orthographic, the frame 3 by 2 (ortho scale is the width)
bpy.ops.object.camera_add(location=(0.0, -20.0, 0.0), rotation=(math.radians(90), 0.0, 0.0))
cam = bpy.context.active_object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 12.0
scene.camera = cam

scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
