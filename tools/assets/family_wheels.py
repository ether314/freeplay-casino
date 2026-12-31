# The wheel family's own pictures (css/families/wheels.css): a seamless table backdrop, a brass stand under the Lucky Wheel's
# stage, the gold spoke burst behind a big win while a wheel game is open, and one rim and one pointer for the other wheel games
# (the rim around Orbit Match, Compass Pick and Respin Wheel; the pointer over Ring Echo and Twin Wheels). Original, drawn here
# from rings and rays; the Lucky Wheel's face, rim and pointer are not redrawn (assets/wheel/*).
#
# Deterministic (fixed seeds). Run from the repo root.
#   backdrop, stand, burst (NumPy and Pillow):  python3 tools/assets/family_wheels.py
#   rim and pointer (Blender 4.0, then Pillow), W is any work directory:
#     flock /tmp/hive-blender.lock blender -b -t 2 --python tools/assets/family_wheels.py -- W
#     python3 tools/assets/family_wheels.py W
# Output: assets/families/wheels/backdrop.webp (384 x 384, seamless, shown at 192 CSS px), stand.webp (512 x 160, transparent),
# burst.webp (1280 x 1280, transparent; drawn at up to 190vmax, so 1280 keeps the upscale to about 2x on a 1280-wide desktop),
# rim.webp (560 x 560, transparent, shown at up to about 270 CSS px; its clear middle is 87.5% of the radius) and pointer.webp
# (128 x 192, transparent, the tip at the bottom middle; shown at up to 30 x 45). WebP, quality 82 (rim and pointer 88).
import math
import os
import sys

try:
    import bpy  # inside Blender: render the rim and the pointer
    import bmesh
except ImportError:
    bpy = None
    import numpy as np
    from PIL import Image

OUT = 'assets/families/wheels'
if bpy is None:
    BASE = np.array([37, 22, 6], float)     # --fam-bg of the wheels family (css/families.css)
    GOLD = np.array([255, 194, 71], float)  # --fam-accent
    SOFT = np.array([255, 231, 168], float)  # --fam-soft


def lerp(a, b, t):
    return a + (b - a) * np.clip(t, 0.0, 1.0)[..., None]


def backdrop():
    n = 384
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    # toroidal distance from the corners: the rings meet across the tile edges, so the tile repeats without a seam
    dx = np.minimum(xx, n - xx)
    dy = np.minimum(yy, n - yy)
    r = np.sqrt(dx * dx + dy * dy) / n
    rings = 0.5 + 0.5 * np.cos(2 * np.pi * 8 * r)            # a groove every 48 px
    groove = rings ** 10                                      # thin bright lines
    dim = 0.5 + 0.5 * np.cos(2 * np.pi * 8 * r + np.pi)       # the wide bands between the lines
    rng = np.random.default_rng(20261224)
    weave = rng.normal(0, 1, (n, n))
    weave = (weave + np.roll(weave, 1, 0) + np.roll(weave, 1, 1)) / 3.0   # smooth, still periodic
    rgb = lerp(BASE, BASE * 1.35, dim * 0.5)
    rgb = lerp(rgb, GOLD * 0.55, groove * 0.6)
    rgb = lerp(rgb, SOFT, groove ** 3 * 0.25)
    rgb = rgb + weave[..., None] * 3.0
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB')


