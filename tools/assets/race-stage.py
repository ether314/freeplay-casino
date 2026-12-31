# The Horse Race stage: a dusk sky, a lit grandstand and a mown turf strip, rendered as one picture (art lane, 2026-12-24).
#
# The picture is the top band of `.hr-track` (css/horses.css): the lanes sit under it, so it is what a player sees above the race.
# It is 556 by 72 CSS px (the band's width on the desktop track: the 560 px screen less its 2 px border on each side),
# shipped at 1x and 2x:
#   assets/horses/race-stage-556.webp   (556 by 72)
#   assets/horses/race-stage-1112.webp  (1112 by 144)
# Phones (560 px and below) show a 36 px strip, a picture of its own (not a crop of the desktop one): assets/horses/race-stage-phone-720.webp
# (720 by 72, 2x). It is drawn by `--phone` with Pillow, from the same palette: a gold roof line, three stepped stands and a crowd of
# large heads that reads at 36 CSS px. It sits above the lanes and pushes them down 26 px; the phone picker and bet panel spacing in
# css/horses.css give those 26 px back, so the Race button still ends at 787 px.
#
#   python3 tools/assets/race-stage.py --phone assets/horses           (the phone strip, Pillow only)
#   flock /tmp/hive-blender.lock blender -b -t 2 --python tools/assets/race-stage.py -- [--out assets/horses] [--samples 32]
#
# Blender 4.0 (apt) renders the PNG on the CPU with emission only (no light sources, so the result is the same on every run). The same file,
# run with the system python3 (`python3 tools/assets/race-stage.py --webp PNG OUTDIR`), writes the two WebP copies with Pillow.
import math
import os
import random
import subprocess
import sys

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default

W2, H2 = 1112, 144           # the 2x render; the 1x copy is half of it (556 by 72 CSS px)
SAMPLES = int(opt('--samples', '32'))
OUT = opt('--out', 'assets/horses')
TMP_PNG = '/tmp/race-stage-1112.png'


def finish(png, outdir):
    """Pillow step: the 1x and 2x WebP copies, both from the same render."""
    code = (
        'import sys, os\n'
        'from PIL import Image\n'
        'png, outdir = sys.argv[1], sys.argv[2]\n'
        'im = Image.open(png).convert("RGB")\n'
        'os.makedirs(outdir, exist_ok=True)\n'
        'for w in (556, 1112):\n'
        '    h = w * 72 // 556\n'
        '    c = im.resize((w, h), Image.LANCZOS)\n'
        '    c.save(os.path.join(outdir, "race-stage-%d.webp" % w), "WEBP", quality=86, method=6)\n'
        '    print("race-stage-%d.webp" % w, os.path.getsize(os.path.join(outdir, "race-stage-%d.webp" % w)))\n'
    )
    subprocess.check_call(['/usr/bin/python3', '-I', '-c', code, png, outdir])


