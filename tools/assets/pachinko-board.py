# The Pachinko board, rendered like a studio product shot: a deep-blue lacquered panel with a brass rail down each side, a soft contact shadow and a brass collar under
# every pin, a recessed bin tray with brass dividers and a row of lit jewel lamps in the rails. Art lane, 2026-12-15, queue item 9: the old backdrop was a dark
# panel with out-of-focus blobs, and the pins were flat dots floating on it.
#
#   blender -b -P tools/assets/pachinko-board.py -- --out DIR [--w 720] [--samples 48] [--ss 2]
#
# The picture is the board of js/games/pachinko.js seen straight from above: 360 by 540 logical pixels, one pixel is 1/100 of a Blender unit, x to the right and y
# DOWN as the canvas has it. The pins stand where the game's own layout puts them (ROWS, ROW_GAP, TOP_PIN_Y and BINS below are copied from it; the playtest
# tools/playtest/pachinko-skin.cjs reads the game's file and fails if they drift). The game still draws its own gold pin on top, so the pin is not rendered here:
# only what the pin casts (a shadow toward the lower right, the light being up and to the left) and the collar it sits in. Output: board-<w>.png (opaque).
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/pachinko-board")
WIDTH = int(opt("--w", "720"))
SAMPLES = int(opt("--samples", "48"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)

W = 360
H = 540
BINS = 7
BIN_W = W / BINS
BIN_TOP = H - 74
PIN_R = 4.5
ROWS = 9
ROW_GAP = 40
TOP_PIN_Y = 110


def X(x):
    return (x - W / 2) / 100.0


def Y(y):
    return (H / 2 - y) / 100.0


def S(v):
    return v / 100.0


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.device = "CPU"
scene.cycles.use_denoising = False
scene.render.resolution_x = WIDTH * SS
scene.render.resolution_y = int(WIDTH * 1.5) * SS
scene.render.film_transparent = False
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"


def mat(name, base, metallic=0.0, rough=0.5, emit=None, emit_strength=0.0, coat=0.0, coat_rough=0.05):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = coat_rough
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    return m


def box(name, x0, y0, x1, y1, z0, z1, material, bevel=1.2):
    """A box between logical corners (x0, y0) and (x1, y1), from height z0 to z1 (both in logical pixels)."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    bpy.ops.mesh.primitive_cube_add(size=1, location=(X(cx), Y(cy), S((z0 + z1) / 2)))
    o = bpy.context.object
    o.name = name
    o.scale = (S(x1 - x0), S(y1 - y0), S(z1 - z0))
    o.data.materials.append(material)
    bev = o.modifiers.new("bevel", "BEVEL")
    bev.width = S(min(bevel, (x1 - x0) / 3, (y1 - y0) / 3, (z1 - z0) / 2.2))
    bev.segments = 3
    return o


def cyl(name, x, y, r, z0, z1, material, verts=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=S(r), depth=S(z1 - z0), location=(X(x), Y(y), S((z0 + z1) / 2)))
    o = bpy.context.object
    o.name = name
    o.data.materials.append(material)
    bev = o.modifiers.new("bevel", "BEVEL")
    bev.width = S(min(0.5, r / 4, (z1 - z0) / 2.5))
    bev.segments = 2
    return o


# ---- materials -------------------------------------------------------------------------------------------------------------------------------------------
lacquer = mat("lacquer", (0.004, 0.008, 0.07), 0.0, 0.22, coat=1.0, coat_rough=0.06)
brass = mat("brass", (1.0, 0.55, 0.12), 1.0, 0.2)
tray = mat("tray", (0.02, 0.016, 0.03), 0.0, 0.55, coat=0.4, coat_rough=0.2)
# linear values: sRGB lifts a middle channel a lot, so each lamp keeps two channels near zero to stay a jewel color and not a pastel
lamp_cols = [(1.0, 0.012, 0.05), (1.0, 0.3, 0.0), (0.02, 0.9, 0.1), (0.03, 0.2, 1.0), (0.5, 0.02, 1.0)]
lamps = [mat(f"lamp{i}", tuple(v * 0.3 for v in c), 0.0, 0.4, emit=c, emit_strength=1.0, coat=0.0) for i, c in enumerate(lamp_cols)]
ring_mat = mat("collar", (0.9, 0.62, 0.18), 1.0, 0.3)
hole_mat = mat("hole", (0.002, 0.003, 0.02), 0.0, 0.9)

# ---- the board -------------------------------------------------------------------------------------------------------------------------------------------
box("panel", -6, -6, W + 6, H + 6, -6, 0, lacquer)

# the lacquer carries a faint pattern of diamond lines, so a flat reflection of the sky still has something to break it up
dia = mat("inlay", (0.012, 0.03, 0.16), 0.0, 0.2, coat=1.0, coat_rough=0.05)
for i in range(-9, 22):
    c = i * 60
    for sgn in (1, -1):
        # a thin raised line at 45 degrees, clipped to the panel by sitting under the rails and tray
        bpy.ops.mesh.primitive_plane_add(size=1, location=(X(c if sgn > 0 else W - c), Y(H / 2), S(0.08)))
        o = bpy.context.object
        o.scale = (S(0.9), S(H * 1.8), 1)
        o.rotation_euler[2] = math.radians(45 * sgn)
        o.data.materials.append(dia)

# the rails: brass, rounded, with a lamp set in every 54 px
for side, (x0, x1) in enumerate(((-6, 14), (W - 14, W + 6))):
    box(f"rail{side}", x0, -6, x1, H + 6, 0, 10, brass, bevel=4.0)
    for k in range(8):
        y = 30 + k * 54
        cx = 7.0 if side == 0 else W - 7.0
        bpy.ops.mesh.primitive_uv_sphere_add(radius=S(3.6), segments=32, ring_count=16, location=(X(cx), Y(y), S(9.6)))
        o = bpy.context.object
        o.scale[2] = 0.7
        o.data.materials.append(lamps[(k + side * 2) % len(lamps)])

# a brass lip across the top
box("toprail", -6, -6, W + 6, 8, 0, 9, brass, bevel=3.0)

# ---- pins: the collar and the shadow (the pin itself is the game's) --------------------------------------------------------------------------------------
pins = []
for r in range(ROWS):
    y = TOP_PIN_Y + r * ROW_GAP
    xs = [(c + 0.5) * BIN_W for c in range(BINS)] if r % 2 else [(c + 1) * BIN_W for c in range(BINS - 1)]
    pins += [(x, y) for x in xs]

for i, (x, y) in enumerate(pins):
    cyl(f"collar{i}", x, y, PIN_R + 1.9, 0, 0.9, ring_mat, 32)
    cyl(f"hole{i}", x, y, PIN_R + 0.3, 0.9, 1.0, hole_mat, 24)
    # an invisible stand-in for the pin that is only there to cast its shadow (the game paints the gold pin over this spot)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=S(PIN_R * 0.95), depth=S(8), location=(X(x), Y(y), S(5)))
    o = bpy.context.object
    o.data.materials.append(brass)
    o.visible_camera = False

# ---- the bin tray ----------------------------------------------------------------------------------------------------------------------------------------
box("tray", 13, BIN_TOP, W - 13, H + 6, -3, 0.5, tray)
for i in range(BINS + 1):
    x = min(max(i * BIN_W, 15), W - 15)
    box(f"div{i}", x - 2.6, BIN_TOP - 4, x + 2.6, H + 6, 0, 14, brass, bevel=1.6)
box("sill", 13, BIN_TOP - 6, W - 13, BIN_TOP, 0, 6, brass, bevel=2.2)

# ---- lights and camera -----------------------------------------------------------------------------------------------------------------------------------
# a big soft key from the upper left, a weaker fill from the right, and a studio gradient in the world for the lacquer to reflect
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
nt = world.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
out = nt.nodes.new("ShaderNodeOutputWorld")
bg = nt.nodes.new("ShaderNodeBackground")
grad = nt.nodes.new("ShaderNodeTexGradient")
coord = nt.nodes.new("ShaderNodeTexCoord")
ramp = nt.nodes.new("ShaderNodeValToRGB")
mapn = nt.nodes.new("ShaderNodeMapping")
mapn.inputs["Rotation"].default_value = (0, math.radians(90), math.radians(35))
nt.links.new(coord.outputs["Generated"], mapn.inputs["Vector"])
nt.links.new(mapn.outputs["Vector"], grad.inputs["Vector"])
nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
ramp.color_ramp.elements[0].color = (0.01, 0.015, 0.07, 1)
ramp.color_ramp.elements[1].color = (0.45, 0.55, 0.85, 1)
nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 0.9
nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

bpy.ops.object.light_add(type="AREA", location=(-2.6, 3.4, 3.2))
key = bpy.context.object
key.data.energy = 300
key.data.size = 1.6
key.rotation_euler = (math.radians(38), math.radians(-30), math.radians(-25))
bpy.ops.object.light_add(type="AREA", location=(2.6, -1.0, 2.2))
fill = bpy.context.object
fill.data.energy = 90
fill.data.size = 2.5
fill.visible_glossy = False  # it only lights; its reflection in the lacquer was a hard grey wedge
fill.rotation_euler = (math.radians(-20), math.radians(32), math.radians(35))

bpy.ops.object.camera_add(location=(0, 0, 8))
cam = bpy.context.object
cam.data.type = "ORTHO"
cam.data.ortho_scale = 5.4  # the larger side of the picture: the height
cam.rotation_euler = (0, 0, 0)
scene.camera = cam

path = os.path.join(OUT, f"board-{WIDTH}-raw.png")
scene.render.filepath = path
scene.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)
print("wrote", path, len(pins), "pins")
