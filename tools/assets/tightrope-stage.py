# The Tightrope stage art (games lane, casino-tightrope-stage-rendered-backdrop-and-walker-art, 2026-12-25).
#
# The stage (.trp-stage in css/tightrope.css) is 372 by 128 CSS px. Its rendered pictures are shipped at 2x, and js/games/tightrope.js
# swaps them in for the CSS tent, posts and coin once they load:
#   assets/tightrope/backdrop-744.webp       (744 by 256): a circus night: a striped tent with a scalloped valance and bulbs, two gold posts, a sawdust ring
#   assets/tightrope/walker-144.webp         (144 by 144, alpha): the coin-mascot walker standing on the rope, with its balance pole
#   assets/tightrope/walker-fall-144.webp    (144 by 144, alpha): the same walker tipped 60 degrees to the left (the page mirrors it for a fall to the
#                                            right, shifts it toward the middle so it stays on the stage, and turns it over from upright)
# The pivot of both walkers is the bottom of the coin at canvas (72, 108), the point where the walker meets the rope, so the picture sits where the
# CSS walker did. The rope itself stays CSS: the walker's marker positions (placeMarker in js/games/tightrope.js) do not move.
#
#   flock /tmp/hive-blender.lock blender -b -t 2 -P tools/assets/tightrope-stage.py -- --out /tmp/tightrope-art [--samples 96]
#   python3 tools/assets/tightrope-stage.py --finish /tmp/tightrope-art assets/tightrope
#
# Blender 4.0 renders each picture at 2x on the CPU with Cycles (sun and emission only; this build has no denoiser, so the samples do the work).
# The system python3 (Pillow) then resizes each render to its shipped size with Lanczos and writes the WebP files.
import math
import os
import sys

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default


def srgb(c):
    """The colour as written (sRGB, the CSS values) turned to the linear values Blender shades with."""
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)


def finish(src, outdir):
    """Pillow step: each 2x render to its shipped WebP (the backdrop RGB, the walkers RGBA)."""
    code = (
        'import os, sys\n'
        'from PIL import Image\n'
        'src, out = sys.argv[1], sys.argv[2]\n'
        'os.makedirs(out, exist_ok=True)\n'
        'JOBS = [("backdrop", 744, 256, "RGB"), ("walker", 144, 144, "RGBA"), ("walker-fall", 144, 144, "RGBA")]\n'
        'for name, w, h, mode in JOBS:\n'
        '    im = Image.open(os.path.join(src, name + "-2x.png")).convert(mode)\n'
        '    im = im.resize((w, h), Image.LANCZOS)\n'
        '    dst = os.path.join(out, "%s-%d.webp" % (name, w))\n'
        '    im.save(dst, "WEBP", quality=88, method=6)\n'
        '    print(os.path.basename(dst), os.path.getsize(dst))\n'
    )
    import subprocess
    subprocess.check_call([sys.executable, '-I', '-c', code, src, outdir])


if __name__ == '__main__' and '--finish' in sys.argv:
    i = sys.argv.index('--finish')
    finish(sys.argv[i + 1], sys.argv[i + 2])
    sys.exit(0)

import bpy  # noqa: E402  (Blender only; the --finish mode above never reaches this line)

SAMPLES = int(opt('--samples', '96'))
OUT = opt('--out', '/tmp/tightrope-art')
os.makedirs(OUT, exist_ok=True)
CANVAS = {'h': 256}   # the canvas height of the scene being built: at() turns a top-left pixel into a Blender point
TILT = {'t': 0.0}     # the walker's tilt about its pivot (radians): 0 standing, -60 degrees falling to the left
POLE_Z = 24.0         # the balance pole's height above the pivot: under the eyes (they span 35 to 45), so it never covers them