def phone_picture(outdir):
    """The phone strip, drawn with Pillow at 720 by 72 device pixels (360 by 36 CSS px), supersampled 4x and reduced for smooth edges.

    Its own picture, not a crop: a gold roof line across the top, three stepped stands (each row narrower and higher than the one in
    front), and a crowd of large bright heads on every row, over a green turf strip with a white rail. Flat colours only, so it reads at
    36 CSS px. Seeded, so the same run writes the same bytes.
    """
    from PIL import Image, ImageDraw
    import random as rnd

    S = 4                                   # supersampling factor
    W, H = 720, 72
    rng = rnd.Random(7)
    im = Image.new('RGB', (W * S, H * S))
    d = ImageDraw.Draw(im)

    def p(x, y):                            # device pixels to the supersampled canvas
        return (x * S, y * S)

    def box(x0, y0, x1, y1, col):
        d.rectangle([x0 * S, y0 * S, x1 * S - 1, y1 * S - 1], fill=col)

    def disc(cx, cy, r, col):
        d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S - 1, (cy + r) * S - 1], fill=col)

    # the dusk sky: deep violet at the top, a warm horizon low down (one flat band per 2 px)
    for y in range(0, 50, 2):
        t = y / 50.0
        col = (int(44 + (250 - 44) * t), int(20 + (150 - 20) * t), int(84 + (108 - 84) * t))
        box(0, y, W, y + 2, col)
    disc(560, 24, 11, (255, 236, 170))      # a low sun, right of centre, above the roof

    # the grandstand: three stepped stands, each narrower and higher than the one in front
    navy = (34, 16, 74)
    stand_back = (62, 32, 118)              # top row, the furthest back
    stand_mid = (48, 24, 100)
    box(184, 17, 536, 34, stand_back)       # top row, z 17 to 34
    box(96, 34, 624, 50, stand_mid)         # middle row
    box(0, 50, W, 62, navy)                 # front row, full width

    # the roof line: a gold canopy with a darker underside, the clearest shape in the strip
    gold = (255, 200, 72)
    d.polygon([p(0, 14), p(120, 11), p(360, 3), p(600, 11), p(720, 14), p(720, 20), p(0, 20)], fill=gold)
    d.polygon([p(0, 20), p(720, 20), p(720, 22), p(0, 22)], fill=(150, 78, 28))

    # the mown turf and the white rail
    box(0, 62, W, H, (40, 140, 70))
    box(0, 62, W, 63, (240, 240, 235))

    # the crowd: large heads, bright against the navy rows, in rows that sit on each stand
    palette = [(255, 230, 120), (120, 240, 255), (255, 120, 140), (255, 255, 255), (255, 170, 90), (150, 255, 170)]
    rows = [
        (22, range(190, 532, 15), 5.0),     # top row, on the back stand
        (38, range(102, 622, 14), 5.0),     # middle row
        (55, range(4, 720, 13), 4.6),       # front row, the closest heads
    ]
    for cy, xs, r in rows:
        for x in xs:
            cx = x + rng.uniform(-1.0, 1.0)
            y = cy + rng.uniform(-1.0, 1.0)
            disc(cx, y, r, palette[rng.randrange(len(palette))])

    out = im.resize((W, H), Image.LANCZOS)
    os.makedirs(outdir, exist_ok=True)
    path = os.path.join(outdir, 'race-stage-phone-720.webp')
    out.save(path, 'WEBP', quality=86, method=6)
    print('race-stage-phone-720.webp', os.path.getsize(path))


if __name__ == '__main__' and ('--webp' in sys.argv or '--phone' in sys.argv):
    if '--webp' in sys.argv:
        # system python3 mode: race-stage.py --webp PNG OUTDIR
        i = sys.argv.index('--webp')
        finish(sys.argv[i + 1], sys.argv[i + 2])
    else:
        # system python3 mode: race-stage.py --phone OUTDIR
        phone_picture(sys.argv[sys.argv.index('--phone') + 1])
    sys.exit(0)

import bpy  # noqa: E402  (Blender only; the --webp mode above never reaches this line)

random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = SAMPLES
sc.cycles.device = 'CPU'
sc.cycles.use_denoising = False  # this build has no OpenImageDenoiser; 32 samples of emission-only light are clean enough
sc.render.resolution_x = W2
sc.render.resolution_y = H2
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'None'

# Units: the picture spans x in [-3.861, 3.861] and z in [-0.5, 0.5] (one unit is 144 px). The camera looks along +Y from y = -10.
cam_data = bpy.data.cameras.new('cam')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = W2 / H2  # 7.722 units across, so 1 unit = 144 px
cam = bpy.data.objects.new('cam', cam_data)
bpy.context.collection.objects.link(cam)
cam.location = (0.0, -10.0, 0.0)
cam.rotation_euler = (math.radians(90), 0.0, 0.0)
sc.camera = cam


