# The Lucky Wheel's face: lacquered slices at the game's own odds (art lane, 2026-12-24).
# The slices are read from js/games/wheel.js (SEGMENTS), so their spans and colors cannot drift from the odds. The brass dividers are not in the picture:
# js/wheelart.js draws them as gold lines and rendered pins on the slice edges, so they stay crisp at any size. The picture is seen from straight
# above and turns with the wheel, so everything that lights it is a function of the radius alone: no highlight can point the wrong way after a spin.
# The paint is emitted at its own color (dark at the hub, the SEGMENTS color at 0.6 of the radius, a little lighter at the lip, like the drawn
# gradient in js/wheelart.js), so flat lacquer matches SEGMENTS exactly. A clear gloss on top reflects only the sky away from straight up: the flat
# face picks up no white veil, and the two raised moldings (a collar round the hub, a bead inside the lip) catch ring highlights.
# js/wheelart.js lays it under the live labels; the drawn SVG slices stay as the fallback.
#
#   blender -b -P tools/assets/wheel-face.py -- --out /path/face.png [--samples 32] [--size 1360]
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

SIZE = int(opt("--size", "1360"))
SAMPLES = int(opt("--samples", "32"))
OUT = opt("--out", os.path.join(ROOT, "face.png"))
SEG_ROWS = read_segments()
if sum(c for c, _ in SEG_ROWS) != 100:
    raise SystemExit("SEGMENTS chances do not sum to 100")


def linear(rgb):
    """Blender's node colors are linear: convert 0..255 sRGB channels."""
    out = []
    for c in rgb:
        v = c / 255.0
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return (out[0], out[1], out[2], 1.0)


def shade(hex_color, k):
    """js/wheelart.js shade(): k in -1..0 goes toward black, 0..1 toward white."""
    ch = [int(hex_color[i:i + 2], 16) for i in (1, 3, 5)]
    return [c * (1 + k) if k < 0 else c + (255 - c) * k for c in ch]


def to_blender(deg):
    """SVG angle (degrees from 12 o'clock, clockwise) to a direction in Blender's frame (y up)."""
    a = math.radians(deg - 90)
    return math.cos(a), -math.sin(a)  # the image's top edge is +Y in the top view


def ramp(tree, stops):
    """A color ramp node with the given (position, rgba) stops."""
    node = tree.nodes.new("ShaderNodeValToRGB")
    els = node.color_ramp.elements
    while len(els) < len(stops):
        els.new(0.5)
    for el, (pos, col) in zip(els, stops):
        el.position = pos
        el.color = col
    return node


