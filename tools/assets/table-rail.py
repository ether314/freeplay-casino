# The casino table rails, path-traced (art lane, 2026-12-23; the owner: "keep generating hyper realistic blender assets for the casino").
#
# Every felt stage in the game drew its rail with CSS gradients and a dashed line. These are modeled rails, seen from straight above: a padded
# leather armrest with real stitches, brass piping and lacquered mahogany, and for Craps the wall of rubber pyramids the dice are thrown against.
# Each is one square picture cut nine ways by css/feltskin.css (`border-image`): the four corners are drawn as they are and the four middle
# pieces repeat. So everything along an edge (grain, stitches, pyramids) repeats exactly every MIDDLE pixels, and the lights are suns and a sky,
# which light an edge the same all the way along. The felt side is a shadow catcher: the picture carries only the shadow the rail throws, and the
# page's own felt shows through it.
#
#   blender -b --python tools/assets/table-rail.py -- [--only rail] [--samples 96] [--out assets/table]
# Writes rail.webp and rail-craps.webp (768 px, slice 192). Blender 4.0 (apt), Cycles on the CPU; needs python3-pil for the WebP.
import math
import os
import subprocess
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.abspath(opt('--out', os.path.join(ROOT, 'assets', 'table')))
ONLY = opt('--only', '')
SAMPLES = int(opt('--samples', '96'))

SIZE, SLICE = 768, 192        # the picture and its corner pieces, in its own pixels (css/feltskin.css draws them at a quarter of this)
MIDDLE = SIZE - 2 * SLICE     # the piece that repeats
INSET, OUTER = 2.0, 184.0     # the rail's outer edge: in from the picture's edge, and its corner radius
U = 0.01                      # one picture pixel in Blender units
STEP = 1.0                    # mesh resolution in pixels, along the rail and across it


def rgb(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


# ---------------------------------------------------------------- the path round the table
def path(width):
    """Samples of the outer edge, clockwise on screen: (x, y, inward normal x, y, s). `s` runs along the rail; a corner's share of it is
    stretched or squeezed so that the whole way round is a whole number of MIDDLE lengths, and the pattern closes on itself."""
    lo, hi = INSET + OUTER, SIZE - INSET - OUTER
    straight = hi - lo
    arc_true = math.pi / 2 * (OUTER - width / 2)
    total = round((4 * straight + 4 * arc_true) / MIDDLE) * MIDDLE
    arc_s = (total - 4 * straight) / 4
    out, s = [], 0.0

    def line(a, b, n):
        nonlocal s
        count = int(round(straight / STEP))
        for i in range(count):
            f = i / count
            out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, n[0], n[1], s + straight * f))
        s += straight

    def arc(c, a0):
        nonlocal s
        count = int(round(math.pi / 2 * OUTER / STEP))
        for i in range(count):
            f = i / count
            a = a0 + math.pi / 2 * f
            out.append((c[0] + OUTER * math.cos(a), c[1] + OUTER * math.sin(a), -math.cos(a), -math.sin(a), s + arc_s * f))
        s += arc_s

    top, bottom = INSET, SIZE - INSET
    line((lo, top), (hi, top), (0, 1))
    arc((hi, lo), -math.pi / 2)
    line((bottom, lo), (bottom, hi), (-1, 0))
    arc((hi, hi), 0)
    line((hi, bottom), (lo, bottom), (0, -1))
    arc((lo, hi), math.pi / 2)
    line((top, hi), (top, lo), (1, 0))
    arc((lo, lo), math.pi)
    return out, total


def world(x, y, z):
    return ((x - SIZE / 2) * U, (SIZE / 2 - y) * U, z * U)


def periodic(s, t, z):
    """The texture coordinate: a circle whose way round is MIDDLE pixels, so any noise on it repeats exactly with the middle piece."""
    r = MIDDLE * U / (2 * math.pi)
    a = 2 * math.pi * s / MIDDLE
    return (r * math.cos(a), r * math.sin(a), t * U + z * U)


