# Pack Rip foil packs (art lane): wraps the label painted by gimp/pack-art.scm around a pillowy foil pouch with crimped top and bottom seals and a
# crinkled, mirror-like skin, lit by a rainbow softbox the camera cannot see, and renders it straight on with a transparent background.
#
#   blender -b --python tools/assets/packrip/packs.py -- ART_DIR OUT_DIR [sprout,ember,prism]
# ART_DIR holds label-<tier>.png (1024 by 1600); OUT_DIR gets pack-<tier>.png (1024 by 1600).
import math
import os
import subprocess
import sys

import bmesh
import bpy
from mathutils import Vector, noise

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ART, OUT = argv[0], argv[1]
TIERS = argv[2].split(",") if len(argv) > 2 else ["sprout", "ember", "prism"]
SAMPLES = int(os.environ.get("PACK_SAMPLES", "96"))
RES_W = int(os.environ.get("PACK_RES", "1024"))
SET = os.environ.get("PACK_SET", "")  # the set whose label is wrapped: its softbox ramp follows the label colors (pack rounds, round 2)
W, H = 1.0, 1.5625
ZIG, TOOTH, ZROWS = 0.024, 0.0625, 8  # round 16: tooth depth, tooth pitch (16 teeth across) and the rows the cut tapers over
EMBOSS = float(os.environ.get("PACK_EMBOSS", "0.6"))  # round 18: strength of the label-brightness bump
# a bright (sky) label already reflects a lot, and the softbox mirror, the key and rim lights and the clear coat on top of it blow out white patches and a milky haze:
# Cloudreach takes a dimmer softbox, dimmer lights, a thinner coat and less metal (a metal foil reflects the dark room, which turned a pale sky grey and
# the rocks black). (softbox strength, exposure, light scale, coat weight, metallic);
# PACK_SHEET, PACK_EXPO, PACK_LIGHT, PACK_COAT and PACK_METAL override them for a test render
SHEET_K, EXPO, LIGHT_K, COAT, METAL = {"cloudreach": (0.35, -0.1, 0.6, 0.12, 0.25)}.get(SET, (0.8, -0.15, 1.0, 0.35, 0.55))
SHEET_K = float(os.environ.get("PACK_SHEET", SHEET_K))
EXPO = float(os.environ.get("PACK_EXPO", EXPO))
LIGHT_K = float(os.environ.get("PACK_LIGHT", LIGHT_K))
COAT = float(os.environ.get("PACK_COAT", COAT))
METAL = float(os.environ.get("PACK_METAL", METAL))
SEAL = 0.12  # the crimped seals take this fraction of the height at each end


