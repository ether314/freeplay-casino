# Ring Echo's wheel face (art lane, 2026-12-24, the owner: "use blender to make the assets hyper realistic for the casino"): twelve wedges of ivory and
# gold lacquer, raised brass dividers with a domed pin each, and a brass ring around the hub (the rim is its own picture). It turns with the ring, so every light is placed evenly
# around the axis: no highlight or shadow can point the wrong way after a spin.
#
#   blender -b -P tools/assets/ring-face.py -- --out face.png [--samples 96]
#   python3 -I tools/assets/ring-face.py --finish face.png     (writes assets/wheel/ring-face.webp, 496 px: the 248 CSS px ring at 2x)
#
#   ... -- --spoke --out spoke.png, then --finish spoke.png --spoke     (writes assets/wheel/spoke.webp: one divider and its pin, pointing to 12 o'clock
#       from the center of the picture, which js/wheelart.js turns to each slice edge of the Lucky Wheel)
#
# The wedges sit where the game puts them (js/games/ringecho.js): the first is centered at 12 o'clock and they run clockwise, 30 degrees each, ivory first.
import math
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "wheel", "ring-face.webp")

if "--finish" in argv:
    from PIL import Image

    spoke = "--spoke" in argv
    size = (400, 400) if spoke else (496, 496)
    dst = os.path.join(os.path.dirname(OUT), "spoke.webp") if spoke else OUT
    Image.open(argv[argv.index("--finish") + 1]).convert("RGBA").convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA").save(dst, "WEBP", quality=90, alpha_quality=100, method=6, use_sharp_yuv=True)
    sys.exit(0)

import bmesh
import bpy


def opt(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


def lin(hexa):
    h = hexa.lstrip("#")
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))