def mesh_from(name, verts, faces, slots, coords, mats, smooth):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for m in mats:
        me.materials.append(m)
    for p, slot in zip(me.polygons, slots):
        p.material_index = slot
        p.use_smooth = slot in smooth
    att = me.attributes.new('uvp', 'FLOAT_VECTOR', 'POINT')
    att.data.foreach_set('vector', [v for c in coords for v in c])
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def sweep(width, profile, mats, smooth):
    """The rail: `profile(t, s)` gives (height, material) at `t` pixels in from the outer edge and `s` along the rail."""
    pts, _ = path(width)
    m = int(round(width / STEP))
    verts, coords, faces, slots = [], [], [], []
    for x, y, nx, ny, s in pts:
        for j in range(m + 1):
            t = width * j / m
            z, _slot = profile(t, s)
            verts.append(world(x + nx * t, y + ny * t, z))
            coords.append(periodic(s, t, 0))
    n, row = len(pts), m + 1
    for i in range(n):
        k = (i + 1) % n
        s_mid = pts[i][4]
        for j in range(m):
            faces.append((i * row + j, i * row + j + 1, k * row + j + 1, k * row + j))
            slots.append(profile(width * (j + 0.5) / m, s_mid)[1])
    return mesh_from('rail', verts, faces, slots, coords, mats, smooth)