def fresh(w, h, transparent):
    """A clean scene at w by h pixels (the 2x size), Cycles on the CPU, Standard view so the colours are the ones written here."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = SAMPLES
    sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = False
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    sc.render.film_transparent = transparent
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    return sc


def camera(w, h, ortho):
    """An orthographic camera looking along +Y, one Blender unit per pixel: the picture spans x in [0, w] and z in [0, h]."""
    cam_data = bpy.data.cameras.new('cam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho
    cam = bpy.data.objects.new('cam', cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = (w / 2.0, -100.0, h / 2.0)  # well in front of everything: a nearer camera clips the front off the balls into black holes
    cam.rotation_euler = (math.radians(90), 0.0, 0.0)
    bpy.context.scene.camera = cam


def at(x, y, d=0.0):
    """A point from the top-left pixel (x, y) at depth d (smaller is nearer the camera)."""
    return (x, d, CANVAS['h'] - y)


def turned(lx, lz):
    """The (x, z) of a point given relative to the walker's pivot (lx across, lz up, in pixels), turned by the walker's tilt."""
    t = TILT['t']
    px, pz = 72.0, 36.0  # the pivot in Blender units for a 144 px canvas: x 72, and z 36 (canvas y 108)
    return (px + lx * math.cos(t) + lz * math.sin(t), pz - lx * math.sin(t) + lz * math.cos(t))


def mat(name, rgb, rough=0.6, metal=0.0, emit=0.0):
    """A shaded material (Principled BSDF); with emit > 0 it also glows."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(rgb), 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit > 0:
        b.inputs['Emission Color'].default_value = (*srgb(rgb), 1.0)
        b.inputs['Emission Strength'].default_value = emit
    return m


