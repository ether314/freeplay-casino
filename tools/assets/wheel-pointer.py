# Lucky Wheel's pointer (art lane, 2026-12-14; item 2 of the queue after Roulette and Craps, "a pointer modeled in Blender").
#
# A brass teardrop flapper with a ruby cabochon set in a bezel, seen from the front with its tip down, rendered with a transparent background.
# The game draws it over the top of the wheel's rim (css/wheelstage.css); the tip is the point the wheel's result is read at.
#
# Run from the repo root:
#   blender -b --python tools/assets/wheel-pointer.py -- <work dir> [--samples 96] [--scale 100]
#   python3 -I tools/assets/wheel-pointer-webp.py <work dir>
# Output: <work dir>/wheel-pointer.png (256 x 384, transparent) -> assets/wheel/pointer.webp (128 x 192). Blender 4.0 (apt), Cycles on the CPU, fixed seed.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WORK = os.path.abspath(argv[0])
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
SAMPLES = int(opt('--samples', '96'))
SCALE = int(opt('--scale', '100'))
os.makedirs(WORK, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.seed = 11
sc.cycles.use_denoising = False
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.006
sc.cycles.max_bounces = 8
sc.cycles.transmission_bounces = 8
sc.render.resolution_x, sc.render.resolution_y = 256, 384
sc.render.resolution_percentage = SCALE
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'None'


def mat(name, base, metallic, rough, **extra):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = base
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    for k, v in extra.items():
        b.inputs[k.replace('_', ' ')].default_value = v
    return m


BRASS = mat('brass', (0.92, 0.62, 0.20, 1), 1.0, 0.24)
RUBY = mat('ruby', (0.85, 0.02, 0.06, 1), 0.0, 0.04, Transmission_Weight=0.85, IOR=1.55, Coat_Weight=1.0, Coat_Roughness=0.02)

# ---- the body: a teardrop, round at the top (centre 0,0.5, radius 1) and tapering to a tip at (0,-1.5) ----
R, CZ, TIP = 1.0, 0.5, -1.5
pts = [(0.0, TIP)]
for k in range(0, 61):                     # the arc runs from -30 degrees (the right tangent point) over the top to 210 (the left one)
    a = math.radians(-30 + 240 * k / 60)
    pts.append((R * math.cos(a), CZ + R * math.sin(a)))
bm = bmesh.new()
vs = [bm.verts.new((x, 0.0, z)) for x, z in pts]
bm.faces.new(vs)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
ext = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
verts = [v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)]
bmesh.ops.translate(bm, vec=(0, 0.34, 0), verts=verts)
me = bpy.data.meshes.new('body')
bm.to_mesh(me)
bm.free()
body = bpy.data.objects.new('body', me)
bpy.context.collection.objects.link(body)
body.location = (0, -0.17, 0)
bev = body.modifiers.new('bevel', 'BEVEL')
bev.width = 0.085
bev.segments = 6
bev.limit_method = 'ANGLE'
bev.angle_limit = math.radians(25)
body.data.materials.append(BRASS)
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.shade_smooth()

# a raised rim just inside the edge, so the face is not one flat plate
rim = bpy.data.objects.new('rim', bpy.data.meshes.new('rim'))
bpy.context.collection.objects.link(rim)
bm = bmesh.new()
inner = [(x * 0.80, (z - CZ) * 0.80 + CZ + (0.0 if z > TIP else 0.30)) for x, z in pts]
inner[0] = (0.0, TIP + 0.42)
outer = [(x * 0.90, (z - CZ) * 0.90 + CZ + (0.0 if z > TIP else 0.14)) for x, z in pts]
outer[0] = (0.0, TIP + 0.20)
ov = [bm.verts.new((x, -0.17, z)) for x, z in outer]
iv = [bm.verts.new((x, -0.17, z)) for x, z in inner]
for k in range(len(pts)):
    j = (k + 1) % len(pts)
    bm.faces.new((ov[k], ov[j], iv[j], iv[k]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
ext = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
verts = [v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)]
bmesh.ops.translate(bm, vec=(0, -0.07, 0), verts=verts)
bm.to_mesh(rim.data)
bm.free()
rb = rim.modifiers.new('bevel', 'BEVEL')
rb.width = 0.03
rb.segments = 3
rim.data.materials.append(BRASS)
bpy.context.view_layer.objects.active = rim
rim.select_set(True)
bpy.ops.object.shade_smooth()

# ---- the bezel and the ruby ----
bpy.ops.mesh.primitive_torus_add(major_radius=0.50, minor_radius=0.115, major_segments=64, minor_segments=24, location=(0, -0.30, CZ + 0.05), rotation=(math.pi / 2, 0, 0))
bezel = bpy.context.object
bezel.scale = (1, 1, 0.8)
bezel.data.materials.append(BRASS)
bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, segments=64, ring_count=32, location=(0, -0.22, CZ + 0.05))
ruby = bpy.context.object
ruby.scale = (1, 0.55, 1)
ruby.data.materials.append(RUBY)
bpy.ops.object.shade_smooth()

# ---- camera: orthographic, straight at the face ----
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
bpy.context.collection.objects.link(cam)
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 3.5
cam.location = (0, -12, -0.05)
cam.rotation_euler = (math.pi / 2, 0, 0)
sc.camera = cam


def area(name, size, size_y, energy, color, loc, look=(0, 0, 0)):
    o = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA'))
    bpy.context.collection.objects.link(o)
    o.data.shape = 'RECTANGLE'
    o.data.size, o.data.size_y = size, size_y
    o.data.energy = energy
    o.data.color = color
    o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


# brass needs something bright and something dark to reflect: a big softbox up and left, a strip on the right, and a dim warm floor
area('softbox', 6, 5, 1100, (1.0, 0.96, 0.88), (-5.0, -8.0, 6.0))
area('strip', 1.2, 7, 500, (0.80, 0.90, 1.0), (6.5, -5.0, 1.0))
area('floor', 8, 3, 160, (1.0, 0.78, 0.55), (0, -6.0, -6.5))
w = bpy.data.worlds.new('w')
sc.world = w
w.use_nodes = True
nt = w.node_tree
bg = nt.nodes['Background']
tc = nt.nodes.new('ShaderNodeTexCoord')
grad = nt.nodes.new('ShaderNodeTexGradient')
grad.gradient_type = 'LINEAR'
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
comb = nt.nodes.new('ShaderNodeCombineXYZ')
nt.links.new(sep.outputs['Z'], comb.inputs['X'])
nt.links.new(comb.outputs['Vector'], grad.inputs['Vector'])
ramp = nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color = (0.05, 0.03, 0.04, 1)
ramp.color_ramp.elements[1].color = (0.85, 0.82, 0.90, 1)
nt.links.new(grad.outputs['Fac'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.9

sc.render.filepath = os.path.join(WORK, 'wheel-pointer.png')
bpy.ops.render.render(write_still=True)
print('wrote', sc.render.filepath)