def lacquer(name, color):
    """Paint emitted at its own color, shaded by the radius, under a clear gloss."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    tree = m.node_tree
    tree.nodes.remove(tree.nodes["Principled BSDF"])
    geo = tree.nodes.new("ShaderNodeNewGeometry")
    flat = tree.nodes.new("ShaderNodeVectorMath")
    flat.operation = "MULTIPLY"
    flat.inputs[1].default_value = (1.0 / SLICE_R, 1.0 / SLICE_R, 0.0)
    radius = tree.nodes.new("ShaderNodeVectorMath")
    radius.operation = "LENGTH"
    paint = ramp(tree, [(0.0, linear(shade(color, -0.5))), (0.6, linear(shade(color, 0.0))), (1.0, linear(shade(color, 0.18)))])
    # a soft contact shadow where each molding meets the flat face, so the two read as raised
    dist = tree.nodes.new("ShaderNodeVectorMath")
    dist.operation = "LENGTH"
    tree.links.new(geo.outputs["Position"], dist.inputs[0])
    lit, dim = (1.0, 1.0, 1.0, 1.0), (0.45, 0.45, 0.45, 1.0)
    stops = [(0.0, lit)]
    for center, half in MOLDINGS:
        for edge in (center - half, center + half):
            stops += [(edge - 0.022, lit), (edge, dim), (edge + 0.022, lit)]
    shadow = ramp(tree, stops)
    tree.links.new(dist.outputs["Value"], shadow.inputs["Fac"])
    paint_lit = tree.nodes.new("ShaderNodeVectorMath")
    paint_lit.operation = "MULTIPLY"
    emit = tree.nodes.new("ShaderNodeEmission")
    gloss = tree.nodes.new("ShaderNodeBsdfAnisotropic")
    gloss.inputs["Color"].default_value = (0.06, 0.06, 0.06, 1.0)
    gloss.inputs["Roughness"].default_value = 0.17
    add = tree.nodes.new("ShaderNodeAddShader")
    tree.links.new(geo.outputs["Position"], flat.inputs[0])
    tree.links.new(flat.outputs[0], radius.inputs[0])
    tree.links.new(radius.outputs["Value"], paint.inputs["Fac"])
    tree.links.new(paint.outputs["Color"], paint_lit.inputs[0])
    tree.links.new(shadow.outputs["Color"], paint_lit.inputs[1])
    tree.links.new(paint_lit.outputs[0], emit.inputs["Color"])
    tree.links.new(emit.outputs[0], add.inputs[0])
    tree.links.new(gloss.outputs[0], add.inputs[1])
    tree.links.new(add.outputs[0], tree.nodes["Material Output"].inputs["Surface"])
    return m


def bump(r, center, half, height):
    """A rounded ring molding: a raised cosine across center +- half."""
    d = (r - center) / half
    return height * 0.5 * (1 + math.cos(math.pi * d)) if abs(d) < 1 else 0.0


MOLDINGS = ((0.232, 0.04), (0.782, 0.036))  # (center radius, half width): the hub collar and the bead inside the lip


def height(r):
    return sum(bump(r, center, half, 0.017) for center, half in MOLDINGS)


def face_mesh(wedges, rings=420):
    """One domed disc: neighbouring wedges share their edge vertices, so there is no seam and no overlapping face at any edge.
    `wedges` is a list of (start, span) in degrees; face material i belongs to wedge i."""
    cols = []  # (angle, wedge index of the faces that start here)
    for i, (start, span) in enumerate(wedges):
        steps = max(2, int(math.ceil(span / 0.75)))
        cols += [(start + span * k / steps, i) for k in range(steps)]
    me = bpy.data.meshes.new("Face")
    bm = bmesh.new()
    hub = bm.verts.new((0.0, 0.0, height(0.0)))
    grid = []
    for deg, _ in cols:
        x, y = to_blender(deg)
        grid.append([bm.verts.new((x * r, y * r, height(r))) for r in (SLICE_R * j / rings for j in range(1, rings + 1))])
    for c, (_, mat) in enumerate(cols):
        a, b = grid[c], grid[(c + 1) % len(cols)]
        # b is clockwise of a seen from above, so this winding is counter-clockwise and the normal points up
        for verts in [(hub, b[0], a[0])] + [(a[j], b[j], b[j + 1], a[j + 1]) for j in range(rings - 1)]:
            f = bm.faces.new(verts)
            f.material_index = mat
            f.smooth = True
    bm.normal_update()
    if sum(f.normal.z for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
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

# the sky the gloss reflects, by height above the face (1 is straight up). Black overhead, so flat lacquer keeps its color; a bright band
# and a dim one lower down, which the slopes of the moldings pick up as rings. Symmetric about the axis.
world = bpy.data.worlds.new("World")
world.use_nodes = True
tree = world.node_tree
bg = tree.nodes["Background"]
coord = tree.nodes.new("ShaderNodeTexCoord")
split = tree.nodes.new("ShaderNodeSeparateXYZ")
black = (0.0, 0.0, 0.0, 1.0)
sky = ramp(tree, [(0.1, black), (0.45, (0.12, 0.1, 0.08, 1.0)), (0.66, (0.015, 0.012, 0.01, 1.0)),
                  (0.78, (1.0, 0.95, 0.85, 1.0)), (0.86, (1.0, 0.95, 0.85, 1.0)), (0.94, black)])
tree.links.new(coord.outputs["Generated"], split.inputs[0])
tree.links.new(split.outputs["Z"], sky.inputs["Fac"])
tree.links.new(sky.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 7.0
scene.world = world

cam = bpy.data.cameras.new("Cam")
cam.type = "ORTHO"
cam.ortho_scale = 2.0  # the unit disc fills the picture: x in -1..1 is the 200 unit box
cam_obj = bpy.data.objects.new("Cam", cam)
cam_obj.location = (0, 0, 5)
bpy.context.collection.objects.link(cam_obj)
scene.camera = cam_obj

# slices at each chance's own share of the turn
start = 0.0
wedges = []
colors = []
for chance, color in SEG_ROWS:
    span = chance / 100.0 * 360.0
    if span <= 0:
        continue
    wedges.append((start, span))
    colors.append(color)
    start += span
me = face_mesh(wedges)
for i, color in enumerate(colors):
    me.materials.append(lacquer("Lacquer%d" % i, color))
bpy.context.collection.objects.link(bpy.data.objects.new("Face", me))

scene.render.filepath = os.path.abspath(OUT)
bpy.ops.render.render(write_still=True)
print("rendered", scene.render.filepath, flush=True)