def emit(name, rgb, strength):
    """A pure emission material (a light, a bulb, the sky)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*srgb(rgb), 1.0)
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def sky_material(height):
    """Emission coloured by each pixel's height: a deep violet at the top of the night, warmer toward the ring."""
    m = bpy.data.materials.new('sky')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = 1.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    stops = [(0.0, (0.165, 0.078, 0.200)), (0.5, (0.110, 0.052, 0.170)), (1.0, (0.078, 0.039, 0.110))]
    for i, (pos, col) in enumerate(stops):
        e = ramp.color_ramp.elements[i] if i < len(ramp.color_ramp.elements) else ramp.color_ramp.elements.new(pos)
        e.position = pos
        e.color = (*srgb(col), 1.0)
    geom = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    rng = nt.nodes.new('ShaderNodeMapRange')
    rng.inputs['From Min'].default_value = 0.0
    rng.inputs['From Max'].default_value = float(height)
    rng.inputs['To Min'].default_value = 0.0
    rng.inputs['To Max'].default_value = 1.0
    nt.links.new(geom.outputs['Position'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['Z'], rng.inputs['Value'])
    nt.links.new(rng.outputs['Result'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def add(o, name, m):
    o.name = name
    o.data.materials.append(m)
    return o


def box(name, x0, y0, x1, y1, m, d=0.0, t=2.0):
    """A box spanning the canvas rectangle (x0, y0) to (x1, y1), t units thick in depth."""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=at((x0 + x1) / 2.0, (y0 + y1) / 2.0, d))
    o = bpy.context.active_object
    o.scale = (x1 - x0, t, y1 - y0)
    return add(o, name, m)


def ball(name, x, y, r, m, d=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at(x, y, d), segments=32, ring_count=16)
    return add(bpy.context.active_object, name, m)


def disc(name, x, y, r, t, m, d=0.0):
    """A round disc of radius r, t units thick, facing the camera (its axis runs along depth)."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=t, location=at(x, y, d), rotation=(math.radians(90), 0.0, 0.0))
    return add(bpy.context.active_object, name, m)


def sun(strength, rot):
    bpy.ops.object.light_add(type='SUN', rotation=rot)
    bpy.context.active_object.data.energy = strength


def build_backdrop(w, h):
    """The circus night: sky, a sawdust ring, the striped tent with scallops and bulbs, the gold posts, and one sun from the front and above."""
    CANVAS['h'] = h
    # the sky fills the back; its plane faces the camera at depth 12
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(w / 2.0, 12.0, h / 2.0), rotation=(math.radians(90), 0.0, 0.0))
    sky = bpy.context.active_object
    sky.scale = (w, h, 1.0)
    sky.data.materials.append(sky_material(h))
    sky.name = 'sky'
    # the sawdust ring: a half ellipse standing on the bottom edge, behind the posts (depth 6)
    ring = disc('ring', w / 2.0, h, 1.0, 2.0, mat('sawdust', (0.55, 0.36, 0.16), rough=0.9), d=6.0)
    ring.scale = (300.0, 90.0, 1.0)
    # the tent: a band of stripes across the top, cream and red, 44 px each, and a scalloped valance under it
    cream = mat('cream', (1.0, 0.957, 0.863), rough=0.7)
    red = mat('red', (0.851, 0.220, 0.247), rough=0.7)
    for i, x in enumerate(range(0, w, 44)):
        col = cream if i % 2 == 0 else red
        box('stripe', x, 0, x + 44, 92, col, d=0.0)
        disc('scallop', x + 22, 92, 22.0, 2.0, col, d=0.5)
    # bulbs along the valance, where the scallops meet
    bulb = emit('bulb', (1.0, 0.86, 0.50), 12.0)
    for x in range(0, w + 1, 44):
        ball('bulb', x, 92, 3.4, bulb, d=-1.2)
    # two gold posts, 24 px wide, from 148 px above the bottom, each with a ball on top
    gold = mat('gold', (0.90, 0.62, 0.20), rough=0.35)
    box('post-l', 8, 108, 32, h, gold, d=0.0, t=12.0)
    box('post-r', w - 32, 108, w - 8, h, gold, d=0.0, t=12.0)
    ball('post-cap-l', 20, 108, 12.0, gold)
    ball('post-cap-r', w - 20, 108, 12.0, gold)
    sun(4.0, (math.radians(45), 0.0, 0.0))


def build_walker(tilt):
    """The coin-mascot walker at 144 px: a gold coin with a bevel and a raised face, two eyes with a glint, and a red and cream balance pole."""
    TILT['t'] = tilt
    CANVAS['h'] = 144
    gold_rim = mat('rim', (0.66, 0.44, 0.12), rough=0.35)
    gold_face = mat('face', (1.00, 0.85, 0.45), rough=0.3)
    eyes = mat('eyes', (0.06, 0.03, 0.01), rough=0.3)
    glint = emit('glint', (1.0, 1.0, 1.0), 3.0)
    red = mat('pole-red', (0.85, 0.22, 0.25), rough=0.5)
    cream = mat('pole-cream', (0.98, 0.92, 0.80), rough=0.5)
    ball_gold = mat('pole-ball', (0.95, 0.70, 0.25), rough=0.3)
    # the coin: 36 px radius, centre 36 px above the pivot, its face toward the camera (depth -4 is the face)
    cx, cz = turned(0.0, 36.0)
    coin = disc('coin', cx, 144 - cz, 36.0, 8.0, gold_rim)
    bev = coin.modifiers.new('Bevel', 'BEVEL')
    bev.width = 2.0
    bev.segments = 3
    face = disc('face', cx, 144 - cz, 29.0, 2.0, gold_face, d=-4.5)
    for side in (-1, 1):
        ex, ez = turned(side * 13.0, 40.0)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=5.0, location=(ex, -4.5, ez), segments=24, ring_count=12)
        add(bpy.context.active_object, 'eye', eyes)
        gx, gz = turned(side * 13.0 + 2.0, 42.0)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1.6, location=(gx, -8.0, gz), segments=12, ring_count=6)
        add(bpy.context.active_object, 'glint', glint)
    # the balance pole low across the coin, in front of the face and below the eyes: a red half and a cream half, gold balls at the ends
    for lx, m in ((-22.0, red), (22.0, cream)):
        px, pz = turned(lx, POLE_Z)
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=3.5, depth=44.0, location=(px, -6.0, pz), rotation=(0.0, math.radians(90) + tilt, 0.0))
        add(bpy.context.active_object, 'pole', m)
    for lx in (-44.0, 44.0):
        px, pz = turned(lx, POLE_Z)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=5.0, location=(px, -6.0, pz), segments=24, ring_count=12)
        add(bpy.context.active_object, 'pole-ball', ball_gold)
    sun(4.0, (math.radians(45), 0.0, 0.0))
    sun(1.0, (math.radians(70), math.radians(-40), 0.0))  # a weak fill from the left


def render_png(name):
    path = os.path.join(OUT, name + '-2x.png')
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('rendered', path)


print('blender', bpy.app.version_string)
# 1. the backdrop: 744 by 256 at 2x
sc = fresh(1488, 512, False)
camera(744, 256, 744)
build_backdrop(744, 256)
render_png('backdrop')
# 2. the walker standing, and the same walker falling to the left: 144 px at 2x, transparent
for name, tilt in (('walker', 0.0), ('walker-fall', math.radians(-60))):
    sc = fresh(288, 288, True)
    camera(144, 144, 144)
    build_walker(tilt)
    render_png(name)
