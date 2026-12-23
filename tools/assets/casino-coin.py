# A casino coin, rendered like a studio product shot: a milled, beveled disc with a raised lip, a reeded edge and an embossed letter, in polished gold (heads, "H") and
# bright cyan steel (tails, "T"), the two coins the coin games draw (css/bonus.css `.coin-face`, assets/coin-face-gold.svg and coin-face-cyan.svg). Art lane, 2026-12-15,
# the owner's goal "use the same skills like blender or gimp" and "make the table games hyper realistic", applied to the coin games' lobby covers.
#
#   blender -b -P tools/assets/casino-coin.py -- --out DIR [--size 384] [--samples 64] [--kind gold|steel|all] [--pose flat|tilt|edge|stack|face|all] [--only 1]
#
# Pictures (PNG, transparent background, the shadow baked in by a shadow-catcher plane): <pose>-<kind>.png
#   flat   the coin lying face up on felt, read from 52 degrees above it;
#   tilt   the coin leaning on its rim at about 40 degrees, as if caught half way through a flip, a little above the felt;
#   edge   the coin standing on its rim, turned 28 degrees, so the reeded edge and one face show;
#   stack  four coins in a leaning pile, the top one's letter showing.
# Run with Blender 4.0 (apt blender); Cycles on the CPU, about 20 to 40 seconds a picture. A metal reflects its surroundings, so the world is a studio gradient (bright
# above, warm at the horizon, dark below) and not a flat color: with a flat world a metal disc goes black.
import math
import os
import sys

import bpy
from mathutils import Euler, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = opt("--out", "/tmp/casino-coin")
SIZE = int(opt("--size", "384"))
SAMPLES = int(opt("--samples", "64"))
SS = int(opt("--ss", "2"))  # supersampling: render at SS times the size, then shrink (there is no denoiser in this Blender build)
KINDS = ["gold", "steel"] if opt("--kind", "all") == "all" else [opt("--kind", "all")]
POSES = ["flat", "tilt", "edge", "stack"] if opt("--pose", "all") == "all" else [opt("--pose", "all")]
ONLY = int(opt("--only", "0"))
ROUGH = float(opt("--rough", "1.6"))   # a multiplier on the metals' roughness
KEY = float(opt("--key", "120"))       # the key light's power
SKY = float(opt("--sky", "1.4"))       # the studio gradient's strength
INK = float(opt("--ink", "0.11"))       # the letter's and the stars' tone against the field
os.makedirs(OUT, exist_ok=True)