def lin(c):
    return (c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1.0)


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def build_pouch(mat):
    nx, ny = 150, 240
    bm = bmesh.new()
    verts = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            u = i / nx
            v = j / ny
            x = (u - 0.5) * W
            z = (v - 0.5) * H
            a = abs(2 * u - 1)  # 0 centre, 1 side
            b = abs(2 * v - 1)  # 0 middle, 1 end
            edge = 1.0 - SEAL * 2  # where the seal starts, in |2v-1|
            body = smoothstep(1.0 - SEAL * 2 * 1.35, 1.0 - SEAL * 2 * 0.55, 1.0 - b) if False else 1.0 - smoothstep(0.70, 0.86, b)
            side = max(0.0, 1.0 - a ** 5) ** 0.55
            depth = 0.015 + (0.26 - 0.015) * body * side  # pack rounds, round 7 (rejected): 0.5 changed only the seals' curve
            # the crimp: fine ridges across the seals, fading into the body
            seal_w = smoothstep(0.70, 0.88, b)
            ridge = 0.012 * (0.5 + 0.5 * math.cos(2 * math.pi * x / 0.026)) * seal_w
            # crinkles: wide soft creases in the body, tighter ones in the seals
            # pack rounds, round 17 (rejected): 0.034 instead of 0.018 on the wide crinkle mottled the mascot's face like smudges
            wr = noise.turbulence(Vector((x * 3.0, z * 3.0, 0.5)), 3, False) * 0.018 * body + noise.turbulence(Vector((x * 7.0, z * 7.0, 2.5)), 2, False) * 0.004
            y = -(depth + ridge + wr)
            # pack rounds, round 16: a serrated (pinked) edge on both seals, like a sealed foil pack: the last ZROWS rows are pulled in by a triangle wave, tapering to nothing so the grid cannot fold
            k = min(j, ny - j)
            if k < ZROWS:
                tri = abs(((x / TOOTH) % 1.0) * 2 - 1)
                z += (-1 if j > ny / 2 else 1) * ZIG * tri * (1.0 - k / ZROWS)
            row.append(bm.verts.new((x, y, z)))
        verts.append(row)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i]))
    uv = bm.loops.layers.uv.new("uv")
    for f in bm.faces:
        for lp in f.loops:
            co = lp.vert.co
            lp[uv].uv = (co.x / W + 0.5, co.z / H + 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("pouch")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("pouch", me)
    bpy.context.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = True
    ob.data.materials.append(mat)
    return ob


def render(tier):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 6
    sc.cycles.glossy_bounces = 4
    sc.render.resolution_x = RES_W
    sc.render.resolution_y = int(RES_W * 1.5625)
    sc.render.film_transparent = True
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.exposure = EXPO
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.3, 0.3, 0.34, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35
    sc.world = world

    m = bpy.data.materials.new("foil")
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    img = bpy.data.images.load(os.path.join(ART, "label-%s.png" % tier))
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Cubic"
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    noise_t = nt.nodes.new("ShaderNodeTexNoise")
    noise_t.inputs["Scale"].default_value = 9.0
    noise_t.inputs["Detail"].default_value = 6.0
    noise_t.inputs["Roughness"].default_value = 0.6
    coord = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(coord.outputs["Object"], noise_t.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.1
    bump.inputs["Distance"].default_value = 0.01
    nt.links.new(noise_t.outputs["Fac"], bump.inputs["Height"])
    # pack rounds, round 18: the label's own brightness is a second bump, so the gold lettering, the frame and the gems stand proud like stamped foil and catch the softbox at their edges
    # the label carries film grain, and as bump it made smooth bodies gritty: the height is the label's brightness blurred 1.4 px (ImageMagick; Blender's own python has no numpy), so edges stay crisp and the grain drops out
    hp = os.path.join(OUT, "height-%s.png" % tier)
    subprocess.run(["convert", os.path.join(ART, "label-%s.png" % tier), "-colorspace", "Gray", "-blur", "0x1.4", "-depth", "8", hp], check=True)
    himg = bpy.data.images.load(hp)
    himg.colorspace_settings.name = "Non-Color"
    himg.pack()
    os.remove(hp)
    htex = nt.nodes.new("ShaderNodeTexImage")
    htex.image = himg
    htex.interpolation = "Cubic"
    bw = nt.nodes.new("ShaderNodeRGBToBW")
    nt.links.new(htex.outputs["Color"], bw.inputs["Color"])
    emboss = nt.nodes.new("ShaderNodeBump")
    emboss.inputs["Strength"].default_value = EMBOSS
    emboss.inputs["Distance"].default_value = 0.01
    nt.links.new(bw.outputs["Val"], emboss.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], emboss.inputs["Normal"])
    nt.links.new(emboss.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Metallic"].default_value = METAL
    # pack rounds, round 23 (rejected): a roughness per tier (Sprout 0.42, Ember 0.34, Prism 0.24) changed the packs by 2.2% and 2.9% RMSE against a 1.4% noise floor (Ember, unchanged, moved 1.4%); the three read the same side by side. The tiers already read apart by their ribbon, gems, mascot and softbox ramp.
    bsdf.inputs["Roughness"].default_value = 0.34
    bsdf.inputs["Coat Weight"].default_value = COAT
    bsdf.inputs["Coat Roughness"].default_value = 0.1
    build_pouch(m)

    # a softbox behind the camera that the camera cannot see: the foil mirrors it, so the crinkles flash in rainbow bands
    bpy.ops.mesh.primitive_plane_add(size=6.0, location=(0, -2.6, 0.2), rotation=(-math.pi / 2, 0, 0))
    sheet = bpy.context.object
    sheet.visible_camera = False
    em = bpy.data.materials.new("sheet")
    em.use_nodes = True
    et = em.node_tree
    et.nodes.clear()
    eo = et.nodes.new("ShaderNodeOutputMaterial")
    ee = et.nodes.new("ShaderNodeEmission")
    ec = et.nodes.new("ShaderNodeTexCoord")
    emap = et.nodes.new("ShaderNodeMapping")
    emap.inputs["Rotation"].default_value = (0, 0, 0.5)
    eg = et.nodes.new("ShaderNodeTexGradient")
    er = et.nodes.new("ShaderNodeValToRGB")
    et.links.new(ec.outputs["Generated"], emap.inputs["Vector"])
    et.links.new(emap.outputs["Vector"], eg.inputs["Vector"])
    et.links.new(eg.outputs["Fac"], er.inputs["Fac"])
    et.links.new(er.outputs["Color"], ee.inputs["Color"])
    et.links.new(ee.outputs[0], eo.inputs[0])
    stops = {
        "sprout": [(0.0, (0.1, 0.25, 0.2)), (0.25, (0.7, 1.0, 0.8)), (0.45, (0.15, 0.3, 0.3)), (0.65, (0.6, 0.95, 1.0)), (0.85, (0.1, 0.2, 0.25)), (1.0, (0.8, 1.0, 0.7))],
        "ember": [(0.0, (0.25, 0.08, 0.05)), (0.25, (1.0, 0.8, 0.5)), (0.45, (0.3, 0.1, 0.08)), (0.65, (1.0, 0.55, 0.35)), (0.85, (0.2, 0.06, 0.05)), (1.0, (1.0, 0.85, 0.5))],
        "prism": [(0.0, (1.0, 0.5, 0.7)), (0.2, (0.6, 0.5, 1.0)), (0.4, (0.4, 0.95, 1.0)), (0.6, (0.7, 1.0, 0.5)), (0.8, (1.0, 0.85, 0.4)), (1.0, (1.0, 0.5, 0.8))],
    }[tier]
    # a set's own reflected light: a red label under a green softbox washes toward olive, so the sets with a strong palette bring their own ramps
    own = {
        "starfall": {
            "sprout": [(0.0, (0.05, 0.1, 0.3)), (0.25, (0.6, 0.8, 1.0)), (0.45, (0.1, 0.15, 0.35)), (0.65, (0.55, 0.95, 1.0)), (0.85, (0.06, 0.1, 0.28)), (1.0, (0.8, 0.9, 1.0))],
            "ember": [(0.0, (0.2, 0.05, 0.2)), (0.25, (1.0, 0.6, 0.85)), (0.45, (0.25, 0.08, 0.25)), (0.65, (0.95, 0.5, 1.0)), (0.85, (0.15, 0.05, 0.2)), (1.0, (1.0, 0.75, 0.9))],
        },
        "frostveil": {
            "sprout": [(0.0, (0.1, 0.2, 0.35)), (0.25, (0.85, 0.95, 1.0)), (0.45, (0.15, 0.3, 0.45)), (0.65, (0.7, 0.9, 1.0)), (0.85, (0.1, 0.2, 0.3)), (1.0, (0.9, 1.0, 1.0))],
            "ember": [(0.0, (0.22, 0.08, 0.2)), (0.25, (1.0, 0.75, 0.9)), (0.45, (0.28, 0.1, 0.24)), (0.65, (0.95, 0.6, 0.85)), (0.85, (0.18, 0.07, 0.18)), (1.0, (1.0, 0.85, 0.95))],
        },
        "gearwick": {
            "sprout": [(0.0, (0.2, 0.12, 0.04)), (0.25, (1.0, 0.85, 0.5)), (0.45, (0.25, 0.15, 0.05)), (0.65, (1.0, 0.72, 0.32)), (0.85, (0.18, 0.1, 0.04)), (1.0, (1.0, 0.88, 0.55))],
            "ember": [(0.0, (0.25, 0.08, 0.06)), (0.25, (1.0, 0.7, 0.6)), (0.45, (0.3, 0.1, 0.08)), (0.65, (1.0, 0.55, 0.45)), (0.85, (0.2, 0.07, 0.06)), (1.0, (1.0, 0.78, 0.65))],
        },
        "dawnpetal": {
            "sprout": [(0.0, (0.22, 0.06, 0.14)), (0.25, (1.0, 0.75, 0.88)), (0.45, (0.26, 0.08, 0.17)), (0.65, (1.0, 0.62, 0.8)), (0.85, (0.18, 0.05, 0.12)), (1.0, (1.0, 0.82, 0.9))],
            "ember": [(0.0, (0.28, 0.1, 0.04)), (0.25, (1.0, 0.78, 0.55)), (0.45, (0.32, 0.12, 0.05)), (0.65, (1.0, 0.62, 0.4)), (0.85, (0.22, 0.08, 0.04)), (1.0, (1.0, 0.82, 0.6))],
        },
        "playmoor": {
            "sprout": [(0.0, (0.05, 0.1, 0.28)), (0.25, (0.72, 0.86, 1.0)), (0.45, (0.07, 0.13, 0.32)), (0.65, (0.84, 0.93, 1.0)), (0.85, (0.04, 0.09, 0.24)), (1.0, (0.78, 0.9, 1.0))],
            "ember": [(0.0, (0.3, 0.05, 0.04)), (0.25, (1.0, 0.74, 0.66)), (0.45, (0.36, 0.07, 0.05)), (0.65, (1.0, 0.62, 0.5)), (0.85, (0.24, 0.04, 0.03)), (1.0, (1.0, 0.8, 0.7))],
        },
        "honeyglen": {
            "sprout": [(0.0, (0.05, 0.16, 0.06)), (0.25, (0.78, 0.96, 0.62)), (0.45, (0.07, 0.2, 0.08)), (0.65, (0.88, 0.97, 0.7)), (0.85, (0.04, 0.12, 0.05)), (1.0, (0.82, 0.97, 0.66))],
            "ember": [(0.0, (0.3, 0.16, 0.02)), (0.25, (1.0, 0.86, 0.5)), (0.45, (0.36, 0.2, 0.03)), (0.65, (1.0, 0.78, 0.34)), (0.85, (0.24, 0.13, 0.02)), (1.0, (1.0, 0.88, 0.56))],
        },
        "sailhaven": {
            "sprout": [(0.0, (0.03, 0.14, 0.2)), (0.25, (0.7, 0.94, 0.96)), (0.45, (0.04, 0.17, 0.24)), (0.65, (0.82, 0.97, 0.98)), (0.85, (0.02, 0.11, 0.17)), (1.0, (0.76, 0.95, 0.96))],
            "ember": [(0.0, (0.3, 0.08, 0.04)), (0.25, (1.0, 0.76, 0.62)), (0.45, (0.36, 0.1, 0.05)), (0.65, (1.0, 0.68, 0.5)), (0.85, (0.24, 0.06, 0.03)), (1.0, (1.0, 0.82, 0.68))],
        },
        "millstead": {
            "sprout": [(0.0, (0.04, 0.1, 0.3)), (0.25, (0.74, 0.86, 1.0)), (0.45, (0.06, 0.13, 0.35)), (0.65, (0.84, 0.92, 1.0)), (0.85, (0.03, 0.08, 0.25)), (1.0, (0.78, 0.89, 1.0))],
            "ember": [(0.0, (0.34, 0.04, 0.08)), (0.25, (1.0, 0.7, 0.74)), (0.45, (0.4, 0.05, 0.1)), (0.65, (1.0, 0.6, 0.66)), (0.85, (0.26, 0.03, 0.06)), (1.0, (1.0, 0.8, 0.82))],
        },
        "palmshore": {
            "sprout": [(0.0, (0.02, 0.17, 0.16)), (0.25, (0.68, 0.98, 0.92)), (0.45, (0.03, 0.2, 0.19)), (0.65, (0.8, 0.99, 0.94)), (0.85, (0.02, 0.13, 0.12)), (1.0, (0.74, 0.98, 0.92))],
            "ember": [(0.0, (0.34, 0.09, 0.04)), (0.25, (1.0, 0.78, 0.6)), (0.45, (0.4, 0.11, 0.05)), (0.65, (1.0, 0.68, 0.48)), (0.85, (0.26, 0.07, 0.03)), (1.0, (1.0, 0.84, 0.66))],
        },
        "rootholm": {
            "sprout": [(0.0, (0.07, 0.14, 0.05)), (0.25, (0.8, 0.96, 0.62)), (0.45, (0.09, 0.18, 0.06)), (0.65, (0.92, 0.96, 0.74)), (0.85, (0.06, 0.12, 0.04)), (1.0, (0.86, 0.97, 0.7))],
            "ember": [(0.0, (0.26, 0.09, 0.03)), (0.25, (1.0, 0.78, 0.52)), (0.45, (0.32, 0.12, 0.04)), (0.65, (1.0, 0.66, 0.4)), (0.85, (0.22, 0.08, 0.03)), (1.0, (1.0, 0.84, 0.6))],
        },
        "archivale": {
            "sprout": [(0.0, (0.03, 0.15, 0.12)), (0.25, (0.72, 0.98, 0.88)), (0.45, (0.04, 0.19, 0.15)), (0.65, (0.86, 0.98, 0.84)), (0.85, (0.03, 0.12, 0.1)), (1.0, (0.8, 0.97, 0.9))],
            "ember": [(0.0, (0.24, 0.04, 0.1)), (0.25, (1.0, 0.74, 0.76)), (0.45, (0.3, 0.05, 0.12)), (0.65, (1.0, 0.62, 0.58)), (0.85, (0.2, 0.03, 0.08)), (1.0, (1.0, 0.82, 0.8))],
        },
        "rainshrine": {
            "sprout": [(0.0, (0.04, 0.15, 0.17)), (0.25, (0.72, 0.96, 0.92)), (0.45, (0.05, 0.19, 0.21)), (0.65, (0.88, 0.97, 0.9)), (0.85, (0.03, 0.12, 0.14)), (1.0, (0.8, 0.97, 0.94))],
            "ember": [(0.0, (0.28, 0.05, 0.08)), (0.25, (1.0, 0.76, 0.7)), (0.45, (0.34, 0.07, 0.1)), (0.65, (1.0, 0.64, 0.5)), (0.85, (0.24, 0.04, 0.07)), (1.0, (1.0, 0.84, 0.78))],
        },
        "glasshouse": {
            "sprout": [(0.0, (0.04, 0.16, 0.18)), (0.25, (0.7, 1.0, 0.92)), (0.45, (0.05, 0.2, 0.22)), (0.65, (0.9, 1.0, 0.78)), (0.85, (0.03, 0.13, 0.15)), (1.0, (0.8, 1.0, 0.94))],
            "ember": [(0.0, (0.26, 0.06, 0.14)), (0.25, (1.0, 0.76, 0.8)), (0.45, (0.32, 0.08, 0.16)), (0.65, (1.0, 0.64, 0.62)), (0.85, (0.22, 0.05, 0.12)), (1.0, (1.0, 0.84, 0.84))],
        },
        "fairgleam": {
            "sprout": [(0.0, (0.06, 0.14, 0.24)), (0.25, (0.7, 0.92, 1.0)), (0.45, (0.08, 0.18, 0.3)), (0.65, (1.0, 0.82, 0.55)), (0.85, (0.05, 0.12, 0.2)), (1.0, (0.82, 0.96, 1.0))],
            "ember": [(0.0, (0.26, 0.06, 0.1)), (0.25, (1.0, 0.74, 0.62)), (0.45, (0.32, 0.08, 0.12)), (0.65, (1.0, 0.62, 0.45)), (0.85, (0.22, 0.05, 0.08)), (1.0, (1.0, 0.84, 0.7))],
        },
        "papermere": {
            "sprout": [(0.0, (0.08, 0.1, 0.26)), (0.25, (0.78, 0.82, 1.0)), (0.45, (0.1, 0.13, 0.3)), (0.65, (1.0, 0.78, 0.7)), (0.85, (0.07, 0.09, 0.22)), (1.0, (0.86, 0.9, 1.0))],
            "ember": [(0.0, (0.26, 0.07, 0.06)), (0.25, (1.0, 0.76, 0.66)), (0.45, (0.32, 0.09, 0.07)), (0.65, (1.0, 0.66, 0.5)), (0.85, (0.22, 0.06, 0.05)), (1.0, (1.0, 0.84, 0.72))],
        },
        "neonvale": {
            "sprout": [(0.0, (0.07, 0.04, 0.2)), (0.25, (1.0, 0.7, 0.95)), (0.45, (0.1, 0.06, 0.26)), (0.65, (0.65, 0.95, 1.0)), (0.85, (0.06, 0.03, 0.18)), (1.0, (0.95, 0.8, 1.0))],
            "ember": [(0.0, (0.22, 0.05, 0.14)), (0.25, (1.0, 0.75, 0.8)), (0.45, (0.27, 0.07, 0.17)), (0.65, (1.0, 0.6, 0.7)), (0.85, (0.18, 0.04, 0.12)), (1.0, (1.0, 0.82, 0.85))],
        },
        "hollowmoon": {
            "sprout": [(0.0, (0.1, 0.04, 0.2)), (0.25, (1.0, 0.82, 0.6)), (0.45, (0.14, 0.06, 0.26)), (0.65, (1.0, 0.66, 0.4)), (0.85, (0.09, 0.04, 0.18)), (1.0, (1.0, 0.86, 0.66))],
            "ember": [(0.0, (0.22, 0.09, 0.07)), (0.25, (1.0, 0.8, 0.62)), (0.45, (0.27, 0.11, 0.08)), (0.65, (1.0, 0.68, 0.5)), (0.85, (0.19, 0.08, 0.06)), (1.0, (1.0, 0.85, 0.7))],
        },
        "stormcrest": {
            "sprout": [(0.0, (0.06, 0.09, 0.22)), (0.25, (0.78, 0.86, 1.0)), (0.45, (0.08, 0.12, 0.28)), (0.65, (1.0, 0.9, 0.5)), (0.85, (0.05, 0.08, 0.19)), (1.0, (0.86, 0.92, 1.0))],
            "ember": [(0.0, (0.22, 0.09, 0.07)), (0.25, (1.0, 0.8, 0.62)), (0.45, (0.27, 0.11, 0.08)), (0.65, (1.0, 0.68, 0.5)), (0.85, (0.19, 0.08, 0.06)), (1.0, (1.0, 0.85, 0.7))],
        },
        "gemhollow": {
            "sprout": [(0.0, (0.1, 0.05, 0.26)), (0.25, (0.8, 0.7, 1.0)), (0.45, (0.12, 0.07, 0.3)), (0.65, (0.62, 0.9, 1.0)), (0.85, (0.09, 0.05, 0.22)), (1.0, (0.88, 0.8, 1.0))],
            "ember": [(0.0, (0.24, 0.07, 0.1)), (0.25, (1.0, 0.76, 0.66)), (0.45, (0.28, 0.09, 0.12)), (0.65, (0.96, 0.62, 0.78)), (0.85, (0.2, 0.06, 0.09)), (1.0, (1.0, 0.82, 0.74))],
        },
        "sweetmoor": {
            "sprout": [(0.0, (0.3, 0.07, 0.15)), (0.25, (1.0, 0.76, 0.84)), (0.45, (0.34, 0.09, 0.18)), (0.65, (1.0, 0.6, 0.74)), (0.85, (0.24, 0.06, 0.13)), (1.0, (1.0, 0.86, 0.9))],
            "ember": [(0.0, (0.28, 0.11, 0.06)), (0.25, (1.0, 0.82, 0.6)), (0.45, (0.32, 0.13, 0.07)), (0.65, (1.0, 0.68, 0.46)), (0.85, (0.22, 0.09, 0.05)), (1.0, (1.0, 0.88, 0.68))],
        },
        "gloomwood": {
            "sprout": [(0.0, (0.04, 0.16, 0.14)), (0.25, (0.7, 1.0, 0.85)), (0.45, (0.06, 0.2, 0.18)), (0.65, (0.55, 0.95, 0.8)), (0.85, (0.04, 0.14, 0.12)), (1.0, (0.85, 1.0, 0.8))],
            "ember": [(0.0, (0.25, 0.1, 0.03)), (0.25, (1.0, 0.8, 0.5)), (0.45, (0.3, 0.12, 0.04)), (0.65, (1.0, 0.62, 0.3)), (0.85, (0.2, 0.08, 0.03)), (1.0, (1.0, 0.85, 0.5))],
        },
        "sandmere": {
            "sprout": [(0.0, (0.28, 0.14, 0.04)), (0.25, (1.0, 0.86, 0.5)), (0.45, (0.32, 0.17, 0.05)), (0.65, (1.0, 0.7, 0.35)), (0.85, (0.22, 0.11, 0.04)), (1.0, (1.0, 0.9, 0.58))],
            "ember": [(0.0, (0.26, 0.06, 0.12)), (0.25, (1.0, 0.7, 0.78)), (0.45, (0.3, 0.08, 0.14)), (0.65, (1.0, 0.5, 0.62)), (0.85, (0.2, 0.05, 0.1)), (1.0, (1.0, 0.78, 0.8))],
        },
        "cindervale": {
            "sprout": [(0.0, (0.25, 0.05, 0.04)), (0.25, (1.0, 0.68, 0.38)), (0.45, (0.3, 0.07, 0.06)), (0.65, (1.0, 0.42, 0.28)), (0.85, (0.2, 0.05, 0.05)), (1.0, (1.0, 0.78, 0.45))],
            "ember": [(0.0, (0.3, 0.14, 0.04)), (0.25, (1.0, 0.9, 0.5)), (0.45, (0.35, 0.17, 0.05)), (0.65, (1.0, 0.68, 0.28)), (0.85, (0.25, 0.1, 0.04)), (1.0, (1.0, 0.9, 0.55))],
        },
    }.get(SET, {}).get(tier)
    if own:
        stops = own
    els = er.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], lin(stops[0][1])
    els[1].position, els[1].color = stops[-1][0], lin(stops[-1][1])
    for pos, col in stops[1:-1]:
        els.new(pos).color = lin(col)
    ee.inputs["Strength"].default_value = SHEET_K
    sheet.data.materials.append(em)

    def area(name, loc, e, size, col=(1, 1, 1), size_y=None):
        d = bpy.data.lights.new(name, "AREA")
        d.energy = e
        d.size = size
        if size_y:  # a long thin strip: its mirror image is a bright streak down the foil (pack rounds, round 6)
            d.shape = "RECTANGLE"
            d.size_y = size_y
        d.color = col
        ob = bpy.data.objects.new(name, d)
        bpy.context.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    area("key", (-2.0, -3.5, 2.6), 380 * LIGHT_K, 3.0, (1.0, 0.96, 0.9))
    area("rim", (2.4, -1.0, -1.5), 120 * LIGHT_K, 2.5, (0.9, 0.95, 1.0))
    # pack rounds, round 6 (rejected): a long strip light (rectangular area light, 0.32 by 4.6, at 700 to 1500 W, near the camera axis or off to the side) gave no
    # visible streak on this flat pouch, only sparkle noise at low samples; the foil's look comes from the softbox sheet and the key light.
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = H * 1.02
    co = bpy.data.objects.new("cam", cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, -6, 0)
    co.rotation_euler = (math.pi / 2, 0, 0)
    sc.camera = co
    sc.render.filepath = os.path.join(OUT, "pack-%s.png" % tier)
    bpy.ops.render.render(write_still=True)
    print("rendered pack", tier, flush=True)


os.makedirs(OUT, exist_ok=True)
for t in TIERS:
    render(t)
