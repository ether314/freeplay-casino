# The Crash rocket, path-traced (art lane, 2026-12-23; the owner: "keep generating hyper realistic blender assets for the casino").
#
# Crash climbed a bare line. This is what rides it: an enamelled rocket with a red nose and fins, brass bands and a porthole, and its flame as a
# second picture so the page can make it flicker. js/crash-skin.js lays both on the end of the curve. Both point to the right.
#   assets/pieces/rocket.webp   480 x 320
#   assets/pieces/flame.webp    240 x 120, its hot end at the right edge, where it meets the nozzle
#
#   blender -b --python tools/assets/crash-rocket.py -- [--samples 128] [--out assets/pieces]
# Blender 4.0 (apt), Cycles on the CPU; needs python3-pil for the WebP.
import math
import os
import subprocess
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'pieces')))
SAMPLES = int(opt('--samples', '128'))


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def material(name, color, rough, metal=0.0, coat=0.0, emit=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.03
    if emit:
        b.inputs['Emission Color'].default_value = emit[0]
        b.inputs['Emission Strength'].default_value = emit[1]
    return m


def lathe(name, profile, mats, pick, segs=96):
    """A body of revolution about the x axis: `profile` is (x, radius) from tail to nose, `pick(x)` chooses the material of a band."""
    verts, faces, slots = [], [], []
    for x, r in profile:
        verts += [(x, r * math.cos(2 * math.pi * i / segs), r * math.sin(2 * math.pi * i / segs)) for i in range(segs)]
    for k in range(len(profile) - 1):
        a, b = k * segs, (k + 1) * segs
        for i in range(segs):
            faces.append((a + i, a + (i + 1) % segs, b + (i + 1) % segs, b + i))
            slots.append(pick((profile[k][0] + profile[k + 1][0]) / 2))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for m in mats:
        me.materials.append(m)
    for p, s in zip(me.polygons, slots):
        p.material_index = s
        p.use_smooth = True
    me.use_auto_smooth = True
    me.auto_smooth_angle = math.radians(45)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def torus(x, major, minor, mat, axis_x=True, loc=None, rot=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=96, minor_segments=16,
                                     location=loc or (x, 0, 0), rotation=rot or ((0, math.pi / 2, 0) if axis_x else (math.pi / 2, 0, 0)))
    o = bpy.context.object
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def fin(angle, mat, trim):
    """A swept fin in the plane at `angle` round the body."""
    outline = [(-0.55, 0.30), (-0.05, 0.34), (-0.50, 0.66), (-1.10, 0.92), (-1.30, 0.90), (-1.12, 0.30)]
    n = len(outline)
    t = 0.035
    verts = [(x, -t, r) for x, r in outline] + [(x, t, r) for x, r in outline]
    faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me = bpy.data.meshes.new('fin')
    me.from_pydata(verts, [], faces)
    me.update()
    me.materials.append(mat)
    o = bpy.data.objects.new('fin', me)
    bpy.context.collection.objects.link(o)
    bev = o.modifiers.new('bevel', 'BEVEL')
    bev.width, bev.segments = 0.028, 3
    o.rotation_euler = (angle, 0, 0)


def rocket():
    white = material('enamel', rgb('#eeeaf4'), 0.2, coat=1.0)
    red = material('red', rgb('#d8203c'), 0.18, coat=1.0)
    brass = material('brass', rgb('#f0c25a'), 0.2, metal=1.0)
    steel = material('steel', rgb('#6d6a75'), 0.34, metal=1.0)
    glass = material('port', rgb('#14325e'), 0.04, metal=0.6, coat=1.0, emit=(rgb('#2a7ad8'), 0.25))
    body = [(-1.12, 0.0), (-1.12, 0.29)]
    for i in range(1, 41):  # the belly swells a little past the middle and closes to the nose in an ogive
        x = -1.12 + 1.82 * i / 40
        body.append((x, 0.29 + 0.11 * math.sin(math.pi * min(1.0, (x + 1.12) / 2.0))))
    r0 = body[-1][1]
    for i in range(1, 33):
        u = i / 32
        body.append((0.70 + 0.66 * u, r0 * math.sqrt(max(0.0, 1 - u ** 2.1))))
    lathe('body', body, [white, red], lambda x: 1 if x > 0.70 else 0)
    torus(0.70, r0 + 0.004, 0.038, brass)
    torus(-0.86, 0.335, 0.032, brass)
    lathe('nozzle', [(-1.34, 0.0), (-1.34, 0.20), (-1.31, 0.235), (-1.12, 0.17)], [steel], lambda x: 0)
    torus(-1.325, 0.214, 0.022, brass)
    # nose tip
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=(1.355, 0, 0))
    bpy.context.object.data.materials.append(brass)
    bpy.ops.object.shade_smooth()
    # two fins in the picture plane and one turned down toward the camera
    for a in (0.0, math.pi, math.radians(122)):
        fin(a, red, brass)
    # the porthole faces the camera (-y)
    y = -0.40
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.165, location=(0.24, y + 0.05, 0.02))
    lens = bpy.context.object
    lens.scale = (1, 0.36, 1)
    lens.data.materials.append(glass)
    bpy.ops.object.shade_smooth()
    torus(0.24, 0.175, 0.038, brass, axis_x=False, loc=(0.24, y + 0.012, 0.02))
    for i in range(8):
        a = 2 * math.pi * (i + 0.5) / 8
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.014, location=(0.24 + 0.176 * math.cos(a), y - 0.026, 0.02 + 0.176 * math.sin(a)))
        bpy.context.object.data.materials.append(brass)