R = 1.0          # the coin's radius: 1 unit is 12 mm, so a 24 mm coin
H = 0.16         # its thickness (2 mm)
LIP = 0.9        # radius of the raised lip's centre line
GLYPH = {"gold": "H", "steel": "T"}
METAL = {
    "gold": ((1.0, 0.70, 0.22, 1), 0.20),
    "steel": ((0.74, 0.82, 0.87, 1), 0.22),  # silver, a little cool
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat_metal(kind, rough_scale=1.0, tone=1.0):
    color, rough = METAL[kind]
    color = (color[0] * tone, color[1] * tone, color[2] * tone, 1)
    m = bpy.data.materials.new(f"metal-{kind}")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = rough * rough_scale * ROUGH
    return m


def build_coin(kind):
    """One coin lying flat, centred on the origin, its top face at z = H / 2: a beveled disc, a reeded edge, a raised lip on each face and the letter on top."""
    parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=R, depth=H, location=(0, 0, 0))
    disc = bpy.context.object
    disc.name = "disc"
    bv = disc.modifiers.new("bevel", "BEVEL")
    bv.width = 0.028
    bv.segments = 3
    bv.limit_method = "ANGLE"
    bpy.ops.object.modifier_apply(modifier="bevel")
    parts.append(disc)
    # the reeded edge: 110 fine ridges standing a hair proud of the rim
    n = 110
    ridges = []
    for i in range(n):
        a = 2 * math.pi * i / n
        bpy.ops.mesh.primitive_cube_add(size=1, location=(math.cos(a) * (R + 0.004), math.sin(a) * (R + 0.004), 0))
        c = bpy.context.object
        c.scale = (0.014, 0.020, H * 0.80)
        c.rotation_euler = (0, 0, a)
        ridges.append(c)
    bpy.ops.object.select_all(action="DESELECT")
    for c in ridges:
        c.select_set(True)
    bpy.context.view_layer.objects.active = ridges[0]
    bpy.ops.object.join()
    edge = bpy.context.object
    edge.name = "reeding"
    parts.append(edge)
    # the lip on each face: a thin torus standing just proud of the face
    for sgn in (1, -1):
        bpy.ops.mesh.primitive_torus_add(major_radius=LIP, minor_radius=0.032, major_segments=96, minor_segments=14, location=(0, 0, sgn * (H / 2 - 0.002)))
        lip = bpy.context.object
        lip.name = "lip"
        lip.scale.z = 0.75
        parts.append(lip)
    # struck detail inside the lip: a ring of beads, a fine inner ring and a star each side of the letter
    for i in range(60):
        an = 2 * math.pi * (i + 0.5) / 60
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6, radius=0.03, location=(0.8 * math.cos(an), 0.8 * math.sin(an), H / 2))
        bead = bpy.context.object
        bead.name = "bead"
        parts.append(bead)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.7, minor_radius=0.014, major_segments=96, minor_segments=10, location=(0, 0, H / 2))
    inner = bpy.context.object
    inner.name = "inner"
    parts.append(inner)
    for side in (-1, 1):
        pts = [(side * 0.52 + 0.08 * (1 if k % 2 == 0 else 0.45) * math.sin(math.pi * k / 5), 0.08 * (1 if k % 2 == 0 else 0.45) * math.cos(math.pi * k / 5), H / 2 + 0.022) for k in range(10)]
        me = bpy.data.meshes.new("star")
        me.from_pydata(pts + [(x, y, H / 2 - 0.002) for x, y, _ in pts], [], [list(range(10))[::-1]] + [(k, (k + 1) % 10, (k + 1) % 10 + 10, k + 10) for k in range(10)])
        star = bpy.data.objects.new("glyph-star", me)
        bpy.context.collection.objects.link(star)
        parts.append(star)
    # the letter, embossed on the top face (a text object, extruded and beveled, then made a mesh)
    bpy.ops.object.text_add(location=(0, 0, H / 2 - 0.004))
    t = bpy.context.object
    t.data.body = GLYPH[kind]
    t.data.size = 1.45
    t.data.align_x = "CENTER"
    t.data.align_y = "CENTER"
    t.data.extrude = 0.05
    t.data.bevel_depth = 0.014
    t.data.bevel_resolution = 2
    t.data.offset = 0.045  # the default font is thin: this fattens every stroke
    bpy.ops.object.convert(target="MESH")
    glyph = bpy.context.object
    glyph.name = "glyph"
    glyph.scale = (0.6, 0.6, 1.0)
    parts.append(glyph)
    for o in parts:
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.shade_smooth()
        o.data.materials.clear()
        glyph_part = o.name.startswith("glyph")
        # a card is small: the letter and the stars are toned dark, or only their edges show against the field
        m = mat_metal(kind, 0.8 if glyph_part else 1.0, INK if glyph_part else 1.0)
        if o.name.startswith("disc"):  # the struck field: a fine grain that breaks up the reflection
            nt = m.node_tree
            noise, bump, tc = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeBump"), nt.nodes.new("ShaderNodeTexCoord")
            noise.inputs["Scale"].default_value = 60
            bump.inputs["Strength"].default_value = 0.12
            bump.inputs["Distance"].default_value = 0.02
            nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
            nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
        o.data.materials.append(m)
    holder = bpy.data.objects.new("coin", None)
    bpy.context.collection.objects.link(holder)
    for o in parts:
        o.parent = holder
    return holder


