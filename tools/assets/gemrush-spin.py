# Gem Rush spin button (art lane, 2026-11-23): a gold pill (a stadium) with a rounded rim and a flat gold face, rendered with
# Cycles on a transparent 560 x 300 picture (the button is 138 x 74 px at 2x). The CSS uses it as a plain background, sized
# 100% 100%: a 9-slice cannot give a pill its ends, because its corners shrink to the rim thickness. The label stays in CSS.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-spin.py -- assets/machine/spin-gem.png
#   (the 784 px copy for a 3x phone: SPIN_RES=784 blender -b --python tools/assets/gemrush-spin.py -- assets/machine/spin-gem-784.png; art lane, 2026-11-24)
# Blender 4.0 (apt: blender). Deterministic: no random numbers, so a re-run gives the same picture.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/spin-gem.png')

HY = 1.0                 # half the height: the stadium's end radius
AX = 1.86                # half the width: the picture is 560 x 300, so 1.86 : 1
T = 0.28                 # rim thickness
N = 240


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

# the rim: a rounded ring, as the plaque's, but with its inner edge rounded too
outer = loop(AX, HY, HY, N)
inner = loop(AX - T, HY - T, HY - T, N)
mesh = bpy.data.meshes.new('SpinRim')
bm = bmesh.new()
ov = [bm.verts.new((x, y, 0.0)) for x, y in outer]
iv = [bm.verts.new((x, y, 0.0)) for x, y in inner]
for i in range(N):
    j = (i + 1) % N
    bm.faces.new((ov[i], ov[j], iv[j], iv[i]))
bm.normal_update()
bm.to_mesh(mesh)
bm.free()
rim = bpy.data.objects.new('SpinRim', mesh)
bpy.context.collection.objects.link(rim)
bpy.context.view_layer.objects.active = rim
rim.select_set(True)

solid = rim.modifiers.new('Solidify', 'SOLIDIFY')
solid.thickness = 0.12
solid.offset = 0.0
bevel = rim.modifiers.new('Bevel', 'BEVEL')
bevel.width = 0.05
bevel.segments = 5
bevel.limit_method = 'ANGLE'
bpy.ops.object.modifier_apply(modifier=solid.name)
bpy.ops.object.modifier_apply(modifier=bevel.name)
bpy.ops.object.shade_smooth()

gold = bpy.data.materials.new('SpinGold')
gold.use_nodes = True
pb = gold.node_tree.nodes['Principled BSDF']
pb.inputs['Base Color'].default_value = (1.0, 0.62, 0.16, 1.0)
pb.inputs['Metallic'].default_value = 1.0
pb.inputs['Roughness'].default_value = 0.2
rim.data.materials.append(gold)

# the face: a flat rounded square a little below the rim, bright gold and dished by a light from above, so the label reads dark on it
face_mesh = bpy.data.meshes.new('SpinFace')
face_loop = loop(AX - T * 0.6, HY - T * 0.6, HY - T * 0.6, 96)
bm2 = bmesh.new()
center = bm2.verts.new((0.0, 0.0, 0.0))
fv = [bm2.verts.new((x, y, 0.0)) for x, y in face_loop]
for i in range(len(fv)):
    bm2.faces.new((center, fv[i], fv[(i + 1) % len(fv)]))
bm2.normal_update()
bm2.to_mesh(face_mesh)
bm2.free()
face = bpy.data.objects.new('SpinFace', face_mesh)
bpy.context.collection.objects.link(face)
face.location = (0.0, 0.0, -0.02)

face_mat = bpy.data.materials.new('SpinFaceGold')
face_mat.use_nodes = True
fb = face_mat.node_tree.nodes['Principled BSDF']
fb.inputs['Base Color'].default_value = (1.0, 0.72, 0.3, 1.0)
fb.inputs['Metallic'].default_value = 0.6
fb.inputs['Roughness'].default_value = 0.4
face.data.materials.append(face_mat)

world = bpy.data.worlds.new('SpinWorld')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.3, 0.16, 0.05, 1.0)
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


area('Key', (-1.5, 1.7, 3.0), 3.0, 110, (1.0, 0.72, 0.38))
area('Rim', (2.4, -1.4, 2.4), 2.0, 55, (0.62, 0.78, 1.0))
area('Top', (-2.2, -2.0, 4.0), 2.5, 70, (1.0, 0.85, 0.6))

cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
# ortho scale spans the wider side (the 560 px width): 2 * AX plus a margin
cam_data.ortho_scale = 2 * AX * 1.04
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, 0.0, 8.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 96
scene.cycles.use_denoising = False
# Standard, not AgX: AgX washes the gold toward white
scene.view_settings.view_transform = 'Standard'
# the width in pixels: 560 (the default, 300 high) for a 1x or 2x screen; SPIN_RES=784 for a 3x phone, where the button is drawn 301 CSS px
# wide and 560 px would be enlarged 1.61 times (art lane, 2026-11-24; tools/playtest/machine-pixels.cjs). The same aspect at either size
SPIN_RES = int(os.environ.get('SPIN_RES', '560'))
scene.render.resolution_x = SPIN_RES
scene.render.resolution_y = round(SPIN_RES * 300 / 560)
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
