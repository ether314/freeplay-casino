# The coin of Coin Towers, rendered: a thick brushed-gold coin with a milled rim, a raised outer ring and a small star on its face, seen from a low front angle the way
# the piles show it. Art lane, 2026-12-15, queue item 20: the old coins were gold radial-gradient ellipses.
#
#   blender -b -P tools/assets/cointower-coin.py -- --out DIR [--samples 256] [--ss 2]
#
# One PNG (RGBA, transparent): coin.png. tools/assets/cointower-coin-finish.py crops it to the coin and writes assets/cointowers/coin.webp.
# `--elev 90 --square 1 --name coin-top` looks straight down on the face instead (Coin Pusher's coins, seen from above): tools/assets/pusher-coin-finish.py writes assets/coinpusher/coin.webp.
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/cointower-coin")
SAMPLES = int(opt("--samples", "256"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)
ELEV = float(opt("--elev", "17.5"))   # degrees above the table: the face is an ellipse about 0.3 as tall as it is wide (90: straight down, a circle)
THICK = 0.16  # of a coin whose radius is 1

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = SAMPLES
sc.cycles.device = "CPU"
sc.cycles.use_denoising = False
SQUARE = opt("--square", "0") == "1"
sc.render.resolution_x = (480 if SQUARE else 640) * SS // 2
sc.render.resolution_y = (480 if SQUARE else 300) * SS // 2
sc.render.film_transparent = True
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"


def mat_gold(rough=0.28):
    m = bpy.data.materials.new("gold")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (1.0, 0.66, 0.1, 1)
    b.inputs["Metallic"].default_value = 0.72
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 0.3
    b.inputs["Coat Roughness"].default_value = 0.12
    return m


def bump(m, source, strength, dist=0.02):
    nt = m.node_tree
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = strength
    bu.inputs["Distance"].default_value = dist
    nt.links.new(source, bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])


# the coin: a cylinder with a soft bevel; its rim is milled with vertical ridges (a wave texture along the UV's round-the-rim axis)
bpy.ops.mesh.primitive_cylinder_add(radius=1.0, depth=THICK, vertices=128, location=(0, 0, THICK / 2))
coin = bpy.context.object
bv = coin.modifiers.new("bevel", "BEVEL")
bv.width = 0.022
bv.segments = 3
bpy.ops.object.shade_smooth()
m = mat_gold()
nt = m.node_tree
uv = nt.nodes.new("ShaderNodeTexCoord")
wave = nt.nodes.new("ShaderNodeTexWave")
wave.wave_type = "BANDS"
wave.bands_direction = "X"
wave.inputs["Scale"].default_value = 96.0
wave.inputs["Distortion"].default_value = 0.0
nt.links.new(uv.outputs["UV"], wave.inputs["Vector"])
bump(m, wave.outputs["Fac"], 0.55, 0.01)
coin.data.materials.append(m)

# the raised outer ring on the face and a small star in the middle
bpy.ops.mesh.primitive_torus_add(major_radius=0.86, minor_radius=0.045, major_segments=128, minor_segments=16, location=(0, 0, THICK))
ring = bpy.context.object
bpy.ops.object.shade_smooth()
ring.data.materials.append(mat_gold(0.22))
pts = []
for i in range(10):
    a = math.pi / 2 + math.pi * i / 5
    r = 0.4 if i % 2 == 0 else 0.17
    pts.append((r * math.cos(a), r * math.sin(a)))
bm = bmesh.new()
vs = [bm.verts.new((x, y, THICK)) for x, y in pts]
f = bm.faces.new(vs)
res = bmesh.ops.extrude_face_region(bm, geom=[f])
top = [v for v in res["geom"] if isinstance(v, bmesh.types.BMVert)]
bmesh.ops.translate(bm, vec=(0, 0, 0.03), verts=top)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("star")
bm.to_mesh(me)
bm.free()
star = bpy.data.objects.new("star", me)
bpy.context.collection.objects.link(star)
star.data.materials.append(mat_gold(0.2))
sb = star.modifiers.new("bevel", "BEVEL")
sb.width = 0.008
sb.segments = 2

# lights: a key from the upper left, a low fill from the right, a calm world
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.9, 0.86, 0.78, 1)
bg.inputs["Strength"].default_value = 0.34
bpy.ops.object.light_add(type="AREA", location=(-2.2, -2.6, 3.4))
key = bpy.context.object
key.data.energy = 150
key.data.size = 2.4
key.rotation_euler = (math.radians(38), math.radians(-30), 0)
bpy.ops.object.light_add(type="AREA", location=(3.0, -1.6, 1.4))
fill = bpy.context.object
fill.data.energy = 40
fill.data.size = 2.2
fill.rotation_euler = (math.radians(65), math.radians(48), 0)

# the camera: orthographic, low and in front
e = math.radians(ELEV)
D = 8.0
bpy.ops.object.camera_add(location=(0, -D * math.cos(e), D * math.sin(e) + THICK / 2))
cam = bpy.context.object
cam.rotation_euler = (math.radians(90 - ELEV), 0, 0)
cam.data.type = "ORTHO"
cam.data.ortho_scale = 2.2
sc.camera = cam

sc.render.filepath = os.path.join(OUT, opt("--name", "coin") + ".png")
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
bpy.ops.render.render(write_still=True)
print("wrote", sc.render.filepath)
