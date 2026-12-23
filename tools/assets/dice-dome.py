# Sic Bo's dice dome, path-traced (art lane, 2026-12-23; the owner: "keep generating hyper realistic blender assets for the casino").
#
# Real Sic Bo is shaken under a glass cover. This models a long tray to hold the three dice in their row (black velvet floor, a polished brass
# rim, a lacquered skirt on the felt) and the glass vault over it, and renders them as two pictures that css/sicbo.css lays behind and in front
# of the dice:
#   assets/table/dome-tray.webp    the tray and the shadow it throws on the felt;
#   assets/table/dome-glass.webp   only the light the glass gives back (reflections and the bright edge), transparent everywhere else.
# The camera is orthographic at the same 58 degrees the resting dice are shot at (tools/assets/casino-die.py), and one Blender unit is 100 page
# pixels at the size the dome is designed for: a 272 by 84 px row of three dice.
#
#   blender -b --python tools/assets/dice-dome.py -- [--samples 128] [--out assets/table]
# Blender 4.0 (apt), Cycles on the CPU; needs python3-pil for the WebP.
import math
import os
import subprocess
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'table')))
SAMPLES = int(opt('--samples', '128'))

W, H = 304, 124          # the pictures' size in page pixels
TOP = 60.0               # how far below the picture's top edge the centre of the tray floor sits
SCALE, SS = 2, 1.5       # the pictures are written at 2x, rendered 1.5 times larger again
U = 0.01
PITCH = math.radians(58)
FLOOR, RIM = 44.0, 58.0  # the floor's and the rim's distance from the tray's centre line
HALF_LINE = 89.0         # half the centre line: the tray is a stadium, 2 * (HALF_LINE + RIM) wide


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def contour(r, per_px=0.5):
    """Points round the stadium at distance `r` from the centre line: the same count for every r, so rings join into quads."""
    n_line, n_arc = int(2 * HALF_LINE * per_px), int(math.pi * RIM * per_px)
    pts = []
    for i in range(n_line):  # the near side, left to right
        pts.append((-HALF_LINE + 2 * HALF_LINE * i / n_line, -r))
    for i in range(n_arc):
        a = -math.pi / 2 + math.pi * i / n_arc
        pts.append((HALF_LINE + r * math.cos(a), r * math.sin(a)))
    for i in range(n_line):
        pts.append((HALF_LINE - 2 * HALF_LINE * i / n_line, r))
    for i in range(n_arc):
        a = math.pi / 2 + math.pi * i / n_arc
        pts.append((-HALF_LINE + r * math.cos(a), r * math.sin(a)))
    return pts