def stand():
    w, h = 512, 160
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    cx = 256.0
    rgb = np.zeros((h, w, 3))
    alpha = np.zeros((h, w))
    # a contact shadow under the foot
    sh = np.clip(1 - np.sqrt(((xx - cx) / 210) ** 2 + ((yy - 152) / 10) ** 2), 0, 1) * 0.55
    alpha = np.maximum(alpha, sh * 255)
    # the pedestal: a short drum under the plate, darker toward its edges, with a foot ellipse
    fx = np.clip(1 - np.abs(xx - cx) / 96, 0, 1)
    body = (np.abs(xx - cx) <= 96) & (yy >= 112) & (yy <= 146)
    foot = (np.sqrt(((xx - cx) / 120) ** 2 + ((yy - 146) / 13) ** 2) <= 1.0) & (yy >= 140)
    body_rgb = lerp(GOLD * 0.25, GOLD * 0.9, fx)
    rgb[body] = body_rgb[body]
    rgb[foot] = (GOLD * 0.35)
    alpha[body | foot] = 255
    # the plate: a flat ellipse seen a little from above, brass lit from the upper left
    cy, rx, ry = 112.0, 246.0, 36.0
    e = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    plate = e <= 1.0
    shade = np.clip(1.0 - (yy - (cy - ry)) / (2 * ry), 0, 1)
    light = np.clip(1.0 - np.sqrt(((xx - 150) / 260) ** 2 + ((yy - 70) / 90) ** 2), 0, 1)
    plate_rgb = lerp(GOLD * 0.45, SOFT, light * 0.8) * (0.55 + 0.45 * shade)[..., None]
    plate_rgb[e > 0.9] *= 0.6
    rgb[plate] = plate_rgb[plate]
    alpha[plate] = 255
    alpha = alpha * 0.55  # subdued: the message line sits over the bottom of the stand
    out = np.dstack([np.clip(rgb, 0, 255), alpha]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def burst():
    n = 1280
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    x, y = xx - n / 2, yy - n / 2
    r = np.sqrt(x * x + y * y) / (n / 2)
    theta = np.arctan2(y, x)
    rays = (0.5 + 0.5 * np.cos(20 * theta)) ** 3              # twenty rays, as the big-win rays
    fall = np.clip(1 - r, 0, 1) ** 1.5
    core = np.clip(1 - r * 3, 0, 1)
    a = np.clip(rays * fall * 0.9 + core * 0.5, 0, 1)
    rgb = lerp(GOLD, SOFT, core)
    out = np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


# ---------------------------------------------------------------------------------------------------------------------------
# The rim and the pointer (Blender). Seen straight from above, lit from the upper left.

RIM_INNER = 0.875   # the rim's clear middle, as a part of its outer radius


def material(name, color, rough, metallic=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Coat Weight'].default_value = coat
    return m


def add(name, mesh, mat):
    mesh.materials.append(mat)
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    return o


def lathe(name, profile, mat, seg=240):
    """A ring turned from `profile` [(radius, height)], lying flat in the x-y plane."""
    n = len(profile)
    verts = [(r * math.sin(math.tau * i / seg), r * math.cos(math.tau * i / seg), h) for i in range(seg) for r, h in profile]
    faces = []
    for i in range(seg):
        k = (i + 1) % seg
        faces += [(i * n + j, i * n + j + 1, k * n + j + 1, k * n + j) for j in range(n - 1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    return add(name, me, mat)


def bead(r0, r1, h0, rise, steps=14):
    """A rounded bead from r0 to r1 standing `rise` over h0."""
    return [(r0 + (r1 - r0) * t / steps, h0 + rise * math.sin(math.pi * t / steps) ** 0.7) for t in range(steps + 1)]


def dome(name, x, y, z, r, mat, flat=0.7):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=r)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = add(name, me, mat)
    o.location = (x, y, z)
    o.scale = (1, 1, flat)
    return o


def plate(name, outline, z0, z1, mat, bevel):
    """A flat piece with the outline [(x, y)], from height z0 to z1, its edges rounded by `bevel`."""
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x, y, z0)) for x, y in outline])
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, vec=(0, 0, z1 - z0), verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = add(name, me, mat)
    mod = o.modifiers.new('bevel', 'BEVEL')
    mod.width = bevel
    mod.segments = 4
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(20)
    return o


