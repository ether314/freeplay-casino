# Gem Rush window bezel (art lane, 2026-11-23): a thin gold 3D ring that frames the reel window, rendered with Cycles as a
# transparent square. The CSS uses it as a 9-slice border-image on the frame's ::after, so the bezel stretches to fit the window.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-bezel.py -- assets/machine/window-bezel.png
# Blender 4.0 (apt: blender). Deterministic: no random numbers, so a re-run gives the same picture.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/window-bezel.png')

HALF = 1.0
T = 0.16                 # ring thickness; the outer corner radius equals it, so the 9-slice corner matches the slice
R_OUT = T
R_IN = 0.03
ORTHO = 2.2              # the picture spans 2.2 units: the slice in pixels is T / ORTHO * 480 = 35
N = 180


def sdf_rounded_box(px, py, bx, by, r):
    qx = abs(px) - (bx - r)
    qy = abs(py) - (by - r)
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - r


def boundary_at(theta, bx, by, r):
    dx, dy = math.cos(theta), math.sin(theta)
    lo, hi = 0.0, 3.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if sdf_rounded_box(mid * dx, mid * dy, bx, by, r) < 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def loop(bx, by, r, n):
    pts = []
    for i in range(n):
        th = 2 * math.pi * i / n
        s = boundary_at(th, bx, by, r)
        pts.append((s * math.cos(th), s * math.sin(th)))
    return pts


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

outer = loop(HALF, HALF, R_OUT, N)
inner = loop(HALF - T, HALF - T, R_IN, N)

mesh = bpy.data.meshes.new('GemRushPlaque')
bm = bmesh.new()
ov = [bm.verts.new((x, y, 0.0)) for x, y in outer]
iv = [bm.verts.new((x, y, 0.0)) for x, y in inner]
for i in range(N):
    j = (i + 1) % N
    bm.faces.new((ov[i], ov[j], iv[j], iv[i]))
bm.normal_update()
bm.to_mesh(mesh)
bm.free()
ring = bpy.data.objects.new('GemRushPlaque', mesh)
bpy.context.collection.objects.link(ring)
bpy.context.view_layer.objects.active = ring
ring.select_set(True)

solid = ring.modifiers.new('Solidify', 'SOLIDIFY')
solid.thickness = 0.12
solid.offset = 0.0
bevel = ring.modifiers.new('Bevel', 'BEVEL')
bevel.width = 0.05
bevel.segments = 5
bevel.limit_method = 'ANGLE'
bpy.ops.object.modifier_apply(modifier=solid.name)
bpy.ops.object.modifier_apply(modifier=bevel.name)
bpy.ops.object.shade_smooth()

gold = bpy.data.materials.new('PlaqueGold')
gold.use_nodes = True
pb = gold.node_tree.nodes['Principled BSDF']
pb.inputs['Base Color'].default_value = (1.0, 0.7, 0.24, 1.0)
pb.inputs['Metallic'].default_value = 1.0
pb.inputs['Roughness'].default_value = 0.2
ring.data.materials.append(gold)


world = bpy.data.worlds.new('PlaqueWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.42, 0.22, 0.07, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
scene.world = world


def area(name, loc, size, energy, color):
    data = bpy.data.lights.new(name, 'AREA')
    data.size = size
    data.energy = energy
    data.color = color
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    bpy.context.collection.objects.link(obj)
    direction = Vector((0.0, 0.0, 0.0)) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return obj


area('Key', (-1.4, 1.6, 3.0), 3.0, 600, (1.0, 0.74, 0.4))
area('Rim', (2.4, -1.2, 2.2), 2.0, 240, (0.7, 0.8, 1.0))
area('Fill', (2.6, -2.4, 3.6), 4.0, 60, (1.0, 0.82, 0.5))
spark = bpy.data.lights.new('Sparkle', 'POINT')
spark.energy = 30
spark.shadow_soft_size = 0.05
spark_obj = bpy.data.objects.new('Sparkle', spark)
spark_obj.location = (1.3, -1.1, 1.8)
bpy.context.collection.objects.link(spark_obj)

cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = ORTHO
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, 0.0, 8.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 128
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 12
scene.cycles.transmission_bounces = 12
# Standard, not the 4.0 default AgX: AgX washes saturated colour toward white, which turned the rubies pink
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = 480
scene.render.resolution_y = 480
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
