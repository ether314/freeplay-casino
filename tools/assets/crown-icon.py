# The app icon (art lane, 2026-12-24): the brand's jeweled crown, modeled and rendered, on the brand violet. A round gold crown with five points (the tall
# one in front), ball finials of ruby, sapphire, emerald and pearl, a band of set stones, beaded rims and a velvet cap.
#
#   blender -b -P tools/assets/crown-icon.py -- --out DIR [--samples 256] [--size 1024]
#   python3 tools/assets/crown-icon.py --finish DIR
#
# --finish writes assets/favicon.png (64), icon-192.png and icon-512.png (rounded square), icon-maskable-512.png and apple-touch-icon.png (180): full
# bleed, with the crown inside the central safe zone so any mask keeps it whole.
import math
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


if __name__ == "__main__" and "--finish" in argv:
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter

    S = 1024
    crown = Image.open(os.path.join(opt("--finish", "."), "crown.png")).convert("RGBA")
    crown = crown.crop(crown.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())

    def radial(cx, cy, radius, stops):
        """An RGBA radial gradient, S by S; stops are (position, (r, g, b, a))."""
        y, x = np.mgrid[0:S, 0:S].astype(np.float64)
        d = np.clip(np.hypot(x - cx, y - cy) / radius, 0, 1)
        pos = [p for p, _ in stops]
        out = np.stack([np.interp(d, pos, [c[k] for _, c in stops]) for k in range(4)], axis=-1)
        return Image.fromarray(out.round().astype(np.uint8), "RGBA")

    def sparkle(layer, x, y, r, alpha):
        pts = []
        for k in range(32):
            a = math.tau * k / 32
            c, s = math.cos(a), math.sin(a)
            reach = r / (abs(c) ** 0.45 + abs(s) ** 0.45) ** (1 / 0.45)  # a pinched four-point star
            pts.append((x + c * reach, y + s * reach))
        ImageDraw.Draw(layer).polygon(pts, fill=(255, 255, 255, alpha))

    def icon(width, sparks):
        """The background, the crown `width` of the frame wide and a soft shadow under it."""
        im = radial(S * 0.5, S * 0.32, S * 0.85, [(0, (106, 69, 216, 255)), (0.55, (44, 26, 120, 255)), (1, (18, 10, 56, 255))])
        im.alpha_composite(radial(S * 0.5, S * 0.52, S * 0.43 * (0.55 + width / 2), [(0, (255, 227, 138, 120)), (1, (255, 227, 138, 0))]))
        w = round(S * width)
        h = round(crown.height * w / crown.width)
        left, top = (S - w) // 2, (S - h) // 2 + round(S * 0.015)
        shadow = Image.new("L", (S, S), 0)
        ImageDraw.Draw(shadow).ellipse([S / 2 - w * 0.5, top + h - w * 0.09, S / 2 + w * 0.5, top + h + w * 0.06], fill=150)
        dark = Image.new("RGBA", (S, S), (8, 3, 30, 0))
        dark.putalpha(shadow.filter(ImageFilter.GaussianBlur(S * 0.022)))
        im.alpha_composite(dark)
        im.alpha_composite(crown.resize((w, h), Image.LANCZOS), (left, top))
        stars = Image.new("RGBA", (S, S), (255, 255, 255, 0))
        for x, y, r, a in sparks:
            sparkle(stars, x * S, y * S, r * S, a)
        im.alpha_composite(stars)
        return im

    def rounded(im):
        mask = Image.new("L", (S, S), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=S * 112 / 512, fill=255)
        out = im.copy()
        out.putalpha(mask)
        return out

    square = rounded(icon(0.78, [(0.22, 0.17, 0.055, 235), (0.81, 0.15, 0.04, 215), (0.86, 0.82, 0.03, 180), (0.14, 0.79, 0.026, 160)]))
    full = icon(0.60, [(0.28, 0.23, 0.04, 235), (0.74, 0.22, 0.03, 215)])
    for name, im, side in (("favicon", square, 64), ("icon-192", square, 192), ("icon-512", square, 512), ("icon-maskable-512", full, 512), ("apple-touch-icon", full, 180)):
        out = os.path.join("assets", name + ".png")
        small = im.resize((side, side), Image.LANCZOS)
        if name in ("icon-maskable-512", "apple-touch-icon"):
            small = small.convert("RGB")
        small.save(out, optimize=True)  # full color: 256 colors banded the background and dulled the stones
        print(out, side, os.path.getsize(out), "bytes")
    sys.exit(0)

import bmesh
import bpy
from mathutils import Vector

OUT = opt("--out", "/tmp/crown")
SAMPLES = int(opt("--samples", "256"))
SIZE = int(opt("--size", "1024"))
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)

R = 1.5            # the crown's radius
VALLEY = 0.78      # the wall's height between the points
TIPS = ((0, 2.02), (72, 1.66), (-72, 1.66), (144, 1.66), (-144, 1.66))   # (degrees from the front, height)