def stage(width, height, view, cy):
    """An empty scene with a top-down orthographic camera spanning `view` units on the longer side, centred at y = cy."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 96
    sc.cycles.seed = 20261231
    sc.cycles.use_denoising = False
    sc.render.resolution_x, sc.render.resolution_y = width, height
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    bpy.context.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = view
    cam.location = (0, cy, 10)
    sc.camera = cam
    w = bpy.data.worlds.new('room')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.42, 0.32, 0.22, 1)
    bg.inputs['Strength'].default_value = 0.75
    # a key from the upper left, a broad soft light overhead and a low warm fill from the lower right
    for name, size, energy, color, loc in (('key', 1.6, 55.0, (1.0, 0.95, 0.86), (-2.2, 2.4, 2.4)),
                                          ('top', 3.0, 30.0, (1.0, 0.9, 0.72), (0.3, 0.2, 3.0)),
                                          ('fill', 1.2, 14.0, (1.0, 0.72, 0.45), (2.4, -2.0, 1.2))):
        light = bpy.data.lights.new(name, 'AREA')
        light.size = size
        light.energy = energy
        light.color = color
        o = bpy.data.objects.new(name, light)
        bpy.context.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()
    return sc


def shoot(sc, path):
    sc.render.filepath = os.path.abspath(path)
    bpy.ops.render.render(write_still=True)


def render_rim(path):
    sc = stage(560, 560, 2.0, 0.0)
    gold = material('gold', (0.93, 0.62, 0.19), 0.26, 1.0)
    pale = material('pale gold', (1.0, 0.82, 0.45), 0.16, 1.0)
    walnut = material('walnut', (0.045, 0.017, 0.005), 0.3, coat=0.6)
    lathe('outer', [(1.0, -0.05)] + bead(0.999, 0.942, 0.0, 0.045) + [(0.942, -0.05)], gold)
    lathe('channel', [(0.944, -0.03), (0.942, 0.012), (0.903, 0.012), (0.901, -0.03)], walnut)
    lathe('lip', [(0.905, -0.05)] + bead(0.905, RIM_INNER, 0.004, 0.028) + [(RIM_INNER, -0.05)], gold)
    for i in range(36):                                  # thirty-six studs in the walnut channel
        a = math.tau * i / 36
        dome('stud', 0.9225 * math.sin(a), 0.9225 * math.cos(a), 0.012, 0.0155, pale)
    shoot(sc, path)


def render_pointer(path):
    # the tip is at (0, 0) and the head's top at y = 1.48; the picture is 2:3, so it spans 1.52 units of height
    sc = stage(256, 384, 1.52, 0.75)
    gold = material('gold', (0.83, 0.47, 0.085), 0.27, 1.0)
    enamel = material('enamel', (0.2, 0.004, 0.006), 0.42)
    pearl = material('pearl', (0.93, 0.9, 0.8), 0.12, coat=1.0)
    half = [(0.485, 1.08), (0.455, 1.29), (0.29, 1.44), (0.0, 1.49)]
    outline = [(0.0, 0.0)] + half + [(-x, y) for x, y in reversed(half[:-1])]
    plate('body', outline, 0.0, 0.17, gold, 0.075)
    inner = [(0.0, 0.34), (0.31, 1.08), (0.29, 1.21), (0.18, 1.31), (0.0, 1.34), (-0.18, 1.31), (-0.29, 1.21), (-0.31, 1.08)]
    plate('inlay', inner, 0.12, 0.195, enamel, 0.025)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.19, minor_radius=0.045, major_segments=64, minor_segments=20, location=(0, 1.06, 0.2))
    bezel = bpy.context.object
    bezel.data.materials.append(gold)
    bpy.ops.object.shade_smooth()
    dome('jewel', 0.0, 1.06, 0.18, 0.175, pearl, 0.75)
    shoot(sc, path)


def finish(work):
    """The two Blender masters in `work`, as the WebP files the pages load."""
    os.makedirs(OUT, exist_ok=True)
    for name, size in (('rim', (560, 560)), ('pointer', (128, 192))):
        img = Image.open(os.path.join(work, name + '.png')).convert('RGBA').resize(size, Image.LANCZOS)
        img.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=88, method=6)
        print(name, img.size)


def main():
    if bpy is not None:
        work = sys.argv[sys.argv.index('--') + 1]
        os.makedirs(work, exist_ok=True)
        render_rim(os.path.join(work, 'rim.png'))
        render_pointer(os.path.join(work, 'pointer.png'))
        return
    if len(sys.argv) > 1:
        finish(sys.argv[1])
        return
    os.makedirs(OUT, exist_ok=True)
    for name, img in (('backdrop', backdrop()), ('stand', stand()), ('burst', burst())):
        img.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=82, method=6)
        print(name, img.size)


if __name__ == '__main__':
    main()
