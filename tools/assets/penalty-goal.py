# The Penalty Shootout goal, rendered like a studio product shot: a white frame (two posts and a crossbar, round and glossy) and a real net hung behind it, strand by strand, with a back net that
# billows a little, two side nets and a roof net, so the goal has depth where the old one was a flat grid of lines in a box. Art lane, 2026-12-15, queue item 11.
#
#   blender -b -P tools/assets/penalty-goal.py -- --out DIR [--w 1100] [--samples 64] [--ss 2] [--layer all|frame|net]
#
# The picture has the goal box's own proportions: css/penalty.css makes .pen-goal 86% of the stage wide and 60% of its height, and the stage is 1 : 0.92, so the box is 1.558 times wider than
# tall (ASPECT below; tools/playtest/penalty-skin.cjs reads the box's size on the real page and fails if the picture's proportion drifts from it). The camera looks straight at the goal from
# 6 m away, centered, with its field of view set so that the frame's outer edges are exactly the picture's edges. Transparent background: only the frame and the strands are drawn, so
# the stadium behind the page's stage shows through the net. Output: goal-<w>-raw.png (RGBA).
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/penalty-goal")
WIDTH = int(opt("--w", "1100"))
SAMPLES = int(opt("--samples", "64"))
SS = int(opt("--ss", "2"))
LAYER = opt("--layer", "all")   # "frame" or "net" renders one layer alone (the other is hidden from the camera but still shades it), so the page can move the net on a score
os.makedirs(OUT, exist_ok=True)

ASPECT = 1.558          # the goal box's width over its height on the page
GW = 3.0                # the frame's outer width, meters of the model
GH = GW / ASPECT        # its outer height
POST = 0.055            # the post's radius
DEPTH_TOP = 1.55        # how far back the net's roof goes
DEPTH_GND = 1.9         # and its floor
DIST = 6.0              # camera distance from the frame's plane

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.device = "CPU"
scene.cycles.use_denoising = False
scene.render.resolution_x = WIDTH * SS
scene.render.resolution_y = int(round(WIDTH / ASPECT)) * SS
scene.render.film_transparent = True
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"


def mat(name, base, rough=0.5, metallic=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    return m


frame_mat = mat("frame", (0.92, 0.93, 0.96), 0.3, 0.0, coat=0.7)
net_mat = mat("net", (0.85, 0.88, 0.95), 0.7)
back_mat = mat("netback", (0.5, 0.54, 0.68), 0.8)   # the back net sits deeper in the shade


def cyl_between(p0, p1, r, material):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=r, depth=d.length, location=(p0 + p1) / 2)
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return o


def sphere(p, r, material):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=40, ring_count=20, location=p)
    bpy.context.object.data.materials.append(material)
    bpy.ops.object.shade_smooth()


# The frame. Axes: x to the right, z up, y away from the camera (the camera sits at y = -DIST). The frame's plane is y = 0; its outer edges are x = +-GW/2, z = 0 and z = GH.
xo = GW / 2 - POST      # the post's axis
zt = GH - POST          # the crossbar's axis
cyl_between((-xo, 0, 0), (-xo, 0, zt), POST, frame_mat)
cyl_between((xo, 0, 0), (xo, 0, zt), POST, frame_mat)
cyl_between((-xo, 0, zt), (xo, 0, zt), POST, frame_mat)
sphere((-xo, 0, zt), POST, frame_mat)
sphere((xo, 0, zt), POST, frame_mat)
# the back stays: thinner bars from the post tops to the ground at the back, as a real goal has
SR = POST * 0.28
cyl_between((-xo, 0, zt), (-xo, DEPTH_GND, 0), SR, frame_mat)
cyl_between((xo, 0, zt), (xo, DEPTH_GND, 0), SR, frame_mat)
cyl_between((-xo, DEPTH_GND, 0), (xo, DEPTH_GND, 0), SR, frame_mat)

# The net: a grid of cells over each of four surfaces, drawn as thin strands (a wireframe of a flat grid mesh).
CELL = 0.105


def net_surface(name, corners, billow=0.0, material=None, nu=None, nv=None):
    """A quad net between four corners (p00, p10, p11, p01), divided into cells of about CELL; billow pushes its middle toward +y (away from the camera) by that many meters."""
    p00, p10, p11, p01 = [Vector(c) for c in corners]
    nu = nu or max(2, int(round((p10 - p00).length / CELL)))
    nv = nv or max(2, int(round((p01 - p00).length / CELL)))
    verts, faces = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv
            p = (p00 * (1 - u) + p10 * u) * (1 - v) + (p01 * (1 - u) + p11 * u) * v
            p = p + Vector((0, billow * math.sin(math.pi * u) * math.sin(math.pi * v), 0))
            verts.append(p)
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material or net_mat)
    wf = o.modifiers.new("strands", "WIREFRAME")
    wf.thickness = 0.0062
    wf.use_even_offset = True
    wf.use_replace = True
    return o


bz = POST * 0.4  # the net hangs from the inner edge of the frame
net_surface("back", [(-xo, DEPTH_GND, 0.0), (xo, DEPTH_GND, 0.0), (xo, DEPTH_TOP, zt), (-xo, DEPTH_TOP, zt)], billow=0.08, material=back_mat)
net_surface("left", [(-xo, 0, 0.0), (-xo, DEPTH_GND, 0.0), (-xo, DEPTH_TOP, zt), (-xo, 0, zt)])
net_surface("right", [(xo, 0, 0.0), (xo, DEPTH_GND, 0.0), (xo, DEPTH_TOP, zt), (xo, 0, zt)])
net_surface("roof", [(-xo, 0, zt), (xo, 0, zt), (xo, DEPTH_TOP, zt), (-xo, DEPTH_TOP, zt)], billow=0.0)

# ---- lights and camera -----------------------------------------------------------------------------------------------------------------------------------
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
nt = world.node_tree
bgn = nt.nodes["Background"]
bgn.inputs["Color"].default_value = (0.55, 0.62, 0.8, 1)
bgn.inputs["Strength"].default_value = 0.9

bpy.ops.object.light_add(type="AREA", location=(-3.2, -3.0, 4.2))
key = bpy.context.object
key.data.energy = 520
key.data.size = 3.0
key.rotation_euler = (math.radians(55), 0, math.radians(-38))
bpy.ops.object.light_add(type="AREA", location=(3.5, -2.5, 1.5))
fill = bpy.context.object
fill.data.energy = 140
fill.data.size = 3.0
fill.rotation_euler = (math.radians(75), 0, math.radians(52))

bpy.ops.object.camera_add(location=(0, -DIST, GH / 2))
cam = bpy.context.object
cam.rotation_euler = (math.radians(90), 0, 0)
cam.data.sensor_fit = "HORIZONTAL"
cam.data.lens_unit = "FOV"
cam.data.angle = 2 * math.atan((GW / 2) / DIST)  # the frame's outer width fills the picture
scene.camera = cam

# One layer alone: objects of the other layer stay in the scene (they still cast shadows and show in reflections) but the camera does not see them.
if LAYER != "all":
    for ob in bpy.data.objects:
        if ob.type != "MESH":
            continue
        is_frame = bool(ob.data.materials) and ob.data.materials[0] == frame_mat
        ob.visible_camera = (LAYER == "frame") == is_frame

path = os.path.join(OUT, f"goal-{WIDTH}-raw.png" if LAYER == "all" else f"goal-{LAYER}-{WIDTH}-raw.png")
scene.render.filepath = path
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
bpy.ops.render.render(write_still=True)
print("wrote", path)
