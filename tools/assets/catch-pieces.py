# The Gem Catch basket, rendered (art lane, 2026-12-15, queue item 29): a shallow gold-rimmed wicker dish seen from just above the front, its woven side lit and its dark inside
# showing through the opening.
#
#   blender -b -P tools/assets/catch-pieces.py -- --out DIR [--scale 2] [--samples 192] [--ss 2]
#
# The basket is 74 by 22 CSS px (css/minigames.css, .gc-basket); the picture fills it edge to edge so css/catchskin.css can lay it straight over the element. One PNG (RGBA):
# basket.png. tools/assets/catch-pieces-finish.py writes assets/catch/basket.webp.
import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/catch-pieces")
SCALE = float(opt("--scale", "2"))
SAMPLES = int(opt("--samples", "192"))
SS = int(opt("--ss", "2"))
os.makedirs(OUT, exist_ok=True)
PX = SCALE * SS
UNIT_PX, W, H = 74.0, 1.0, 22.0 / 74.0   # the element, in units (its width = 1)


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 8
    sc.render.resolution_x = int(round(W * UNIT_PX * PX))
    sc.render.resolution_y = int(round(H * UNIT_PX * PX))
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    return sc


def principled(m):
    return m.node_tree.nodes["Principled BSDF"]


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m


def noise_bump(m, scale, strength, aniso=(1, 1, 1), detail=6.0):
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale * aniso[0], scale * aniso[1], scale * aniso[2])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Detail"].default_value = detail
    nz.inputs["Roughness"].default_value = 0.6
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], principled(m).inputs["Normal"])
    return nz


def gold(tint=1.0):
    m = new_mat("brass")
    b = principled(m)
    b.inputs["Base Color"].default_value = (1.0 * tint, 0.72 * tint, 0.14 * tint, 1)
    b.inputs["Metallic"].default_value = 0.6
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Coat Weight"].default_value = 0.25
    b.inputs["Coat Roughness"].default_value = 0.15
    noise_bump(m, 6.0, 0.14, aniso=(1, 70, 1), detail=3.0)  # brushed
    return m


def glossy(name, base, rough=0.1, emission=None, strength=0.0):
    m = new_mat(name)
    b = principled(m)
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.03
    b.inputs["Specular IOR Level"].default_value = 0.8
    if emission:
        b.inputs["Emission Color"].default_value = (*emission, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


def radial(name, edge, centre, rough=0.12, scale=1.6, stretch=1.0):
    """A glossy face whose color runs from `edge` to `centre` (a spherical gradient on object coordinates; `stretch` squeezes it along y for a tall dial)."""
    m = glossy(name, edge, rough)
    nt = m.node_tree
    b = principled(m)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale / stretch, scale)
    gr = nt.nodes.new("ShaderNodeTexGradient")
    gr.gradient_type = "SPHERICAL"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*edge, 1)
    ramp.color_ramp.elements[1].color = (*centre, 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
    nt.links.new(gr.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m




def lights(world_strength=0.3):
    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.78, 0.76, 0.9, 1)
    bg.inputs["Strength"].default_value = world_strength
    bpy.ops.object.light_add(type="AREA", location=(-1.6, -1.9, 2.6))
    key = bpy.context.object
    key.data.energy = 105
    key.data.size = 2.2
    key.rotation_euler = (math.radians(35), math.radians(-24), 0)
    bpy.ops.object.light_add(type="AREA", location=(2.2, 1.6, 1.6))
    fill = bpy.context.object
    fill.data.energy = 16
    fill.data.size = 2.4
    fill.rotation_euler = (math.radians(-35), math.radians(40), 0)


def camera_tilt(deg, shift_y=0.0, dist=6.0):
    t = math.radians(deg)
    bpy.ops.object.camera_add(location=(0, -dist * math.sin(t), dist * math.cos(t)))
    cam = bpy.context.object
    cam.rotation_euler = (t, 0, 0)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 1.0
    cam.data.shift_y = shift_y
    bpy.context.scene.camera = cam


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)
    print("wrote", path)


DEPTH = 0.178