def build_scene():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 10
    sc.cycles.glossy_bounces = 6
    sc.cycles.sample_clamp_indirect = 8
    sc.render.film_transparent = True
    sc.render.resolution_x = SIZE * SS
    sc.render.resolution_y = SIZE * SS
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Filmic" if "Filmic" in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items.keys() else "Standard"
    sc.view_settings.look = "None"
    # the world: a studio gradient seen only by reflections (film_transparent keeps it out of the picture): bright overhead, warm at the horizon, dark below
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    for n in list(nt.nodes):
        if n.type not in ("OUTPUT_WORLD",):
            nt.nodes.remove(n)
    out = [n for n in nt.nodes if n.type == "OUTPUT_WORLD"][0]
    bg = nt.nodes.new("ShaderNodeBackground")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "LINEAR"
    mapn = nt.nodes.new("ShaderNodeMapping")
    mapn.inputs["Rotation"].default_value = (math.radians(-90), 0, 0)  # the gradient runs up the z axis
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(tc.outputs["Generated"], mapn.inputs["Vector"])
    nt.links.new(mapn.outputs["Vector"], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (0.05, 0.04, 0.04, 1)
    ramp.color_ramp.elements[1].position = 0.95
    ramp.color_ramp.elements[1].color = (0.86, 0.84, 0.80, 1)
    mid = ramp.color_ramp.elements.new(0.50)
    mid.color = (0.55, 0.42, 0.30, 1)
    mid2 = ramp.color_ramp.elements.new(0.68)
    mid2.color = (0.80, 0.74, 0.66, 1)
    bg.inputs["Strength"].default_value = SKY
    # a shadow-catcher plane takes the coin's shadow on the felt
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    catcher = bpy.context.object
    catcher.name = "catcher"
    catcher.is_shadow_catcher = True
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.002))
    felt = bpy.context.object
    felt.name = "felt"
    fm = bpy.data.materials.new("felt")
    fm.use_nodes = True
    fb = fm.node_tree.nodes["Principled BSDF"]
    fb.inputs["Base Color"].default_value = (0.03, 0.22, 0.11, 1)
    fb.inputs["Roughness"].default_value = 0.95
    felt.data.materials.append(fm)
    felt.visible_camera = False
    felt.visible_shadow = False

    def area(name, loc, size, energy, color, size_y=None):
        bpy.ops.object.light_add(type="AREA", location=loc)
        L = bpy.context.object
        L.name = name
        L.data.shape = "RECTANGLE"
        L.data.size = size
        L.data.size_y = size_y or size
        L.data.energy = energy
        L.data.color = color
        L.rotation_euler = (Vector((0, 0, 0.5)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    area("key", (-5.0, -5.5, 8.0), 6.0, KEY, (1.0, 0.96, 0.9), 4.5)
    area("fill", (6.5, -3.5, 3.5), 5.0, 140, (0.88, 0.94, 1.0))
    area("rim", (1.0, 7.0, 4.5), 7.0, 260, (1.0, 1.0, 1.0), 1.4)
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    cam.data.lens = 85
    cam.data.sensor_width = 36
    sc.camera = cam
    return sc


def aim(pitch_deg, dist=15.0, target=(0, 0, 0.35)):
    cam = bpy.context.scene.camera
    p = math.radians(pitch_deg)
    cam.location = (0, -dist * math.cos(p), dist * math.sin(p) + target[2])
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    if SS > 1:
        img = bpy.data.images.load(path)
        img.scale(SIZE, SIZE)
        img.filepath_raw = path
        img.file_format = "PNG"
        img.save()
        bpy.data.images.remove(img)


def main():
    for kind in KINDS:
        reset()
        sc = build_scene()
        coin = build_coin(kind)
        for pose in POSES:
            for o in list(bpy.data.objects):
                if o.name.startswith("extra"):
                    bpy.data.objects.remove(o)
            coin.rotation_euler = Euler((0, 0, 0))
            coin.location = (0, 0, 0)
            coin.hide_render = False
            cam = bpy.context.scene.camera
            cam.data.type = "PERSP"
            bpy.data.objects["catcher"].hide_render = False
            if pose == "flat":
                coin.rotation_euler = Euler((0, 0, math.radians(-14)))
                coin.location = (0, 0, H / 2)
                aim(52, dist=9.0)
            elif pose == "tilt":
                # leaning on its rim at the near edge, its face turned toward the camera: tilt about x, then lift so the lowest point of the rim rests on the felt
                ang = math.radians(56)  # positive about x turns the face toward the camera (it looks along +y)
                coin.rotation_euler = Euler((ang, 0, math.radians(-12)), "XYZ")
                coin.location = (0, 0, math.sin(ang) * R + math.cos(ang) * H / 2 + 0.01)
                aim(26, dist=9.5, target=(0, 0, 0.8))
            elif pose == "edge":
                coin.rotation_euler = Euler((math.radians(90), 0, math.radians(28)), "XYZ")
                coin.location = (0, 0, R)
                aim(22, dist=10.0, target=(0, 0, 0.85))
            elif pose == "stack":
                coin.hide_render = True
                # four coins: copies of the coin's parts, offset a little in x and y and turned, the last one lettered
                stack = []
                for i in range(4):
                    cc = build_coin(kind)
                    cc.name = f"extra-{i}"
                    cc.location = (0.06 * math.sin(i * 2.1), 0.05 * math.cos(i * 1.7), H / 2 + i * (H + 0.004))
                    cc.rotation_euler = Euler((0, 0, math.radians(37 * i - 10 if i < 3 else -9)))  # the top coin's letter reads upright
                    stack.append(cc)
                aim(40, dist=11.0, target=(0, 0, 0.45))
            path = os.path.join(OUT, f"{pose}-{kind}.png")
            render(path)
            print("rendered", pose, kind, flush=True)
            if pose == "stack":
                gone = [o for o in bpy.data.objects if o.name.startswith("extra") or (o.parent and o.parent.name.startswith("extra"))]
                for o in gone:
                    bpy.data.objects.remove(o)
            if ONLY and ONLY == 1:
                break


main()