def flame():
    """A tongue of fire: nested teardrops of light, each clearer toward its edge and its tail, drawn by emission and transparency."""
    def shell(length, radius, color, power, density):
        m = bpy.data.materials.new('fire')
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial')
        em = nt.nodes.new('ShaderNodeEmission')
        em.inputs['Color'].default_value = rgb(color)
        em.inputs['Strength'].default_value = power
        clear = nt.nodes.new('ShaderNodeBsdfTransparent')
        mix = nt.nodes.new('ShaderNodeMixShader')
        lw = nt.nodes.new('ShaderNodeLayerWeight')
        lw.inputs['Blend'].default_value = 0.5
        attr = nt.nodes.new('ShaderNodeAttribute')
        attr.attribute_name = 'along'  # 1 at the nozzle, 0 at the tip of the tail
        noise = nt.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 3.2
        noise.inputs['Detail'].default_value = 3
        geo = nt.nodes.new('ShaderNodeNewGeometry')
        stretch = nt.nodes.new('ShaderNodeVectorMath')
        stretch.operation = 'MULTIPLY'
        stretch.inputs[1].default_value = (0.7, 2.6, 2.6)
        nt.links.new(geo.outputs['Position'], stretch.inputs[0])
        nt.links.new(stretch.outputs['Vector'], noise.inputs['Vector'])

        def mul(a, b):
            n = nt.nodes.new('ShaderNodeMath')
            n.operation = 'MULTIPLY'
            for i, v in enumerate((a, b)):
                if isinstance(v, (int, float)):
                    n.inputs[i].default_value = v
                else:
                    nt.links.new(v, n.inputs[i])
            return n.outputs['Value']

        inv = nt.nodes.new('ShaderNodeMath')
        inv.operation = 'SUBTRACT'
        inv.inputs[0].default_value = 1.0
        nt.links.new(lw.outputs['Facing'], inv.inputs[1])
        flicker = nt.nodes.new('ShaderNodeMapRange')
        flicker.inputs['From Min'].default_value = 0.3
        flicker.inputs['From Max'].default_value = 0.7
        flicker.inputs['To Min'].default_value = 0.35
        flicker.inputs['To Max'].default_value = 1.25
        nt.links.new(noise.outputs['Fac'], flicker.inputs['Value'])
        fac = mul(mul(inv.outputs['Value'], attr.outputs['Fac']), mul(flicker.outputs['Result'], density))
        nt.links.new(fac, mix.inputs['Fac'])
        nt.links.new(clear.outputs['BSDF'], mix.inputs[1])
        nt.links.new(em.outputs['Emission'], mix.inputs[2])
        nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
        # the teardrop: round at the nozzle (x = 1.2), drawn out to a point behind
        segs, rings = 64, 40
        verts, faces, along = [], [], []
        for k in range(rings + 1):
            u = k / rings  # 0 tail, 1 nozzle
            r = radius * (math.sin(math.pi * min(u * 0.72, 0.72)) if u < 0.82 else math.sin(math.pi * 0.5904) * max(0.0, math.cos((u - 0.82) / 0.18 * math.pi / 2)) ** 0.6)
            x = 1.2 - length * (1 - u)
            for i in range(segs):
                a = 2 * math.pi * i / segs
                verts.append((x, r * math.cos(a), r * math.sin(a)))
                along.append(u ** 0.9)
        for k in range(rings):
            a, b = k * segs, (k + 1) * segs
            faces += [(a + i, a + (i + 1) % segs, b + (i + 1) % segs, b + i) for i in range(segs)]
        me = bpy.data.meshes.new('flame')
        me.from_pydata(verts, [], faces)
        me.update()
        me.materials.append(m)
        for p in me.polygons:
            p.use_smooth = True
        att = me.attributes.new('along', 'FLOAT', 'POINT')
        att.data.foreach_set('value', along)
        o = bpy.data.objects.new('flame', me)
        bpy.context.collection.objects.link(o)

    shell(2.3, 0.50, '#ff5a14', 1.1, 0.8)
    shell(1.6, 0.34, '#ffb21e', 1.3, 1.3)
    shell(0.9, 0.20, '#fff3c4', 1.5, 2.2)


