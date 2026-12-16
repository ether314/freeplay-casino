# The Penalty Shootout ball, rendered: a leather football built as a real truncated icosahedron (twelve black pentagons and twenty white hexagons), puffed out to a sphere with the
# smooth, lit from the upper left on a transparent background. Art lane, 2026-12-15, queue item 13: the old ball was a white SVG circle with five black dots.
#
#   blender -b -P tools/assets/penalty-ball.py -- --out DIR [--size 128] [--samples 96] [--ss 2]
#
# One picture, ball.png (RGBA, the ball filling the frame edge to edge so css/penaltyskin.css can lay it over the game's .pen-ball box, which the game moves and sizes). tools/assets/penalty-ball-finish.py
# shrinks it to assets/penalty/ball.webp.
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/penalty-ball")
SIZE = int(opt("--size", "128"))
SAMPLES = int(opt("--samples", "96"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.device = "CPU"
scene.cycles.use_denoising = False
scene.render.resolution_x = SIZE * SS
scene.render.resolution_y = SIZE * SS
scene.render.film_transparent = True
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"


def mat(name, base, rough, coat):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.12
    return m


white = mat("white", (0.86, 0.86, 0.88), 0.34, 0.7)
black = mat("black", (0.012, 0.012, 0.02), 0.32, 0.7)

# a truncated icosahedron: bevel every vertex of an icosahedron by a third of its edges
bm = bmesh.new()
bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
bmesh.ops.bevel(bm, geom=list(bm.verts), offset=33.3333, offset_type="PERCENT", affect="VERTICES", segments=1)
for f in bm.faces:
    f.material_index = 1 if len(f.verts) == 5 else 0
    f.smooth = True
me = bpy.data.meshes.new("ball")
bm.to_mesh(me)
bm.free()
ball = bpy.data.objects.new("ball", me)
bpy.context.collection.objects.link(ball)
bpy.context.view_layer.objects.active = ball
ball.data.materials.append(white)
ball.data.materials.append(black)
# smooth it (Subsurf) and puff every panel out to the unit sphere (Cast). The seam lines are not modeled: an inset ring between panels was tried, and the subdivision swelled it into wide gray bands.
sub = ball.modifiers.new("sub", "SUBSURF")
sub.levels = 3
sub.render_levels = 3
cast = ball.modifiers.new("cast", "CAST")   # after the Subsurf, which would otherwise pull the surface in to about 0.9: this puts every vertex on the unit sphere
cast.factor = 1.0
cast.cast_type = "SPHERE"
cast.radius = 1.0

# ---- lights and camera -----------------------------------------------------------------------------------------------------------------------------------
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bgn = world.node_tree.nodes["Background"]
bgn.inputs["Color"].default_value = (0.6, 0.65, 0.85, 1)
bgn.inputs["Strength"].default_value = 0.9
bpy.ops.object.light_add(type="AREA", location=(-2.6, -3.0, 3.0))
key = bpy.context.object
key.data.energy = 420
key.data.size = 2.4
key.rotation_euler = (math.radians(55), 0, math.radians(-40))
bpy.ops.object.light_add(type="AREA", location=(3.0, -2.0, 0.6))
fill = bpy.context.object
fill.data.energy = 110
fill.data.size = 2.4
fill.rotation_euler = (math.radians(82), 0, math.radians(56))
bpy.ops.object.camera_add(location=(0, -6, 0))
cam = bpy.context.object
cam.rotation_euler = (math.radians(90), 0, 0)
cam.data.type = "ORTHO"
cam.data.ortho_scale = 2.04  # the ball's radius is exactly 1 (Cast), so this fills the frame edge to edge
scene.camera = cam
# turn the ball so a pentagon sits a little up and left of center, as on the old one
ball.rotation_euler = (math.radians(24), math.radians(12), math.radians(-18))

path = os.path.join(OUT, "ball.png")
scene.render.filepath = path
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
bpy.ops.render.render(write_still=True)
print("wrote", path)
