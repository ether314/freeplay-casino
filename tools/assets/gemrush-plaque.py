# Gem Rush title plaque (art lane, 2026-11-23): a gold 3D ring with four gem bezels in the corners, rendered with Cycles as a
# transparent square. The CSS uses it as a 9-slice border-image, so the plaque stretches to fit its title and keeps its corner gems.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-plaque.py -- assets/machine/gemrush-plaque.png
# Blender 4.0 (apt: blender). Deterministic: no random numbers, so a re-run gives the same picture.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/gemrush-plaque.png')

HALF = 1.0
T = 0.26                 # ring thickness; the outer corner radius equals it, so the 9-slice corner matches the slice
R_OUT = T
R_IN = 0.03
ORTHO = 2.2              # the picture spans 2.2 units: the slice in pixels is T / ORTHO * 480 = 57
N = 180                  # ring samples: a loop of 180 keeps the rounded corners smooth
GEM_R = 0.105            # the cabochon radius
GEM_AT = HALF - T / 2    # the corner gems sit in the middle of the ring's corner squares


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

# a deeper gold than the frame's, so the plaque reads as its own piece and not a cream patch on the ring
gold = bpy.data.materials.new('PlaqueGold')
gold.use_nodes = True
pb = gold.node_tree.nodes['Principled BSDF']
pb.inputs['Base Color'].default_value = (1.0, 0.62, 0.16, 1.0)
pb.inputs['Metallic'].default_value = 1.0
pb.inputs['Roughness'].default_value = 0.2
ring.data.materials.append(gold)


def gem_material(name, colour):
    # a deep, glossy stone: a saturated base with a clear coat, so the colour holds against the bright room
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (colour[0], colour[1], colour[2], 1.0)
    p.inputs['Roughness'].default_value = 0.05
    p.inputs['Coat Weight'].default_value = 0.4
    p.inputs['Coat Roughness'].default_value = 0.02
    p.inputs['Specular IOR Level'].default_value = 0.9
    return mat


ruby = gem_material('Ruby', (0.6, 0.0, 0.02))
emerald = gem_material('Emerald', (0.0, 0.42, 0.12))

# four cabochons on a diagonal pattern: ruby top-left and bottom-right, emerald the other two
gem_spots = [((-GEM_AT, GEM_AT), ruby), ((GEM_AT, GEM_AT), emerald), ((-GEM_AT, -GEM_AT), emerald), ((GEM_AT, -GEM_AT), ruby)]
for (x, y), mat in gem_spots:
    bpy.ops.mesh.primitive_torus_add(major_radius=GEM_R + 0.02, minor_radius=0.036, location=(x, y, 0.07))
    bezel = bpy.context.active_object
    bezel.data.materials.append(gold)
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=GEM_R, segments=40, ring_count=20, location=(x, y, 0.08))
    stone = bpy.context.active_object
    stone.scale = (1.0, 1.0, 0.55)
    stone.data.materials.append(mat)
    bpy.ops.object.shade_smooth()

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