def emit(name, colour, strength=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*colour, 1.0)
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def ramp_material(name, stops):
    """Emission coloured by the object's own Z (the sky) or by noise (the turf); stops are (position, colour)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = 1.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    for i, (pos, col) in enumerate(stops):
        # the default ramp has two stops; reuse them first so no default stop is left behind
        e = ramp.color_ramp.elements[i] if i < len(ramp.color_ramp.elements) else ramp.color_ramp.elements.new(pos)
        e.position = pos
        e.color = (*col, 1.0)
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m, nt, ramp


def box(name, loc, dims, mat):
    """A box of full dimensions dims (x, y, z) centred on loc."""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = dims
    o.data.materials.append(mat)
    return o


def plane(name, loc, width, height, mat):
    """A plane facing the camera (-Y), width by height in units."""
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc, rotation=(math.radians(90), 0.0, 0.0))
    o = bpy.context.active_object
    o.name = name
    o.scale = (width, height, 1.0)  # local Y becomes world Z after the 90 degree turn about X
    o.data.materials.append(mat)
    return o


# 1. The sky: a warm horizon low down, deep violet at the top (the Z of each pixel sets the colour).
sky_mat, sky_nt, sky_ramp = ramp_material('sky', [
    (0.0, (1.00, 0.62, 0.42)),   # horizon, behind the stand's roof
    (0.45, (0.66, 0.30, 0.52)),
    (1.0, (0.13, 0.07, 0.30)),   # top of the band
])
map_range = sky_nt.nodes.new('ShaderNodeMapRange')
map_range.inputs['From Min'].default_value = 0.16
map_range.inputs['From Max'].default_value = 0.5
map_range.inputs['To Min'].default_value = 0.0
map_range.inputs['To Max'].default_value = 1.0
geom = sky_nt.nodes.new('ShaderNodeNewGeometry')
sep = sky_nt.nodes.new('ShaderNodeSeparateXYZ')
sky_nt.links.new(geom.outputs['Position'], sep.inputs['Vector'])
sky_nt.links.new(sep.outputs['Z'], map_range.inputs['Value'])
sky_nt.links.new(map_range.outputs['Result'], sky_ramp.inputs['Fac'])
plane('sky', (0.0, 6.0, 0.0), 8.0, 1.0, sky_mat)

# A sun low, just right of centre (x = 1.2), so it stays in view when a narrow band is centre-cropped.
sun_mat = emit('sun', (1.0, 0.91, 0.66), 2.2)
bpy.ops.mesh.primitive_circle_add(radius=0.13, location=(1.2, 5.5, 0.33), rotation=(math.radians(90), 0.0, 0.0), fill_type='NGON')
sun = bpy.context.active_object
sun.name = 'sun'
sun.data.materials.append(sun_mat)

# Stars: small dots high in the sky.
star_mat = emit('star', (1.0, 0.95, 0.85), 4.0)
for i in range(34):
    x = random.uniform(-3.8, 3.8)
    z = random.uniform(0.3, 0.49)
    if abs(x - 1.2) < 0.35 and abs(z - 0.33) < 0.2:
        continue
    bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(0.004, 0.008), location=(x, 5.8, z), segments=8, ring_count=4)
    s = bpy.context.active_object
    s.name = 'star'
    s.data.materials.append(star_mat)

# A tree line behind the stand: dark rounded crowns.
tree_mat = emit('trees', (0.07, 0.20, 0.13), 1.0)
for i in range(26):
    x = -3.9 + i * 0.3 + random.uniform(-0.06, 0.06)
    r = random.uniform(0.11, 0.17)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, 4.6, 0.16 + r * 0.3), segments=12, ring_count=6)
    t = bpy.context.active_object
    t.name = 'tree'
    t.data.materials.append(tree_mat)

# 2. The grandstand: a long body, a gold roof trim and two rows of lit windows across the front.
body_mat = emit('stand', (0.02, 0.015, 0.09), 1.0)
gold_mat = emit('gold', (1.0, 0.79, 0.28), 0.7)
window_mat = emit('window', (1.0, 0.82, 0.45), 2.2)
box('stand', (0.0, 3.0, -0.13), (8.0, 0.5, 0.49), body_mat)        # z from -0.37 to 0.11
box('roof', (0.0, 2.92, 0.135), (8.2, 0.56, 0.05), gold_mat)       # the canopy, z 0.11 to 0.16
for row, z in enumerate((0.0, -0.2)):
    for col in range(40):
        x = -3.6 + (col + 0.5) * (7.2 / 40)
        box('win', (x, 2.74, z), (0.05, 0.02, 0.07), window_mat)

# 3. The turf: a mown strip along the bottom, with noise for the grass and a white rail.
turf_mat, turf_nt, turf_ramp = ramp_material('turf', [
    (0.0, (0.07, 0.30, 0.15)),
    (0.5, (0.12, 0.44, 0.22)),
    (1.0, (0.20, 0.58, 0.30)),
])
noise = turf_nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 60.0
noise.inputs['Detail'].default_value = 6.0
coord = turf_nt.nodes.new('ShaderNodeTexCoord')
turf_nt.links.new(coord.outputs['Object'], noise.inputs['Vector'])
turf_nt.links.new(noise.outputs['Fac'], turf_ramp.inputs['Fac'])
plane('turf', (0.0, 2.6, -0.43), 8.0, 0.14, turf_mat)     # z from -0.5 to -0.36
rail_mat = emit('rail', (0.96, 0.96, 0.92), 1.4)
box('rail', (0.0, 2.55, -0.36), (8.0, 0.02, 0.012), rail_mat)

# Render the one picture to a PNG, then write the two copies with the system python3.
sc.render.filepath = TMP_PNG
bpy.ops.render.render(write_still=True)
print('rendered', TMP_PNG)
finish(TMP_PNG, os.path.abspath(OUT))
