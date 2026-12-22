# The Lucky Wheel's rim, lamps and hub, modeled in Blender and seen from straight above (art lane, 2026-12-22). The slices and labels stay SVG
# (js/wheelart.js draws them from the odds); this picture lies over them: a turned brass rim with 24 lamps, a dark lip over the slices' edge and
# a brass hub cap. It turns with the wheel, so the light depends only on height (a ring of soft light all round), and no highlight has a side.
#
#   blender -b --python tools/assets/money-wheel-rim.py -- [--size 768] [--samples 64]
# Writes assets/wheel/rim.png (the master) and assets/wheel/rim.webp. Blender 4.0; needs cwebp.
# Scale: 1 Blender unit is the wheel's radius (100 units of the SVG's 200 unit box).
import math
import os
import subprocess
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SIZE = int(opt('--size', '768'))
SAMPLES = int(opt('--samples', '64'))
SEG = 240
BULBS = 24


def material(name, color, rough, metallic=0.0, emit=None, strength=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        # a lamp glows from its middle: the light falls off toward the glass's edge, so the dome still reads as a dome
        nt = m.node_tree
        facing = nt.nodes.new('ShaderNodeLayerWeight')
        facing.inputs['Blend'].default_value = 0.5
        mix = nt.nodes.new('ShaderNodeMapRange')
        mix.inputs['From Min'].default_value = 0.0
        mix.inputs['From Max'].default_value = 0.6
        mix.inputs['To Min'].default_value = strength
        mix.inputs['To Max'].default_value = strength * 0.12
        nt.links.new(facing.outputs['Facing'], mix.inputs['Value'])
        nt.links.new(mix.outputs['Result'], b.inputs['Emission Strength'])
        b.inputs['Emission Color'].default_value = (*emit, 1)
    return m


def lathe(name, profile, mats):
    """A ring turned from `profile`: (radius, height, material index of the band that starts here)."""
    verts, faces, slots = [], [], []
    n = len(profile)
    for i in range(SEG):
        a = math.tau * i / SEG
        for r, h, _ in profile:
            verts.append((r * math.sin(a), r * math.cos(a), h))
    for i in range(SEG):
        k = (i + 1) % SEG
        for j in range(n - 1):
            faces.append((i * n + j, i * n + j + 1, k * n + j + 1, k * n + j))
            slots.append(profile[j][2])
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for m in mats:
        me.materials.append(m)
    for p, s in zip(me.polygons, slots):
        p.material_index = s
        p.use_smooth = True
    me.use_auto_smooth = True
    me.auto_smooth_angle = math.radians(40)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def arc(r0, r1, h0, rise, steps, mat):
    """A rounded bead from r0 to r1 standing `rise` over h0."""
    return [(r0 + (r1 - r0) * t / steps, h0 + rise * math.sin(math.pi * t / steps) ** 0.75, mat) for t in range(steps + 1)]


def world(scene):
    w = bpy.data.worlds.new('ring-light')
    scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    coord = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    bg = nt.nodes.new('ShaderNodeBackground')
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(coord.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], ramp.inputs[0])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    nt.links.new(bg.outputs[0], out.inputs['Surface'])
    cr = ramp.color_ramp
    stops = [(0.0, (0.10, 0.07, 0.05)), (0.30, (0.06, 0.04, 0.03)), (0.52, (0.55, 0.42, 0.30)), (0.62, (2.6, 2.3, 1.9)),
             (0.70, (0.22, 0.17, 0.13)), (0.86, (0.30, 0.25, 0.20)), (0.95, (1.3, 1.2, 1.05)), (1.0, (0.9, 0.85, 0.8))]
    while len(cr.elements) < len(stops):
        cr.elements.new(0.5)
    for el, (pos, col) in zip(cr.elements, stops):
        el.position = pos
        el.color = (*col, 1)


bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
brass = material('brass', (0.86, 0.58, 0.20), 0.20, metallic=1.0)
brass_dull = material('brass-satin', (0.70, 0.45, 0.14), 0.34, metallic=1.0)
lacquer = material('lip', (0.014, 0.006, 0.002), 0.45)
lit = material('lamp-lit', (0.55, 0.45, 0.25), 0.06, emit=(1.0, 0.82, 0.45), strength=3.6, coat=1.0)
dim = material('lamp-dim', (0.45, 0.16, 0.01), 0.04, emit=(1.0, 0.42, 0.04), strength=0.30, coat=1.0)
MATS = [brass, brass_dull, lacquer]