def loft(name, profile, mat, smooth=True):
    """A surface swept round the stadium through `profile`, a list of (distance from the centre line, height), in page pixels."""
    rings = [[(x * U, y * U, z * U) for x, y in contour(r)] for r, z in profile]
    n = len(rings[0])
    verts = [v for ring in rings for v in ring]
    faces = []
    for k in range(len(rings) - 1):
        a, b = k * n, (k + 1) * n
        faces += [(a + i, a + (i + 1) % n, b + (i + 1) % n, b + i) for i in range(n)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = smooth
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def bead(r, z, radius, a0=0.0, a1=math.pi, n=20):
    """A half-round moulding's profile: from the outside (distance r + radius) over the top to the inside."""
    return [(r + radius * math.cos(a0 + (a1 - a0) * i / n), z + radius * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def material(name, color, rough, metal=0.0, coat=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.04
    b.inputs['Specular IOR Level'].default_value = spec
    return m


def speckle(m, scale, strength, distance):
    """Fine grain: the velvet's pile, or the faint waviness of polished brass."""
    nt = m.node_tree
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 2.0
    nt.links.new(geo.outputs['Position'], noise.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    bump.inputs['Distance'].default_value = distance
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], nt.nodes['Principled BSDF'].inputs['Normal'])
    return noise


def tray():
    velvet = material('velvet', rgb('#0e0913'), 1.0, spec=0.03)
    b = velvet.node_tree.nodes['Principled BSDF']
    b.inputs['Sheen Weight'].default_value = 0.25
    b.inputs['Sheen Roughness'].default_value = 0.35
    b.inputs['Sheen Tint'].default_value = rgb('#6d4a86')
    speckle(velvet, 120.0, 0.9, 0.02)
    brass = material('brass', rgb('#e3b95c'), 0.19, metal=1.0)
    speckle(brass, 9.0, 0.06, 0.02)
    lacquer = material('lacquer', rgb('#2b0d0c'), 0.28, coat=1.0)
    loft('floor', [(0.02, 0.0), (FLOOR - 16, 0.0), (FLOOR - 6, 0.0), (FLOOR, 0.0)], velvet, smooth=False)
    # the step up to the rim, a fine brass wire, the fat bead the glass sits behind, the skirt and a foot bead on the felt
    loft('wall', [(FLOOR, 0.0), (FLOOR + 0.4, 4.5)], brass)
    loft('wire', bead(FLOOR + 1.8, 4.5, 1.6, math.pi, 0.0), brass)
    loft('rim', [(FLOOR + 3.4, 4.0)] + bead(RIM - 5.6, 3.6, 5.6, math.pi, 0.0), brass)
    loft('skirt', [(RIM, 3.6), (RIM - 0.8, -3.0), (RIM - 0.4, -11.0)], lacquer)
    loft('foot', [(RIM - 1.0, -9.0)] + bead(RIM - 0.4, -10.4, 2.4, math.pi / 2, -math.pi / 2), brass)


def glass():
    m = material('glass', (1.0, 1.0, 1.0, 1.0), 0.05)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Transmission Weight'].default_value = 1.0
    b.inputs['IOR'].default_value = 1.5
    # the vault: a rounded shoulder over almost upright walls, its foot just inside the brass rim
    top, foot, n_pow, steps = 62.0, 7.0, 2.5, 40
    prof = []
    for i in range(steps + 1):
        a = math.pi / 2 * i / steps
        r = (FLOOR + 2.5) * math.cos(a) ** (2 / n_pow)
        z = foot + top * math.sin(a) ** (2 / n_pow)
        prof.append((max(r, 0.02), z))
    outer = loft('dome', prof, m)
    # the two sides meet along the crown: weld them, or the seam is mirrored as a rod lying across the glass
    bm = bmesh.new()
    bm.from_mesh(outer.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.06 * U)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.01 * U)
    bm.to_mesh(outer.data)
    bm.free()
    for p in outer.data.polygons:
        p.use_smooth = True
    mod = outer.modifiers.new('wall', 'SOLIDIFY')
    mod.thickness = 2.2 * U
    mod.offset = 0.0


def sun(name, energy, angle, elev, azim, color):
    d = bpy.data.lights.new(name, 'SUN')
    d.energy, d.angle, d.color = energy, math.radians(angle), color
    o = bpy.data.objects.new(name, d)
    bpy.context.collection.objects.link(o)
    e, a = math.radians(elev), math.radians(azim)
    at = Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))
    o.rotation_euler = (-at).to_track_quat('-Z', 'Y').to_euler()