def mat(name, hexa, rough=0.35, metal=0.0, coat=0.0, grain=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(hexa), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.1
    b.inputs["Specular IOR Level"].default_value = 0.25
    if grain:   # a fine mottling in the lacquer, seen up close
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 26.0
        noise.inputs["Detail"].default_value = 6.0
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        nt.links.new(geo.outputs["Position"], noise.inputs["Vector"])
        ramp = nt.nodes.new("ShaderNodeMapRange")
        ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.3, 0.7
        ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = 1.0 - grain, 1.0 + grain
        nt.links.new(noise.outputs["Fac"], ramp.inputs["Value"])
        scale = nt.nodes.new("ShaderNodeVectorMath")
        scale.operation = "SCALE"
        scale.inputs[0].default_value = lin(hexa)
        nt.links.new(ramp.outputs["Result"], scale.inputs["Scale"])
        nt.links.new(scale.outputs["Vector"], b.inputs["Base Color"])
    return m


def mesh(name, verts, faces, m, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def at(clock, r, z):
    """A point `clock` degrees clockwise from 12 o'clock (+y is up in the picture)."""
    a = math.radians(clock)
    return (r * math.sin(a), r * math.cos(a), z)


def wedge(k, m, steps=24, rings=12):
    # a shallow dish: the face rises a little toward the rim, so the lacquer shades from hub to edge
    verts, faces = [], []
    for j in range(rings + 1):
        r = j / rings
        for i in range(steps + 1):
            verts.append(at(-15 + 30 * k + 30 * i / steps, r, 0.09 * r ** 3))
    for j in range(rings):
        for i in range(steps):
            a = j * (steps + 1) + i
            faces.append((a, a + 1, a + steps + 2, a + steps + 1))
    mesh("wedge", verts, [f[::-1] for f in faces], m, smooth=True)


def lathe(profile, m, seg=192):
    verts, faces = [], []
    n = len(profile)
    for i in range(seg):
        for r, z in profile:
            verts.append(at(360 * i / seg, r, z))
    for i in range(seg):
        for k in range(n - 1):
            a, b = i * n + k, ((i + 1) % seg) * n + k
            faces.append((a, b, b + 1, a + 1))
    ob = mesh("ring", verts, faces, m, smooth=True)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()


def divider(clock, m, half=0.013, height=0.03):
    """A rounded brass bar lying along a wedge's edge."""
    a = math.radians(clock)
    side = (math.cos(a), -math.sin(a))
    verts, faces, n, steps = [], [], 9, 24
    for j in range(steps + 1):
        r = 0.2 + (0.8 - 0.2) * j / steps
        base = at(clock, r, 0.09 * r ** 3)
        for i in range(n):
            t = math.pi * i / (n - 1)
            u = math.cos(t) * half
            verts.append((base[0] + side[0] * u, base[1] + side[1] * u, base[2] + math.sin(t) * height))
    for j in range(steps):
        for i in range(n - 1):
            p = j * n + i
            faces.append((p, p + 1, p + n + 1, p + n))
    ob = mesh("divider", verts, faces, m, smooth=True)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()


def pin(clock, r, m):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=0.036)
    me = bpy.data.meshes.new("pin")
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new("pin", me)
    ob.location = at(clock, r, 0.09 * r ** 3 + 0.022)
    bpy.context.scene.collection.objects.link(ob)


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

ivory = mat("ivory", "#f6ecce", rough=0.3, coat=0.5, grain=0.035)
amber = mat("amber", "#e3c176", rough=0.3, coat=0.5, grain=0.07)
brass = mat("brass", "#d9a53c", rough=0.22, metal=1.0)
spoke_only = "--spoke" in argv
for k in range(0 if spoke_only else 12):
    wedge(k, ivory if k % 2 == 0 else amber)
for k in range(0 if spoke_only else 12):
    divider(15 + 30 * k, brass)
    pin(15 + 30 * k, 0.795, brass)
if spoke_only:   # the Lucky Wheel's: flat, a little finer, its pin just inside the rim picture
    divider(0, brass, half=0.015, height=0.03)
    pin(0, 0.805, brass)
else:
    lathe([(0.262, 0.0), (0.272, 0.028), (0.292, 0.034), (0.312, 0.028), (0.322, 0.002)], brass)

world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (1.0, 0.98, 0.95, 1)
bg.inputs["Strength"].default_value = 0.68
# eight soft lights in a circle: highlights on the brass, the same from every angle of the spin
for k in range(8):
    light = bpy.data.lights.new(f"ring{k}", "AREA")
    light.size, light.energy, light.color = 0.5, 1.7, (1.0, 0.93, 0.8)
    ob = bpy.data.objects.new(f"ring{k}", light)
    ob.location = at(45 * k, 1.5, 0.9)
    ob.rotation_euler = (-ob.location).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(ob)

if spoke_only:   # a lone bar reads round only with a light straight above (also the same at every turn) and less fill
    bg.inputs["Strength"].default_value = 0.3
    top = bpy.data.lights.new("top", "AREA")
    top.size, top.energy, top.color = 0.9, 16.0, (1.0, 0.95, 0.84)
    ob = bpy.data.objects.new("top", top)
    ob.location = (0, 0, 1.6)
    sc.collection.objects.link(ob)

cam = bpy.data.cameras.new("cam")
cam.type, cam.ortho_scale = "ORTHO", 2.0
co = bpy.data.objects.new("cam", cam)
co.location = (0, 0, 4)
sc.collection.objects.link(co)
sc.camera = co

sc.render.engine = "CYCLES"
sc.cycles.samples = int(opt("--samples", "96"))
sc.cycles.use_denoising = False
sc.cycles.filter_width = 1.2
sc.view_settings.view_transform = "Standard"
sc.render.film_transparent = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.resolution_x = sc.render.resolution_y = 1488
sc.render.filepath = os.path.abspath(opt("--out", "/tmp/ring-face.png"))
bpy.ops.render.render(write_still=True)
print("wrote", sc.render.filepath)
