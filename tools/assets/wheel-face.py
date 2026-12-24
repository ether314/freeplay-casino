# The Lucky Wheel's face: lacquered slices at the game's own odds (art lane, 2026-12-24).
# The slices are read from js/games/wheel.js (SEGMENTS), so their spans and colors cannot drift from the odds. The brass dividers are not in the picture:
# js/wheelart.js draws them as gold lines and rendered pins on the slice edges, so they stay crisp at any size. The picture is seen from straight
# above, lit by one overhead light and an even world, so every light is placed evenly around the axis: it turns with the wheel, so no highlight
# can point the wrong way after a spin. js/wheelart.js lays it under the live labels; the drawn SVG slices stay as the fallback.
#
#   blender -b -P tools/assets/wheel-face.py -- --out /path/face.png [--samples 64] [--size 768]
#   python3 -I tools/assets/wheel-face.py --finish /path/face.png     (writes assets/wheel/face.webp, 680 px: the 340 CSS px wheel at 2x)
#
# The picture is a 200 unit box like the SVG viewBox: the slices reach 84 units (the lip, js/wheelart.js SLICE_R), and outside that the
# picture is transparent, so the rim and groove underneath show through. 1 Blender unit is the wheel's radius (100 SVG units).
import math
import os
import re
import sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
SLICE_R = 0.84  # js/wheelart.js SLICE_R (84 of 100 units)
SRC = os.path.join(ROOT, "js", "games", "wheel.js")


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


if "--finish" in argv:
    from PIL import Image

    src = argv[argv.index("--finish") + 1]
    dst = os.path.join(ROOT, "assets", "wheel", "face.webp")
    Image.open(src).convert("RGBA").convert("RGBa").resize((680, 680), Image.LANCZOS).convert("RGBA").save(
        dst, "WEBP", quality=88, alpha_quality=100, method=6, use_sharp_yuv=True)
    print("wrote", dst, os.path.getsize(dst), "bytes")
    sys.exit(0)


def read_segments():
    """Chance (hundredths) and color of each SEGMENTS entry, in order, from js/games/wheel.js."""
    text = open(SRC, encoding="utf-8").read()
    block = text[text.index("export const SEGMENTS"):]
    block = block[:block.index("];")]
    rows = re.findall(r"chance:\s*(\d+).*?color:\s*'(#[0-9a-fA-F]{6})'", block)
    if not rows:
        raise SystemExit("no SEGMENTS rows found in " + SRC)
    return [(int(c), col) for c, col in rows]


import bmesh  # noqa: E402
import bpy  # noqa: E402

SIZE = int(opt("--size", "768"))
SAMPLES = int(opt("--samples", "64"))
OUT = opt("--out", os.path.join(ROOT, "face.png"))
SEG_ROWS = read_segments()
if sum(c for c, _ in SEG_ROWS) != 100:
    raise SystemExit("SEGMENTS chances do not sum to 100")


def srgb(hex_color):
    """Blender's node colors are linear: convert a #rrggbb sRGB value."""
    out = []
    for i in (1, 3, 5):
        v = int(hex_color[i:i + 2], 16) / 255.0
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return (out[0], out[1], out[2], 1.0)


def to_blender(deg):
    """SVG angle (degrees from 12 o'clock, clockwise) to a point on the unit circle at SLICE_R, in Blender's frame (y up)."""
    a = math.radians(deg - 90)
    return math.cos(a), -math.sin(a)  # the image's top edge is +Y in the top view


def lacquer(name, color):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = srgb(color)
    bsdf.inputs["Roughness"].default_value = 0.16
    bsdf.inputs["Specular IOR Level"].default_value = 0.35
    bsdf.inputs["Coat Weight"].default_value = 0.6
    bsdf.inputs["Coat Roughness"].default_value = 0.04
    return m


def flat_mesh(name, polys, z):
    """One mesh of planar polygons (lists of (x, y)) at height z, normals up."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    for poly in polys:
        # counter-clockwise seen from above (+Z), so every face's normal points up; recalc is not used, because on a flat
        # mesh it may pick the downward side, which renders a wedge black
        area = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
        pts = poly if area >= 0 else list(reversed(poly))
        bm.faces.new([bm.verts.new((x, y, z)) for x, y in pts])
    bm.to_mesh(me)
    bm.free()
    me.update()
    return me


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_x = SIZE
scene.render.resolution_y = SIZE
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"

# an even world and one overhead panel: both are symmetric about the axis
world = bpy.data.worlds.new("World")
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.9, 0.88, 0.84, 1.0)
bg.inputs["Strength"].default_value = 0.7
scene.world = world
light = bpy.data.lights.new("Overhead", "AREA")
light.energy = 30.0
light.size = 2.4
light_obj = bpy.data.objects.new("Overhead", light)
light_obj.location = (0, 0, 4)
bpy.context.collection.objects.link(light_obj)

cam = bpy.data.cameras.new("Cam")
cam.type = "ORTHO"
cam.ortho_scale = 2.0  # the unit disc fills the picture: x in -1..1 is the 200 unit box
cam_obj = bpy.data.objects.new("Cam", cam)
cam_obj.location = (0, 0, 5)
bpy.context.collection.objects.link(cam_obj)
scene.camera = cam_obj

# slices: a fan of triangles per wedge, at the chance's own share of the turn
start = 0.0
edges = []
for i, (chance, color) in enumerate(SEG_ROWS):
    span = chance / 100.0 * 360.0
    if span <= 0:
        continue
    steps = max(2, int(math.ceil(span / 2.0)))
    # each wedge runs 0.6 degrees into the next, so no sub-pixel seam shows as a dark line; the gold edge lines in js/wheelart.js cover the overlap
    over = span + 0.6
    arc = [to_blender(start + over * k / steps) for k in range(steps + 1)]
    poly = [(0.0, 0.0)] + [(x * SLICE_R, y * SLICE_R) for x, y in arc]
    obj = bpy.data.objects.new("Slice%d" % i, flat_mesh("Slice%d" % i, [poly], 0.0))
    obj.data.materials.append(lacquer("Lacquer%d" % i, color))
    bpy.context.collection.objects.link(obj)
    edges.append(start)
    start += span

scene.render.filepath = os.path.abspath(OUT)
bpy.ops.render.render(write_still=True)
print("rendered", scene.render.filepath, flush=True)