def sun(energy, elev, azim, color, angle=15.0):
    d = bpy.data.lights.new('s', 'SUN')
    d.energy, d.color, d.angle = energy, color, math.radians(angle)
    o = bpy.data.objects.new('s', d)
    bpy.context.collection.objects.link(o)
    e, a = math.radians(elev), math.radians(azim)
    at = Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))
    o.rotation_euler = (-at).to_track_quat('-Z', 'Y').to_euler()


def scene(w, h, width):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 8
    sc.cycles.transparent_max_bounces = 16
    sc.render.resolution_x, sc.render.resolution_y = w * 2, h * 2
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = width
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, -10, 0)
    co.rotation_euler = (math.pi / 2, 0, 0)
    sc.camera = co
    return sc


def render_rocket(path):
    sc = scene(480, 320, 2.9)
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, rgb('#4a1d5e')   # the screen's violet from below
    el[1].position, el[1].color = 1.0, rgb('#f4f0ff')
    for pos, col in ((0.3, '#8a3c86'), (0.55, '#d8a8c8')):
        e = el.new(pos)
        e.color = rgb(col)
    remap = nt.nodes.new('ShaderNodeMapRange')
    remap.inputs['From Min'].default_value = -1.0
    nt.links.new(sep.outputs['Z'], remap.inputs['Value'])
    nt.links.new(remap.outputs['Result'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.62
    rocket()
    sun(2.3, 50, -120, (1.0, 0.95, 0.88))
    sun(1.6, 18, 60, (1.0, 0.45, 0.75))    # pink rim from behind
    sun(0.8, -40, -60, (1.0, 0.6, 0.25))   # the flame's light on the tail
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def render_flame(path):
    sc = scene(240, 120, 2.4)
    flame()
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


FINISH = 'import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert("RGBA").resize((int(sys.argv[3]), int(sys.argv[4])), Image.LANCZOS).save(sys.argv[2], "WEBP", quality=90, method=6)\n'


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = bpy.app.tempdir or '/tmp/'
    for name, fn, w, h in (('rocket', render_rocket, 480, 320), ('flame', render_flame, 240, 120)):
        png = os.path.join(tmp, name + '.png')
        fn(png)
        dst = os.path.join(OUT, name + '.webp')
        subprocess.check_call(['/usr/bin/python3', '-I', '-c', FINISH, png, dst, str(w), str(h)])
        print('WROTE', dst, os.path.getsize(dst))


main()