def softbox(name, loc, sx, sy, energy, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'AREA')
    d.shape, d.size, d.size_y, d.energy, d.color = 'RECTANGLE', sx, sy, energy, color
    o = bpy.data.objects.new(name, d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    return o


def scene(for_glass):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False  # this Blender build has no OpenImageDenoise: the samples carry it
    sc.cycles.sample_clamp_indirect = 8
    sc.render.resolution_x = int(W * SCALE * SS)
    sc.render.resolution_y = int(H * SCALE * SS)
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard' if for_glass else 'Filmic'
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = W * U
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    sc.camera = co
    # aim at the spot on the floor that belongs in the middle of the picture
    target = Vector((0, -(H / 2 - TOP) / math.sin(PITCH) * U, 0))
    co.location = target + Vector((0, -math.cos(PITCH), math.sin(PITCH))) * 12
    co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    # a warm room, brighter overhead: what the brass mirrors and what lights the glass's edges
    geo = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Generated'], sep.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, rgb('#2a1c14')
    el[1].position, el[1].color = 1.0, rgb('#fff6e8')
    for pos, col in ((0.18, '#6a4c34'), (0.42, '#c9a67c'), (0.7, '#8f8790')):
        e = el.new(pos)
        e.color = rgb(col)
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.7
    return sc


def render_tray(path):
    sc = scene(False)
    tray()
    bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, -12.9 * U))
    bpy.context.object.is_shadow_catcher = True
    sun('key', 2.6, 14.0, 52, 128, (1.0, 0.95, 0.86))
    sun('fill', 0.6, 40.0, 30, -30, (0.86, 0.9, 1.0))
    softbox('left', (-2.6, -0.6, 1.8), 1.6, 0.9, 26)
    softbox('back', (0.6, 2.4, 1.3), 3.0, 0.35, 22, (1.0, 0.9, 0.75))
    softbox('front', (0.9, -2.6, 0.9), 2.2, 0.3, 9)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def room(sc):
    """What the glass mirrors: a dark room with a few soft-edged lit patches, placed where the vault's shoulders and ends pick them up. The
    flat top mirrors nothing, so no veil lies over the dice. The camera sees black, so what comes out is only the light the glass adds."""
    nt = sc.world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])

    def math_node(op, a, b=None):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = op
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs['Value']

    az = math_node('ARCTAN2', sep.outputs['Y'], sep.outputs['X'])
    el = math_node('ARCSINE', sep.outputs['Z'])

    def falloff(delta, width):
        t = math_node('POWER', math_node('DIVIDE', math_node('ABSOLUTE', delta), math.radians(width)), 4.0)
        return math_node('POWER', 2.718, math_node('MULTIPLY', t, -1.0))

    total = None
    # (azimuth, elevation, half-width across, half-height, strength, colour); azimuth 90 is away from the camera, 180 to its left
    for az0, el0, waz, wel, power, color in (
        (90, -34, 62, 5, 0.85, (1.0, 0.93, 0.82)),   # the long glint on the far shoulder
        (146, 30, 17, 13, 1.0, (1.0, 0.97, 0.93)),   # a window, on the left end
        (28, 16, 9, 16, 0.55, (0.84, 0.9, 1.0)),     # a cool slip on the right end
    ):
        d = math_node('SUBTRACT', az, math.radians(az0))
        d = math_node('ARCTAN2', math_node('SINE', d), math_node('COSINE', d))
        f = math_node('MULTIPLY', falloff(d, waz), falloff(math_node('SUBTRACT', el, math.radians(el0)), wel))
        em = nt.nodes.new('ShaderNodeEmission')
        em.inputs['Color'].default_value = (*color, 1)
        nt.links.new(math_node('MULTIPLY', f, power * 3.0), em.inputs['Strength'])
        total = em.outputs['Emission'] if total is None else add(nt, total, em.outputs['Emission'])
    # a faint warm horizon all round: the grazing edges mirror it, which is what draws the vault's outline
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = rgb('#d8b993')
    nt.links.new(math_node('MULTIPLY', falloff(math_node('ADD', el, math.radians(35)), 38), 0.36), em.inputs['Strength'])
    total = add(nt, total, em.outputs['Emission'])
    black = nt.nodes.new('ShaderNodeBackground')
    black.inputs['Color'].default_value = (0, 0, 0, 1)
    lp = nt.nodes.new('ShaderNodeLightPath')
    mix = nt.nodes.new('ShaderNodeMixShader')
    # reflections only: a ray that went through the glass counts as glossy too, and would carry the patches down over the dice as a veil
    only = math_node('SUBTRACT', 1.0, lp.outputs['Is Transmission Ray'])
    nt.links.new(math_node('MULTIPLY', lp.outputs['Is Glossy Ray'], only), mix.inputs['Fac'])
    nt.links.new(black.outputs['Background'], mix.inputs[1])
    nt.links.new(total, mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])


def add(nt, a, b):
    n = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(a, n.inputs[0])
    nt.links.new(b, n.inputs[1])
    return n.outputs['Shader']


def render_glass(path):
    sc = scene(True)
    glass()
    sc.render.film_transparent = False
    room(sc)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


# The PNGs become WebP with the system Python's PIL (Blender's own Python has none). The glass render is light on black: its brightness becomes
# the alpha and the colour is divided back out, so laying it over the dice adds the reflections and hides nothing else.
FINISH = r'''
import sys
from PIL import Image, ImageChops
src, dst, size, kind = sys.argv[1], sys.argv[2], (int(sys.argv[3]), int(sys.argv[4])), sys.argv[5]
im = Image.open(src).convert('RGBA').resize(size, Image.LANCZOS)
if kind == 'tray':
    # the soft lamps' shadow runs past the picture: fade it out before the edge, so no straight cut shows on the felt; the tray itself is opaque
    w, h = im.size
    alpha = im.getchannel('A').load()
    for y in range(h):
        for x in range(w):
            a = alpha[x, y]
            if a < 250:
                k = min(1.0, min(x, y, w - 1 - x, h - 1 - y) / 18.0)
                v = int(a * k)
                alpha[x, y] = v if v > 4 else 0
    a2 = Image.new('L', im.size)
    a2.putdata([alpha[x, y] for y in range(h) for x in range(w)])
    im.putalpha(a2)
if kind == 'glass':
    px = []
    for r, g, b, _ in im.getdata():
        a = max(r, g, b)
        a = 0 if a < 5 else a
        px.append((min(255, r * 255 // a), min(255, g * 255 // a), min(255, b * 255 // a), min(215, int(a * 1.1))) if a else (255, 255, 255, 0))
    im.putdata(px)
im.save(dst, 'WEBP', quality=90, method=6)
'''


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = bpy.app.tempdir or '/tmp/'
    for kind, fn in (('tray', render_tray), ('glass', render_glass)):
        png = os.path.join(tmp, f'dome-{kind}.png')
        fn(png)
        dst = os.path.join(OUT, f'dome-{kind}.webp')
        subprocess.check_call(['/usr/bin/python3', '-I', '-c', FINISH, png, dst, str(W * SCALE), str(H * SCALE), kind])
        print('WROTE', dst, os.path.getsize(dst))


main()