def stitches(width, t, z, mat, every=32.0, length=19.0):
    """Waxed thread: short rounded stitches, every one of them `every` pixels further along."""
    pts, total = path(width)
    me = bpy.data.meshes.new('stitch')
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    at = [p[4] for p in pts]
    import bisect
    for k in range(int(total // every)):
        s = k * every + every / 2
        i = max(0, bisect.bisect_right(at, s) - 1)
        x, y, nx, ny, _ = pts[i]
        o = bpy.data.objects.new('stitch', me)
        o.location = world(x + nx * t, y + ny * t, z)
        o.scale = (length / 2 * U, 2.1 * U, 1.8 * U)
        o.rotation_euler = (0, 0, math.atan2(-nx, -ny) + math.radians(7))
        bpy.context.collection.objects.link(o)


# ---------------------------------------------------------------- materials
def material(name, color, rough, metal=0.0, coat=0.0, coat_rough=0.05, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = coat_rough
    b.inputs['Specular IOR Level'].default_value = spec
    return m, nt, b


def coords_node(nt, scale=(1, 1, 1)):
    att = nt.nodes.new('ShaderNodeAttribute')
    att.attribute_name = 'uvp'
    mul = nt.nodes.new('ShaderNodeVectorMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = scale
    nt.links.new(att.outputs['Vector'], mul.inputs[0])
    return mul.outputs['Vector']


def ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB')
    el = r.color_ramp.elements
    el[0].position, el[0].color = stops[0]
    el[1].position, el[1].color = stops[-1]
    for pos, col in stops[1:-1]:
        e = el.new(pos)
        e.color = col
    nt.links.new(fac, r.inputs['Fac'])
    return r.outputs['Color']


def noise(nt, vec, scale, detail=4.0, rough=0.55):
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = rough
    nt.links.new(vec, n.inputs['Vector'])
    return n.outputs['Fac']


def bump(nt, bsdf, height, strength, distance, normal=None):
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    b.inputs['Distance'].default_value = distance
    nt.links.new(height, b.inputs['Height'])
    if normal:
        nt.links.new(normal, b.inputs['Normal'])
    nt.links.new(b.outputs['Normal'], bsdf.inputs['Normal'])
    return b.outputs['Normal']


def leather():
    m, nt, b = material('leather', rgb('#4a1f14'), 0.46, coat=0.18, coat_rough=0.3, spec=0.4)
    vec = coords_node(nt)
    nt.links.new(ramp(nt, noise(nt, vec, 3.2, 6.0, 0.65), [(0.30, rgb('#2e100b')), (0.54, rgb('#461c13')), (0.76, rgb('#5c2a1b'))]), b.inputs['Base Color'])
    # the hide's pebbled grain: cells a few pixels across, with finer creases inside them
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 23.0
    nt.links.new(vec, vor.inputs['Vector'])
    clamp = nt.nodes.new('ShaderNodeMapRange')
    clamp.inputs['From Max'].default_value = 0.34
    nt.links.new(vor.outputs['Distance'], clamp.inputs['Value'])
    n1 = bump(nt, b, clamp.outputs['Result'], 0.38, 0.012)
    n2 = bump(nt, b, noise(nt, vec, 6.0, 4.0), 0.30, 0.05, n1)  # the soft rumple of a stuffed hide
    bump(nt, b, noise(nt, vec, 52.0, 3.0), 0.22, 0.005, n2)
    return m


def wood():
    m, nt, b = material('mahogany', rgb('#5a2410'), 0.34, coat=1.0, coat_rough=0.045)
    grain = noise(nt, coords_node(nt, (0.55, 0.55, 7.0)), 3.0, 7.0, 0.62)
    nt.links.new(ramp(nt, grain, [(0.30, rgb('#2a0d05')), (0.46, rgb('#5c230e')), (0.53, rgb('#3d1508')), (0.62, rgb('#7c3616')), (0.72, rgb('#431608'))]), b.inputs['Base Color'])
    bump(nt, b, noise(nt, coords_node(nt, (2.0, 2.0, 24.0)), 6.0), 0.06, 0.004)
    return m


def brass():
    m, nt, b = material('brass', (0.83, 0.58, 0.24, 1), 0.21, metal=1.0)
    bump(nt, b, noise(nt, coords_node(nt), 30.0, 2.0), 0.03, 0.004)
    return m


def thread():
    return material('thread', rgb('#d8b577'), 0.55)[0]


def rubber():
    m, nt, b = material('rubber', rgb('#17704a'), 0.34, coat=0.45, coat_rough=0.18)
    bump(nt, b, noise(nt, coords_node(nt), 40.0, 2.0), 0.08, 0.004)
    return m


# ---------------------------------------------------------------- the two rails
def dome(t, a, b, z0, h, p=2.0):
    """A padded or beaded run from t=a to t=b: z0 at both ends, z0+h in the middle. A higher `p` gives a fuller pad."""
    c, r = (a + b) / 2, (b - a) / 2
    x = min(1.0, abs(t - c) / r)
    return z0 + h * max(0.0, 1.0 - x ** p) ** (1.0 / p)


def seam(t, at, depth=3.2, half=4.0):
    """The channel a row of stitches pulls into the pad."""
    d = abs(t - at) / half
    return depth * (1 - d * d) if d < 1 else 0.0


def table_rail():
    mats = [leather(), brass(), wood()]

    def profile(t, s):
        if t < 60:
            return dome(t, 0, 60, 2, 30, 2.3) - seam(t, 11) - seam(t, 49), 0
        if t < 70:
            return dome(t, 60, 70, 8, 8), 1
        if t < 103:
            return dome(t, 68, 105, 7, 11, 2.0) - 2.5 * (t - 70) / 33, 2  # crowned, so the lacquer draws one long highlight
        return dome(t, 103, 112, 0.5, 9), 1

    sweep(112, profile, mats, smooth={0, 1, 2})
    cord = thread()
    stitches(112, 11, dome(11, 0, 60, 2, 30, 2.3) - 2.0, cord, every=24.0, length=17.0)
    stitches(112, 49, dome(49, 0, 60, 2, 30, 2.3) - 2.0, cord, every=24.0, length=17.0)


def craps_rail():
    mats = [leather(), brass(), wood(), rubber()]
    cell = 32.0  # a pyramid's side along the wall; MIDDLE is a whole number of them
    wall, deep = 56, 128 - 56

    def profile(t, s):
        if t < 36:
            return dome(t, 0, 36, 8, 26, 2.3) - seam(t, 18), 0
        if t < 42:
            return dome(t, 36, 42, 16, 6), 1
        if t < 51:
            return 22 - 3.0 * math.sin(math.pi * (t - 42) / 9), 2
        if t < wall:
            return dome(t, 51, wall, 20, 5), 1
        # the wall slopes down to the cloth; its face is two rows of pyramids, the lower one half a cell along
        f = (t - wall) / deep
        row = min(1, int((t - wall) // (deep / 2)))
        a = ((s + row * cell / 2) % cell) / cell
        c = ((t - wall) % (deep / 2)) / (deep / 2)
        peak = max(0.0, 1.0 - max(abs(a - 0.5), abs(c - 0.5)) * 2)
        return 16 * (1 - f) + 1.0 + 17.0 * peak, 3

    sweep(128, profile, mats, smooth={0, 1, 2})
    stitches(128, 18, dome(18, 0, 36, 8, 26, 2.3) - 2.0, thread(), every=24.0, length=17.0)


# ---------------------------------------------------------------- the room
def scene_setup():
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    c = s.cycles
    c.device = 'CPU'
    c.samples = SAMPLES
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.008
    c.use_denoising = False
    c.seed = 7
    c.max_bounces = 6
    s.render.resolution_x = s.render.resolution_y = SIZE * 2
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'
    s.view_settings.look = 'None'
    s.view_settings.exposure = 0.0

    # the sky: dim to the sides and bright overhead, so lacquer and brass have something to mirror that does not change along an edge
    w = bpy.data.worlds.new('room')
    s.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes['Background']
    geo = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Generated'], sep.inputs[0])
    col = ramp(nt, sep.outputs['Z'], [(0.0, (0.05, 0.035, 0.03, 1)), (0.45, (0.22, 0.17, 0.14, 1)), (0.62, (1.25, 1.02, 0.78, 1)), (0.72, (0.28, 0.25, 0.24, 1)), (0.93, (0.46, 0.45, 0.47, 1)), (1.0, (0.72, 0.70, 0.68, 1))])
    nt.links.new(col, bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.9

    def sun(name, elevation, azimuth, energy, color, angle):
        d = bpy.data.lights.new(name, 'SUN')
        d.energy, d.color, d.angle = energy, color, math.radians(angle)
        o = bpy.data.objects.new(name, d)
        e, a = math.radians(elevation), math.radians(azimuth)
        toward = Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))
        o.rotation_euler = (-toward).to_track_quat('-Z', 'Y').to_euler()
        s.collection.objects.link(o)

    sun('key', 40, 118, 2.9, (1.0, 0.92, 0.80), 12)
    sun('fill', 35, -40, 0.7, (0.80, 0.86, 1.0), 30)

    cam = bpy.data.cameras.new('top')
    cam.type = 'ORTHO'
    cam.ortho_scale = SIZE * U
    o = bpy.data.objects.new('top', cam)
    o.location = (0, 0, 20)
    s.collection.objects.link(o)
    s.camera = o

    # the cloth: only the shadow on it is kept
    bpy.ops.mesh.primitive_plane_add(size=SIZE * U * 1.5, location=(0, 0, 0))
    bpy.context.object.is_shadow_catcher = True


def render(name, build):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene_setup()
    build()
    png = os.path.join(os.environ.get('TMPDIR', '/tmp'), f'{name}-2x.png')
    bpy.context.scene.render.filepath = png
    bpy.ops.render.render(write_still=True)
    webp = os.path.join(OUT, f'{name}.webp')
    # Blender's Python has no PIL; the system one does
    subprocess.run(['/usr/bin/python3', '-I', '-c', (
        'from PIL import Image; import sys\n'
        'im = Image.open(sys.argv[1]).convert("RGBA").resize((int(sys.argv[3]),) * 2, Image.LANCZOS)\n'
        'im.save(sys.argv[2], "WEBP", quality=90, alpha_quality=100, method=6)\n'), png, webp, str(SIZE)], check=True)
    print('wrote', os.path.relpath(webp, ROOT), os.path.getsize(webp), 'bytes', flush=True)


os.makedirs(OUT, exist_ok=True)
for name, build in (('rail', table_rail), ('rail-craps', craps_rail)):
    if not ONLY or ONLY == name:
        render(name, build)
