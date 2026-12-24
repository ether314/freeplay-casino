# Gumdrop Falls' win splash (assets/gumdropfalls/splash.webp): pink syrup with a rounded, glossy surface, rendered from above.
# The outline is this project's own splat; its height is a surface-tension dome over that outline (thin arms come out as round
# strands, drops as beads).
#   blender -b -P tools/assets/syrup-splash.py -- <out.png> [--size 360] [--samples 96]
#   python3 -I tools/assets/syrup-splash.py --webp <in.png> assets/gumdropfalls/splash.webp
import math
import sys

if "--webp" in sys.argv:
    from PIL import Image
    src, dst = sys.argv[sys.argv.index("--webp") + 1:][:2]
    Image.open(src).convert("RGBA").save(dst, "WEBP", quality=88, method=6)
    sys.exit(0)

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = argv[0]
SIZE = int(argv[argv.index("--size") + 1]) if "--size" in argv else 360
SAMPLES = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 96

# the splat in a 120 by 120 box, y down: a start point, then cubic segments (control 1, control 2, end)
START = (120, 26)
CURVES = [((100, 25), (82, 15), (60, 5)), ((52, 2), (47, 11), (55, 15)), ((68, 21), (78, 29), (86, 39)), ((66, 33), (40, 32), (16, 40)),
          ((6, 44), (9, 55), (19, 53)), ((40, 49), (60, 52), (78, 60)), ((58, 64), (38, 74), (24, 92)), ((19, 99), (28, 105), (34, 99)),
          ((47, 85), (64, 79), (84, 79)), ((76, 88), (70, 98), (67, 110)), ((66, 118), (75, 119), (78, 112)), ((86, 99), (100, 95), (120, 97))]
DROPS = [(33, 20, 6.5), (9, 70, 5.0), (50, 109, 5.0), (17, 14, 3.2), (99, 7, 2.4), (5, 30, 2.2)]
DOME = 8.5       # units of the box: the radius of the liquid's rounded edge
N = 520          # grid points a side
LOW, HIGH = -2.0, 122.0

outline = [START]
for c1, c2, end in CURVES:
    p0 = outline[-1]
    for i in range(1, 25):
        t = i / 24
        u = 1 - t
        outline.append(tuple(u ** 3 * p0[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t ** 3 * end[k] for k in (0, 1)))
A = np.array(outline, dtype=np.float64)
B = np.roll(A, -1, axis=0)   # the last point joins the first: the flat end that sits behind the plaque

xs = np.linspace(LOW, HIGH, N)
P = np.stack(np.meshgrid(xs, xs), axis=-1).reshape(-1, 2)
best = np.full(len(P), 1e9)
near = np.zeros((len(P), 2))
inside = np.zeros(len(P), dtype=bool)
for i, (a, b) in enumerate(zip(A, B)):
    ab = b - a
    t = np.clip(((P - a) @ ab) / max(ab @ ab, 1e-12), 0, 1)
    q = a + t[:, None] * ab
    d = np.hypot(*(P - q).T)
    if i < len(A) - 1:   # not the closing side: the syrup runs on behind the plaque there, so it does not round off
        take = d < best
        best[take], near[take] = d[take], q[take]
    crosses = (a[1] > P[:, 1]) != (b[1] > P[:, 1])
    with np.errstate(divide="ignore", invalid="ignore"):
        x_at = a[0] + (P[:, 1] - a[1]) / (b[1] - a[1]) * ab[0]
    inside ^= crosses & (P[:, 0] < x_at)
signed = np.where(inside, best, -best)
for cx, cy, r in DROPS:
    off = P - (cx, cy)
    dist = np.hypot(*off.T)
    s = r - dist
    take = s > signed
    signed[take] = s[take]
    near[take] = (cx, cy) + off[take] / np.maximum(dist[take], 1e-9)[:, None] * r

step = xs[1] - xs[0]
keep = signed > -step * 1.5
pos = np.where((signed > 0)[:, None], P, near)   # a point just outside is pulled onto the outline, for a smooth edge
d = np.clip(signed, 0, DOME)
height = np.sqrt(d * (2 * DOME - d)) * 0.82
swell = 1 + 0.045 * np.sin(P[:, 0] * 0.21 + P[:, 1] * 0.09) * np.sin(P[:, 1] * 0.17 - P[:, 0] * 0.05)   # liquid is never dead flat
height *= swell

index = -np.ones(len(P), dtype=int)
index[keep] = np.arange(keep.sum())
verts = [(x - 60, 60 - y, z) for (x, y), z in zip(pos[keep], height[keep])]
grid = index.reshape(N, N)
quads = np.stack([grid[:-1, :-1], grid[1:, :-1], grid[1:, 1:], grid[:-1, 1:]], axis=-1).reshape(-1, 4)
faces = [tuple(int(i) for i in q) for q in quads if q.min() >= 0]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
me = bpy.data.meshes.new("syrup")
me.from_pydata(verts, [], faces)
me.update()
for poly in me.polygons:
    poly.use_smooth = True
obj = bpy.data.objects.new("syrup", me)
scene.collection.objects.link(obj)


def lin(hexa):
    h = hexa.lstrip("#")
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)