# the rim: a dark lip over the slices' outer edge (0.84), a small brass bead, the satin band that carries the lamps, a fat outer bead
rim = [(0.836, 0.000, 2), (0.842, 0.030, 2), (0.866, 0.034, 0)]
rim += arc(0.866, 0.892, 0.034, 0.034, 10, 0)[1:]
# the band the lamps sit on is rounded across, so the ring of light lies along it as a bright band, as on turned brass
rim += arc(0.892, 0.972, 0.030, 0.040, 16, 0)
rim += arc(0.972, 1.000, 0.020, 0.052, 10, 0)
lathe('rim', rim, MATS)

# a row of small studs round the outer bead
for i in range(BULBS * 5):
    a = math.tau * (i + 0.5) / (BULBS * 5)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0072, segments=16, ring_count=8, location=(0.986 * math.sin(a), 0.986 * math.cos(a), 0.072))
    bpy.context.object.data.materials.append(brass)
    bpy.ops.object.shade_smooth()

# the lamps in their brass cups
for i in range(BULBS):
    a = math.tau * i / BULBS
    x, y = 0.932 * math.sin(a), 0.932 * math.cos(a)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.030, minor_radius=0.008, major_segments=40, minor_segments=12, location=(x, y, 0.072))
    bpy.context.object.data.materials.append(brass)
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.026, segments=32, ring_count=16, location=(x, y, 0.070))
    o = bpy.context.object
    o.scale.z = 0.95
    o.data.materials.append(lit if i % 2 == 0 else dim)
    bpy.ops.object.shade_smooth()

# the hub: one large domed cap in satin brass (rough enough that the ring of light reads as a soft shade, not as rings), a groove and a bead
hub_brass = material('hub-brass', (1.0, 0.76, 0.32), 0.24, metallic=1.0)
hub = [(0.118 * math.sin(t / 24 * 1.25), 0.045 + 0.150 * math.cos(t / 24 * 1.25), 1) for t in range(25)]
hub += [(0.120, 0.050, 2), (0.127, 0.050, 0)]
hub += arc(0.127, 0.170, 0.034, 0.048, 14, 0)[1:]
hub += [(0.176, 0.000, 2)]
lathe('hub', hub, [brass, hub_brass, lacquer])

world(s)
# one soft lamp straight over the axle: the polished cap gets a highlight at its crown, which stays put as the wheel turns
lamp = bpy.data.lights.new('over-the-axle', 'AREA')
lamp.shape, lamp.size, lamp.energy, lamp.color = 'DISK', 0.34, 3.0, (1.0, 0.96, 0.88)
lamp_ob = bpy.data.objects.new('over-the-axle', lamp)
lamp_ob.location = (0, 0, 0.75)
s.collection.objects.link(lamp_ob)
cam_data = bpy.data.cameras.new('top')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = 2.0
cam = bpy.data.objects.new('top', cam_data)
cam.location = (0, 0, 5)
s.collection.objects.link(cam)
s.camera = cam
s.render.engine = 'CYCLES'
s.cycles.device = 'CPU'
s.cycles.samples = SAMPLES
s.cycles.use_denoising = False
s.render.film_transparent = True
s.view_settings.view_transform = 'Filmic'
s.view_settings.look = 'Medium High Contrast'
s.render.resolution_x = s.render.resolution_y = SIZE * 2
s.render.image_settings.file_format = 'PNG'
s.render.image_settings.color_mode = 'RGBA'
out = os.path.join(ROOT, 'assets', 'wheel', 'rim.png')
s.render.filepath = out
bpy.ops.render.render(write_still=True)
img = bpy.data.images.load(out)
img.scale(SIZE, SIZE)
img.filepath_raw = out
img.file_format = 'PNG'
img.save()
webp = out[:-4] + '.webp'
subprocess.run(['cwebp', '-quiet', '-near_lossless', '20', '-m', '6', out, '-o', webp], check=True)
print('wrote', os.path.relpath(webp, ROOT), os.path.getsize(webp), 'bytes', flush=True)