def radius_at(t):
    """The bowl's side: from the foot (t = 0) it bellies out fast and stands almost upright at the rim (t = 1)."""
    return 0.31 + 0.168 * math.sin(t * math.pi / 2) ** 0.8


def cord(points, thick, mat, closed=False):
    cu = bpy.data.curves.new("cord", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = thick
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (*co, 1)
    sp.use_cyclic_u = closed
    ob = bpy.data.objects.new("cord", cu)
    bpy.context.collection.objects.link(ob)
    cu.materials.append(mat)
    return ob


def straw(name, color):
    m = glossy(name, color, 0.34)
    b = principled(m)
    b.inputs["Coat Weight"].default_value = 0.6
    noise_bump(m, 40.0, 0.25)
    return m


def basket():
    """A woven bowl, strand by strand: upright stakes, and weavers that pass outside one stake and inside the next, each row the other way round."""
    stake_mat = straw("stake", (0.24, 0.09, 0.01))
    weavers = [straw(f"straw{i}", c) for i, c in enumerate(((0.74, 0.36, 0.035), (0.5, 0.22, 0.015), (0.86, 0.48, 0.07)))]
    stakes, rows = 26, 7
    for k in range(stakes):
        a = 2 * math.pi * (k + 0.5) / stakes
        cord([(radius_at(t / 16) * math.cos(a), radius_at(t / 16) * math.sin(a), DEPTH * t / 16) for t in range(17)], 0.0085, stake_mat)
    for row in range(rows):
        t = (row + 0.5) / rows
        r, z = radius_at(t), DEPTH * t
        pts = []
        for n in range(stakes * 12):
            a = 2 * math.pi * n / (stakes * 12)
            out = 0.013 * math.cos(a * stakes / 2 + row * math.pi)
            pts.append(((r + out) * math.cos(a), (r + out) * math.sin(a), z))
        cord(pts, 0.0118, weavers[row % 3], closed=True)
    # the floor and a dark lining just inside the stakes, so the inside reads deep and not see-through
    bpy.ops.mesh.primitive_circle_add(radius=0.3, fill_type="NGON", vertices=96, location=(0, 0, 0.012))
    bpy.context.object.data.materials.append(glossy("inside", (0.05, 0.022, 0.006), 0.8))
    n, rings = 128, 12  # the lining sits on the stakes' line, so the strands that pass inside them show against it
    verts = [((radius_at(j / rings) - 0.003) * math.cos(2 * math.pi * i / n), (radius_at(j / rings) - 0.003) * math.sin(2 * math.pi * i / n), DEPTH * j / rings) for j in range(rings + 1) for i in range(n)]
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(rings) for i in range(n)]
    me = bpy.data.meshes.new("lining")
    me.from_pydata(verts, [], faces)
    lm = new_mat("lining")
    principled(lm).inputs["Base Color"].default_value = (0.05, 0.02, 0.003, 1)
    principled(lm).inputs["Roughness"].default_value = 0.9
    principled(lm).inputs["Specular IOR Level"].default_value = 0.1
    me.materials.append(lm)
    bpy.context.collection.objects.link(bpy.data.objects.new("lining", me))
    # the rim: two gold cords twisted together, and a plain gold foot
    for phase in (0.0, math.pi):
        pts = []
        for n in range(720):
            a = 2 * math.pi * n / 720
            tw = a * 30 + phase
            r = 0.478 + 0.0095 * math.cos(tw)
            pts.append((r * math.cos(a), r * math.sin(a), DEPTH + 0.0095 * math.sin(tw)))
        cord(pts, 0.0125, gold(1.05), closed=True)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.312, minor_radius=0.018, major_segments=128, minor_segments=16, location=(0, 0, 0.004))
    t = bpy.context.object
    t.data.materials.append(gold(1.05))
    bpy.ops.object.shade_smooth()


fresh()
basket()
lights(0.42)
camera_tilt(81, DEPTH / 2 * math.sin(math.radians(81)))   # seen 9 degrees above the front, centred on the middle of the bowl
render(os.path.join(OUT, "basket.png"))
