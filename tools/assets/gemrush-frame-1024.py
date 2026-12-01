# The Gem Rush cabinet frame at 1024 px, with its corner smoothed (art lane, round 234, items EC and ED). It is the same Blender scene as
# tools/assets/gemrush-frame.py at 624 px, with two changes: the outline's points are spaced by arc length (180 of them, not evenly in angle,
# which gave four facets per corner), and the render is 1024 px at 96 samples. The served 624 px frame is not changed by this file.
# The outer edge's dark red is a GIMP step after the render: run tools/assets/gemrush-frame-polish.py on this output.
#
# Run from the repo root:  blender -b --python tools/assets/gemrush-frame-1024.py -- /path/to/frame-1024.png
# Then:                    python3 tools/assets/gemrush-frame-polish.py /path/to/frame-1024.png /path/to/frame-1024-polished.png
# Measured in round 234: the alpha reduced to 624 px matches the 624 px frame at 42.8 dB; the polished copy is 53.9 KB as WebP at quality 90.
# Gem Rush cabinet frame (art lane, 2026-11-23): a gold 3D ring with a rounded profile and a ring of bulbs, rendered with Cycles
# as a transparent square. The CSS uses it as a 9-slice border-image, so the frame stretches to any width and keeps its corners.
#
# Run from the repo root:   blender -b --python tools/assets/gemrush-frame.py -- assets/machine/gemrush-frame.png
# Blender 4.0 (apt: blender). Deterministic: no random numbers, so a re-run gives the same picture.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/machine/gemrush-frame.png')

# ring geometry in scene units: the outer square is 2 * HALF wide
HALF = 1.0
T = 0.2                  # ring thickness; also the outer corner radius, so the 9-slice corner matches the slice
R_OUT = T
R_IN = 0.02              # the window inside stays nearly square (the reels have their own rounded corners)
BULBS = 0                # no baked bulbs: css/motion.css draws them as a dotted border, so they can flash (set 36 to bake them)


def sdf_rounded_box(px, py, bx, by, r):
    qx = abs(px) - (bx - r)
    qy = abs(py) - (by - r)
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - r


def boundary_at(theta, bx, by, r):
    """Distance from the centre to the rounded-box edge along angle theta (binary search on the signed distance)."""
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

N = 180


def arc_thetas(bx, by, r, n, fine=40000):
    """Angles that put the n outline points at equal arc length along the outer rounded box (CA: even angles gave ~4 facets per corner)."""
    ths = [2 * math.pi * i / fine for i in range(fine)]
    pts = [(boundary_at(t, bx, by, r) * math.cos(t), boundary_at(t, bx, by, r) * math.sin(t)) for t in ths]
    cum = [0.0]
    for i in range(1, fine + 1):
        a, b = pts[i - 1], pts[i % fine]
        cum.append(cum[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    total = cum[-1]
    out, j = [], 0
    for k in range(n):
        target = total * k / n
        while j < fine and cum[j + 1] < target:
            j += 1
        out.append(ths[j])
    return out


TH = arc_thetas(HALF, HALF, R_OUT, N)


def loop_at(bx, by, r, ths):
    pts = []
    for th in ths:
        s = boundary_at(th, bx, by, r)
        pts.append((s * math.cos(th), s * math.sin(th)))
    return pts


outer = loop_at(HALF, HALF, R_OUT, TH)
inner = loop_at(HALF - T, HALF - T, R_IN, TH)
mid = loop_at(HALF - T / 2, HALF - T / 2, (R_OUT + R_IN) / 2, TH)

# the flat ring: a quad strip between the outer and inner loops
mesh = bpy.data.meshes.new('GemRushRing')
bm = bmesh.new()
ov = [bm.verts.new((x, y, 0.0)) for x, y in outer]
iv = [bm.verts.new((x, y, 0.0)) for x, y in inner]
for i in range(N):
    j = (i + 1) % N
    bm.faces.new((ov[i], ov[j], iv[j], iv[i]))
bm.normal_update()
bm.to_mesh(mesh)
bm.free()
ring = bpy.data.objects.new('GemRushRing', mesh)
bpy.context.collection.objects.link(ring)
bpy.context.view_layer.objects.active = ring
ring.select_set(True)

# give the flat ring a depth, then round its edges: solidify, then bevel
solid = ring.modifiers.new('Solidify', 'SOLIDIFY')
solid.thickness = 0.12
solid.offset = 0.0
bevel = ring.modifiers.new('Bevel', 'BEVEL')
bevel.width = 0.045
bevel.segments = 5
bevel.limit_method = 'ANGLE'
bpy.ops.object.modifier_apply(modifier=solid.name)
bpy.ops.object.modifier_apply(modifier=bevel.name)
bpy.ops.object.shade_smooth()

gold = bpy.data.materials.new('GemRushGold')
gold.use_nodes = True
pbsdf = gold.node_tree.nodes['Principled BSDF']
pbsdf.inputs['Base Color'].default_value = (1.0, 0.62, 0.16, 1.0)
pbsdf.inputs['Metallic'].default_value = 1.0
pbsdf.inputs['Roughness'].default_value = 0.2
ring.data.materials.append(gold)

# the bulbs: small warm emitters on the middle of the ring, evenly spaced around the loop
bulb = bpy.data.materials.new('GemRushBulb')
bulb.use_nodes = True
bsdf = bulb.node_tree.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (1.0, 0.93, 0.7, 1.0)
bsdf.inputs['Emission Color'].default_value = (1.0, 0.9, 0.6, 1.0)
bsdf.inputs['Emission Strength'].default_value = 6.0
for k in range(BULBS):
    x, y = mid[k * N // BULBS]
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.042, segments=14, ring_count=8, location=(x, y, 0.12))
    b = bpy.context.active_object
    b.data.materials.append(bulb)
    bpy.ops.object.shade_smooth()

# a dark violet room with three soft lights: a warm key from the top left, a cool rim from the right and a faint fill
world = bpy.data.worlds.new('GemRushWorld')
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
    obj.rotation_euler = (0.0, 0.0, 0.0)
    return obj


key = area('Key', (-1.6, 1.9, 3.0), 3.0, 420, (1.0, 0.7, 0.36))
rim = area('Rim', (2.6, -1.4, 2.2), 2.0, 260, (0.62, 0.78, 1.0))
fill = area('Fill', (2.4, -2.2, 3.4), 4.0, 60, (1.0, 0.8, 0.5))
for light in (key, rim, fill):
    # aim each light at the ring
    direction = Vector((0.0, 0.0, 0.0)) - light.location
    light.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

cam_data = bpy.data.cameras.new('Camera')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = 2.1
cam = bpy.data.objects.new('Camera', cam_data)
cam.location = (0.0, 0.0, 8.0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 96
scene.cycles.use_denoising = False
# Standard, not the 4.0 default AgX: AgX washes saturated colour toward white
scene.view_settings.view_transform = 'Standard'
# 624 px (art lane, 2026-11-24; it was 480): the frame is drawn 24 CSS px wide, which is 72 device px on a 3x phone, and the slice
# (the ring's thickness in this picture, 46 px at 480) grows with the size to 60. 72 / 60 = 1.2 device px per image px, under the
# 1.25 limit of tools/playtest/machine-pixels.cjs (at 480 px it was 72 / 46 = 1.57). The composition is set by the camera, so only the size changes
scene.render.resolution_x = 1024
scene.render.resolution_y = 1024
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