mat = bpy.data.materials.new("syrup")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
coords = nt.nodes.new("ShaderNodeTexCoord")
split = nt.nodes.new("ShaderNodeSeparateXYZ")
span = nt.nodes.new("ShaderNodeMapRange")
ramp = nt.nodes.new("ShaderNodeValToRGB")
nt.links.new(coords.outputs["Object"], split.inputs[0])
nt.links.new(split.outputs["Y"], span.inputs[0])
span.inputs["From Min"].default_value, span.inputs["From Max"].default_value = -58, 58
nt.links.new(span.outputs[0], ramp.inputs[0])
stops = ramp.color_ramp.elements
stops[0].position, stops[0].color = 0.0, lin("#a80e72")
stops[1].position, stops[1].color = 1.0, lin("#ff6cc4")
mid = stops.new(0.55)
mid.color = lin("#e6249a")
nt.links.new(ramp.outputs[0], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.07
bsdf.inputs["Coat Weight"].default_value = 1.0
bsdf.inputs["Coat Roughness"].default_value = 0.03
nt.links.new(ramp.outputs[0], bsdf.inputs["Emission Color"])
bsdf.inputs["Emission Strength"].default_value = 0.16   # syrup lets light through: its shadows stay pink, not black
me.materials.append(mat)

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.85, 0.82, 0.95, 1)
bg.inputs[1].default_value = 0.35


def area(loc, size, power, color=(1, 1, 1), size_y=None):
    light = bpy.data.lights.new("a", "AREA")
    light.shape = "RECTANGLE"
    light.size, light.size_y = size, size_y or size
    light.energy, light.color = power, color
    o = bpy.data.objects.new("a", light)
    o.location = loc
    v = -o.location
    o.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


# all on the middle line: the page mirrors this picture for the other end of the plaque
area((0, 120, 90), 110, 200000, size_y=28)          # a long softbox above: the bright stripe along every strand
area((0, 30, 160), 90, 70000)
area((0, -130, 45), 140, 70000, (1.0, 0.72, 0.9), size_y=20)

cam = bpy.data.cameras.new("c")
cam.type, cam.ortho_scale = "ORTHO", HIGH - LOW
co = bpy.data.objects.new("c", cam)
co.location = (0, 0, 300)
scene.collection.objects.link(co)
scene.camera = co

scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = SIZE * 2
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)

big = bpy.data.images.load(OUT)   # half size: the supersample smooths the grain and the edge
big.scale(SIZE, SIZE)
big.filepath_raw, big.file_format = OUT, "PNG"
big.save()