def at(phi, z, r=R):
    """A point `phi` degrees round from the front, `r` from the axis, `z` up."""
    a = math.radians(phi)
    return Vector((r * math.sin(a), -r * math.cos(a), z))


def material(name, color, rough, metal=0.0, coat=0.0, transmission=0.0, ior=1.5, emit=0.0, sheen=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Transmission Weight"].default_value = transmission
    b.inputs["IOR"].default_value = ior
    b.inputs["Sheen Weight"].default_value = sheen
    if emit:
        b.inputs["Emission Color"].default_value = (*color, 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


def link(ob, mat, smooth=True, angle=50):
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = True
        ob.data.use_auto_smooth = True
        ob.data.auto_smooth_angle = math.radians(angle)
    return ob


def mesh(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return link(ob, mat, smooth)


def sphere(loc, radius, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=48, ring_count=24, location=loc)
    ob = bpy.context.object
    ob.scale = scale
    return link(ob, mat)


def torus(z, major, minor, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=180, minor_segments=24, location=(0, 0, z))
    return link(bpy.context.object, mat)


def height(phi):
    for tip, top in TIPS:
        d = abs((phi - tip + 180) % 360 - 180)
        if d < 36:
            return VALLEY + (top - VALLEY) * (1 - d / 36) ** 1.75
    return VALLEY


def wall(mat):
    n = 720
    verts, faces = [], []
    for k in range(n):
        phi = 360 * k / n
        verts += [at(phi, 0.0), at(phi, height(phi), R * 1.0)]
    for k in range(n):
        a, b = 2 * k, 2 * ((k + 1) % n)
        faces.append((a, b, b + 1, a + 1))
    ob = mesh("wall", verts, faces, mat)
    solid = ob.modifiers.new("solid", "SOLIDIFY")
    solid.thickness = 0.1
    solid.offset = 0
    bevel = ob.modifiers.new("bevel", "BEVEL")
    bevel.width = 0.03
    bevel.segments = 3
    bevel.limit_method = "ANGLE"


def edge_bead(mat):
    """A round bead of gold that runs along the top edge, up each point and down again."""
    cu = bpy.data.curves.new("edge", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.058
    cu.bevel_resolution = 6
    sp = cu.splines.new("POLY")
    n = 720
    sp.points.add(n - 1)
    for k in range(n):
        phi = 360 * k / n
        v = at(phi, height(phi))
        sp.points[k].co = (v.x, v.y, v.z, 1)
    sp.use_cyclic_u = True
    ob = bpy.data.objects.new("edge", cu)
    bpy.context.collection.objects.link(ob)
    link(ob, mat, smooth=False)


def brilliant(loc, radius, mat, normal, squash=1.0):
    """A cut stone: a table, a ring of crown facets and a pavilion, facing `normal`."""
    n = 8
    verts = [Vector((math.cos(math.tau * k / n) * radius * 0.56, math.sin(math.tau * k / n) * radius * 0.56 * squash, radius * 0.5)) for k in range(n)]
    verts += [Vector((math.cos(math.tau * (k + 0.5) / n) * radius, math.sin(math.tau * (k + 0.5) / n) * radius * squash, radius * 0.18)) for k in range(n)]
    verts.append(Vector((0, 0, -radius * 0.45)))
    faces = [tuple(range(n))]
    for k in range(n):
        j = (k + 1) % n
        faces += [(k, n + k, j), (j, n + k, n + j), (n + k, 2 * n, n + j)]
    q = normal.normalized().to_track_quat("Z", "Y")
    return mesh("stone", [loc + q @ v for v in verts], faces, mat, smooth=False)


def setting(phi, z, radius, stone, gold, squash=1.0):
    normal = at(phi, 0, 1)
    loc = at(phi, z, R + 0.06)
    bpy.ops.mesh.primitive_torus_add(major_radius=radius * 1.06, minor_radius=radius * 0.2, major_segments=64, minor_segments=16, location=loc)
    ob = bpy.context.object
    ob.rotation_euler = normal.to_track_quat("Z", "Y").to_euler()
    ob.scale = (1, squash, 1)
    link(ob, gold)
    brilliant(loc + normal * radius * 0.1, radius, stone, normal, squash)


def velvet_cap(mat):
    """The cap inside: a soft dome, gathered into five lobes."""
    nu, nv = 180, 24
    verts, faces = [], []
    for j in range(nv + 1):
        t = j / nv * math.pi / 2
        for k in range(nu):
            phi = 360 * k / nu
            lobe = 1 - 0.07 * abs(math.sin(math.radians(phi * 2.5))) * math.cos(t)
            verts.append(at(phi, 0.45 + 0.92 * math.sin(t), R * 0.92 * math.cos(t) * lobe + 0.001))
    for j in range(nv):
        for k in range(nu):
            a, b = j * nu + k, j * nu + (k + 1) % nu
            faces.append((a, b, b + nu, a + nu))
    mesh("cap", verts, faces, mat)


def build():
    gold = material("gold", (1.0, 0.68, 0.15), 0.26, metal=1.0)
    bright = material("bright", (1.0, 0.74, 0.22), 0.12, metal=1.0)
    ruby = material("ruby", (0.75, 0.004, 0.04), 0.03, coat=1.0, transmission=0.55, ior=1.77, emit=0.14)
    sapphire = material("sapphire", (0.008, 0.11, 0.8), 0.03, coat=1.0, transmission=0.55, ior=1.77, emit=0.18)
    emerald = material("emerald", (0.0, 0.48, 0.14), 0.03, coat=1.0, transmission=0.55, ior=1.58, emit=0.14)
    diamond = material("diamond", (0.9, 0.95, 1.0), 0.02, transmission=0.8, ior=2.42, coat=1.0, emit=0.1)
    pearl = material("pearl", (0.92, 0.86, 0.8), 0.18, coat=1.0)
    velvet = material("velvet", (0.2, 0.002, 0.06), 0.9, sheen=0.25)

    wall(gold)
    edge_bead(bright)
    velvet_cap(velvet)
    for z, minor in ((0.0, 0.12), (0.5, 0.055)):
        torus(z, R + 0.02, minor, bright)
    for k in range(72):  # a row of gold beads under the band's upper rim
        sphere(at(360 * k / 72, 0.14, R + 0.055), 0.04, bright)
    stones = {0: (ruby, 0.21, 0.8), 36: (diamond, 0.1, 1.0), 72: (sapphire, 0.17, 0.85), 108: (diamond, 0.1, 1.0), 144: (ruby, 0.17, 0.85)}
    for phi, (stone, radius, squash) in stones.items():
        for side in ((phi,) if phi == 0 else (phi, -phi)):
            use = emerald if side == -72 else stone
            setting(side, 0.32, radius, use, bright, squash)
    for tip, top in TIPS:  # the finials
        stone = {0: ruby, -72: sapphire, 72: emerald}.get(tip, pearl)
        radius = 0.22 if tip == 0 else 0.17
        sphere(at(tip, top + 0.03), radius * 0.62, bright, (1, 1, 0.55))
        sphere(at(tip, top + 0.03 + radius * 0.86), radius, stone)
    for tip in (0, 72, -72):  # a stone on the face of each front point
        setting(tip, 1.12 if tip == 0 else 1.0, 0.12 if tip == 0 else 0.1, diamond if tip == 0 else ruby, bright)


def studio():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 12
    sc.cycles.sample_clamp_indirect = 8
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = SIZE
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    remap = nt.nodes.new("ShaderNodeMapRange")
    remap.inputs["From Min"].default_value = -1.0
    remap.inputs["From Max"].default_value = 1.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], remap.inputs["Value"])
    nt.links.new(remap.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.2, (0.1, 0.05, 0.2, 1)
    els[1].position, els[1].color = 0.95, (0.95, 0.93, 1.0, 1)
    for pos, col in ((0.45, (0.3, 0.14, 0.08, 1)), (0.53, (1.0, 0.86, 0.58, 1)), (0.68, (0.3, 0.22, 0.45, 1))):
        els.new(pos).color = col
    bg.inputs["Strength"].default_value = 0.95

    def area(loc, size, energy, color):
        bpy.ops.object.light_add(type="AREA", location=loc)
        light = bpy.context.object
        light.data.size = size
        light.data.energy = energy
        light.data.color = color
        light.rotation_euler = (Vector((0, 0, 0.9)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    area((-4.5, -5.0, 5.0), 3.0, 330, (1.0, 0.95, 0.88))
    area((5.5, -3.5, 1.6), 2.0, 160, (0.8, 0.86, 1.0))
    area((1.5, 4.5, 4.0), 2.5, 300, (1.0, 0.88, 0.66))
    area((-1.2, -6.5, 2.6), 4.5, 210, (1.0, 0.93, 0.78))   # a broad front card: the polished wall reflects it and reads as bright gold
    cam = bpy.data.cameras.new("c")
    cam.lens = 110
    cam.sensor_width = 36
    ob = bpy.data.objects.new("c", cam)
    sc.collection.objects.link(ob)
    sc.camera = ob
    target = Vector((0, 0, 1.12))
    pitch = math.radians(13)
    dist = 4.3 / 2 / (18 / 110)
    ob.location = target + Vector((0, -dist * math.cos(pitch), dist * math.sin(pitch)))
    ob.rotation_euler = (target - ob.location).to_track_quat("-Z", "Y").to_euler()


if __name__ == "__main__":  # tools/assets/flagship-covers.py loads this file for build(), material() and the crown's parts
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    studio()
    build()
    bpy.context.scene.render.filepath = os.path.join(OUT, "crown.png")
    bpy.ops.render.render(write_still=True)
    print("wrote", bpy.context.scene.render.filepath)
