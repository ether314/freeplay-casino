# The Marble Race board, rendered like a studio product shot: a violet lacquered wall with a pegboard of tiny holes, maple side posts, four brass-braced ramps that each throw a
# soft shadow on the wall, and a checkered finish strip above a dark catch tray. Art lane, 2026-12-15, queue item 10: the old backdrop was a dark violet shaft with a pale cone,
# and the game's gold bars floated on it with no shadow and nothing holding them up.
#
#   blender -b -P tools/assets/marbles-board.py -- --out DIR [--w 1440] [--samples 80] [--ss 1]
#
# The picture is the board of js/games/marbles.js seen straight from above: 360 by 540 logical pixels, one pixel is 1/100 of a Blender unit, x to the right and y DOWN as the canvas
# has it. The game still draws its own gold bar for each ramp, at the size, place and angle below (RAMP_W, RAMP_H, RAMP_YS and the 140 / 220 centers and +-0.3 rad it uses; the
# playtest tools/playtest/marbles-skin.cjs reads them from the game and fails if they drift), so what is rendered here is what the bar casts and what holds it up: a shadow toward the
# lower right (the light is up and to the left) and two brass braces under each bar. Output: board-<w>-raw.png (opaque, 2:3).
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/marbles-board")
WIDTH = int(opt("--w", "1440"))
SAMPLES = int(opt("--samples", "80"))
SS = int(opt("--ss", "1"))
os.makedirs(OUT, exist_ok=True)

W = 360
H = 540
FINISH_Y = 470
RAMP_W = 250
RAMP_H = 10
RAMP_YS = [118, 212, 306, 400]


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
    """A box between logical corners (x0, y0) and (x1, y1), from height z0 to z1 (logical pixels)."""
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


def wood_mat():
    m = bpy.data.materials.new("maple")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.inputs["Scale"].default_value = 34.0
    wave.inputs["Distortion"].default_value = 1.4
    wave.inputs["Detail"].default_value = 5.0
    wave.wave_type = "BANDS"
    wave.bands_direction = "Y"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.30, 0.13, 0.04, 1)
    ramp.color_ramp.elements[1].color = (0.62, 0.34, 0.12, 1)
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.38
    b.inputs["Coat Weight"].default_value = 0.8
    b.inputs["Coat Roughness"].default_value = 0.08
    return m


# ---- materials -------------------------------------------------------------------------------------------------------------------------------------------
wall = mat("wall", (0.05, 0.012, 0.16), 0.0, 0.3, coat=0.8, coat_rough=0.08)
brass = mat("brass", (1.0, 0.55, 0.12), 1.0, 0.2)
hole = mat("hole", (0.003, 0.0, 0.015), 0.0, 0.9)
tray = mat("tray", (0.01, 0.025, 0.03), 0.0, 0.5, coat=0.5, coat_rough=0.15)
glow = mat("glow", (0.02, 0.3, 0.12), 0.0, 0.4, emit=(0.02, 0.9, 0.3), emit_strength=1.0)
white = mat("white", (0.9, 0.9, 0.92), 0.0, 0.35, coat=0.6, coat_rough=0.1)
black = mat("black", (0.012, 0.012, 0.02), 0.0, 0.35, coat=0.6, coat_rough=0.1)
maple = wood_mat()

# ---- the wall and its pegboard ---------------------------------------------------------------------------------------------------------------------------
box("wall", -6, -6, W + 6, H + 6, -6, 0, wall)
holes = 0
for gy in range(16, FINISH_Y - 8, 22):
    for gx in range(30, W - 20, 22):
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=S(1.5), depth=S(0.4), location=(X(gx), Y(gy), S(0.15)))
        bpy.context.object.data.materials.append(hole)
        holes += 1

# ---- side posts, top lip ---------------------------------------------------------------------------------------------------------------------------------
for side, (x0, x1) in enumerate(((-6, 12), (W - 12, W + 6))):
    box(f"post{side}", x0, -6, x1, H + 6, 0, 10, maple, bevel=3.5)
    for k in range(6):
        y = 40 + k * 84
        cx = 5.0 if side == 0 else W - 5.0
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=S(2.6), depth=S(2.0), location=(X(cx), Y(y), S(10.6)))
        bpy.context.object.data.materials.append(brass)
box("lip", -6, -6, W + 6, 7, 0, 9, maple, bevel=3.0)

# ---- the ramps: a shadow-casting stand-in for each bar (the game draws the gold bar) and two brass braces under each --------------------------------------
for k, y in enumerate(RAMP_YS):
    even = k % 2 == 0
    cx = 140 if even else 220
    ang = 0.3 if even else -0.3  # canvas angle, clockwise positive; in the render's frame (y up) that is the opposite sign
    # the stand-in bar: floats 6 px above the wall, so its shadow falls well to the lower right
    bpy.ops.mesh.primitive_cube_add(size=1, location=(X(cx), Y(y), S(10)))
    o = bpy.context.object
    o.scale = (S(RAMP_W), S(RAMP_H), S(8))
    o.rotation_euler[2] = -ang
    o.data.materials.append(brass)
    o.visible_camera = False
    # two braces, each a brass strap from the bar's underside to a screw head on the wall, in the bar's own frame
    for lx in (-72, 72):
        bx = cx + lx * math.cos(ang) + 17 * -math.sin(ang)
        by = y + lx * math.sin(ang) + 17 * math.cos(ang)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(X(bx), Y(by), S(3.2)))
        o = bpy.context.object
        o.scale = (S(8), S(26), S(5.2))
        o.rotation_euler[2] = -ang
        o.data.materials.append(brass)
        bev = o.modifiers.new("bevel", "BEVEL")
        bev.width = S(1.4)
        bev.segments = 3
        sx = cx + lx * math.cos(ang) + 28 * -math.sin(ang)
        sy = y + lx * math.sin(ang) + 28 * math.cos(ang)
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=S(3.6), depth=S(2.2), location=(X(sx), Y(sy), S(1.2)))
        bpy.context.object.data.materials.append(brass)

# ---- the finish strip and the catch tray -----------------------------------------------------------------------------------------------------------------
cw = (W - 24) / 18.0
for i in range(18):
    for j in range(2):
        m = white if (i + j) % 2 == 0 else black
        box(f"chk{i}_{j}", 12 + i * cw, FINISH_Y - 8 + j * 8, 12 + (i + 1) * cw, FINISH_Y + j * 8, 0, 1.4, m, bevel=0.3)
box("tray", 12, FINISH_Y + 8, W - 12, H + 6, -4, 0.5, tray)
box("trayglow", 12, FINISH_Y + 8, W - 12, FINISH_Y + 11, 0.5, 1.6, glow, bevel=0.4)
box("trayfront", 12, H - 6, W - 12, H + 6, 0, 6, maple, bevel=2.0)

# ---- lights and camera -----------------------------------------------------------------------------------------------------------------------------------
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
ramp.color_ramp.elements[0].color = (0.02, 0.01, 0.08, 1)
ramp.color_ramp.elements[1].color = (0.55, 0.5, 0.85, 1)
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
fill.visible_glossy = False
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
print("wrote", path, holes, "holes")
