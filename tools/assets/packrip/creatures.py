# Pack Rip creature renderer (art lane). Builds each creature of the table in 3D (a glossy vinyl-toy body, big shiny eyes, one feature, extras for
# the higher rarities, and props that belong to its element) and renders it on a transparent background with a soft contact shadow, as
# OUT/<id>.png. tools/assets/packrip/gimp/compose.scm then paints the element backdrop, glow and grain behind it.
#
#   node tools/assets/packrip/export-creatures.mjs creatures.json
#   blender -b --python tools/assets/packrip/creatures.py -- creatures.json OUTDIR [--ids 0,5,9] [--res 768] [--samples 48]
#
# Everything is original: the creatures are this project's own, built from spheres, tubes and cones from the numbers in
# js/games/packrip-cards.js (hue, body 0-4, feature 0-7). The camera looks along +Y, so the creature faces -Y.
import colorsys
import json
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
TABLE = argv[0] if argv else "creatures.json"
OUT = argv[1] if len(argv) > 1 else "out"
OPT = {"--ids": "", "--res": "768", "--samples": "48", "--set": "glowfen"}
for i, a in enumerate(argv):
    if a in OPT and i + 1 < len(argv):
        OPT[a] = argv[i + 1]
RES = int(OPT["--res"])
SAMPLES = int(OPT["--samples"])

ELEMENT_HUE = {"ember": 14, "aurum": 46, "grove": 118, "gale": 182, "tide": 214, "umbra": 280}


def lin(rgb):
    return (rgb[0] ** 2.2, rgb[1] ** 2.2, rgb[2] ** 2.2, 1.0)


def hsl(h, s, l):
    r, g, b = colorsys.hls_to_rgb((h % 360) / 360.0, l, s)
    return lin((r, g, b))


# ---------------------------------------------------------------- materials
def principled(name, base, rough=0.4, metal=0.0, sss=0.0, coat=0.0, emit=None, estr=0.0, trans=0.0, ior=1.45, sheen=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = base
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["IOR"].default_value = ior
    b.inputs["Specular IOR Level"].default_value = spec
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.2)
        b.inputs["Subsurface Scale"].default_value = 0.12
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.08
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
    if trans:
        b.inputs["Transmission Weight"].default_value = trans
    if emit is not None:
        b.inputs["Emission Color"].default_value = emit
        b.inputs["Emission Strength"].default_value = estr
    return m


def emissive(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = color
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], out.inputs[0])
    return m


def body_material(c, rx, ry, rz, zc):
    """The coat: a base color, a lighter belly patch, a marking chosen by the creature's number, and a fine bump."""
    h = c["hue"]
    base = hsl(h, 0.64, 0.52)
    dark = hsl(h, 0.6, 0.3)
    belly = hsl(h + 18, 0.7, 0.8)
    m = bpy.data.materials.new("body")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N = nt.nodes
    L = nt.links
    out = N.new("ShaderNodeOutputMaterial")
    bsdf = N.new("ShaderNodeBsdfPrincipled")
    L.new(bsdf.outputs[0], out.inputs[0])
    tc = N.new("ShaderNodeTexCoord")
    sep = N.new("ShaderNodeSeparateXYZ")
    L.new(tc.outputs["Object"], sep.inputs[0])

    def math_node(op, a=None, b=None, clamp=False):
        n = N.new("ShaderNodeMath")
        n.operation = op
        n.use_clamp = clamp
        if a is not None:
            if isinstance(a, (int, float)):
                n.inputs[0].default_value = a
            else:
                L.new(a, n.inputs[0])
        if b is not None:
            if isinstance(b, (int, float)):
                n.inputs[1].default_value = b
            else:
                L.new(b, n.inputs[1])
        return n.outputs[0]

    def smooth(v, lo, hi):
        n = N.new("ShaderNodeMapRange")
        n.clamp = True
        n.interpolation_type = "SMOOTHSTEP"
        n.inputs["From Min"].default_value = lo
        n.inputs["From Max"].default_value = hi
        L.new(v, n.inputs["Value"])
        return n.outputs[0]

    # belly mask: an ellipse low on the front of the body
    x = sep.outputs[0]
    y = sep.outputs[1]
    z = sep.outputs[2]
    dx = math_node("DIVIDE", x, 0.6 * rx)
    dz = math_node("DIVIDE", math_node("SUBTRACT", z, zc - 0.2 * rz), 0.52 * rz)
    d = math_node("SQRT", math_node("ADD", math_node("POWER", dx, 2.0), math_node("POWER", dz, 2.0)))
    ell = math_node("SUBTRACT", 1.0, smooth(d, 0.82, 1.0))
    front = smooth(math_node("MULTIPLY", y, -1.0 / ry), 0.15, 0.55)
    belly_mask = math_node("MULTIPLY", ell, front)

    def mix(fac, a, b):
        n = N.new("ShaderNodeMix")
        n.data_type = "RGBA"
        L.new(fac, n.inputs["Factor"])
        if isinstance(a, tuple):
            n.inputs["A"].default_value = a
        else:
            L.new(a, n.inputs["A"])
        if isinstance(b, tuple):
            n.inputs["B"].default_value = b
        else:
            L.new(b, n.inputs["B"])
        return n.outputs["Result"]

    color = base
    mk = c["id"] % 4
    if mk == 0:  # spots
        vor = N.new("ShaderNodeTexVoronoi")
        vor.inputs["Scale"].default_value = 3.2
        vor.inputs["Randomness"].default_value = 1.0
        L.new(tc.outputs["Object"], vor.inputs["Vector"])
        spot = math_node("SUBTRACT", 1.0, smooth(vor.outputs["Distance"], 0.2, 0.26))
        sepc = N.new("ShaderNodeSeparateColor")
        L.new(vor.outputs["Color"], sepc.inputs[0])
        keep = smooth(sepc.outputs[0], 0.5, 0.56)
        color = mix(math_node("MULTIPLY", math_node("MULTIPLY", spot, keep), 0.55), base, dark)
    elif mk == 1:  # stripes
        wave = N.new("ShaderNodeTexWave")
        wave.wave_type = "BANDS"
        wave.bands_direction = "Z"
        wave.inputs["Scale"].default_value = 3.0
        wave.inputs["Distortion"].default_value = 3.0
        wave.inputs["Detail"].default_value = 1.0
        L.new(tc.outputs["Object"], wave.inputs["Vector"])
        stripe = smooth(wave.outputs["Color"], 0.62, 0.7)
        color = mix(math_node("MULTIPLY", stripe, 0.5), base, dark)
    elif mk == 3:  # a darker back, fading to the base lower down
        top = smooth(z, zc + 0.1 * rz, zc + 0.95 * rz)
        color = mix(math_node("MULTIPLY", top, 0.55), base, dark)
    color = mix(belly_mask, color, belly)
    L.new(color, bsdf.inputs["Base Color"]) if not isinstance(color, tuple) else None

    noise = N.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 55.0
    noise.inputs["Detail"].default_value = 3.0
    L.new(tc.outputs["Object"], noise.inputs["Vector"])
    bump = N.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    bump.inputs["Distance"].default_value = 0.02
    L.new(noise.outputs["Fac"], bump.inputs["Height"])
    L.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Roughness"].default_value = 0.34
    bsdf.inputs["Subsurface Weight"].default_value = 0.22
    bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.2)
    bsdf.inputs["Subsurface Scale"].default_value = 0.1
    bsdf.inputs["Coat Weight"].default_value = 0.35
    bsdf.inputs["Coat Roughness"].default_value = 0.1
    bsdf.inputs["Sheen Weight"].default_value = 0.3
    return m


# ---------------------------------------------------------------- mesh helpers
def to_obj(name, bm, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if mat is not None:
        ob.data.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return ob


def xform(center, radii=(1, 1, 1), rot=None):
    m = Matrix.Translation(center)
    if rot is not None:
        m = m @ rot.to_4x4()
    return m @ Matrix.Diagonal((radii[0], radii[1], radii[2], 1.0))


def ell(name, center, radii, mat, rot=None, seg=40, rings=24):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    bmesh.ops.transform(bm, matrix=xform(center, radii, rot), verts=bm.verts)
    return to_obj(name, bm, mat)


def rot_euler(x=0.0, y=0.0, z=0.0):
    from mathutils import Euler
    return Euler((x, y, z), "XYZ").to_matrix()


def bez(p0, p1, p2, p3, n):
    pts = []
    for i in range(n):
        t = i / (n - 1)
        a = (1 - t) ** 3
        b = 3 * (1 - t) ** 2 * t
        cc = 3 * (1 - t) * t * t
        d = t ** 3
        pts.append(p0 * a + p1 * b + p2 * cc + p3 * d)
    return pts


def tube(name, pts, radii, mat, seg=14, round_ends=True):
    pts = [Vector(p) for p in pts]
    radii = list(radii)
    if round_ends and len(pts) > 1:
        t0 = (pts[1] - pts[0]).normalized()
        t1 = (pts[-1] - pts[-2]).normalized()
        pre = [(pts[0] - t0 * radii[0] * math.sin(a), radii[0] * math.cos(a)) for a in (1.3, 0.9, 0.5, 0.2)]
        post = [(pts[-1] + t1 * radii[-1] * math.sin(a), radii[-1] * math.cos(a)) for a in (0.2, 0.5, 0.9, 1.3)]
        pts = [p for p, _ in pre] + pts + [p for p, _ in post]
        radii = [r for _, r in pre] + radii + [r for _, r in post]
    bm = bmesh.new()
    n = len(pts)
    rings = []
    prev = None
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        if prev is None:
            ref = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
            nrm = t.cross(ref).normalized()
        else:
            nrm = (prev - t * prev.dot(t)).normalized()
        bi = t.cross(nrm).normalized()
        prev = nrm
        ring = []
        for k in range(seg):
            a = 2 * math.pi * k / seg
            ring.append(bm.verts.new(p + (nrm * math.cos(a) + bi * math.sin(a)) * radii[i]))
        rings.append(ring)
    for i in range(n - 1):
        for k in range(seg):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]))
    for ring, p in ((rings[0], pts[0]), (rings[-1], pts[-1])):
        cv = bm.verts.new(p)
        for k in range(seg):
            bm.faces.new((ring[k], ring[(k + 1) % seg], cv))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return to_obj(name, bm, mat)


def taper_ell(name, center, radii, mat, rot=None, pinch=0.85, stretch=1.7):
    """A flame or petal shape: a sphere pulled to a point along +Z."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=1.0)
    for v in bm.verts:
        if v.co.z > 0:
            k = 1.0 - pinch * (v.co.z ** 1.2)
            v.co.x *= k
            v.co.y *= k
            v.co.z *= stretch
    bmesh.ops.transform(bm, matrix=xform(center, radii, rot), verts=bm.verts)
    return to_obj(name, bm, mat)


def star_mesh(name, center, outer, inner, thick, mat, rot=None):
    bm = bmesh.new()
    pts = []
    for i in range(10):
        r = outer if i % 2 == 0 else inner
        a = math.pi / 2 + i * math.pi / 5
        pts.append((math.cos(a) * r, 0.0, math.sin(a) * r))
    top = [bm.verts.new((x, -thick, z)) for x, _, z in pts]
    bot = [bm.verts.new((x, thick, z)) for x, _, z in pts]
    ctop = bm.verts.new((0, -thick * 1.6, 0))
    cbot = bm.verts.new((0, thick * 1.6, 0))
    for i in range(10):
        j = (i + 1) % 10
        bm.faces.new((top[i], top[j], ctop))
        bm.faces.new((bot[j], bot[i], cbot))
        bm.faces.new((top[j], top[i], bot[i], bot[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.transform(bm, matrix=xform(center, (1, 1, 1), rot), verts=bm.verts)
    return to_obj(name, bm, mat, smooth=False)


def gem_mesh(name, center, radii, mat, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
    bmesh.ops.transform(bm, matrix=xform(center, radii, rot), verts=bm.verts)
    return to_obj(name, bm, mat, smooth=False)


def crystal_mesh(name, center, r, h, mat, rot=None, tip=0.36):
    """Round 44 (Gemhollow): a hexagonal crystal, a six-sided shaft that narrows a little and ends in a point; it stands on `center` and points along +Z, flat-shaded so the facets catch the light."""
    bm = bmesh.new()
    sh = h * (1.0 - tip)
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=r, radius2=r * 0.86, depth=sh, matrix=Matrix.Translation((0, 0, sh / 2)))
    bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=6, radius1=r * 0.86, radius2=0.0, depth=h * tip, matrix=Matrix.Translation((0, 0, sh + h * tip / 2)))
    bmesh.ops.transform(bm, matrix=xform(center, (1, 1, 1), rot), verts=bm.verts)
    return to_obj(name, bm, mat, smooth=False)


def bolt_mesh(name, center, h, thick, mat, rot=None):
    """Round 47 (Stormcrest): a flat lightning bolt, seven points in a zigzag, `h` tall and a little thick; it is centered on `center` and stands along +Z."""
    pts = [(-0.05, 1.0), (-0.5, -0.1), (-0.08, -0.1), (-0.3, -1.0), (0.5, 0.15), (0.1, 0.15), (0.4, 1.0)]
    bm = bmesh.new()
    k = h / 2.0
    top = [bm.verts.new((x * k, -thick, z * k)) for x, z in pts]
    bot = [bm.verts.new((x * k, thick, z * k)) for x, z in pts]
    bm.faces.new(top)
    bm.faces.new(bot[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((top[i], top[j], bot[j], bot[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="BEAUTY", ngon_method="EAR_CLIP")
    bmesh.ops.transform(bm, matrix=xform(center, (1, 1, 1), rot), verts=bm.verts)
    return to_obj(name, bm, mat, smooth=False)


def flat_poly_mesh(name, pts, thick, center, mat, rot=None):
    """A flat extruded polygon (x, z points, concave allowed), `thick` each side, centered on `center`; flat-shaded."""
    bm = bmesh.new()
    top = [bm.verts.new((x, -thick, z)) for x, z in pts]
    bot = [bm.verts.new((x, thick, z)) for x, z in pts]
    bm.faces.new(top)
    bm.faces.new(bot[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((top[i], top[j], bot[j], bot[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="BEAUTY", ngon_method="EAR_CLIP")
    bmesh.ops.transform(bm, matrix=xform(center, (1, 1, 1), rot), verts=bm.verts)
    return to_obj(name, bm, mat, smooth=False)


def crescent_pts(r, n=14):
    """Round 48 (Hollowmoon): the outline of a crescent of outer radius `r`, its two tips pointing up (+z), as (x, z) points."""
    t0 = math.radians(46.4)
    pts = []
    for i in range(n + 1):  # the outer arc through the far side (the bulge, at -z)
        a = t0 + (2 * math.pi - 2 * t0) * i / n
        pts.append((math.sin(a) * r, math.cos(a) * r))
    for i in range(1, n):  # the inner arc back, a smaller circle moved toward the tips (without its two end points, which the outer arc already has)
        a = math.radians(295.1) - math.radians(295.1 - 64.9) * i / n
        pts.append((math.sin(a) * r * 0.8, (0.35 + 0.8 * math.cos(a)) * r))
    return pts


def crescent_mesh(name, center, r, thick, mat, rot=None):
    """A crescent moon cupped upward, `r` across at the widest; it is centered on `center`."""
    return flat_poly_mesh(name, crescent_pts(r), thick, center, mat, rot)


def bat_mesh(name, center, w, thick, mat, rot=None):
    """A flat bat with scalloped wings, `w` wide; centered on `center`."""
    right = [(0.08, 0.5), (0.14, 0.28), (0.5, 0.52), (1.0, 0.3), (0.82, 0.04), (0.78, -0.24), (0.56, -0.04), (0.42, -0.3), (0.22, -0.06), (0.1, -0.24)]
    pts = [(0.0, 0.3)] + right + [(0.0, -0.14)] + [(-x, z) for x, z in reversed(right)]
    return flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in pts], thick, center, mat, rot)


def chevron_mesh(name, center, w, thick, mat, rot=None):
    """Round 49 (Neonvale): a flat neon chevron, an arrow head pointing up (+z), `w` wide; centered on `center`."""
    pts = [(-1.0, -0.1), (0.0, 0.9), (1.0, -0.1), (1.0, -0.55), (0.0, 0.35), (-1.0, -0.55)]
    return flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in pts], thick, center, mat, rot)


def fold_mesh(name, center, w, thick, mat, rot=None):
    """Round 50 (Papermere): a folded paper kite, `w` wide and a little taller, standing along +Z: four flat facets that meet in a crease ridge toward the camera (-y), as a front shell and a back shell so it reads as thin paper; centered on `center`."""
    k = w / 2.0
    T, B, L, R, M = (0.0, 0.0, 1.0), (0.0, 0.0, -0.9), (-0.62, 0.0, 0.1), (0.62, 0.0, 0.1), (0.0, -0.2, 0.1)
    bm = bmesh.new()
    front = {n: bm.verts.new((v[0] * k, v[1] * k, v[2] * k)) for n, v in (("T", T), ("B", B), ("L", L), ("R", R), ("M", M))}
    back = {n: bm.verts.new((v[0] * k, v[1] * k + thick, v[2] * k)) for n, v in (("T", T), ("B", B), ("L", L), ("R", R), ("M", M))}
    for a, b, c in (("T", "L", "M"), ("L", "B", "M"), ("T", "M", "R"), ("M", "B", "R")):
        bm.faces.new((front[a], front[b], front[c]))
        bm.faces.new((back[c], back[b], back[a]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.transform(bm, matrix=xform(center, (1, 1, 1), rot), verts=bm.verts)
    return to_obj(name, bm, mat, smooth=False)


def flag_mesh(name, center, w, thick, mat, rot=None):
    """Round 52 (Fairgleam): a flat bunting flag with a swallowtail notch at its far end (+z), `w` wide; centered on `center`."""
    pts = [(-0.6, -0.8), (0.6, -0.8), (0.6, 0.8), (0.0, 0.3), (-0.6, 0.8)]
    return flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in pts], thick, center, mat, rot)


def sail_mesh(name, center, w, thick, sail, mast, rot=None):
    """Round 74 (Sailhaven): a boat's sail, a flat triangle with a belly (the tall edge at the left, the foot along the bottom) `w` wide, a thick mast beside the tall edge and a boom along the foot, both standing proud of the cloth; centered on `center`. Returns three objects (cloth, mast, boom)."""
    pts = [(-0.34, -0.9), (0.52, -0.9), (0.40, -0.4), (0.19, 0.1), (-0.05, 0.6), (-0.34, 0.95)]
    rod = [(-0.46, -1.0), (-0.28, -1.0), (-0.28, 1.08), (-0.46, 1.08)]
    boom = [(-0.46, -1.0), (0.58, -1.0), (0.58, -0.86), (-0.46, -0.86)]
    off = Vector((0, -thick * 1.4, 0))
    if rot is not None:
        off = rot @ off
    cloth = flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in pts], thick, center, sail, rot)
    stick = flat_poly_mesh(name + "m", [(x * w * 0.5, z * w * 0.5) for x, z in rod], thick, center + off, mast, rot)
    bar = flat_poly_mesh(name + "b", [(x * w * 0.5, z * w * 0.5) for x, z in boom], thick, center + off, mast, rot)
    return [cloth, stick, bar]


TULIP_CUP = [(-0.26, -0.6), (-0.46, -0.1), (-0.62, 0.5), (-0.3, 0.3), (0.0, 0.95), (0.3, 0.3), (0.62, 0.5), (0.46, -0.1), (0.26, -0.6)]
TULIP_MID = [(-0.07, -0.42), (-0.1, 0.1), (0.0, 0.72), (0.1, 0.1), (0.07, -0.42)]


def tulip_mesh(name, center, w, thick, petal, light, stem, rot=None):
    """Round 78 (Millstead): a tulip, a three-point cup in `petal` with a thin pale stripe down the middle petal in `light` standing proud of it, on a thin stem with a leaf in `stem`; `w` tall in all, centered on `center`. Returns four objects."""
    off = Vector((0, -thick * 1.4, 0))
    if rot is not None:
        off = rot @ off
    k = w * 0.5
    stalk = [(-0.06, -1.05), (0.06, -1.05), (0.06, -0.4), (-0.06, -0.4)]
    leaf = [(0.05, -0.95), (0.42, -0.45), (0.05, -0.62)]
    st = flat_poly_mesh(name + "s", [(x * k, z * k) for x, z in stalk], thick, center - off, stem, rot)
    lf = flat_poly_mesh(name + "l", [(x * k, z * k) for x, z in leaf], thick, center - off, stem, rot)
    cup = flat_poly_mesh(name, [(x * k, z * k) for x, z in TULIP_CUP], thick, center, petal, rot)
    mid = flat_poly_mesh(name + "i", [(x * k, z * k) for x, z in TULIP_MID], thick, center + off, light, rot)
    return [st, lf, cup, mid]


def _shell_fan():
    """Round 84 (Palmshore): a scallop shell's outline, a fan opening upward from a hinge at the bottom with seven rounded lobes along its edge, as (x, z) points; and three ribs from the hinge toward the lobes."""
    pts = [(0.0, -0.86)]
    n = 28
    for i in range(n + 1):
        a = math.pi - math.pi * i / n
        rr = 0.84 + 0.16 * abs(math.sin(math.pi * 7.0 * i / n))
        pts.append((0.78 * rr * math.cos(a), -0.86 + 1.8 * rr * math.sin(a)))
    ribs = []
    for k in (1, 2, 3):
        a = math.pi - math.pi * k / 4
        tx, tz = 0.78 * 0.8 * math.cos(a), -0.86 + 1.8 * 0.8 * math.sin(a)
        ribs.append([(-0.035, -0.8), (0.035, -0.8), (tx + 0.045, tz), (tx - 0.045, tz)])
    return pts, ribs


SHELL_FAN, SHELL_RIBS = _shell_fan()
SHELL_HINGE = [(-0.2, -1.0), (0.2, -1.0), (0.16, -0.78), (-0.16, -0.78)]


def shell_mesh(name, center, w, thick, body, rib, rot=None):
    """Round 84 (Palmshore): a scallop shell, a fan with a scalloped edge in `body`, three paler ribs in `rib` standing proud of it and a small hinge in `body`; `w` tall in all, centered on `center`. Returns five objects."""
    off = Vector((0, -thick * 1.4, 0))
    if rot is not None:
        off = rot @ off
    k = w * 0.5
    out = [flat_poly_mesh(name, [(x * k, z * k) for x, z in SHELL_FAN], thick, center, body, rot)]
    for i, r_ in enumerate(SHELL_RIBS):
        out.append(flat_poly_mesh(name + "r%d" % i, [(x * k, z * k) for x, z in r_], thick, center + off, rib, rot))
    out.append(flat_poly_mesh(name + "h", [(x * k, z * k) for x, z in SHELL_HINGE], thick, center + off, body, rot))
    return out


HEX_PTS = [(0.0, -1.0), (0.866, -0.5), (0.866, 0.5), (0.0, 1.0), (-0.866, 0.5), (-0.866, -0.5)]


def hex_cell(name, center, w, thick, rim, fill, rot=None):
    """Round 69 (Honeyglen): a honeycomb cell, a flat hexagon (point up) `w` wide in the wax color `rim` with a smaller one in `fill` standing proud of its front; centered on `center`. Returns two objects."""
    off = Vector((0, -thick * 1.4, 0))
    if rot is not None:
        off = rot @ off
    outer = flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in HEX_PTS], thick, center, rim, rot)
    inner = flat_poly_mesh(name + "i", [(x * w * 0.34, z * w * 0.34) for x, z in HEX_PTS], thick, center + off, fill, rot)
    return [outer, inner]


FROND_PTS = [(0.05, -0.9), (0.08, -0.6), (0.5, -0.32), (0.1, -0.25), (0.58, 0.05), (0.1, 0.12), (0.46, 0.46), (0.06, 0.5), (0.0, 0.95), (-0.06, 0.5), (-0.46, 0.46), (-0.1, 0.12), (-0.58, 0.05), (-0.1, -0.25), (-0.5, -0.32), (-0.08, -0.6), (-0.05, -0.9)]


def frond_mesh(name, center, w, thick, mat, rot=None):
    """Round 53 (Glasshouse): a flat pinnate fern frond, three leaflets a side and a tip at +z, `w` wide; centered on `center`."""
    return flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in FROND_PTS], thick, center, mat, rot)


BAMBOO_PTS = [(0.0, -0.95), (0.22, -0.55), (0.34, -0.05), (0.27, 0.45), (0.0, 0.98), (-0.15, 0.45), (-0.26, -0.05), (-0.2, -0.55)]


def bamboo_mesh(name, center, w, thick, mat, rot=None):
    """Round 56 (Rainshrine): a flat bamboo leaf, long and narrow with its tip at +z, `w` long; centered on `center`."""
    return flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in BAMBOO_PTS], thick, center, mat, rot)


QUILL_PTS = [(0.03, -1.0), (0.04, -0.5), (0.2, -0.3), (0.4, -0.1), (0.28, 0.06), (0.4, 0.2), (0.3, 0.5), (0.04, 1.0), (-0.1, 0.62), (-0.3, 0.4), (-0.2, 0.22), (-0.38, 0.04), (-0.18, -0.28), (-0.04, -0.5), (-0.03, -1.0)]


def quill_mesh(name, center, w, thick, mat, rot=None):
    """Round 59 (Archivale): a flat feather quill with two nibbled notches in its vane, tip at +z, `w` long; centered on `center`."""
    return flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in QUILL_PTS], thick, center, mat, rot)


def page_mesh(name, center, w, thick, mat, rot=None):
    """Round 59 (Archivale): a flat loose page, a little taller than wide, `w` high; centered on `center`."""
    return flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in ((-0.5, -0.7), (0.5, -0.62), (0.46, 0.7), (-0.54, 0.62))], thick, center, mat, rot)


ACORN_PTS = [(0.0, -1.0), (0.12, -0.85), (0.38, -0.5), (0.5, -0.05), (0.5, 0.18), (0.6, 0.22), (0.62, 0.4), (0.45, 0.66), (0.1, 0.78), (0.06, 1.0), (-0.04, 1.0), (-0.1, 0.78), (-0.45, 0.66), (-0.62, 0.4), (-0.6, 0.22), (-0.5, 0.18), (-0.5, -0.05), (-0.38, -0.5), (-0.12, -0.85)]
ACORN_CAP_PTS = [(-0.6, 0.2), (0.6, 0.2), (0.62, 0.4), (0.45, 0.66), (0.1, 0.78), (0.06, 1.0), (-0.04, 1.0), (-0.1, 0.78), (-0.45, 0.66), (-0.62, 0.4)]


def acorn_mesh(name, center, w, thick, mat, rot=None):
    """Round 62 (Rootholm): a flat acorn, cap and stem at +z and the nut's point at -z, `w` long; centered on `center`."""
    return flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in ACORN_PTS], thick, center, mat, rot)


def acorn_cap_mesh(name, center, w, thick, mat, rot=None):
    """Round 62 (Rootholm): the cap and stem of the same acorn, a little proud of the nut so a darker cap shows on it (same `center`, `w` and `rot`)."""
    return flat_poly_mesh(name, [(x * w * 0.5, z * w * 0.5) for x, z in ACORN_CAP_PTS], thick, center - Vector((0, thick * 1.2, 0)), mat, rot)


def cube_obj(name, center, s, mat, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.transform(bm, matrix=xform(center, (s, s, s), rot), verts=bm.verts)
    return to_obj(name, bm, mat, smooth=False)


def pumpkin_objs(name, center, r, mat, stem_mat, rot=None):
    """A ribbed pumpkin with a short stem, as two objects (body, stem): a sphere squashed in z with eight ribs."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1.0)
    for v in bm.verts:
        k = 1.0 + 0.1 * math.cos(8.0 * math.atan2(v.co.y, v.co.x))
        v.co.x *= k
        v.co.y *= k
        v.co.z *= 0.8
        if v.co.z > 0.62:  # a dimple round the stem
            v.co.z -= 0.14 * (v.co.z - 0.62) / 0.18
    bmesh.ops.transform(bm, matrix=xform(center, (r, r, r), rot), verts=bm.verts)
    body = to_obj(name, bm, mat)
    sb = bmesh.new()
    bmesh.ops.create_cone(sb, cap_ends=True, cap_tris=False, segments=8, radius1=0.17, radius2=0.11, depth=0.34, matrix=Matrix.Translation((0.03, 0, 0.74)))
    bmesh.ops.transform(sb, matrix=xform(center, (r, r, r), rot), verts=sb.verts)
    return [body, to_obj(name + "s", sb, stem_mat, smooth=False)]


# ---------------------------------------------------------------- the creature
class Build:
    def __init__(self, c):
        self.c = c
        self.rng = random.Random(1000 + c["id"] * 7)
        self.parts = []  # objects that make the creature (scaled to fit the frame)
        h = c["hue"]
        self.base = hsl(h, 0.64, 0.52)
        self.dark = hsl(h, 0.6, 0.3)
        self.feat = hsl(h + 40, 0.75, 0.6)
        self.bone = hsl(h + 12, 0.35, 0.84)
        self.accent = hsl(h + 180, 0.85, 0.62)
        self.elem_hue = ELEMENT_HUE[c["element"]]

    def add(self, ob):
        self.parts.append(ob)
        return ob

    def surface(self, x, z, y0=-6.0):
        """Where a ray from the front at (x, z) meets the body: (point, normal) or None."""
        ok, loc, nor, _ = self.body.ray_cast(Vector((x, y0, z)), Vector((0, 1, 0)))
        return (loc, nor) if ok else None

    def build(self):
        c = self.c
        b = c["body"]
        # body half-sizes (rx, ry, rz); the body rests on z = 0
        rx, ry, rz = [(1.05, 0.95, 0.98), (0.84, 0.8, 1.2), (1.3, 0.98, 0.8), (1.0, 0.92, 1.1), (1.0, 0.95, 0.98)][b]
        zc = rz
        self.rx, self.ry, self.rz, self.zc = rx, ry, rz, zc
        bm = bmesh.new()
        if b == 4:
            bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1.0)
        else:
            bmesh.ops.create_uvsphere(bm, u_segments=72, v_segments=44, radius=1.0)
        if b == 3:  # teardrop: the top is drawn up into a soft point
            for v in bm.verts:
                if v.co.z > -0.1:
                    t = (v.co.z + 0.1) / 1.1
                    k = 1.0 - 0.62 * t ** 1.6
                    v.co.x *= k
                    v.co.y *= k
                    v.co.z = -0.1 + (v.co.z + 0.1) * 1.18
        if b == 4:  # spiky: cones of displacement around the back, sides and top, never the face
            rr = random.Random(self.c["id"])
            centers = []
            while len(centers) < 17:
                v = Vector((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(-0.55, 1))).normalized()
                if v.y < -0.45 and abs(v.x) < 0.8:
                    continue
                if all((v - o).length > 0.62 for o in centers):
                    centers.append(v)
            for v in bm.verts:
                n = v.co.normalized()
                push = 0.0
                for ctr in centers:
                    ang = math.acos(max(-1.0, min(1.0, n.dot(ctr))))
                    push = max(push, max(0.0, 1.0 - ang / 0.34) ** 1.7)
                v.co = n * (1.0 + 0.55 * push)
            for v in bm.verts:
                pass
        bmesh.ops.scale(bm, vec=(rx, ry, rz), verts=bm.verts)
        bmesh.ops.translate(bm, vec=(0, 0, zc), verts=bm.verts)
        self.body = to_obj("body", bm, body_material(c, rx, ry, rz, zc))
        self.add(self.body)
        bpy.context.view_layer.update()
        self.face()
        FEATURES[c["feature"]](self)
        if c["rarity"] >= 3:
            self.forehead_gem()
        if c["rarity"] == 5:
            self.crown()
        if c["rarity"] == 4 and CROWNS.get(OPT["--set"]):
            self.mane(CROWNS[OPT["--set"]])
        if c["rarity"] == 3 and CROWNS.get(OPT["--set"]):
            self.epic_trim(CROWNS[OPT["--set"]])
        if c["rarity"] == 2 and CROWNS.get(OPT["--set"]):
            self.rare_mark(CROWNS[OPT["--set"]])
        if c["rarity"] == 1 and CROWNS.get(OPT["--set"]):
            self.rare_mark(CROWNS[OPT["--set"]], sides=(1,))
        return self

    # ---- face
    def face(self):
        c = self.c
        b = c["body"]
        rx, rz, zc = self.rx, self.rz, self.zc
        ez = zc + rz * (0.2, 0.42, 0.1, 0.08, 0.18)[b]
        ex = rx * (0.4, 0.4, 0.34, 0.32, 0.4)[b]
        er = min(rx, rz) * (0.27, 0.3, 0.26, 0.27, 0.27)[b]
        self.ez, self.eye_r = ez, er
        look = c["id"] % 4
        sclera = principled("sclera", (0.97, 0.97, 1.0, 1), rough=0.12, coat=0.5)
        iris_m = principled("iris", hsl(self.elem_hue + 150, 0.85, 0.5), rough=0.2, coat=0.6, emit=hsl(self.elem_hue + 150, 0.9, 0.4), estr=0.25)
        pupil_m = principled("pupil", (0.01, 0.005, 0.02, 1), rough=0.05, coat=1.0)
        hi_m = emissive("hi", (1, 1, 1, 1), 14.0)
        lid_m = body_material_flat(self.base)
        dark_m = principled("brow", self.dark, rough=0.4, coat=0.2)
        for sx in (-1, 1):
            s = self.surface(sx * ex, ez)
            if not s:
                continue
            loc, nor = s
            ctr = Vector((loc.x, loc.y - er * 0.1, loc.z)) + nor * (er * 0.1)
            if look == 3:  # star eyes: a dark glossy eye with a gold star in front of it
                self.add(ell("eyeS", ctr, (er, er * 0.8, er), pupil_m, seg=32, rings=20))
                self.add(star_mesh("star", ctr + Vector((0, -er * 0.72, 0)), er * 0.95, er * 0.42, er * 0.1, emissive("starE", hsl(48, 1.0, 0.7), 5.0), rot_euler(0, 0, 0)))
                continue
            self.add(ell("sclera", ctr, (er, er * 0.82, er * 1.06), sclera, seg=36, rings=22))
            iris = ctr + Vector((0.0, -er * 0.4, -er * 0.04))
            self.add(ell("iris", iris, (er * 0.74, er * 0.5, er * 0.82), iris_m, seg=32, rings=20))
            pup = ctr + Vector((0.0, -er * 0.62, -er * 0.04))
            self.add(ell("pupil", pup, (er * 0.5, er * 0.36, er * 0.58), pupil_m, seg=28, rings=18))
            self.add(ell("hi1", ctr + Vector((-er * 0.26, -er * 0.99, er * 0.3)), (er * 0.15, er * 0.07, er * 0.15), hi_m, seg=16, rings=10))
            self.add(ell("hi2", ctr + Vector((er * 0.22, -er * 0.97, -er * 0.3)), (er * 0.075, er * 0.04, er * 0.075), hi_m, seg=12, rings=8))
            if look == 1:  # sleepy: a lid across the upper half
                bm = bmesh.new()
                bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=22, radius=1.0)
                geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
                res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, 0.05), plane_no=(0, 0, 1), clear_inner=True)
                cut = [e for e in res["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
                bmesh.ops.edgeloop_fill(bm, edges=cut)
                bmesh.ops.transform(bm, matrix=xform(ctr + Vector((0, -er * 0.04, er * 0.02)), (er * 1.1, er * 0.9, er * 1.16)), verts=bm.verts)
                self.add(to_obj("lid", bm, lid_m))
            elif look == 2:  # fierce: a heavy brow slanting down toward the middle
                pts = [ctr + Vector((sx * er * 1.15, -er * 0.55, er * 1.15)), ctr + Vector((sx * er * 0.2, -er * 0.8, er * 0.78)), ctr + Vector((-sx * er * 0.6, -er * 0.7, er * 0.55))]
                pts = [pts[0], pts[1], pts[2]]
                self.add(tube("brow", [pts[0], (pts[0] + pts[1]) / 2, pts[1], (pts[1] + pts[2]) / 2, pts[2]], [er * 0.17, er * 0.2, er * 0.2, er * 0.17, er * 0.1], dark_m, seg=10))
        # cheeks
        if c["id"] % 4 in (2, 3):
            cheek = principled("cheek", hsl(350, 0.9, 0.72), rough=0.7, sss=0.3)
            for sx in (-1, 1):
                s = self.surface(sx * ex * 1.65, ez - er * 1.3)
                if s:
                    loc, nor = s
                    q = nor.to_track_quat("Y", "Z")
                    self.add(ell("cheek", loc - nor * 0.015, (er * 0.62, er * 0.12, er * 0.42), cheek, rot=q.to_matrix(), seg=24, rings=14))
        # mouth
        mouth = (c["id"] >> 2) % 3
        my = ez - er * 1.85
        mdark = principled("mouth", (0.2, 0.02, 0.05, 1), rough=0.3)
        if mouth == 0:  # a small smile along the surface
            pts = []
            for i in range(9):
                t = i / 8.0
                x = (t - 0.5) * er * 1.9
                z = my - math.sin(t * math.pi) * er * 0.38 + er * 0.2
                s = self.surface(x, z)
                if s:
                    pts.append(s[0] + s[1] * 0.012)
            if len(pts) > 3:
                self.add(tube("smile", pts, [er * 0.07] * len(pts), principled("smile", self.dark, rough=0.4), seg=8))
        elif mouth == 1:  # an open grin
            s = self.surface(0, my)
            if s:
                loc, nor = s
                bm = bmesh.new()
                bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=16, radius=1.0)
                for v in bm.verts:
                    if v.co.z > 0:
                        v.co.z *= 0.12
                bmesh.ops.transform(bm, matrix=xform(loc + nor * 0.005 + Vector((0, -0.01, er * 0.12)), (er * 0.62, er * 0.28, er * 0.52)), verts=bm.verts)
                self.add(to_obj("grin", bm, mdark))
                self.add(ell("tongue", loc + Vector((0, -er * 0.12, -er * 0.12)), (er * 0.26, er * 0.1, er * 0.14), principled("tongue", hsl(350, 0.8, 0.62), rough=0.4)))
        else:  # a small round "o"
            s = self.surface(0, my + er * 0.1)
            if s:
                loc, nor = s
                self.add(ell("o", loc + nor * 0.005, (er * 0.22, er * 0.12, er * 0.28), mdark, rot=nor.to_track_quat("Y", "Z").to_matrix(), seg=20, rings=12))

    # ---- extras for the higher rarities
    def top_point(self, x=0.0):
        s = self.body.ray_cast(Vector((x, 0, self.zc + self.rz * 3)), Vector((0, 0, -1)))
        return s[1] if s[0] else Vector((x, 0, self.zc + self.rz))

    def forehead_gem(self):
        s = self.surface(0, self.ez + self.eye_r * 2.7)
        if s:
            loc, nor = s
            m = principled("fgem", hsl(self.elem_hue + 170, 0.9, 0.62), rough=0.05, metal=0.2, coat=1.0, emit=hsl(self.elem_hue + 170, 0.95, 0.55), estr=1.1)
            self.add(gem_mesh("fgem", loc + nor * 0.05, (0.15, 0.09, 0.22), m, rot_euler(0, 0, 0.0)))

    def crown(self):
        if CROWNS.get(OPT["--set"]):
            return self.set_crown(CROWNS[OPT["--set"]])
        top = self.top_point()
        gold = principled("gold", (1.0, 0.62, 0.12, 1), rough=0.18, metal=1.0, coat=0.3)
        zt = top.z - 0.3
        n = 5
        for i in range(n):
            a = math.pi * (i / (n - 1) - 0.5)
            x = math.sin(a) * 0.36
            y = -math.cos(a) * 0.1 + 0.02
            h_ = 0.34 + 0.18 * (1 - abs(i - 2) / 2.0)
            pts = [Vector((x, y, zt)), Vector((x, y, zt + h_))]
            self.add(tube("cp", pts, [0.1, 0.035], gold, seg=10))
            self.add(ell("cb", Vector((x, y, zt + h_ + 0.01)), (0.06, 0.06, 0.06), principled("cj", hsl(self.elem_hue + 170, 0.9, 0.6), rough=0.05, emit=hsl(self.elem_hue + 170, 0.9, 0.6), estr=2.0)))
        self.add(tube("cband", [Vector((-0.38, -0.02, zt)), Vector((-0.2, -0.11, zt - 0.02)), Vector((0, -0.14, zt - 0.03)), Vector((0.2, -0.11, zt - 0.02)), Vector((0.38, -0.02, zt))], [0.07] * 5, gold, seg=10))

    def set_crown(self, kind):
        """A Mythic's crown in the set's own shapes (Glowfen keeps the plain gold one above): a band and five tips, taller than the plain crown so it reads at card size."""
        top = self.top_point()
        zt = top.z - 0.3
        first = len(self.parts)
        tips = []
        for i in range(5):
            a = math.pi * (i / 4 - 0.5)
            tips.append((i, math.sin(a) * 0.36, -math.cos(a) * 0.1 + 0.02, 0.42 + 0.2 * (1 - abs(i - 2) / 2.0), 1 - abs(i - 2) / 2.0))

        def band(mat, r=0.07):
            self.add(tube("cband", [Vector((-0.38, -0.02, zt)), Vector((-0.2, -0.11, zt - 0.02)), Vector((0, -0.14, zt - 0.03)), Vector((0.2, -0.11, zt - 0.02)), Vector((0.38, -0.02, zt))], [r] * 5, mat, seg=10))

        def prong(x, y, h_, mat, r0=0.1, r1=0.035):
            self.add(tube("cp", [Vector((x, y, zt)), Vector((x, y, zt + h_))], [r0, r1], mat, seg=10))

        gold = principled("gold", (1.0, 0.62, 0.12, 1), rough=0.18, metal=1.0, coat=0.3)
        if kind == "star":
            em = emissive("cstar", hsl(48, 1.0, 0.72), 4.0)
            band(gold)
            for i, x, y, h_, mid in tips:
                prong(x, y, h_ * 0.8, gold)
                self.add(star_mesh("cs", Vector((x, y - 0.02, zt + h_ * 0.8 + 0.1)), 0.12 + 0.1 * mid, 0.05 + 0.04 * mid, 0.03, em))
        elif kind == "ice":
            ice = principled("cice", hsl(204, 0.8, 0.58), rough=0.06, coat=1.0, emit=hsl(200, 0.9, 0.5), estr=0.6, trans=0.2)  # round 35: a deeper cyan, since pale ice vanished on Frostveil's pale sky
            band(principled("csil", hsl(200, 0.25, 0.85), rough=0.15, metal=1.0))
            for i, x, y, h_, mid in tips:
                self.add(taper_ell("ci", Vector((x, y, zt + 0.05)), (0.075 + 0.02 * mid, 0.075, 0.2 + 0.08 * mid), ice, pinch=0.92, stretch=1.9))
        elif kind == "coral":
            coral = principled("ccor", hsl(10, 0.8, 0.58), rough=0.35, sss=0.2, coat=0.2)
            pearl = principled("cpearl", (1.0, 0.96, 0.92, 1), rough=0.12, coat=1.0, sheen=1.0, emit=(1.0, 0.93, 0.9, 1), estr=0.15)
            band(coral)
            for i, x, y, h_, mid in tips:
                prong(x, y, h_ * 0.8, coral)
                self.add(ell("cpl", Vector((x, y, zt + h_ * 0.8 + 0.04)), (0.085, 0.085, 0.085), pearl))
                if i in (1, 3):
                    sx = x + (0.1 if i == 3 else -0.1)
                    self.add(tube("cps", [Vector((x, y, zt + h_ * 0.4)), Vector((sx, y, zt + h_ * 0.4 + 0.2))], [0.05, 0.025], coral, seg=8))
                    self.add(ell("cpl2", Vector((sx, y, zt + h_ * 0.4 + 0.22)), (0.055, 0.055, 0.055), pearl))
        elif kind == "candy":  # lollipops: cream sticks and peppermint-target discs in strawberry, mint and lemon
            sm, mt, ln, cr = self.trim_mats("candy")
            band(cr)
            cols = [sm, mt, ln, mt, sm]
            for i, x, y, h_, mid in tips:
                prong(x, y, h_ * 0.5, cr, 0.06, 0.04)
                cc = Vector((x, y - 0.03, zt + h_ * 0.5 + 0.14))
                r_ = 0.16 + 0.07 * mid
                self.add(ell("cd", cc, (r_, 0.04, r_), cols[i]))
                self.add(ell("cd2", cc + Vector((0, -0.02, 0)), (r_ * 0.66, 0.035, r_ * 0.66), cr))
                self.add(ell("cd3", cc + Vector((0, -0.04, 0)), (r_ * 0.36, 0.03, r_ * 0.36), cols[i]))
        elif kind == "crystal":  # a white-gold band and five faceted crystals, violet in the middle, cyan beside it, magenta outside
            sm, mt, ln, wg = self.trim_mats("crystal")
            band(wg)
            cols = [mt, sm, ln, sm, mt]
            for i, x, y, h_, mid in tips:
                self.add(crystal_mesh("cx", Vector((x, y - 0.02, zt - 0.02)), 0.07 + 0.035 * mid, 0.3 + 0.26 * mid, cols[i], rot=rot_euler(0, (i - 2) * 0.16, 0)))
        elif kind == "bolt":  # a steel band and five lightning bolts, yellow in the middle, cyan-white beside it, white-hot outside
            ye, cy, wh, st = self.trim_mats("bolt")
            band(st)
            cols = [wh, cy, ye, cy, wh]
            for i, x, y, h_, mid in tips:
                self.add(bolt_mesh("cb", Vector((x, y - 0.03, zt + 0.05 + h_ * 0.55)), 0.36 + 0.22 * mid + 0.1, 0.03, cols[i], rot=rot_euler(0, (i - 2) * 0.2, 0)))
        elif kind == "moon":  # a dark iron band and five crescent moons cupped upward: plum and harvest orange outside, moon cream in the middle
            vi, og, cr, ir = self.trim_mats("moon")
            band(ir)
            cols = [vi, og, cr, og, vi]
            for i, x, y, h_, mid in tips:
                rr = 0.23 + 0.09 * mid
                self.add(crescent_mesh("cm", Vector((x, y - 0.03, zt + 0.02 + rr * 0.85)), rr, 0.03, cols[i], rot=rot_euler(0, (i - 2) * 0.22, 0)))
        elif kind == "neon":  # a dark steel band and five neon chevrons pointing up: magenta in the middle, cyan beside it, yellow outside
            mg, cy, ye, st = self.trim_mats("neon")
            band(st)
            cols = [ye, cy, mg, cy, ye]
            for i, x, y, h_, mid in tips:
                ww = 0.26 + 0.1 * mid
                self.add(chevron_mesh("cn", Vector((x, y - 0.03, zt + 0.04 + ww * 0.3)), ww, 0.03, cols[i], rot=rot_euler(0, (i - 2) * 0.2, 0)))
                if mid > 0.4:  # a second chevron above the first on the three tallest
                    self.add(chevron_mesh("cn2", Vector((x, y - 0.03, zt + 0.04 + ww * 0.3 + 0.17)), ww * 0.8, 0.03, cols[i], rot=rot_euler(0, (i - 2) * 0.2, 0)))
        elif kind == "fold":  # an ink-dark band and five folded paper kites: vermilion in the middle, indigo beside it, gold leaf outside
            vm, ind, gld, ink = self.trim_mats("fold")
            band(ink)
            cols = [gld, ind, vm, ind, gld]
            for i, x, y, h_, mid in tips:
                ww = 0.3 + 0.1 * mid
                self.add(fold_mesh("cf", Vector((x, y - 0.03, zt + 0.06 + ww * 0.55)), ww, 0.012, cols[i], rot=rot_euler(0, (i - 2) * 0.2, 0)))
                if mid > 0.4:  # a second, smaller kite above the first on the three tallest
                    self.add(fold_mesh("cf2", Vector((x, y - 0.03, zt + 0.06 + ww * 0.55 + 0.3)), ww * 0.7, 0.012, cols[(i + 1) % 5], rot=rot_euler(0, (i - 2) * 0.2 + 0.3, 0)))
        elif kind == "bunting":  # a plum band and five swallowtail flags: tomato in the middle, teal beside it, butter outside
            tm, tl, bt, pl = self.trim_mats("bunting")
            band(pl)
            cols = [bt, tl, tm, tl, bt]
            for i, x, y, h_, mid in tips:
                ww = 0.28 + 0.1 * mid
                self.add(flag_mesh("cb", Vector((x, y - 0.03, zt + 0.04 + ww * 0.45)), ww, 0.014, cols[i], rot=rot_euler(0, (i - 2) * 0.2, 0)))
                if mid > 0.4:  # a second flag above the first on the three tallest
                    self.add(flag_mesh("cb2", Vector((x, y - 0.03, zt + 0.04 + ww * 0.45 + 0.24)), ww * 0.75, 0.014, cols[(i + 1) % 5], rot=rot_euler(0, (i - 2) * 0.2, 0)))
        elif kind == "acorn":  # a dark-root band and five acorns, cap up: chestnut in the middle, green beside it, tan outside, each under a darker cap
            ag, ap, ar, ak, ac = self.trim_mats("acorn")
            band(ak)
            cols = [ag, ap, ar, ap, ag]
            for i, x, y, h_, mid in tips:
                ww = 0.44 + 0.14 * mid
                c0 = Vector((x, y - 0.03, zt + 0.04 + ww * 0.45))
                rt = rot_euler(0, (i - 2) * 0.24, 0)
                self.add(acorn_mesh("cam", c0, ww, 0.014, cols[i], rot=rt))
                self.add(acorn_cap_mesh("cac", c0, ww, 0.014, ac, rot=rt))
                if mid > 0.4:  # a second, smaller acorn above the first on the three tallest
                    c1 = Vector((x, y - 0.03, zt + 0.04 + ww * 0.45 + 0.3))
                    rt1 = rot_euler(0, (i - 2) * 0.24 + 0.22, 0)
                    self.add(acorn_mesh("cam2", c1, ww * 0.72, 0.014, cols[(i + 1) % 5], rot=rt1))
                    self.add(acorn_cap_mesh("cac2", c1, ww * 0.72, 0.014, ac, rot=rt1))
        elif kind == "block":  # a wood band and five toy blocks: red in the middle, blue beside it, yellow outside; the three tallest carry a smaller block on top
            kr, kb, ky, kw, kg = self.trim_mats("block")
            band(kw)
            cols = [ky, kb, kr, kb, ky]
            tops = [kg, kr, kb, ky, kg]
            for i, x, y, h_, mid in tips:
                s0 = 0.17 + 0.05 * mid  # half the block's side
                c0 = Vector((x, y - 0.03, zt + 0.04 + s0 * 1.25))
                self.add(cube_obj("cbk", c0, s0, cols[i], rot=rot_euler(0.5, (i - 2) * 0.2 + 0.55, 0.3 - (i - 2) * 0.1)))
                if mid > 0.4:  # a second, smaller block on top, turned the other way
                    c1 = Vector((x, y - 0.03, zt + 0.04 + s0 * 2.5 + 0.1))
                    self.add(cube_obj("cbk2", c1, s0 * 0.72, tops[i], rot=rot_euler(0.4, -(i - 2) * 0.2 + 0.9, -0.35 + (i - 2) * 0.12)))
        elif kind == "comb":  # a dark-honey band and five honeycomb cells: amber honey in the middle two, lavender outside; the three tallest carry a smaller cell on top
            ca, cl, cw, cb = self.trim_mats("comb")
            band(cb)
            fills = [cl, ca, ca, ca, cl]
            for i, x, y, h_, mid in tips:
                ww = 0.46 + 0.14 * mid
                rt = rot_euler(0, (i - 2) * 0.2, 0)
                for ob in hex_cell("cmb", Vector((x, y - 0.03, zt + 0.04 + ww * 0.45)), ww, 0.016, cw, fills[i], rot=rt):
                    self.add(ob)
                if mid > 0.4:  # a second, smaller cell above the first, filled the other way
                    for ob in hex_cell("cmb2", Vector((x, y - 0.03, zt + 0.04 + ww * 0.45 + 0.3)), ww * 0.7, 0.016, cw, fills[(i + 2) % 5], rot=rot_euler(0, (i - 2) * 0.2 + 0.25, 0)):
                        self.add(ob)
        elif kind == "sail":  # a dark wet-wood band and three big sails on thick masts (five narrow ones overlapped into spikes): coral, cream and sun yellow, the middle one tallest; the middle two carry a smaller jib on top
            sw, sr, sy, sk = self.trim_mats("sail")
            band(sk)
            cols = {0: sw, 2: sr, 4: sw}  # round 75: cream sails beside a coral one (cream in the middle merged with the Mythic's white halo ring)
            for i, x, y, h_, mid in tips:
                if i not in cols:
                    continue
                ww = 0.8 + 0.22 * mid
                for ob in sail_mesh("csl", Vector((x * 1.15, y - 0.03, zt + 0.04 + ww * 0.5)), ww, 0.016, cols[i], sk, rot=rot_euler(0, (i - 2) * 0.12, 0)):
                    self.add(ob)
                if mid > 0.4:  # a smaller jib above the middle sail, in coral
                    for ob in sail_mesh("csl2", Vector((x * 1.15, y - 0.03, zt + 0.04 + ww * 0.5 + 0.42)), ww * 0.55, 0.016, sy, sk, rot=rot_euler(0, 0.1, 0)):
                        self.add(ob)
        elif kind == "tulip":  # a leaf-green band and five tulips: red in the middle, pink beside it, yellow outside; the three tallest carry a smaller one on top
            tr, ty, tp, tg, tc, lr, ly, lp = self.trim_mats("tulip")
            band(tg)
            cols = [ty, tp, tr, tp, ty]
            lite = [ly, lp, lr, lp, ly]  # round 79: the middle-petal stripe is a paler tint of the tulip's own color (a cream stripe made white cross bars against the Mythic's halo ring)
            for i, x, y, h_, mid in tips:
                ww = 0.78 + 0.24 * mid
                for ob in tulip_mesh("ctu", Vector((x, y - 0.03, zt + 0.04 + ww * 0.5)), ww, 0.016, cols[i], lite[i], tg, rot=rot_euler(0, (i - 2) * 0.16, 0)):
                    self.add(ob)
                if mid > 0.4:  # a smaller tulip above the first, in the next color along
                    for ob in tulip_mesh("ctu2", Vector((x, y - 0.03, zt + 0.04 + ww * 0.5 + 0.38)), ww * 0.6, 0.016, cols[(i + 1) % 5], lite[(i + 1) % 5], tg, rot=rot_euler(0, (i - 2) * 0.16 + 0.2, 0)):
                        self.add(ob)
        elif kind == "shell":  # a teal band and five scallop shells: coral in the middle, cream beside it, pink outside; the three tallest carry a smaller one on top
            sc, sp, sw, sg, lc, lp, lw = self.trim_mats("shell")
            band(sg)
            cols = [sp, sw, sc, sw, sp]
            lite = [lp, lw, lc, lw, lp]
            for i, x, y, h_, mid in tips:
                ww = 0.7 + 0.22 * mid
                for ob in shell_mesh("csh", Vector((x, y - 0.03, zt + 0.04 + ww * 0.5)), ww, 0.016, cols[i], lite[i], rot=rot_euler(0, (i - 2) * 0.14, 0)):
                    self.add(ob)
                if mid > 0.4:  # a smaller shell above the first, in the next color along
                    for ob in shell_mesh("csh2", Vector((x, y - 0.03, zt + 0.04 + ww * 0.5 + 0.42)), ww * 0.6, 0.016, cols[(i + 1) % 5], lite[(i + 1) % 5], rot=rot_euler(0, (i - 2) * 0.14 + 0.18, 0)):
                        self.add(ob)
        elif kind == "quill":  # an ink-dark band and five feather quills: pale gold in the middle, burgundy beside it, ink blue outside
            qg, qb, qi, qk = self.trim_mats("quill")
            band(qk)
            cols = [qi, qb, qg, qb, qi]
            for i, x, y, h_, mid in tips:
                ww = 0.46 + 0.14 * mid
                self.add(quill_mesh("cqm", Vector((x, y - 0.03, zt + 0.04 + ww * 0.45)), ww, 0.014, cols[i], rot=rot_euler(0, (i - 2) * 0.24, 0)))
                if mid > 0.4:  # a second, smaller quill above the first on the three tallest
                    self.add(quill_mesh("cqm2", Vector((x, y - 0.03, zt + 0.04 + ww * 0.45 + 0.3)), ww * 0.72, 0.014, cols[(i + 1) % 5], rot=rot_euler(0, (i - 2) * 0.24 + 0.22, 0)))
        elif kind == "bamboo":  # an ink-black lacquer band and five bamboo leaves: lacquer red in the middle, jade beside it, pale green outside
            jd, pg, lr, ink = self.trim_mats("bamboo")
            band(ink)
            cols = [pg, jd, lr, jd, pg]
            for i, x, y, h_, mid in tips:
                ww = 0.42 + 0.14 * mid
                self.add(bamboo_mesh("cbm", Vector((x, y - 0.03, zt + 0.04 + ww * 0.45)), ww, 0.014, cols[i], rot=rot_euler(0, (i - 2) * 0.22, 0)))
                if mid > 0.4:  # a second, smaller leaf above the first on the three tallest
                    self.add(bamboo_mesh("cbm2", Vector((x, y - 0.03, zt + 0.04 + ww * 0.45 + 0.28)), ww * 0.72, 0.014, cols[(i + 1) % 5], rot=rot_euler(0, (i - 2) * 0.22 + 0.2, 0)))
        elif kind == "frond":  # a pale iron band and five fern fronds: orchid pink in the middle, emerald beside it, light green outside
            lf, em, orc, ir = self.trim_mats("frond")
            band(ir)
            cols = [lf, em, orc, em, lf]
            for i, x, y, h_, mid in tips:
                ww = 0.34 + 0.12 * mid
                self.add(frond_mesh("cfr", Vector((x, y - 0.03, zt + 0.04 + ww * 0.45)), ww, 0.014, cols[i], rot=rot_euler(0, (i - 2) * 0.22, 0)))
                if mid > 0.4:  # a second, smaller frond above the first on the three tallest
                    self.add(frond_mesh("cfr2", Vector((x, y - 0.03, zt + 0.04 + ww * 0.45 + 0.26)), ww * 0.7, 0.014, cols[(i + 1) % 5], rot=rot_euler(0, (i - 2) * 0.22 + 0.2, 0)))
        elif kind == "flame":
            obs = principled("cobs", (0.06, 0.04, 0.05, 1), rough=0.12, metal=0.6, coat=0.8)
            fl = emissive("cfl", hsl(24, 1.0, 0.55), 6.0)
            fl2 = emissive("cfl2", hsl(46, 1.0, 0.7), 8.0)
            band(obs, 0.08)
            for i, x, y, h_, mid in tips:
                prong(x, y, h_ * 0.4, obs)
                self.add(taper_ell("cf", Vector((x, y, zt + h_ * 0.35)), (0.11, 0.08, 0.16 + 0.06 * mid), fl, pinch=0.95, stretch=1.9))
                self.add(taper_ell("cf2", Vector((x, y - 0.03, zt + h_ * 0.35)), (0.06, 0.045, 0.1 + 0.04 * mid), fl2, pinch=0.95, stretch=1.7))
        elif kind == "cloud":
            cl = principled("ccl", (1, 1, 1, 1), rough=0.9, sss=0.5, emit=(0.9, 0.95, 1.0, 1), estr=0.35)
            for k in range(7):
                t = k / 6.0
                self.add(ell("cc", Vector((-0.38 + 0.76 * t, -0.02 - 0.11 * math.sin(math.pi * t), zt - 0.02)), (0.09, 0.07, 0.07), cl))
            for i, x, y, h_, mid in tips:
                z0 = zt + 0.1 + 0.16 * mid
                self.add(ell("cc1", Vector((x, y, z0 + 0.06)), (0.1, 0.08, 0.1), cl))
                self.add(ell("cc2", Vector((x - 0.08, y, z0)), (0.08, 0.07, 0.08), cl))
                self.add(ell("cc3", Vector((x + 0.08, y, z0)), (0.08, 0.07, 0.08), cl))
        elif kind == "cog":
            brass = principled("cbr", hsl(38, 0.75, 0.5), rough=0.25, metal=1.0, coat=0.3)
            band(brass)
            for i, x, y, h_, mid in tips:
                prong(x, y, h_ * 0.55, brass)
                big = 0.1 + 0.03 * mid
                self.add(cog_mesh("cc", Vector((x, y - 0.03, zt + h_ * 0.55 + 0.1)), big, big * 0.75, 8, 0.03, brass, rot=rot_euler(0, i * 0.4, 0), hole=0.035))
        elif kind == "sun":
            amber = emissive("csun", hsl(36, 1.0, 0.6), 5.0)
            band(gold)
            cz = zt + 0.34
            self.add(ell("csd", Vector((0, -0.08, cz)), (0.17, 0.07, 0.17), amber))
            for k in range(9):
                a = math.pi * k / 8.0
                d = Vector((math.cos(a), 0, math.sin(a)))
                far = 0.44 if k % 2 == 0 else 0.34
                self.add(tube("cr", [Vector((0, -0.08, cz)) + d * 0.2, Vector((0, -0.08, cz)) + d * far], [0.04, 0.012], gold, seg=8))
        elif kind == "leaf":
            lf = principled("clf", hsl(100, 0.6, 0.45), rough=0.5, sss=0.4, emit=hsl(100, 0.8, 0.3), estr=0.3)
            lamp = emissive("clamp", hsl(38, 1.0, 0.6), 6.0)
            band(principled("cwd", hsl(28, 0.4, 0.22), rough=0.6), 0.06)
            for i, x, y, h_, mid in tips:
                self.add(taper_ell("cl", Vector((x * 0.9, y, zt + 0.05)), (0.09, 0.025, 0.2 + 0.07 * mid), lf, rot=rot_euler(0, (i - 2) * 0.32, 0), pinch=0.9, stretch=1.8))
            self.add(ell("clm", Vector((0, -0.12, zt + 0.12)), (0.08, 0.08, 0.1), lamp))
        elif kind == "bloom":
            pink = principled("cpk", hsl(335, 0.85, 0.78), rough=0.4, sss=0.5, emit=hsl(335, 0.9, 0.6), estr=0.2)
            ctr = emissive("cctr", hsl(46, 1.0, 0.65), 3.0)
            wood = principled("cbk", hsl(20, 0.35, 0.25), rough=0.7)
            band(wood, 0.06)
            for i, x, y, h_, mid in tips:
                prong(x, y, h_ * 0.7, wood, 0.05, 0.03)
                c = Vector((x, y - 0.03, zt + h_ * 0.7 + 0.08))
                s = 0.075 + 0.03 * mid
                for k in range(5):
                    th = k * 2 * math.pi / 5.0
                    d = Vector((math.sin(th), 0, math.cos(th)))
                    self.add(taper_ell("cpt", c + d * s * 0.5, (0.06 + 0.02 * mid, 0.025, 0.07 + 0.02 * mid), pink, rot=rot_euler(0, th, 0), pinch=0.5, stretch=1.3))
                self.add(ell("cct", c, (0.04 + 0.01 * mid, 0.035, 0.04 + 0.01 * mid), ctr))
        # round 35: at 1x the crown was a few pixels at card size; grow the whole group about its base so it fills the space under the halo
        grow = Matrix.Translation(Vector((0, 0, zt))) @ Matrix.Diagonal((CROWN_GROW[0], CROWN_GROW[1], CROWN_GROW[2], 1.0)) @ Matrix.Translation(Vector((0, 0, -zt)))
        for ob in self.parts[first:]:
            ob.data.transform(grow)

    def trim_mats(self, kind):
        return {
            "flame": (emissive("mfl", hsl(24, 1.0, 0.55), 5.0), emissive("mfl2", hsl(46, 1.0, 0.7), 7.0)),
            "leaf": (principled("mlf", hsl(100, 0.6, 0.45), rough=0.5, sss=0.4, emit=hsl(100, 0.8, 0.3), estr=0.3),),
            "bloom": (principled("mpk", hsl(335, 0.85, 0.78), rough=0.4, sss=0.5, emit=hsl(335, 0.9, 0.6), estr=0.25),),
            "ice": (principled("mice", hsl(204, 0.8, 0.62), rough=0.06, coat=1.0, emit=hsl(200, 0.9, 0.5), estr=0.6, trans=0.2),),
            "coral": (principled("mcor", hsl(10, 0.8, 0.58), rough=0.35, sss=0.2, coat=0.2),),
            "cloud": (principled("mcl", (1, 1, 1, 1), rough=0.9, sss=0.5, emit=(0.9, 0.95, 1.0, 1), estr=0.35),),
            "sun": (principled("msun", (1.0, 0.62, 0.12, 1), rough=0.18, metal=1.0, coat=0.3),),
            "star": (emissive("mst", hsl(48, 1.0, 0.72), 4.0),),
            "cog": (principled("mbr", hsl(38, 0.75, 0.45), rough=0.3, metal=1.0, coat=0.3),),
            # round 45 (Gemhollow): violet, cyan and magenta crystal glass, and a white-gold tip
            "crystal": tuple(principled(n, hsl(h_, sa, li), rough=0.05, coat=1.0, trans=0.25, emit=hsl(h_, 0.85, 0.5), estr=0.7) for n, h_, sa, li in (("xvi", 272, 0.8, 0.58), ("xcy", 186, 0.85, 0.52), ("xmg", 318, 0.8, 0.6))) + (principled("xwg", hsl(46, 0.9, 0.78), rough=0.12, metal=1.0, coat=0.4),),
            # round 52 (Fairgleam): tomato, teal and butter-yellow cloth, and a plum band
            "bunting": (principled("btm", hsl(6, 0.82, 0.5), rough=0.7, emit=hsl(6, 0.9, 0.42), estr=0.45), principled("btl", hsl(176, 0.7, 0.4), rough=0.7, emit=hsl(176, 0.8, 0.35), estr=0.4), principled("btb", hsl(48, 0.92, 0.62), rough=0.7, emit=hsl(48, 0.95, 0.55), estr=0.45), principled("btp", hsl(290, 0.35, 0.24), rough=0.5, coat=0.3)),
            # round 59 (Archivale): pale-gold, burgundy and ink-blue feather quills, and an ink-dark band
            # round 62 (Rootholm): tan, olive-green and chestnut acorns, a dark-root band and a darker cap
            "acorn": (principled("acn", hsl(34, 0.62, 0.55), rough=0.4, coat=0.4, emit=hsl(34, 0.7, 0.4), estr=0.3), principled("acg", hsl(84, 0.55, 0.42), rough=0.4, coat=0.4, emit=hsl(84, 0.7, 0.3), estr=0.3), principled("acr", hsl(18, 0.7, 0.34), rough=0.4, coat=0.4, emit=hsl(18, 0.8, 0.26), estr=0.3), principled("ack", hsl(26, 0.4, 0.14), rough=0.5, metal=0.2, coat=0.5), principled("acc", hsl(28, 0.5, 0.24), rough=0.55, coat=0.2)),
            # round 66 (Playmoor): red, blue, yellow and green toy blocks, and a honey-wood band
            "block": (principled("bkr", hsl(4, 0.8, 0.5), rough=0.35, coat=0.5, emit=hsl(4, 0.9, 0.36), estr=0.3), principled("bkb", hsl(214, 0.75, 0.5), rough=0.35, coat=0.5, emit=hsl(214, 0.85, 0.36), estr=0.3), principled("bky", hsl(46, 0.92, 0.58), rough=0.35, coat=0.5, emit=hsl(46, 0.95, 0.42), estr=0.3), principled("bkw", hsl(32, 0.55, 0.42), rough=0.5, coat=0.2), principled("bkg", hsl(140, 0.6, 0.42), rough=0.35, coat=0.5, emit=hsl(140, 0.8, 0.3), estr=0.3)),
            # round 69 (Honeyglen): amber honey glass, lavender, wax cream, and a dark-honey band
            "comb": (principled("cba", hsl(38, 0.95, 0.52), rough=0.12, coat=1.0, trans=0.15, emit=hsl(38, 1.0, 0.5), estr=0.9), principled("cbl", hsl(268, 0.55, 0.6), rough=0.4, coat=0.5, emit=hsl(268, 0.7, 0.45), estr=0.4), principled("cbw", hsl(48, 0.5, 0.84), rough=0.5, coat=0.3, emit=hsl(48, 0.6, 0.7), estr=0.3), principled("cbb", hsl(28, 0.65, 0.24), rough=0.35, coat=0.5)),
            # round 74 (Sailhaven): cream sailcloth, coral red, sun yellow, and a dark wet-wood band and masts
            "sail": (principled("sls", hsl(44, 0.35, 0.9), rough=0.8, emit=hsl(44, 0.4, 0.8), estr=0.35), principled("slr", hsl(8, 0.8, 0.52), rough=0.75, emit=hsl(8, 0.9, 0.44), estr=0.4), principled("sly", hsl(46, 0.92, 0.6), rough=0.75, emit=hsl(46, 0.95, 0.52), estr=0.42), principled("slk", hsl(24, 0.45, 0.16), rough=0.5, coat=0.3)),
            # round 78 (Millstead): tulip red, spring yellow, pink and cream petals, and leaf green for the band and stems
            "tulip": (principled("tlr", hsl(354, 0.8, 0.5), rough=0.4, coat=0.5, emit=hsl(354, 0.9, 0.4), estr=0.4), principled("tly", hsl(48, 0.95, 0.58), rough=0.4, coat=0.5, emit=hsl(48, 0.95, 0.5), estr=0.42), principled("tlp", hsl(326, 0.7, 0.65), rough=0.4, coat=0.5, emit=hsl(326, 0.8, 0.52), estr=0.42), principled("tlg", hsl(116, 0.5, 0.32), rough=0.5, coat=0.3, emit=hsl(116, 0.6, 0.24), estr=0.3), principled("tlc", hsl(50, 0.6, 0.92), rough=0.4, coat=0.4, emit=hsl(50, 0.7, 0.82), estr=0.4), principled("tlR", hsl(354, 0.75, 0.68), rough=0.4, coat=0.4, emit=hsl(354, 0.8, 0.55), estr=0.4), principled("tlY", hsl(48, 0.95, 0.76), rough=0.4, coat=0.4, emit=hsl(48, 0.95, 0.65), estr=0.4), principled("tlP", hsl(326, 0.7, 0.8), rough=0.4, coat=0.4, emit=hsl(326, 0.8, 0.68), estr=0.4)),
            "quill": (principled("qug", hsl(44, 0.7, 0.72), rough=0.35, coat=0.5, emit=hsl(44, 0.8, 0.55), estr=0.45), principled("qub", hsl(346, 0.7, 0.3), rough=0.35, coat=0.5, emit=hsl(346, 0.8, 0.28), estr=0.35), principled("qui", hsl(226, 0.65, 0.34), rough=0.35, coat=0.5, emit=hsl(226, 0.8, 0.3), estr=0.4), principled("quk", hsl(250, 0.2, 0.1), rough=0.25, metal=0.4, coat=0.8)),
            # round 56 (Rainshrine): jade, pale green and lacquer red bamboo leaves, and an ink-black band
            "bamboo": (principled("bmj", hsl(150, 0.55, 0.36), rough=0.4, coat=0.5, emit=hsl(150, 0.7, 0.28), estr=0.35), principled("bmp", hsl(96, 0.5, 0.6), rough=0.4, coat=0.5, emit=hsl(96, 0.7, 0.44), estr=0.4), principled("bml", hsl(4, 0.8, 0.42), rough=0.3, coat=0.8, emit=hsl(4, 0.85, 0.34), estr=0.4), principled("bmk", hsl(240, 0.15, 0.1), rough=0.25, metal=0.4, coat=0.8)),
            # round 53 (Glasshouse): light green, emerald and orchid pink leaves, and a pale iron band
            "frond": (principled("frl", hsl(98, 0.65, 0.5), rough=0.35, coat=0.5, emit=hsl(98, 0.8, 0.36), estr=0.4), principled("fre", hsl(152, 0.7, 0.32), rough=0.35, coat=0.5, emit=hsl(152, 0.8, 0.28), estr=0.35), principled("fro", hsl(330, 0.62, 0.6), rough=0.4, coat=0.4, emit=hsl(330, 0.75, 0.5), estr=0.45), principled("fri", hsl(150, 0.12, 0.86), rough=0.3, metal=0.6, coat=0.5)),
            # round 50 (Papermere): washi paper in vermilion, indigo and gold leaf, and an ink-dark band
            "fold": (principled("fvm", hsl(8, 0.8, 0.52), rough=0.8, emit=hsl(8, 0.9, 0.45), estr=0.4), principled("fin", hsl(226, 0.55, 0.45), rough=0.8, emit=hsl(226, 0.7, 0.4), estr=0.35), principled("fgo", hsl(42, 0.8, 0.55), rough=0.28, metal=1.0, coat=0.2), principled("fik", hsl(228, 0.4, 0.2), rough=0.5, coat=0.3)),
            # round 49 (Neonvale): magenta, cyan and yellow neon tube light, and a dark steel band
            "neon": (emissive("nmg", hsl(322, 1.0, 0.6), 3.2), emissive("ncy", hsl(186, 1.0, 0.55), 3.0), emissive("nye", hsl(58, 1.0, 0.58), 3.0), principled("nst", hsl(232, 0.3, 0.3), rough=0.3, metal=1.0, coat=0.4)),
            # round 48 (Hollowmoon): plum-violet, harvest-orange and moon-cream glow, and a dark iron band
            "moon": (emissive("mvi", hsl(282, 0.8, 0.6), 2.6), emissive("mog", hsl(28, 1.0, 0.52), 3.0), emissive("mcr", hsl(46, 0.9, 0.7), 2.4), principled("mir", hsl(285, 0.2, 0.3), rough=0.35, metal=1.0, coat=0.3)),
            # round 47 (Stormcrest): electric yellow, cyan-white and white-hot lightning, and a slate-steel band
            "bolt": (emissive("bye", hsl(50, 1.0, 0.5), 3.4), emissive("bcy", hsl(192, 0.95, 0.62), 3.2), emissive("bwh", (1.0, 0.96, 0.7, 1), 4.2), principled("bst", hsl(215, 0.22, 0.42), rough=0.3, metal=1.0, coat=0.3)),
            # round 84 (Palmshore): coral, pink and cream shells and a teal band, then paler tints of the three for the ribs
            "shell": tuple(principled(n, hsl(h_, sa, li), rough=0.3, coat=0.6, sss=0.15, emit=hsl(h_, 0.8, el), estr=0.35) for n, h_, sa, li, el in (("shc", 10, 0.85, 0.62, 0.5), ("shp", 344, 0.8, 0.74, 0.62), ("shw", 40, 0.7, 0.9, 0.8), ("shg", 178, 0.6, 0.38, 0.3), ("shC", 10, 0.8, 0.82, 0.7), ("shP", 344, 0.8, 0.88, 0.76), ("shW", 40, 0.6, 0.96, 0.9))),
            # round 43 (Sweetmoor): strawberry, mint and lemon gumdrop glass, and a cream sugar white
            "candy": tuple(principled(n, hsl(h_, sa, li), rough=0.16, coat=0.9, sss=0.18, emit=hsl(h_, 0.8, 0.52), estr=0.22) for n, h_, sa, li in (("gst", 350, 0.85, 0.62), ("gmt", 150, 0.6, 0.62), ("glm", 52, 0.95, 0.66))) + (principled("gcr", hsl(40, 0.5, 0.93), rough=0.3, sss=0.3, emit=hsl(40, 0.4, 0.8), estr=0.25),),
        }[kind]

    def trim_shape(self, kind, mats, base, d, th, L, mid, w=1.0):
        """One of the set's shapes standing on `base` and pointing along `d` (th radians from vertical in the x-z plane), about L long; shared by the Legend's mane and the Epic's trim."""
        rot = rot_euler(0, th, 0)
        if kind == "flame":
            self.add(taper_ell("mf", base + d * L * 0.4, (0.13, 0.07, L * 0.55), mats[0], rot=rot, pinch=0.95, stretch=1.8))
            self.add(taper_ell("mf2", base + d * L * 0.3 + Vector((0, -0.03, 0)), (0.07, 0.04, L * 0.35), mats[1], rot=rot, pinch=0.95, stretch=1.7))
        elif kind == "leaf":
            self.add(taper_ell("ml", base + d * L * 0.4, (0.11, 0.02, L * 0.5), mats[0], rot=rot, pinch=0.9, stretch=1.8))
        elif kind == "bloom":
            self.add(taper_ell("mp", base + d * L * 0.35, (0.11, 0.03, L * 0.45), mats[0], rot=rot, pinch=0.5, stretch=1.3))
        elif kind == "ice":
            self.add(taper_ell("mi", base + d * L * 0.4, (0.07, 0.05, L * 0.55), mats[0], rot=rot, pinch=0.92, stretch=1.9))
        elif kind == "coral":
            self.add(taper_ell("mc", base + d * L * 0.4, (0.1, 0.03, L * 0.5), mats[0], rot=rot, pinch=0.6, stretch=1.4))
        elif kind == "cloud":
            self.add(ell("mcl", base + d * L * 0.55, (0.15, 0.1, 0.13), mats[0]))
        elif kind == "sun":
            self.add(tube("mr", [base, base + d * (L + 0.2 * (mid > 0.5))], [0.065 * w, 0.022 * w], mats[0], seg=8))
        elif kind == "star":
            self.add(star_mesh("mst", base + d * L * 0.5, 0.13 + 0.07 * mid, 0.055 + 0.03 * mid, 0.03, mats[0]))
        elif kind == "crystal":  # a six-sided crystal standing on the base, in one of three colors
            self.add(crystal_mesh("mx", base, 0.062 * w + 0.02, L * 1.05, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot))
        elif kind == "neon":  # a neon chevron in magenta, cyan or yellow, pointing along d
            self.add(chevron_mesh("mn", base + d * L * 0.45, L * (0.55 + 0.25 * mid) + 0.05, 0.03, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot))
        elif kind == "fold":  # a folded paper kite in vermilion, indigo or gold leaf, its point along d
            self.add(fold_mesh("mf", base + d * L * 0.45, L * (0.6 + 0.25 * mid) + 0.06, 0.012, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot))
        elif kind == "bunting":  # a swallowtail flag in tomato, teal or butter yellow, its notch along d
            self.add(flag_mesh("mbf", base + d * L * 0.45, L * (0.55 + 0.22 * mid) + 0.06, 0.014, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot))
        elif kind == "acorn":  # an acorn in tan, olive green or chestnut under a darker cap, its cap along d
            ac0 = base + d * L * 0.45
            aw = L * (0.7 + 0.26 * mid) + 0.09
            self.add(acorn_mesh("mam", ac0, aw, 0.014, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot))
            self.add(acorn_cap_mesh("mac", ac0, aw, 0.014, mats[4], rot=rot))
        elif kind == "block":  # a toy block in red, blue or yellow, tumbled a little, standing out along d
            bs = L * (0.34 + 0.12 * mid) + 0.05
            self.add(cube_obj("mbk", base + d * L * 0.45, bs, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot_euler(0.45, th + 0.55, 0.3)))
        elif kind == "comb":  # a honeycomb cell, wax rim and amber or lavender fill, its point along d
            for ob in hex_cell("mhx", base + d * L * 0.45, L * (0.62 + 0.24 * mid) + 0.07, 0.014, mats[2], mats[int(abs(th) * 7 + L * 9) % 2], rot=rot):
                self.add(ob)
        elif kind == "sail":  # a sail in cream, coral or sun yellow on a thin dark mast, its mast along d
            for ob in sail_mesh("msl", base + d * L * 0.45, L * (0.95 + 0.3 * mid) + 0.1, 0.014, mats[int(abs(th) * 7 + L * 9) % 3], mats[3], rot=rot):
                self.add(ob)
        elif kind == "tulip":  # a tulip in red, yellow or pink with a cream middle petal, on a green stem along d
            for ob in tulip_mesh("mtl", base + d * L * 0.45, L * (0.8 + 0.3 * mid) + 0.1, 0.014, mats[int(abs(th) * 7 + L * 9) % 3], mats[4], mats[3], rot=rot):
                self.add(ob)
        elif kind == "shell":  # a scallop shell in coral, pink or cream with paler ribs, its hinge toward the body
            ix = int(abs(th) * 7 + L * 9) % 3
            for ob in shell_mesh("msh", base + d * L * 0.45, L * (0.8 + 0.3 * mid) + 0.1, 0.014, mats[ix], mats[4 + ix], rot=rot):
                self.add(ob)
        elif kind == "quill":  # a feather quill in pale gold, burgundy or ink blue, its tip along d
            self.add(quill_mesh("mqm", base + d * L * 0.45, L * (0.72 + 0.28 * mid) + 0.09, 0.014, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot))
        elif kind == "bamboo":  # a bamboo leaf in jade, pale green or lacquer red, its tip along d
            self.add(bamboo_mesh("mbm", base + d * L * 0.45, L * (0.7 + 0.28 * mid) + 0.09, 0.014, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot))
        elif kind == "frond":  # a fern frond in light green, emerald or orchid pink, its tip along d
            self.add(frond_mesh("mfr", base + d * L * 0.45, L * (0.62 + 0.25 * mid) + 0.08, 0.014, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot))
        elif kind == "moon":  # a crescent moon in plum, orange or cream, its tips along d
            self.add(crescent_mesh("mm", base + d * L * 0.45, L * (0.42 + 0.16 * mid) + 0.03, 0.03, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot))
        elif kind == "bolt":  # a lightning bolt in yellow, cyan-white or white-hot
            self.add(bolt_mesh("mb", base + d * L * 0.5, L * (1.1 + 0.3 * mid), 0.03, mats[int(abs(th) * 7 + L * 9) % 3], rot=rot))
        elif kind == "candy":  # a gumdrop in one of three colors with a sugar-white tip
            self.add(taper_ell("mg", base + d * L * 0.4, (0.1, 0.085, L * 0.5), mats[int(abs(th) * 7 + L * 9) % 3], rot=rot, pinch=0.45, stretch=1.1))
            self.add(ell("mgs", base + d * L * 0.82, (0.04, 0.032, 0.04), mats[3], seg=10, rings=6))

    def mane(self, kind):
        """A Legend's plume of the set's own shapes, fanned behind its head (round 36; the Legend counterpart of the Mythic's set crown). Same kinds as CROWNS."""
        cz = self.zc + self.rz * 0.25
        r0 = self.rz * 0.8
        yb = self.ry * 0.9 + 0.1  # behind the body, so only what pokes past the silhouette shows
        mats = self.trim_mats(kind)
        if kind == "cog":
            self.add(cog_mesh("mc", Vector((0, yb, cz + 0.1)), r0 + 0.55, r0 + 0.43, 14, 0.04, mats[0], hole=r0 + 0.2))
            return
        if kind == "sail":  # round 75: three big sails behind the head, cream, coral and yellow (five small ones read as flames and pins)
            sw, sr, sy, sk = mats
            for deg, col, ww in ((-40, sw, 1.05), (0, sr, 1.35), (40, sy, 1.05)):
                th = math.radians(deg)
                d = Vector((math.sin(th), 0, math.cos(th)))
                for ob in sail_mesh("msl", Vector((0, yb, cz)) + d * (r0 * 1.05 + ww * 0.45), ww, 0.016, col, sk, rot=rot_euler(0, th * 0.7, 0)):
                    self.add(ob)
            return
        n = 13 if kind == "sun" else 9
        for k in range(n):
            th = math.radians(-72 + 144 * k / (n - 1))
            d = Vector((math.sin(th), 0, math.cos(th)))
            mid = 1 - abs(th) / math.radians(72)
            self.trim_shape(kind, mats, Vector((0, yb, cz)) + d * r0, d, th, 0.4 + 0.2 * mid, mid if kind != "sun" else (1.0 if k % 2 == 0 else 0.0))

    def epic_trim(self, kind):
        """An Epic's trim (round 37): a small spray of the set's shapes at each side of the head, the step between the Rare's bare body and the Legend's plume."""
        mats = self.trim_mats(kind)
        for sx in (-1, 1):
            centre = Vector((sx * self.rx * 0.8, 0.0, self.zc + self.rz * 0.5))
            if kind == "cog":
                self.add(cog_mesh("mc", centre + Vector((sx * 0.12, -0.1, 0.1)), 0.24, 0.19, 10, 0.04, mats[0], rot=rot_euler(0, sx * 0.3, 0), hole=0.07))
                continue
            for k, deg in enumerate((38, 62, 86)):
                th = sx * math.radians(deg)
                d = Vector((math.sin(th), 0, math.cos(th)))
                self.trim_shape(kind, mats, centre, d, th, 0.44 - 0.05 * k, 1.0 if k == 1 else 0.0, w=1.5)

    def rare_mark(self, kind, sides=(-1, 1)):
        """A Rare's mark (round 38): one of the set's shapes at each side of the head (Uncommon, round 39: the same shape on the right side only), the first rungs of the ladder (Uncommon one shape, Rare two, Epic a fan of three a side, Legend a plume, Mythic a crown)."""
        mats = self.trim_mats(kind)
        for sx in sides:
            centre = Vector((sx * self.rx * 0.82, 0.0, self.zc + self.rz * 0.4))
            if kind == "cog":
                self.add(cog_mesh("mc", centre + Vector((sx * 0.14, -0.1, 0.1)), 0.3, 0.24, 9, 0.05, mats[0], hole=0.09))
                continue
            first = len(self.parts)
            th = sx * math.radians(66)
            d = Vector((math.sin(th), 0, math.cos(th)))
            self.trim_shape(kind, mats, centre, d, th, 0.4, 1.0, w=1.5)
            # at 1x the mark was a few pixels at thumb size: grow it about its base
            grow = Matrix.Translation(centre) @ Matrix.Diagonal((RARE_GROW, RARE_GROW, RARE_GROW, 1.0)) @ Matrix.Translation(-centre)
            for ob in self.parts[first:]:
                ob.data.transform(grow)

    # ---- features (0 ears, 1 horns, 2 wings, 3 antlers, 4 tail, 5 crest, 6 fins, 7 halo)
    def f_ears(self):
        pink = principled("inner", hsl(350, 0.7, 0.78), rough=0.5, sss=0.4)
        fm = principled("ear", self.feat, rough=0.4, sss=0.2, coat=0.3)
        for sx in (-1, 1):
            p = self.top_point(sx * self.rx * 0.5)
            lean = rot_euler(0, sx * 0.4, 0)
            self.add(taper_ell("ear", p + Vector((sx * 0.05, 0.0, -0.1)), (0.34, 0.12, 0.3), fm, rot=lean, pinch=0.45, stretch=1.9))
            self.add(taper_ell("einner", p + Vector((sx * 0.05, -0.1, -0.06)), (0.2, 0.05, 0.19), pink, rot=lean, pinch=0.4, stretch=1.8))

    def f_horns(self):
        hm = principled("horn", self.bone, rough=0.3, coat=0.4, sheen=0.4)
        for sx in (-1, 1):
            p = self.top_point(sx * self.rx * 0.42) + Vector((0, 0, -0.1))
            pts = bez(p, p + Vector((sx * 0.1, 0, 0.45)), p + Vector((sx * 0.55, -0.05, 0.62)), p + Vector((sx * 0.72, -0.2, 1.05)), 14)
            self.add(tube("horn", pts, [0.15 - 0.12 * (i / 13.0) ** 0.9 for i in range(14)], hm, seg=14))

    def f_wings(self):
        mem = principled("wing", hsl(self.c["hue"] + 30, 0.7, 0.68), rough=0.35, sss=0.3, coat=0.4, emit=hsl(self.c["hue"] + 30, 0.8, 0.5), estr=0.12)
        bone = principled("wbone", self.dark, rough=0.4)
        scale = 1.0 + 0.1 * self.c["rarity"]
        for sx in (-1, 1):
            S = Vector((sx * self.rx * 0.82, 0.3, self.zc + self.rz * 0.35))
            tips = [(0.95, 1.9), (1.55, 1.5), (1.85, 0.8), (1.6, 0.1)]
            pts = [S]
            for i, (u, v) in enumerate(tips):
                T = S + Vector((sx * u * scale, 0.55 + 0.18 * u, v * scale))
                pts.append(T)
                if i < len(tips) - 1:
                    nu, nv = tips[i + 1]
                    Tn = S + Vector((sx * nu * scale, 0.55 + 0.18 * nu, nv * scale))
                    mid = (T + Tn) / 2
                    pts.append(S + (mid - S) * 0.72)
            bm = bmesh.new()
            vs = [bm.verts.new(p) for p in pts]
            for i in range(1, len(vs) - 1):
                bm.faces.new((vs[0], vs[i], vs[i + 1]) if sx > 0 else (vs[0], vs[i + 1], vs[i]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            wing = to_obj("wing", bm, mem, smooth=False)
            mod = wing.modifiers.new("solid", "SOLIDIFY")
            mod.thickness = 0.05
            sub = wing.modifiers.new("sub", "SUBSURF")
            sub.levels = 2
            sub.render_levels = 2
            self.add(wing)
            for i, (u, v) in enumerate(tips):
                T = S + Vector((sx * u * scale, 0.55 + 0.18 * u, v * scale))
                mid = S + (T - S) * 0.5 + Vector((0, 0, 0.18 if i < 2 else 0.0))
                self.add(tube("wbone", [S, mid, T], [0.06, 0.045, 0.02], bone, seg=8))

    def f_antlers(self):
        am = principled("antler", self.bone, rough=0.32, coat=0.3)
        for sx in (-1, 1):
            p = self.top_point(sx * self.rx * 0.38) + Vector((0, 0, -0.12))
            beam = bez(p, p + Vector((sx * 0.05, 0, 0.5)), p + Vector((sx * 0.5, -0.04, 0.78)), p + Vector((sx * 0.62, -0.1, 1.5)), 12)
            self.add(tube("beam", beam, [0.1 - 0.06 * (i / 11.0) for i in range(12)], am, seg=10))
            for k, t in enumerate((0.38, 0.62, 0.84)):
                q = beam[int(t * 11)]
                tine = [q, q + Vector((sx * 0.22, -0.02, 0.2)), q + Vector((sx * 0.46, -0.04, 0.34 + 0.08 * k))]
                self.add(tube("tine", tine, [0.055, 0.04, 0.012], am, seg=8))

    def f_tail(self):
        tm = principled("tail", self.base, rough=0.34, sss=0.2, coat=0.3)
        tip = principled("tailtip", self.feat, rough=0.3, coat=0.4, emit=self.feat, estr=0.15)
        S = Vector((self.rx * 0.55, self.ry * 0.7, self.zc - self.rz * 0.35))
        pts = bez(S, S + Vector((self.rx * 0.8, 0.3, -0.05)), S + Vector((self.rx * 1.45, 0.0, self.rz * 0.2)), S + Vector((self.rx * 1.3, -0.35, self.rz * 0.95)), 16)
        self.add(tube("tail", pts, [0.26 - 0.2 * (i / 15.0) ** 0.8 for i in range(16)], tm, seg=14))
        self.add(taper_ell("tailtip", pts[-1] + Vector((0.05, 0, 0.0)), (0.3, 0.18, 0.28), tip, rot=rot_euler(0, -0.4, 0), pinch=0.7, stretch=1.7))

    def f_crest(self):
        top = self.top_point()
        n = 5
        for i in range(n):
            a = (i - (n - 1) / 2.0) * 0.36
            t = 1 - abs(i - (n - 1) / 2.0) / 3.0
            col = hsl(self.c["hue"] + 20 + i * 14, 0.78, 0.6)
            m = principled("crest", col, rough=0.3, sss=0.25, coat=0.5, emit=col, estr=0.12)
            self.add(taper_ell("crest", top + Vector((math.sin(a) * 0.18, 0.12, -0.2)), (0.12, 0.06, 0.5 * t + 0.28), m, rot=rot_euler(0, a, 0), pinch=0.55, stretch=1.0))

    def f_fins(self):
        fm = principled("fin", hsl(self.c["hue"] + 35, 0.7, 0.66), rough=0.3, sss=0.4, coat=0.5, emit=hsl(self.c["hue"] + 35, 0.8, 0.5), estr=0.1)
        for sx in (-1, 1):
            self.add(taper_ell("sfin", Vector((sx * self.rx * 1.02, 0.1, self.zc + self.rz * 0.05)), (0.62, 0.07, 0.3), fm, rot=rot_euler(0, sx * (math.pi / 2 - 0.25) * -1 + 0, sx * -0.2), pinch=0.2, stretch=0.6))
        p = self.top_point()
        self.add(taper_ell("dfin", p + Vector((0, 0.35, -0.3)), (0.08, 0.34, 0.65), fm, pinch=0.6, stretch=1.0))

    def f_halo(self):
        p = self.top_point()
        em = emissive("halo", hsl(46, 1.0, 0.7), 7.0)
        big = self.c["rarity"] == 5 and CROWNS.get(OPT["--set"]) == "tulip"  # round 79 (Millstead): the tall tulip crown fills the small ring, so the ring is wider and stands behind the crown
        bpy.ops.mesh.primitive_torus_add(major_radius=1.0 if big else 0.62, minor_radius=0.055, major_segments=64, minor_segments=14, location=(0, 0.65 if big else 0.05, p.z + (0.55 if big else 0.45)), rotation=(-0.22, 0, 0))
        ob = bpy.context.object
        ob.data.materials.append(em)
        for q in ob.data.polygons:
            q.use_smooth = True
        self.add(ob)


def body_material_flat(col):
    return principled("lid", col, rough=0.34, sss=0.2, coat=0.3)


# the Mythic crown each set wears (Glowfen keeps the plain gold crown): see Build.set_crown
CROWN_GROW = (1.35, 1.3, 1.5)
RARE_GROW = 1.35
CROWNS = {"starfall": "star", "frostveil": "ice", "tidepool": "coral", "cindervale": "flame", "cloudreach": "cloud", "gearwick": "cog", "sandmere": "sun", "gloomwood": "leaf", "dawnpetal": "bloom", "sweetmoor": "candy", "gemhollow": "crystal", "stormcrest": "bolt", "hollowmoon": "moon", "neonvale": "neon", "papermere": "fold", "fairgleam": "bunting", "glasshouse": "frond", "rainshrine": "bamboo", "archivale": "quill", "rootholm": "acorn", "playmoor": "block", "honeyglen": "comb", "sailhaven": "sail", "millstead": "tulip", "palmshore": "shell"}
FEATURES = [Build.f_ears, Build.f_horns, Build.f_wings, Build.f_antlers, Build.f_tail, Build.f_crest, Build.f_fins, Build.f_halo]


# ---------------------------------------------------------------- props that belong to the element
def night_props(c, rng, fit):
    """Starfall's props: glowing stars, soft light orbs and thin rings of light instead of the element's own things."""
    e = c["element"]
    hw, z0, z1 = fit
    props = []
    for i in range(7 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.6, 1.25)
        if i % 3 == 0:
            props.append(star_mesh("nstar", P, 0.2 * s, 0.09 * s, 0.03, emissive("ns", hsl(rng.uniform(42, 56), 0.95, 0.72), 5.5), rot_euler(0, rng.uniform(-0.5, 0.5), rng.uniform(-0.4, 0.4))))
        elif i % 3 == 1:
            r = 0.07 * s
            props.append(ell("orb", P, (r, r, r), emissive("no", hsl(ELEMENT_HUE[e] + rng.uniform(-20, 20), 0.7, 0.8), 7.0), seg=14, rings=10))
        else:
            m = principled("moonshard", hsl(rng.uniform(210, 250), 0.5, 0.8), rough=0.1, metal=0.4, coat=1.0, emit=hsl(225, 0.7, 0.7), estr=1.1)
            props.append(gem_mesh("mshard", P, (0.07 * s, 0.07 * s, 0.22 * s), m, rot_euler(rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    for i in range(12 + c["rarity"] * 8):
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        r = rng.uniform(0.016, 0.045)
        props.append(ell("sp", P, (r, r, r), emissive("sp", (1.0, 0.97, 0.85, 1), 14.0), seg=8, rings=6))
    if c["rarity"] >= 3:
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.6 + 0.45 * k, minor_radius=0.025, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(215 + 40 * k, 0.8, 0.75), 5.0))
            props.append(ob)
    return props


def frost_props(c, rng, fit):
    """Frostveil's props: ice crystals, snowflake stars, drifting snow and, from Epic, thin rings of frost."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.6, 1.25)
        if i % 2 == 0:
            m = principled("icecrystal", hsl(rng.uniform(190, 215), 0.45, 0.88), rough=0.05, coat=1.0, trans=0.6, emit=hsl(200, 0.6, 0.75), estr=0.9)
            props.append(gem_mesh("ice", P, (0.08 * s, 0.08 * s, 0.30 * s), m, rot_euler(rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(0, 3))))
        else:
            props.append(star_mesh("flake", P, 0.2 * s, 0.07 * s, 0.025, emissive("fl", hsl(rng.uniform(190, 205), 0.5, 0.92), 6.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    for i in range(24 + c["rarity"] * 10):  # snow
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        r = rng.uniform(0.02, 0.05)
        props.append(ell("snow", P, (r, r, r), emissive("sn", (0.95, 0.98, 1.0, 1), 12.0), seg=8, rings=6))
    if c["rarity"] >= 3:
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.6 + 0.45 * k, minor_radius=0.025, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(190 + 30 * k, 0.7, 0.82), 5.0))
            props.append(ob)
    return props


def tide_props(c, rng, fit):
    """Tidepool's props: glass bubbles, pearls, starfish, a haze of tiny bubbles and, from Epic, thin rings of bubbles."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.6, 1.25)
        if i % 3 == 0:
            r = 0.12 * s
            m = principled("bubble", (0.85, 0.97, 1.0, 1), rough=0.02, coat=1.0, trans=0.9, ior=1.1, emit=hsl(190, 0.5, 0.8), estr=0.6)
            props.append(ell("bubble", P, (r, r, r), m, seg=20, rings=14))
        elif i % 3 == 1:
            r = 0.08 * s
            m = principled("pearl", hsl(rng.uniform(30, 50), 0.12, 0.94), rough=0.15, coat=1.0, sheen=1.0, emit=hsl(200, 0.4, 0.8), estr=0.5)
            props.append(ell("pearl", P, (r, r, r), m, seg=20, rings=14))
        else:
            m = principled("starfish", hsl(rng.uniform(5, 30), 0.85, 0.58), rough=0.5, emit=hsl(15, 0.8, 0.5), estr=0.4)
            props.append(star_mesh("sfish", P, 0.22 * s, 0.09 * s, 0.05, m, rot_euler(rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    for i in range(18 + c["rarity"] * 8):  # tiny bubbles
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        r = rng.uniform(0.015, 0.045)
        props.append(ell("fizz", P, (r, r, r), emissive("fz", (0.9, 1.0, 1.0, 1), 10.0), seg=8, rings=6))
    if c["rarity"] >= 3:
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.6 + 0.45 * k, minor_radius=0.025, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(175 + 25 * k, 0.7, 0.8), 5.0))
            props.append(ob)
    return props


def cinder_props(c, rng, fit):
    """Cindervale's props: obsidian shards with a glowing edge, glowing lava stones, drifting embers and, from Epic, thin rings of fire."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.6, 1.25)
        if i % 3 == 0:
            m = principled("obsidian", (0.03, 0.02, 0.05, 1), rough=0.08, metal=0.3, coat=1.0, emit=hsl(rng.uniform(8, 28), 0.95, 0.5), estr=1.4)
            props.append(gem_mesh("obs", P, (0.08 * s, 0.08 * s, 0.30 * s), m, rot_euler(rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
        elif i % 3 == 1:
            r = 0.1 * s
            m = principled("lavastone", (0.08, 0.05, 0.04, 1), rough=0.7, emit=hsl(rng.uniform(10, 30), 1.0, 0.5), estr=2.2)
            props.append(ell("stone", P, (r * 1.2, r, r * 0.9), m, seg=14, rings=10))
        else:
            props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.uniform(25, 45), 1.0, 0.62), 9.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    for i in range(22 + c["rarity"] * 9):  # drifting embers
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        r = rng.uniform(0.015, 0.045)
        props.append(ell("ember", P, (r, r, r), emissive("em", hsl(rng.uniform(18, 42), 1.0, 0.6), 16.0), seg=8, rings=6))
    if c["rarity"] >= 3:
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.6 + 0.45 * k, minor_radius=0.03, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(14 + 18 * k, 1.0, 0.58), 6.0))
            props.append(ob)
    return props


def cog_mesh(name, center, outer, root, teeth, thick, mat, rot=None, hole=0.0):
    """A toothed wheel standing in the x-z plane (facing the camera): `outer` is the tooth tip radius, `root` the radius between the teeth, `hole` an inner radius (0 for a solid wheel)."""
    bm = bmesh.new()
    n = teeth * 4
    ring = []
    for t in range(teeth):
        a0 = t * 2 * math.pi / teeth
        step = 2 * math.pi / teeth
        for k, (da, r) in enumerate(((0.0, root), (0.18, outer), (0.50, outer), (0.68, root))):
            ring.append((a0 + da * step, r))
    top = [bm.verts.new((math.cos(a) * r, -thick, math.sin(a) * r)) for a, r in ring]
    bot = [bm.verts.new((math.cos(a) * r, thick, math.sin(a) * r)) for a, r in ring]
    if hole > 0:
        itop = [bm.verts.new((math.cos(a) * hole, -thick, math.sin(a) * hole)) for a, _ in ring]
        ibot = [bm.verts.new((math.cos(a) * hole, thick, math.sin(a) * hole)) for a, _ in ring]
    else:
        ctop = bm.verts.new((0, -thick * 1.2, 0))
        cbot = bm.verts.new((0, thick * 1.2, 0))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((top[i], top[j], bot[j], bot[i]))
        if hole > 0:
            bm.faces.new((top[i], top[j], itop[j], itop[i]))
            bm.faces.new((bot[j], bot[i], ibot[i], ibot[j]))
            bm.faces.new((itop[j], itop[i], ibot[i], ibot[j]))
        else:
            bm.faces.new((top[i], top[j], ctop))
            bm.faces.new((bot[j], bot[i], cbot))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.transform(bm, matrix=xform(center, (1, 1, 1), rot), verts=bm.verts)
    return to_obj(name, bm, mat, smooth=False)


def gear_props(c, rng, fit):
    """Gearwick's props: brass, copper and steel cogs, puffs of steam, gold sparks and bolts, and from Epic a big ring of teeth behind the creature."""
    hw, z0, z1 = fit
    props = []
    metals = [(42, 0.72, 0.50), (22, 0.70, 0.46), (200, 0.12, 0.70), (46, 0.85, 0.58)]  # brass, copper, steel, bright gold
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.6, 1.25)
        if i % 3 == 0:  # a cog, brass, copper or steel, turned a little off square
            h, sat, lum = metals[rng.randrange(0, 4)]
            m = principled("cog", hsl(h, sat, lum), rough=0.32, metal=1.0, emit=hsl(h, sat, lum * 0.9), estr=0.55)
            teeth = rng.choice((8, 10, 12))
            r = 0.3 * s
            props.append(cog_mesh("cog", P, r, r * 0.78, teeth, 0.03 * s, m, rot_euler(rng.uniform(-0.5, 0.5), 0, rng.uniform(0, 3)), hole=r * 0.3))
        elif i % 3 == 1:  # a puff of steam: three soft spheres
            m = principled("steam", (0.93, 0.93, 0.95, 1), rough=0.9, emit=(0.8, 0.82, 0.88, 1), estr=0.3)
            for dx, dz, k in ((0.0, 0.0, 1.0), (0.12, 0.05, 0.75), (-0.1, 0.09, 0.6)):
                r = 0.13 * s * k
                props.append(ell("steam", P + Vector((dx * s, 0, dz * s)), (r, r, r), m, seg=12, rings=8))
        else:  # a gold spark
            props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.uniform(38, 50), 1.0, 0.68), 8.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    for i in range(14 + c["rarity"] * 6):  # tiny gold bolts and rivets
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        r = rng.uniform(0.016, 0.04)
        props.append(ell("bolt", P, (r, r, r), emissive("bolt", hsl(rng.uniform(36, 48), 0.9, 0.7), 10.0), seg=8, rings=6))
    if c["rarity"] >= 3:  # a big ring of teeth behind the creature, a wheel of a great clock
        m = principled("bigcog", hsl(42, 0.75, 0.46), rough=0.3, metal=1.0, emit=hsl(42, 0.8, 0.5), estr=0.9)
        props.append(cog_mesh("bigcog", Vector((0, 0.9, 0.95)), 1.85, 1.62, 16, 0.025, m, hole=1.52))
        if c["rarity"] >= 5:
            m2 = principled("bigcog2", hsl(22, 0.7, 0.5), rough=0.3, metal=1.0, emit=hsl(22, 0.8, 0.5), estr=0.9)
            props.append(cog_mesh("bigcog2", Vector((0, 0.95, 0.95)), 2.35, 2.12, 20, 0.02, m2, hole=2.0))
    return props


def cloud_props(c, rng, fit):
    """Cloudreach's props: puffs of cloud, sun-gold sparkles, drifting feathers and, from Epic, a stack of thin rainbow rings."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.6, 1.25)
        if i % 3 == 0:  # a cloud puff: three overlapping soft spheres
            m = principled("cloud", (0.96, 0.97, 1.0, 1), rough=0.85, emit=(0.75, 0.85, 1.0, 1), estr=0.35)
            for dx, dz, k in ((0.0, 0.0, 1.0), (0.13, -0.02, 0.8), (-0.12, -0.03, 0.75)):
                r = 0.16 * s * k
                props.append(ell("puff", P + Vector((dx * s, 0, dz * s)), (r * 1.15, r, r * 0.9), m, seg=14, rings=10))
        elif i % 3 == 1:  # a feather
            m = principled("feather", hsl(rng.uniform(180, 340), 0.45, 0.88), rough=0.5, emit=hsl(rng.uniform(180, 340), 0.6, 0.8), estr=0.6)
            props.append(ell("feather", P, (0.05 * s, 0.014 * s, 0.15 * s), m, rot=rot_euler(0, rng.uniform(-1.0, 1.0), 0), seg=12, rings=8))
        else:  # a sun-gold sparkle
            props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.uniform(38, 56), 1.0, 0.7), 8.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    for i in range(18 + c["rarity"] * 7):  # tiny drifting motes of light
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        r = rng.uniform(0.014, 0.04)
        props.append(ell("mote", P, (r, r, r), emissive("mote", hsl(rng.uniform(190, 330), 0.5, 0.85), 12.0), seg=8, rings=6))
    if c["rarity"] >= 3:  # a rainbow: four thin rings, red to blue
        for k, hue in enumerate((2, 42, 130, 215)):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.6 + 0.06 * k, minor_radius=0.03, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("rainbow", hsl(hue, 1.0, 0.6), 5.0))
            props.append(ob)
        if c["rarity"] >= 5:
            bpy.ops.mesh.primitive_torus_add(major_radius=2.1, minor_radius=0.025, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring2", hsl(46, 1.0, 0.72), 6.0))
            props.append(ob)
    return props


def sand_props(c, rng, fit):
    """Sandmere's props: rose-quartz crystals, sandstone pebbles, gold sparks, blown sand and, from Epic, thin rings of low sunlight."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.6, 1.25)
        if i % 3 == 0:  # a rose-quartz crystal
            m = principled("rosequartz", hsl(rng.uniform(335, 352), 0.6, 0.76), rough=0.1, coat=1.0, trans=0.45, ior=1.45, emit=hsl(345, 0.7, 0.7), estr=0.55)
            props.append(gem_mesh("quartz", P, (0.07 * s, 0.07 * s, 0.26 * s), m, rot_euler(rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
        elif i % 3 == 1:  # a sandstone pebble
            r = 0.1 * s
            m = principled("pebble", hsl(rng.uniform(18, 40), 0.55, 0.56), rough=0.85, emit=hsl(28, 0.6, 0.45), estr=0.25)
            props.append(ell("pebble", P, (r * 1.2, r, r * 0.85), m, seg=14, rings=10))
        else:  # a gold spark
            props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.uniform(38, 52), 1.0, 0.7), 8.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    for i in range(22 + c["rarity"] * 8):  # blown sand
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        r = rng.uniform(0.014, 0.04)
        props.append(ell("grain", P, (r, r, r), emissive("grain", hsl(rng.uniform(34, 50), 0.8, 0.74), 11.0), seg=8, rings=6))
    if c["rarity"] >= 3:  # the sun's low light: one gold ring, two from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.028, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(42 - 52 * k, 0.95, 0.66), 5.5))
            props.append(ob)
    return props


def wood_props(c, rng, fit):
    """Gloomwood's props: glowing mushrooms, small lanterns, fireflies and, from Epic, thin rings of firefly light."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.6, 1.25)
        if i % 3 == 0:  # a glowing mushroom: a pale stalk under a flat glowing cap
            hue = rng.choice((170, 185, 300, 330))
            props.append(ell("stalk", P, (0.025 * s, 0.025 * s, 0.07 * s), principled("stalk", hsl(50, 0.2, 0.86), rough=0.6), seg=10, rings=8))
            props.append(ell("cap", P + Vector((0, 0, 0.075 * s)), (0.1 * s, 0.1 * s, 0.055 * s), principled("cap", hsl(hue, 0.7, 0.6), rough=0.4, emit=hsl(hue, 0.9, 0.6), estr=1.6), seg=14, rings=10))
        elif i % 3 == 1:  # a small lantern: a warm glowing body under a dark cap
            r = 0.075 * s
            props.append(ell("lantern", P, (r, r, r * 1.25), emissive("lant", hsl(rng.uniform(32, 44), 1.0, 0.62), 6.0), seg=12, rings=8))
            props.append(ell("lantcap", P + Vector((0, 0, r * 1.3)), (r * 0.9, r * 0.9, r * 0.35), principled("lcap", hsl(30, 0.3, 0.12), rough=0.5, metal=0.6), seg=12, rings=8))
        else:  # a gold-green spark
            props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.uniform(60, 80), 1.0, 0.7), 8.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    for i in range(22 + c["rarity"] * 8):  # fireflies
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        r = rng.uniform(0.016, 0.045)
        props.append(ell("firefly", P, (r, r, r), emissive("ff", hsl(rng.uniform(58, 82), 1.0, 0.68), 14.0), seg=8, rings=6))
    if c["rarity"] >= 3:  # one ring of firefly light, two from Mythic (the second violet)
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.026, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(70 + 190 * k, 0.9, 0.66), 5.5))
            props.append(ob)
    return props


def bloom_props(c, rng, fit):
    """Dawnpetal's props: cherry blossoms, loose petals, gold-pink sparks, pollen and, from Epic, thin rings of falling petals."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.6, 1.25)
        if i % 3 == 0:  # a cherry blossom: five round petals round a gold heart
            pm = principled("petal", hsl(rng.uniform(332, 352), 0.7, 0.84), rough=0.5, sss=0.3, emit=hsl(345, 0.8, 0.8), estr=0.5)
            for k in range(5):
                a = k * 1.2566 + rng.uniform(0, 0.3)
                props.append(ell("petal", P + Vector((0.052 * s * math.cos(a), 0, 0.052 * s * math.sin(a))), (0.044 * s, 0.014 * s, 0.044 * s), pm, seg=12, rings=8))
            props.append(ell("heart", P + Vector((0, -0.012 * s, 0)), (0.02 * s, 0.014 * s, 0.02 * s), emissive("heart", hsl(46, 1.0, 0.62), 4.0), seg=10, rings=6))
        elif i % 3 == 1:  # a loose petal, tilted
            props.append(ell("looset", P, (0.07 * s, 0.012 * s, 0.045 * s), principled("loosep", hsl(rng.uniform(335, 355), 0.65, 0.86), rough=0.5, emit=hsl(348, 0.7, 0.82), estr=0.45), rot_euler(rng.uniform(-0.8, 0.8), rng.uniform(-0.6, 0.6), rng.uniform(0, 3)), seg=12, rings=8))
        else:  # a gold-pink spark
            props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.uniform(20, 50), 1.0, 0.76), 8.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    for i in range(22 + c["rarity"] * 8):  # pollen and tiny petals
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        r = rng.uniform(0.014, 0.04)
        props.append(ell("pollen", P, (r, r, r), emissive("pollen", hsl(rng.uniform(330, 400) % 360, 0.8, 0.82), 11.0), seg=8, rings=6))
    if c["rarity"] >= 3:  # a ring of falling petals' light: pink, and a second white-gold one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.026, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(345 if k == 0 else 48, 0.85 if k == 0 else 0.9, 0.78 if k == 0 else 0.72), 5.5))
            props.append(ob)
    return props


def sweet_props(c, rng, fit):
    """Sweetmoor's props: gumdrops, lollipops, wrapped candies, sprinkles and sugar sparks and, from Epic, thin rings of candy light."""
    hw, z0, z1 = fit
    props = []
    cols = [(350, 0.85, 0.62), (150, 0.6, 0.62), (52, 0.95, 0.66), (285, 0.6, 0.68), (200, 0.7, 0.68)]
    cream = principled("pcream", hsl(40, 0.5, 0.93), rough=0.3, sss=0.3, emit=hsl(40, 0.4, 0.8), estr=0.25)
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.95, 1.8)
        hh, sa, li = cols[int(rng.uniform(0, 5)) % 5]
        m = principled("candy", hsl(hh, sa, li), rough=0.16, coat=0.9, sss=0.15, emit=hsl(hh, 0.8, 0.5), estr=0.3)
        if i % 3 == 0:  # a gumdrop: a dome with a sugar-white crust on top
            props.append(taper_ell("gum", P, (0.07 * s, 0.06 * s, 0.075 * s), m, pinch=0.4, stretch=1.0))
            props.append(ell("gumc", P + Vector((0, -0.012 * s, 0.062 * s)), (0.022 * s, 0.018 * s, 0.018 * s), cream, seg=10, rings=6))
        elif i % 3 == 1:  # a lollipop: a disc on a short stick, striped
            props.append(tube("stick", [P + Vector((0, 0, -0.17 * s)), P], [0.008 * s, 0.008 * s], cream, seg=8))
            props.append(ell("ldisc", P + Vector((0, 0, 0.02 * s)), (0.07 * s, 0.02 * s, 0.07 * s), m, seg=20, rings=10))
            props.append(ell("ldisc2", P + Vector((0, -0.012 * s, 0.02 * s)), (0.046 * s, 0.018 * s, 0.046 * s), cream, seg=16, rings=8))
            props.append(ell("ldisc3", P + Vector((0, -0.022 * s, 0.02 * s)), (0.022 * s, 0.016 * s, 0.022 * s), m, seg=12, rings=6))
        else:  # a wrapped candy: an oval with a twist at each end
            ang = rng.uniform(-0.6, 0.6)
            rot = rot_euler(0, ang, 0)
            props.append(ell("wrap", P, (0.065 * s, 0.045 * s, 0.045 * s), m, rot=rot, seg=16, rings=10))
            for sx in (-1, 1):
                E = P + Vector((math.cos(ang) * sx * 0.08 * s, 0, -math.sin(ang) * sx * 0.08 * s))
                props.append(taper_ell("twist", E, (0.04 * s, 0.012 * s, 0.03 * s), cream, rot=rot_euler(0, ang + (math.pi / 2 if sx > 0 else -math.pi / 2), 0), pinch=0.2, stretch=1.0))
    for i in range(10 + c["rarity"] * 3):  # sprinkles, each its own color
        hh, sa, li = cols[int(rng.uniform(0, 5)) % 5]
        props.append(ell("spr", Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8))), (0.045, 0.011, 0.011), emissive("sprm", hsl(hh, 0.9, 0.7), 5.0), rot=rot_euler(0, rng.uniform(0, 3.14), 0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # sugar sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.uniform(300, 360), 0.7, 0.86), 7.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a ring of candy light: strawberry pink, and a second mint one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.026, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(350 if k == 0 else 150, 0.8 if k == 0 else 0.6, 0.78 if k == 0 else 0.74), 5.5))
            props.append(ob)
    return props


def cave_props(c, rng, fit):
    """Gemhollow's props: crystals leaning out of the cave floor, loose gems, glow-worm lights, sparks and, from Epic, thin rings of crystal light."""
    hw, z0, z1 = fit
    props = []
    cols = [(272, 0.8, 0.58), (186, 0.85, 0.52), (318, 0.8, 0.6), (46, 0.9, 0.7), (150, 0.7, 0.5)]
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.95, 1.8)
        hh, sa, li = cols[int(rng.uniform(0, 5)) % 5]
        m = principled("gem", hsl(hh, sa, li), rough=0.05, coat=1.0, trans=0.2, emit=hsl(hh, 0.85, 0.5), estr=0.6)
        if i % 3 == 0:  # a loose cut gem
            props.append(gem_mesh("gemp", P, (0.07 * s, 0.05 * s, 0.09 * s), m, rot=rot_euler(rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3))))
        else:  # a crystal, or a pair leaning apart
            for k in range(1 if i % 3 == 1 else 2):
                props.append(crystal_mesh("cry", P + Vector((0.06 * s * k, 0, 0)), 0.035 * s, (0.17 - 0.05 * k) * s, m, rot=rot_euler(0, rng.uniform(-0.5, 0.5) + 0.35 * k, 0)))
    for i in range(10 + c["rarity"] * 3):  # glow-worm lights and motes
        hh, sa, li = cols[int(rng.uniform(0, 5)) % 5]
        props.append(ell("mote", Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8))), (0.026, 0.026, 0.026), emissive("motem", hsl(hh, 0.8, 0.75), 6.0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # white-gold sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.uniform(40, 60), 0.7, 0.86), 7.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a ring of crystal light: violet, and a second cyan one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.026, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(272 if k == 0 else 186, 0.8, 0.72), 5.5))
            props.append(ob)
    return props


def storm_props(c, rng, fit):
    """Stormcrest's props: dark thunderhead puffs, falling rain, lightning bolts, white sparks and, from Epic, thin rings of electric light."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.8, 1.5)
        if i % 3 == 0:  # a bolt, tilted a little
            hh = rng.choice((52, 52, 190, 56))
            props.append(bolt_mesh("bolt", P, 0.42 * s, 0.025, emissive("pb", hsl(hh, 1.0, 0.52), 3.6), rot=rot_euler(0, rng.uniform(-0.5, 0.5), 0)))
        elif i % 3 == 1:  # a thunderhead puff: three soft slate spheres with a faint glow under them
            m = principled("thunder", hsl(228, 0.18, 0.34), rough=0.9, emit=hsl(225, 0.35, 0.3), estr=0.35)
            for dx, dz, k in ((0.0, 0.0, 1.0), (0.13, -0.02, 0.8), (-0.12, -0.03, 0.75)):
                r = 0.15 * s * k
                props.append(ell("puff", P + Vector((dx * s, 0, dz * s)), (r * 1.15, r, r * 0.9), m, seg=14, rings=10))
        else:  # a raindrop
            props.append(taper_ell("drop", P, (0.03 * s, 0.03 * s, 0.06 * s), principled("rain", hsl(200, 0.6, 0.78), rough=0.05, coat=1.0, emit=hsl(200, 0.7, 0.7), estr=0.5), rot=rot_euler(0, 3.14159 + rng.uniform(-0.25, 0.25), 0), pinch=0.9, stretch=1.7))
    for i in range(16 + c["rarity"] * 6):  # rain streaks and tiny sparks
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        props.append(ell("streak", P, (0.012, 0.012, rng.uniform(0.05, 0.11)), emissive("streakm", hsl(205, 0.5, 0.86), 9.0), rot=rot_euler(0, 0.18, 0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # white-yellow sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.uniform(46, 58), 0.9, 0.82), 8.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a ring of electric light: yellow, and a second cyan one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.026, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(52 if k == 0 else 190, 0.9, 0.7), 5.5))
            props.append(ob)
    return props


def moon_props(c, rng, fit):
    """Hollowmoon's props: pumpkins, bats, little crescent moons, green wisps, cream stars and, from Epic, thin rings of harvest light."""
    hw, z0, z1 = fit
    props = []
    stem = principled("stem", hsl(95, 0.5, 0.28), rough=0.6)
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.85, 1.5)
        if i % 3 == 0:  # a pumpkin, glowing a little from inside
            m = principled("pump", hsl(rng.uniform(22, 32), 0.95, 0.5), rough=0.4, sss=0.4, emit=hsl(28, 1.0, 0.5), estr=0.9)
            props += pumpkin_objs("pk", P, 0.1 * s, m, stem, rot=rot_euler(rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), rng.uniform(0, 3)))
        elif i % 3 == 1:  # a bat, plum with a faint glow so it does not vanish into the night
            props.append(bat_mesh("bat", P, 0.3 * s, 0.02, principled("batm", hsl(285, 0.55, 0.42), rough=0.7, emit=hsl(285, 0.6, 0.4), estr=0.8), rot=rot_euler(0, rng.uniform(-0.5, 0.5), 0)))
        else:  # a little crescent moon
            props.append(crescent_mesh("cres", P, 0.12 * s, 0.02, emissive("pcr", hsl(rng.choice((28, 46, 282)), 0.9, 0.7), 3.6), rot=rot_euler(0, rng.uniform(-0.8, 0.8), 0)))
    for i in range(10 + c["rarity"] * 3):  # green wisps
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        props.append(ell("wisp", P, (0.026, 0.026, 0.026), emissive("wispm", hsl(rng.choice((150, 165, 28)), 0.8, 0.7), 6.0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # cream sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.uniform(40, 52), 0.8, 0.85), 7.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a ring of harvest light: orange, and a second cream one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.026, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(28 if k == 0 else 48, 0.95, 0.62), 5.5))
            props.append(ob)
    return props


def neon_props(c, rng, fit):
    """Neonvale's props: glowing data cubes, neon chevrons, thin neon rings, light dots, white sparks and, from Epic, big rings of neon light."""
    hw, z0, z1 = fit
    props = []
    cols = [(322, 1.0, 0.6), (186, 1.0, 0.55), (58, 1.0, 0.58), (270, 0.9, 0.62)]
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.85, 1.5)
        hh, sa, li = cols[int(rng.uniform(0, 4)) % 4]
        em = emissive("nm", hsl(hh, sa, li), 3.2)
        if i % 3 == 0:  # a glowing data cube, turning
            props.append(cube_obj("cube", P, 0.05 * s, em, rot=rot_euler(rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3))))
        elif i % 3 == 1:  # a chevron
            props.append(chevron_mesh("chev", P, 0.2 * s, 0.02, em, rot=rot_euler(0, rng.uniform(-0.6, 0.6), 0)))
        else:  # a thin ring facing the camera
            bpy.ops.mesh.primitive_torus_add(major_radius=0.08 * s, minor_radius=0.011 * s, major_segments=32, minor_segments=6, location=P, rotation=(math.pi / 2, 0, 0))
            ob = bpy.context.object
            ob.data.materials.append(em)
            props.append(ob)
    for i in range(10 + c["rarity"] * 3):  # light dots
        hh, sa, li = cols[int(rng.uniform(0, 4)) % 4]
        props.append(ell("dot", Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8))), (0.022, 0.022, 0.022), emissive("dotm", hsl(hh, 0.9, 0.7), 6.0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # white-cyan sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(rng.choice((186, 322, 200)), 0.6, 0.88), 7.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a ring of neon: magenta, and a second cyan one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.026, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(322 if k == 0 else 186, 1.0, 0.62), 5.5))
            props.append(ob)
    return props


def paper_props(c, rng, fit):
    """Papermere's props: folded paper kites, flat paper confetti squares, small paper discs, cream sparks and, from Epic, big paper hoops (vermilion, and a second indigo one from Mythic)."""
    hw, z0, z1 = fit
    props = []
    cols = [(8, 0.8, 0.52), (226, 0.55, 0.5), (42, 0.85, 0.58), (40, 0.55, 0.88)]
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.3, z)))
        s = rng.uniform(0.85, 1.5)
        hh, sa, li = cols[int(rng.uniform(0, 4)) % 4]
        pm = principled("pp", hsl(hh, sa, li), rough=0.8, emit=hsl(hh, sa, li * 0.9), estr=0.4)
        if i % 3 == 0:  # a folded kite
            props.append(fold_mesh("kite", P, 0.2 * s, 0.01, pm, rot=rot_euler(rng.uniform(-0.3, 0.3), rng.uniform(-0.6, 0.6), rng.uniform(-0.5, 0.5))))
        elif i % 3 == 1:  # a flat square of confetti
            q = 0.05 * s
            props.append(flat_poly_mesh("conf", [(-q, -q), (q, -q), (q, q), (-q, q)], 0.006, P, pm, rot=rot_euler(rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3))))
        else:  # a small paper disc
            props.append(ell("disc", P, (0.07 * s, 0.008, 0.07 * s), pm, seg=16, rings=6))
    for i in range(8 + c["rarity"] * 3):  # cream and pale-gold dots
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.8)))
        props.append(ell("dot", P, (0.022, 0.022, 0.022), emissive("dotm", hsl(rng.choice((40, 46)), 0.7, 0.85), 3.0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # cream sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(44, 0.7, 0.9), 3.5), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a paper hoop behind the creature: vermilion, and a second, wider indigo one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.05, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.5, 1)
            ob.data.materials.append(principled("hoop", hsl(8 if k == 0 else 226, 0.8 if k == 0 else 0.55, 0.52 if k == 0 else 0.45), rough=0.8, emit=hsl(8 if k == 0 else 226, 0.8, 0.45), estr=0.4))
            props.append(ob)
    return props


def fair_props(c, rng, fit):
    """Fairgleam's props: balloons on strings, bunting flags, warm bulbs, confetti squares, sparks and, from Epic, a hoop of bulbs (butter yellow, and a second teal one from Mythic)."""
    hw, z0, z1 = fit
    props = []
    cols = [(6, 0.82, 0.5), (176, 0.7, 0.45), (48, 0.92, 0.62), (320, 0.6, 0.6)]
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.45, z)))
        s = rng.uniform(0.85, 1.4)
        hh, sa, li = cols[int(rng.uniform(0, 4)) % 4]
        fm = principled("fp", hsl(hh, sa, li), rough=0.35, coat=0.5, emit=hsl(hh, sa, li * 0.9), estr=0.4)
        if i % 3 == 0:  # a balloon with a string and a knot
            props.append(ell("bal", P, (0.085 * s, 0.085 * s, 0.1 * s), fm, seg=16, rings=10))
            props.append(tube("bstr", [P - Vector((0, 0, 0.1 * s)), P - Vector((0.02, 0, 0.4 * s))], [0.004, 0.004], principled("bs", (0.9, 0.9, 0.9, 1), rough=0.6), seg=4))
        elif i % 3 == 1:  # a flag
            props.append(flag_mesh("flg", P, 0.16 * s, 0.01, fm, rot=rot_euler(rng.uniform(-0.3, 0.3), rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6))))
        else:  # a flat confetti square
            q = 0.05 * s
            props.append(flat_poly_mesh("conf", [(-q, -q), (q, -q), (q, q), (-q, q)], 0.006, P, fm, rot=rot_euler(rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3))))
    for i in range(10 + c["rarity"] * 3):  # warm bulbs
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        props.append(ell("bulb", P, (0.026, 0.026, 0.026), emissive("bulbm", hsl(rng.choice((40, 46, 30)), 0.95, 0.68), 6.0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # pale sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(48, 0.8, 0.9), 6.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a hoop of bulbs behind the creature: butter yellow, and a second, wider teal one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.04, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.55, 1)
            ob.data.materials.append(emissive("hoop", hsl(48 if k == 0 else 176, 0.95, 0.6), 3.4))
            props.append(ob)
    return props


def glass_props(c, rng, fit):
    """Glasshouse's props: fern fronds, orchid blossoms (five petals round a yellow heart), dewdrops, pollen motes and, from Epic, a pale glass hoop (and a second, orchid-pink one from Mythic)."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.45, z)))
        s = rng.uniform(0.85, 1.4)
        if i % 3 == 0:  # a fern frond
            hh = rng.choice((98, 120, 150))
            fm = principled("fpf", hsl(hh, 0.65, 0.42), rough=0.35, coat=0.5, emit=hsl(hh, 0.8, 0.3), estr=0.4)
            props.append(frond_mesh("pfr", P, 0.3 * s, 0.01, fm, rot=rot_euler(rng.uniform(-0.3, 0.3), rng.uniform(-0.6, 0.6), rng.uniform(-0.8, 0.8))))
        elif i % 3 == 1:  # an orchid blossom: five round petals round a yellow heart, facing the camera
            hh, sa, li = rng.choice(((330, 0.62, 0.62), (320, 0.7, 0.5), (340, 0.2, 0.92)))
            pm = principled("fpo", hsl(hh, sa, li), rough=0.4, coat=0.4, emit=hsl(hh, sa, li * 0.9), estr=0.4)
            for k in range(5):
                a = k * 1.2566 + rng.uniform(0, 0.2)
                props.append(ell("opet", P + Vector((0.05 * s * math.cos(a), 0, 0.05 * s * math.sin(a))), (0.04 * s, 0.012 * s, 0.04 * s), pm, seg=10, rings=6))
            props.append(ell("oht", P + Vector((0, -0.012, 0)), (0.022 * s, 0.014 * s, 0.022 * s), emissive("ohm", hsl(48, 0.95, 0.65), 3.0), seg=8, rings=6))
        else:  # a dewdrop
            props.append(ell("dew", P, (0.04 * s, 0.04 * s, 0.05 * s), principled("dwm", (0.85, 0.97, 1.0, 1), rough=0.02, coat=1.0, trans=0.8), seg=12, rings=8))
    for i in range(10 + c["rarity"] * 3):  # pollen motes
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        props.append(ell("pol", P, (0.024, 0.024, 0.024), emissive("polm", hsl(rng.choice((50, 44, 90)), 0.9, 0.7), 6.0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # pale sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(110, 0.4, 0.92), 6.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a hoop of pale glass behind the creature, and a wider orchid-pink one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.04, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.55, 1)
            ob.data.materials.append(emissive("hoop", hsl(150 if k == 0 else 330, 0.5 if k == 0 else 0.8, 0.85 if k == 0 else 0.7), 3.2))
            props.append(ob)
    return props


def shrine_props(c, rng, fit):
    """Rainshrine's props: bamboo leaves, glowing lantern lights (warm orbs), raindrops, pale sparks, and from Epic a hoop of mist-blue light (and a lacquer-red one from Mythic)."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.45, z)))
        s = rng.uniform(0.85, 1.4)
        if i % 3 == 0:  # a bamboo leaf
            hh, sa, li = rng.choice(((150, 0.55, 0.38), (110, 0.5, 0.5), (96, 0.5, 0.62)))
            bm = principled("bpf", hsl(hh, sa, li), rough=0.35, coat=0.5, emit=hsl(hh, sa + 0.15, li * 0.7), estr=0.4)
            props.append(bamboo_mesh("pbm", P, 0.36 * s, 0.01, bm, rot=rot_euler(rng.uniform(-0.3, 0.3), rng.uniform(-0.6, 0.6), rng.uniform(-0.8, 0.8))))
        elif i % 3 == 1:  # a lantern light: a warm glowing orb with a paler heart
            props.append(ell("lnt", P, (0.06 * s, 0.06 * s, 0.07 * s), emissive("lnm", hsl(rng.choice((28, 34, 22)), 0.95, 0.58), 4.0), seg=12, rings=8))
            props.append(ell("lnh", P, (0.03 * s, 0.03 * s, 0.035 * s), emissive("lnk", hsl(46, 0.9, 0.85), 5.0), seg=8, rings=6))
        else:  # a raindrop
            props.append(ell("rdr", P, (0.035 * s, 0.035 * s, 0.065 * s), principled("rdm", (0.85, 0.95, 1.0, 1), rough=0.02, coat=1.0, trans=0.8), seg=12, rings=8))
    for i in range(10 + c["rarity"] * 3):  # lantern-lit mist motes
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        props.append(ell("mot", P, (0.024, 0.024, 0.024), emissive("motm", hsl(rng.choice((32, 38, 200)), 0.8, 0.72), 6.0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # pale sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(205, 0.4, 0.92), 6.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a hoop of mist-blue light behind the creature, and a wider lacquer-red one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.04, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.55, 1)
            ob.data.materials.append(emissive("hoop", hsl(205 if k == 0 else 4, 0.45 if k == 0 else 0.8, 0.85 if k == 0 else 0.6), 3.2))
            props.append(ob)
    return props


def library_props(c, rng, fit):
    """Archivale's props: feather quills, loose pages, lamp-light orbs, dust motes, pale sparks, and from Epic a hoop of pale-gold light (and a burgundy one from Mythic)."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.45, z)))
        s = rng.uniform(0.85, 1.4)
        if i % 3 == 0:  # a quill
            hh, sa, li = rng.choice(((44, 0.7, 0.7), (346, 0.7, 0.34), (226, 0.65, 0.4)))
            qm = principled("qpf", hsl(hh, sa, li), rough=0.35, coat=0.5, emit=hsl(hh, sa + 0.1, li * 0.7), estr=0.4)
            props.append(quill_mesh("pqm", P, 0.38 * s, 0.01, qm, rot=rot_euler(rng.uniform(-0.3, 0.3), rng.uniform(-0.6, 0.6), rng.uniform(-0.8, 0.8))))
        elif i % 3 == 1:  # a loose page
            pm = principled("ppg", hsl(44, 0.5, 0.86), rough=0.7, emit=hsl(44, 0.6, 0.6), estr=0.35)
            props.append(page_mesh("ppm", P, 0.34 * s, 0.008, pm, rot=rot_euler(rng.uniform(-0.5, 0.5), rng.uniform(-0.7, 0.7), rng.uniform(-0.9, 0.9))))
        else:  # a lamp-light orb: warm, with a paler heart
            props.append(ell("lmp", P, (0.06 * s, 0.06 * s, 0.07 * s), emissive("lpm", hsl(rng.choice((34, 40, 28)), 0.95, 0.58), 4.0), seg=12, rings=8))
            props.append(ell("lmh", P, (0.03 * s, 0.03 * s, 0.035 * s), emissive("lpk", hsl(46, 0.9, 0.85), 5.0), seg=8, rings=6))
    for i in range(10 + c["rarity"] * 3):  # dust motes in the moonlight
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        props.append(ell("mot", P, (0.024, 0.024, 0.024), emissive("motm", hsl(rng.choice((40, 46, 220)), 0.8, 0.74), 6.0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # pale sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark4", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk", hsl(48, 0.5, 0.92), 6.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a hoop of pale-gold light behind the creature, and a wider burgundy one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.04, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.55, 1)
            ob.data.materials.append(emissive("hoop", hsl(46 if k == 0 else 346, 0.55 if k == 0 else 0.8, 0.84 if k == 0 else 0.55), 3.2))
            props.append(ob)
    return props


def burrow_props(c, rng, fit):
    """Rootholm's props: acorns under darker caps, little red-capped mushrooms, glow-spore orbs, fireflies, pale sparks, and from Epic a hoop of moss-green light (and an amber one from Mythic)."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.45, z)))
        s = rng.uniform(0.85, 1.4)
        if i % 3 == 0:  # an acorn
            hh, sa, li = rng.choice(((34, 0.62, 0.55), (84, 0.55, 0.42), (18, 0.7, 0.36)))
            am = principled("apn", hsl(hh, sa, li), rough=0.4, coat=0.4, emit=hsl(hh, sa + 0.1, li * 0.7), estr=0.35)
            cm = principled("apc", hsl(28, 0.5, 0.24), rough=0.55, coat=0.2)
            rt = rot_euler(rng.uniform(-0.3, 0.3), rng.uniform(-0.6, 0.6), rng.uniform(-0.8, 0.8))
            props.append(acorn_mesh("pam", P, 0.34 * s, 0.012, am, rot=rt))
            props.append(acorn_cap_mesh("pac", P, 0.34 * s, 0.012, cm, rot=rt))
        elif i % 3 == 1:  # a little mushroom: a cream stalk under a red cap
            props.append(ell("pms", P, (0.026 * s, 0.026 * s, 0.05 * s), principled("pst", hsl(40, 0.4, 0.86), rough=0.6, emit=hsl(40, 0.5, 0.6), estr=0.3), seg=10, rings=6))
            props.append(ell("pmc", P + Vector((0, 0, 0.05 * s)), (0.07 * s, 0.07 * s, 0.04 * s), principled("pcp", hsl(2, 0.75, 0.46), rough=0.45, coat=0.3, emit=hsl(2, 0.85, 0.34), estr=0.35), seg=12, rings=6))
        else:  # a glow-spore orb: soft green-gold, with a paler heart
            props.append(ell("spo", P, (0.06 * s, 0.06 * s, 0.07 * s), emissive("spm", hsl(rng.choice((78, 90, 62)), 0.85, 0.56), 4.0), seg=12, rings=8))
            props.append(ell("sph", P, (0.03 * s, 0.03 * s, 0.035 * s), emissive("spk", hsl(66, 0.8, 0.86), 5.0), seg=8, rings=6))
    for i in range(10 + c["rarity"] * 3):  # fireflies in the dark of the burrow
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        props.append(ell("ffl", P, (0.024, 0.024, 0.024), emissive("ffm", hsl(rng.choice((60, 74, 44)), 0.9, 0.66), 6.0), seg=8, rings=6))
    for i in range(2 + c["rarity"] * 2):  # pale sparks
        P = Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("spark5", P, 0.2 * s, 0.05 * s, 0.025, emissive("spk5", hsl(64, 0.5, 0.92), 6.0), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a hoop of moss-green light behind the creature, and a wider amber one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.04, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.55, 1)
            ob.data.materials.append(emissive("hoop", hsl(96 if k == 0 else 34, 0.6 if k == 0 else 0.85, 0.62 if k == 0 else 0.58), 3.2))
            props.append(ob)
    return props


def playroom_props(c, rng, fit):
    """Playmoor's props: toy blocks in four colors, balloons on strings, glass marbles, crayons, confetti stars, and from Epic a hoop of warm light (a wider blue one from Mythic)."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.45, z)))
        s = rng.uniform(0.85, 1.4)
        k = i % 4
        if k == 0:  # a toy block
            hh = rng.choice((4, 214, 46, 140))
            bm_ = principled("pbk", hsl(hh, 0.8, 0.5), rough=0.35, coat=0.5, emit=hsl(hh, 0.9, 0.36), estr=0.3)
            props.append(cube_obj("pbc", P, 0.07 * s, bm_, rot=rot_euler(rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(0, 1.5))))
        elif k == 1:  # a balloon: a glossy ellipsoid on a thin string
            hh = rng.choice((4, 214, 46, 320, 140))
            props.append(ell("pbl", P, (0.075 * s, 0.075 * s, 0.095 * s), principled("pbm", hsl(hh, 0.85, 0.55), rough=0.15, coat=0.8, emit=hsl(hh, 0.9, 0.4), estr=0.35), seg=14, rings=10))
            props.append(tube("pbs", [P + Vector((0, 0, -0.1 * s)), P + Vector((0.02 * s, 0, -0.2 * s)), P + Vector((-0.02 * s, 0, -0.32 * s))], [0.004] * 3, principled("pbt", hsl(40, 0.2, 0.9), rough=0.6), seg=5))
        elif k == 2:  # a glass marble
            hh = rng.choice((200, 150, 320, 30))
            props.append(ell("pmb", P, (0.055 * s, 0.055 * s, 0.055 * s), principled("pmg", hsl(hh, 0.7, 0.6), rough=0.05, coat=1.0, trans=0.5, emit=hsl(hh, 0.8, 0.45), estr=0.4), seg=12, rings=8))
        else:  # a crayon, lying at a slant
            hh = rng.choice((4, 214, 46, 140, 28))
            ang = rng.uniform(-0.9, 0.9)
            d = Vector((math.sin(ang), 0, math.cos(ang)))
            props.append(tube("pcr", [P - d * 0.1 * s, P + d * 0.1 * s], [0.022 * s] * 2, principled("pcm", hsl(hh, 0.85, 0.5), rough=0.5, emit=hsl(hh, 0.9, 0.35), estr=0.3), seg=8))
    for i in range(5 + c["rarity"] * 2):  # confetti stars in the toy colors
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.3, z1 + 0.8)))
        s = rng.uniform(0.6, 1.2)
        props.append(star_mesh("conf", P, 0.16 * s, 0.045 * s, 0.025, emissive("cnf", hsl(rng.choice((4, 214, 46, 140, 320)), 0.85, 0.66), 4.5), rot_euler(0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
    if c["rarity"] >= 3:  # a hoop of warm yellow light behind the creature, and a wider blue one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.04, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.55, 1)
            ob.data.materials.append(emissive("hoop", hsl(46 if k == 0 else 214, 0.9 if k == 0 else 0.8, 0.62), 3.2))
            props.append(ob)
    return props


def apiary_props(c, rng, fit):
    """Honeyglen's props: bees, floating honeycomb cells, lavender sprigs, honey drops and pollen motes, and from Epic a hoop of honey light (a wider lavender one from Mythic)."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.45, z)))
        s = rng.uniform(1.1, 1.7)
        k = i % 5
        if k == 0:  # a bee: a golden body with two dark stripes and two pale wings
            fl = rng.choice((-1, 1))
            by = principled("pbb", hsl(46, 0.95, 0.56), rough=0.4, emit=hsl(46, 1.0, 0.5), estr=0.6)
            props.append(ell("pbe", P, (0.07 * s, 0.05 * s, 0.05 * s), by, seg=14, rings=10))
            dk = principled("pbd", hsl(28, 0.5, 0.1), rough=0.5)
            for dx in (-0.022, 0.026):
                props.append(ell("pbs", P + Vector((dx * s, 0, 0)), (0.011 * s, 0.052 * s, 0.052 * s), dk, seg=10, rings=6))
            wm = principled("pbw", (0.95, 0.97, 1.0, 1), rough=0.1, trans=0.6, emit=(0.8, 0.9, 1.0, 1), estr=0.5)
            for wy in (-0.02, 0.025):
                props.append(ell("pbg", P + Vector((-0.005 * s, wy * s, 0.055 * s)), (0.032 * s, 0.01 * s, 0.055 * s), wm, rot=rot_euler(0, fl * 0.35, 0.2), seg=10, rings=6))
        elif k == 1:  # a loose honeycomb cell
            hh = rng.choice((38, 268, 46))
            rim = principled("phr", hsl(48, 0.5, 0.82), rough=0.5, emit=hsl(48, 0.6, 0.65), estr=0.3)
            fill = principled("phf", hsl(hh, 0.9, 0.55), rough=0.2, coat=0.8, emit=hsl(hh, 0.95, 0.5), estr=0.7)
            props.extend(hex_cell("phx", P, 0.2 * s, 0.012, rim, fill, rot=rot_euler(0, rng.uniform(-0.5, 0.5), 0)))
        elif k == 2:  # a sprig of lavender: a thin stem and five violet buds
            sm = principled("pls", hsl(110, 0.4, 0.4), rough=0.6)
            props.append(tube("pst", [P, P + Vector((0.01 * s, 0, 0.12 * s)), P + Vector((-0.005 * s, 0, 0.24 * s))], [0.006 * s] * 3, sm, seg=5))
            bud = principled("plb", hsl(rng.choice((262, 276, 290)), 0.6, 0.6), rough=0.4, emit=hsl(270, 0.7, 0.5), estr=0.5)
            for j in range(5):
                props.append(ell("plu", P + Vector((0.012 * s * (j % 2 * 2 - 1), 0, (0.12 + 0.035 * j) * s)), (0.016 * s, 0.016 * s, 0.026 * s), bud, seg=8, rings=6))
        elif k == 3:  # a drop of honey
            props.append(taper_ell("phd", P, (0.05 * s, 0.05 * s, 0.07 * s), principled("phm", hsl(38, 0.95, 0.5), rough=0.08, coat=1.0, trans=0.2, emit=hsl(38, 1.0, 0.5), estr=0.8), pinch=0.9, stretch=1.6))
        else:  # three pollen motes
            for j in range(3):
                Q = P + Vector((rng.uniform(-0.1, 0.1), rng.uniform(-0.05, 0.05), rng.uniform(-0.08, 0.08)))
                props.append(ell("ppm", Q, (0.022 * s,) * 3, emissive("ppe", hsl(52, 1.0, 0.65), 5.0), seg=8, rings=6))
    if c["rarity"] >= 3:  # a hoop of honey light behind the creature, and a wider lavender one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.04, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.55, 1)
            ob.data.materials.append(emissive("hoop", hsl(42 if k == 0 else 268, 0.95 if k == 0 else 0.6, 0.6), 3.2))
            props.append(ob)
    return props


def harbor_props(c, rng, fit):
    """Sailhaven's props: gulls, red-and-white buoys, little sailboats, silver fish and drops of spray, and from Epic a hoop of morning light (a sea-blue one as well from Mythic)."""
    hw, z0, z1 = fit
    props = []
    white = principled("hgw", hsl(40, 0.1, 0.95), rough=0.5, emit=hsl(40, 0.1, 0.85), estr=0.5)
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.45, z)))
        s = rng.uniform(1.1, 1.7)
        k = i % 5
        if k == 0:  # a gull: a white body and two raised wings
            props.append(ell("hgb", P, (0.06 * s, 0.035 * s, 0.03 * s), white, seg=12, rings=8))
            for sx in (-1, 1):
                props.append(ell("hgg", P + Vector((sx * 0.07 * s, 0, 0.025 * s)), (0.08 * s, 0.014 * s, 0.022 * s), white, rot=rot_euler(0, sx * 0.45, 0), seg=10, rings=6))
        elif k == 1:  # a red buoy with a white band and a cap
            red = principled("hbr", hsl(6, 0.85, 0.5), rough=0.3, coat=0.6, emit=hsl(6, 0.9, 0.42), estr=0.5)
            props.append(ell("hbb", P, (0.07 * s, 0.07 * s, 0.07 * s), red, seg=14, rings=10))
            props.append(ell("hbs", P, (0.074 * s, 0.074 * s, 0.026 * s), white, seg=14, rings=8))
            props.append(ell("hbc", P + Vector((0, 0, 0.07 * s)), (0.014 * s, 0.014 * s, 0.03 * s), white, seg=8, rings=6))
        elif k == 2:  # a small sailboat: a coral, blue or yellow hull under a cream sail
            hh = rng.choice((6, 210, 46))
            hull = principled("hhl", hsl(hh, 0.8, 0.5), rough=0.35, coat=0.5, emit=hsl(hh, 0.9, 0.42), estr=0.35)
            props.append(ell("hhu", P, (0.13 * s, 0.04 * s, 0.035 * s), hull, seg=14, rings=8))
            cream = principled("hsc", hsl(44, 0.35, 0.92), rough=0.8, emit=hsl(44, 0.4, 0.85), estr=0.4)
            wood = principled("hsk", hsl(24, 0.45, 0.2), rough=0.5)
            props.extend(sail_mesh("hsl", P + Vector((0, -0.01 * s, 0.13 * s)), 0.22 * s, 0.006, cream, wood))
        elif k == 3:  # a silver fish with a tail
            sv = principled("hfs", hsl(200, 0.2, 0.85), rough=0.15, coat=0.8, metal=0.5, emit=hsl(200, 0.3, 0.7), estr=0.3)
            props.append(ell("hfb", P, (0.08 * s, 0.03 * s, 0.035 * s), sv, seg=12, rings=8))
            props.append(flat_poly_mesh("hft", [(0.0, 0.0), (0.06 * s, 0.04 * s), (0.06 * s, -0.04 * s)], 0.008, P + Vector((0.09 * s, 0, 0)), sv))
        else:  # three drops of spray
            for j in range(3):
                Q = P + Vector((rng.uniform(-0.1, 0.1), rng.uniform(-0.05, 0.05), rng.uniform(-0.08, 0.08)))
                props.append(ell("hsp", Q, (0.022 * s,) * 3, emissive("hse", hsl(196, 0.7, 0.82), 5.0), seg=8, rings=6))
    if c["rarity"] >= 3:  # a hoop of morning light behind the creature, and a wider sea-blue one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.04, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.55, 1)
            ob.data.materials.append(emissive("hoop", hsl(46 if k == 0 else 196, 0.95 if k == 0 else 0.7, 0.62), 3.2))
            props.append(ob)
    return props


def mill_props(c, rng, fit):
    """Millstead's props: little windmills, loose tulips, yellow clogs, butterflies and drifting petals, and from Epic a hoop of spring gold (a tulip-pink one as well from Mythic)."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.45, z)))
        s = rng.uniform(1.1, 1.7)
        k = i % 5
        if k == 0:  # a windmill: a brick tower, a dark cap and four white sails
            brick = principled("mwb", hsl(12, 0.6, 0.42), rough=0.5, emit=hsl(12, 0.7, 0.32), estr=0.35)
            cap = principled("mwc", hsl(26, 0.4, 0.22), rough=0.5)
            sailm = principled("mws", hsl(48, 0.35, 0.93), rough=0.7, emit=hsl(48, 0.4, 0.85), estr=0.4)
            props.append(taper_ell("mwt", P, (0.05 * s, 0.05 * s, 0.08 * s), brick, pinch=0.6, stretch=1.0))
            props.append(ell("mwp", P + Vector((0, 0, 0.085 * s)), (0.04 * s, 0.04 * s, 0.025 * s), cap, seg=10, rings=6))
            hub = P + Vector((0, -0.05 * s, 0.07 * s))
            a0 = rng.uniform(0.2, 0.8)
            for j in range(4):
                a = a0 + j * math.pi / 2
                dx, dz = math.cos(a), math.sin(a)
                px, pz = -dz, dx
                L0, L1, ww = 0.01 * s, 0.13 * s, 0.03 * s
                pts = [(dx * L0 + px * 0.004, dz * L0 + pz * 0.004), (dx * L1 + px * 0.004, dz * L1 + pz * 0.004), (dx * L1 + px * ww, dz * L1 + pz * ww), (dx * L0 + px * ww, dz * L0 + pz * ww)]
                props.append(flat_poly_mesh("mwv", pts, 0.006, hub, sailm))
        elif k == 1:  # a loose tulip
            hh = rng.choice((354, 48, 326))
            petal = principled("mtp", hsl(hh, 0.8, 0.55), rough=0.4, coat=0.5, emit=hsl(hh, 0.9, 0.45), estr=0.45)
            lite = principled("mti", hsl(50, 0.6, 0.92), rough=0.4, emit=hsl(50, 0.7, 0.82), estr=0.4)
            leafm = principled("mtl", hsl(116, 0.5, 0.34), rough=0.5, emit=hsl(116, 0.6, 0.26), estr=0.3)
            props.extend(tulip_mesh("mtu", P, 0.26 * s, 0.006, petal, lite, leafm, rot=rot_euler(0, rng.uniform(-0.6, 0.6), 0)))
        elif k == 2:  # a yellow clog: a shoe body with a raised toe and a dark sole
            clog = principled("mcg", hsl(46, 0.9, 0.55), rough=0.35, coat=0.6, emit=hsl(46, 0.95, 0.45), estr=0.4)
            sole = principled("mcs", hsl(28, 0.5, 0.25), rough=0.5)
            props.append(ell("mcb", P, (0.1 * s, 0.045 * s, 0.04 * s), clog, seg=14, rings=8))
            props.append(ell("mct", P + Vector((0.08 * s, 0, 0.022 * s)), (0.03 * s, 0.03 * s, 0.03 * s), clog, seg=10, rings=6))
            props.append(ell("mcl", P + Vector((-0.005 * s, 0, -0.035 * s)), (0.1 * s, 0.047 * s, 0.01 * s), sole, seg=12, rings=6))
        elif k == 3:  # a butterfly: a dark body and four wings in pink or orange
            hh = rng.choice((326, 26))
            wing = principled("mbw", hsl(hh, 0.8, 0.62), rough=0.4, emit=hsl(hh, 0.9, 0.5), estr=0.5)
            dark = principled("mbd", hsl(260, 0.2, 0.15), rough=0.4)
            props.append(ell("mbb", P, (0.012 * s, 0.012 * s, 0.05 * s), dark, seg=8, rings=6))
            for sx in (-1, 1):
                props.append(ell("mbu", P + Vector((sx * 0.05 * s, 0, 0.025 * s)), (0.055 * s, 0.01 * s, 0.045 * s), wing, rot=rot_euler(0, sx * 0.4, 0), seg=10, rings=6))
                props.append(ell("mbl", P + Vector((sx * 0.035 * s, 0, -0.025 * s)), (0.035 * s, 0.01 * s, 0.03 * s), wing, rot=rot_euler(0, -sx * 0.4, 0), seg=10, rings=6))
        else:  # three drifting petals
            for j in range(3):
                Q = P + Vector((rng.uniform(-0.1, 0.1), rng.uniform(-0.05, 0.05), rng.uniform(-0.08, 0.08)))
                props.append(ell("mpe", Q, (0.03 * s, 0.008 * s, 0.018 * s), emissive("mpm", hsl(rng.choice((336, 350, 48)), 0.7, 0.72), 4.0), rot=rot_euler(0, rng.uniform(0, 3), 0), seg=8, rings=6))
    if c["rarity"] >= 3:  # a hoop of spring gold behind the creature, and a wider tulip-pink one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.04, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.55, 1)
            ob.data.materials.append(emissive("hoop", hsl(48 if k == 0 else 326, 0.95 if k == 0 else 0.7, 0.6), 3.2))
            props.append(ob)
    return props


def shore_props(c, rng, fit):
    """Palmshore's props: little scallop shells, starfish, coconuts, gulls and drifting sea glints, and from Epic a hoop of lagoon turquoise (a coral-pink one as well from Mythic)."""
    hw, z0, z1 = fit
    props = []
    for i in range(6 + c["rarity"] * 2):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.6)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        P = Vector((x, rng.uniform(-1.3, 0.8), max(0.45, z)))
        s = rng.uniform(1.1, 1.7)
        k = i % 5
        if k == 0:  # a loose scallop shell in coral, pink or cream
            hh, ll = rng.choice(((10, 0.62), (344, 0.74), (40, 0.9)))
            body = principled("msb", hsl(hh, 0.8, ll), rough=0.3, coat=0.6, emit=hsl(hh, 0.8, min(0.9, ll)), estr=0.4)
            rib = principled("msr", hsl(hh, 0.7, min(0.96, ll + 0.14)), rough=0.3, emit=hsl(hh, 0.7, 0.85), estr=0.4)
            props.extend(shell_mesh("msh", P, 0.26 * s, 0.006, body, rib, rot=rot_euler(0, rng.uniform(-0.7, 0.7), 0)))
        elif k == 1:  # a starfish
            props.append(star_mesh("mss", P, 0.1 * s, 0.045 * s, 0.012, principled("msf", hsl(rng.choice((12, 28)), 0.85, 0.6), rough=0.4, emit=hsl(14, 0.9, 0.5), estr=0.45), rot=rot_euler(0, rng.uniform(0, 1.2), 0)))
        elif k == 2:  # a coconut: a brown ball with a lighter cap
            nut = principled("mcn", hsl(26, 0.55, 0.27), rough=0.55, emit=hsl(26, 0.6, 0.18), estr=0.3)
            props.append(ell("mcb", P, (0.065 * s, 0.065 * s, 0.065 * s), nut, seg=14, rings=8))
            props.append(ell("mcc", P + Vector((0, -0.03 * s, 0.045 * s)), (0.03 * s, 0.025 * s, 0.02 * s), principled("mcg", hsl(34, 0.5, 0.6), rough=0.6, emit=hsl(34, 0.5, 0.45), estr=0.25), seg=10, rings=6))
        elif k == 3:  # a gull: a white body and two raised wings
            white = principled("mgw", hsl(210, 0.1, 0.96), rough=0.5, emit=hsl(210, 0.1, 0.9), estr=0.4)
            props.append(ell("mgb", P, (0.03 * s, 0.014 * s, 0.014 * s), white, seg=10, rings=6))
            for sx in (-1, 1):
                props.append(ell("mgv", P + Vector((sx * 0.05 * s, 0, 0.018 * s)), (0.055 * s, 0.008 * s, 0.014 * s), white, rot=rot_euler(0, sx * 0.5, 0), seg=10, rings=6))
        else:  # three drifting sea glints
            for j in range(3):
                Q = P + Vector((rng.uniform(-0.1, 0.1), rng.uniform(-0.05, 0.05), rng.uniform(-0.08, 0.08)))
                props.append(ell("mgl", Q, (0.022 * s, 0.022 * s, 0.022 * s), emissive("mgm", hsl(rng.choice((176, 190, 52)), 0.7, 0.72), 4.0), seg=8, rings=6))
    if c["rarity"] >= 3:  # a hoop of lagoon turquoise behind the creature, and a wider coral-pink one from Mythic
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.65 + 0.5 * k, minor_radius=0.04, major_segments=96, minor_segments=8, location=(0, 0.1, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.55, 1)
            ob.data.materials.append(emissive("hoop", hsl(176 if k == 0 else 344, 0.9 if k == 0 else 0.75, 0.55 if k == 0 else 0.68), 3.2))
            props.append(ob)
    return props


def spawn_props(c, rng, fit):
    """Small things floating around the creature, outside the middle where its face is. `fit` is (cx, half_width, z0, z1)."""
    if c.get("set") == "starfall":
        return night_props(c, rng, fit)
    if c.get("set") == "frostveil":
        return frost_props(c, rng, fit)
    if c.get("set") == "tidepool":
        return tide_props(c, rng, fit)
    if c.get("set") == "cindervale":
        return cinder_props(c, rng, fit)
    if c.get("set") == "cloudreach":
        return cloud_props(c, rng, fit)
    if c.get("set") == "gearwick":
        return gear_props(c, rng, fit)
    if c.get("set") == "sandmere":
        return sand_props(c, rng, fit)
    if c.get("set") == "gloomwood":
        return wood_props(c, rng, fit)
    if c.get("set") == "dawnpetal":
        return bloom_props(c, rng, fit)
    if c.get("set") == "sweetmoor":
        return sweet_props(c, rng, fit)
    if c.get("set") == "gemhollow":
        return cave_props(c, rng, fit)
    if c.get("set") == "stormcrest":
        return storm_props(c, rng, fit)
    if c.get("set") == "hollowmoon":
        return moon_props(c, rng, fit)
    if c.get("set") == "neonvale":
        return neon_props(c, rng, fit)
    if c.get("set") == "papermere":
        return paper_props(c, rng, fit)
    if c.get("set") == "fairgleam":
        return fair_props(c, rng, fit)
    if c.get("set") == "glasshouse":
        return glass_props(c, rng, fit)
    if c.get("set") == "rainshrine":
        return shrine_props(c, rng, fit)
    if c.get("set") == "archivale":
        return library_props(c, rng, fit)
    if c.get("set") == "rootholm":
        return burrow_props(c, rng, fit)
    if c.get("set") == "playmoor":
        return playroom_props(c, rng, fit)
    if c.get("set") == "honeyglen":
        return apiary_props(c, rng, fit)
    if c.get("set") == "sailhaven":
        return harbor_props(c, rng, fit)
    if c.get("set") == "millstead":
        return mill_props(c, rng, fit)
    if c.get("set") == "palmshore":
        return shore_props(c, rng, fit)
    e = c["element"]
    n = 6 + c["rarity"] * 2
    hw, z0, z1 = fit
    props = []
    for i in range(n):
        for _ in range(20):
            x = rng.uniform(-2.5, 2.5)
            z = rng.uniform(z0 - 0.1, z1 + 0.5)
            if abs(x) < hw * 0.9 and z0 + 0.1 < z < z1 - 0.1:
                continue
            break
        y = rng.uniform(-1.3, 0.8)
        s = rng.uniform(0.6, 1.25)
        P = Vector((x, y, max(0.25, z)))
        if e == "ember":
            col = hsl(rng.uniform(2, 28), 1.0, 0.5)
            props.append(taper_ell("flame", P, (0.13 * s, 0.1 * s, 0.17 * s), emissive("fl", col, 3.2), rot=rot_euler(0, rng.uniform(-0.5, 0.5), 0), pinch=0.9, stretch=2.0))
            props.append(taper_ell("flamecore", P + Vector((0, -0.05, -0.03)), (0.07 * s, 0.05 * s, 0.1 * s), emissive("fc", hsl(46, 1.0, 0.62), 4.0), rot=rot_euler(0, rng.uniform(-0.5, 0.5), 0), pinch=0.85, stretch=1.8))
        elif e == "tide":
            m = principled("bubble", (0.9, 0.97, 1.0, 1), rough=0.0, trans=1.0, ior=1.33, spec=1.0)
            r = 0.1 * s
            props.append(ell("bubble", P, (r, r, r), m, seg=24, rings=14))
        elif e == "grove":
            m = principled("leaf", hsl(rng.uniform(85, 135), 0.7, 0.45), rough=0.4, sss=0.3, coat=0.3)
            props.append(ell("leaf", P, (0.3 * s, 0.03, 0.14 * s), m, rot=rot_euler(rng.uniform(-0.8, 0.8), rng.uniform(-0.6, 0.6), rng.uniform(-1.0, 1.0)), seg=20, rings=10))
        elif e == "gale" and i < 4:
            ang = rng.uniform(0, math.tau)
            sgn = rng.choice((-1, 1))
            pts = [P + Vector((math.cos(ang + sgn * k * 0.42) * (0.04 + 0.02 * k) * s * 1.4, 0.0, math.sin(ang + sgn * k * 0.42) * (0.04 + 0.02 * k) * s * 1.05)) for k in range(14)]
            props.append(tube("wind", pts, [0.005 + 0.016 * max(0.0, math.sin(math.pi * k / 13.0)) ** 0.8 for k in range(14)], emissive("wd", (0.8, 0.95, 1.0, 1), 1.5), seg=8))
        elif e == "gale":  # the rest of a gale creature's props: drifting feathers
            m = principled("feather", (0.95, 0.98, 1.0, 1), rough=0.35, sss=0.2, coat=0.4)
            props.append(taper_ell("feather", P, (0.07 * s, 0.015, 0.14 * s), m, rot=rot_euler(rng.uniform(-0.5, 0.5), rng.uniform(-0.9, 0.9), rng.uniform(-0.8, 0.8)), pinch=0.35, stretch=1.0))
        elif e == "umbra":
            m = principled("shard", hsl(rng.uniform(265, 300), 0.7, 0.35), rough=0.12, metal=0.6, coat=1.0, emit=hsl(285, 0.9, 0.45), estr=0.9)
            props.append(gem_mesh("shard", P, (0.09 * s, 0.09 * s, 0.3 * s), m, rot_euler(rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), rng.uniform(0, 3))))
        else:  # aurum: coins and stars
            gold = principled("coin", (1.0, 0.64, 0.14, 1), rough=0.18, metal=1.0, coat=0.2)
            if i % 2 == 0:
                bm = bmesh.new()
                bmesh.ops.create_cone(bm, cap_ends=True, segments=28, radius1=0.2 * s, radius2=0.2 * s, depth=0.05)
                bmesh.ops.transform(bm, matrix=xform(P, (1, 1, 1), rot_euler(rng.uniform(0.6, 1.5), rng.uniform(-0.4, 0.4), rng.uniform(0, 3))), verts=bm.verts)
                props.append(to_obj("coin", bm, gold))
            else:
                props.append(star_mesh("pstar", P, 0.2 * s, 0.09 * s, 0.03, emissive("ps", hsl(48, 1.0, 0.62), 5.0), rot_euler(0, rng.uniform(-0.5, 0.5), rng.uniform(-0.4, 0.4))))
    # sparkles for everyone: tiny hot points, more of them on higher rarities
    for i in range(10 + c["rarity"] * 6):
        P = Vector((rng.uniform(-2.6, 2.6), rng.uniform(-1.2, 0.6), rng.uniform(0.2, z1 + 0.7)))
        r = rng.uniform(0.018, 0.05)
        props.append(ell("sp", P, (r, r, r), emissive("sp", hsl(ELEMENT_HUE[e], 0.5, 0.9), 12.0), seg=8, rings=6))
    # high rarities: orbiting crystals and ground rings
    if c["rarity"] >= 4:
        cm = principled("crys", hsl(ELEMENT_HUE[e] + 170, 0.8, 0.6), rough=0.05, metal=0.3, coat=1.0, emit=hsl(ELEMENT_HUE[e] + 170, 0.9, 0.55), estr=1.4)
        k = 5 if c["rarity"] == 4 else 8
        for i in range(k):
            a = i / k * math.tau + 0.4
            P = Vector((math.cos(a) * 2.25, math.sin(a) * 0.9 - 0.2, (z0 + z1) / 2 + math.sin(a * 2) * 0.7 + 0.2))
            props.append(gem_mesh("crys", P, (0.12, 0.12, 0.3), cm, rot_euler(0.3, 0.2 * i, a)))
    if c["rarity"] >= 3:
        for k in range(1 if c["rarity"] < 5 else 2):
            bpy.ops.mesh.primitive_torus_add(major_radius=1.6 + 0.45 * k, minor_radius=0.025, major_segments=96, minor_segments=8, location=(0, 0, 0.02))
            ob = bpy.context.object
            ob.scale = (1, 0.8, 1)
            ob.data.materials.append(emissive("ring", hsl(ELEMENT_HUE[e], 0.9, 0.6), 5.0))
            props.append(ob)
    return props


# ---------------------------------------------------------------- scene, lights, render
def setup_scene(c):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    cy = sc.cycles
    cy.device = "CPU"
    cy.samples = SAMPLES
    cy.use_denoising = False  # the apt build has no OpenImageDenoise; GIMP downsizes the render, which averages the grain away
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.02
    cy.max_bounces = 7
    cy.diffuse_bounces = 3
    cy.glossy_bounces = 4
    cy.transmission_bounces = 8
    cy.transparent_max_bounces = 8
    cy.sample_clamp_indirect = 3.0
    cy.sample_clamp_direct = 20.0
    cy.film_exposure = 1.0
    sc.render.film_transparent = True
    sc.render.filter_size = 1.4
    sc.render.resolution_x = sc.render.resolution_y = RES
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = -0.1
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    eh = ELEMENT_HUE[c["element"]]
    bg.inputs["Color"].default_value = hsl(eh, 0.35, 0.55)
    bg.inputs["Strength"].default_value = 0.42
    sc.world = world

    def area(name, loc, energy, size, color, target=Vector((0, 0, 1.4))):
        d = bpy.data.lights.new(name, "AREA")
        d.energy = energy
        d.size = size
        d.color = color[:3]
        ob = bpy.data.objects.new(name, d)
        bpy.context.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (target - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return ob

    rim = hsl(eh, 0.8, 0.72)
    rim2 = hsl(eh + 40, 0.7, 0.75)
    area("key", (-3.8, -5.0, 5.8), 880, 4.5, (1.0, 0.93, 0.84, 1))
    area("fill", (4.5, -4.2, 2.2), 380, 5.0, (0.8, 0.88, 1.0, 1))
    area("rim1", (-3.4, 4.6, 3.6), 1400, 3.5, rim)
    area("rim2", (3.8, 4.2, 2.6), 1000, 3.5, rim2)
    area("top", (0.2, 0.5, 7.5), 280, 5.0, (1, 1, 1, 1))
    cam = bpy.data.cameras.new("cam")
    cam.lens = 84
    cam.sensor_width = 36
    co = bpy.data.objects.new("cam", cam)
    bpy.context.collection.objects.link(co)
    co.location = (0, -12.2, 3.0)
    co.rotation_euler = (Vector((0, 0, 1.65)) - Vector(co.location)).to_track_quat("-Z", "Y").to_euler()
    sc.camera = co
    return sc


def fit_to_frame(b):
    """Scale the creature to a common height and set it down on z = 0, centered. Returns (half_width, z0, z1) of what it covers."""
    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for ob in b.parts:
        for corner in ob.bound_box:
            w = ob.matrix_world @ Vector(corner)
            mn = Vector((min(mn.x, w.x), min(mn.y, w.y), min(mn.z, w.z)))
            mx = Vector((max(mx.x, w.x), max(mx.y, w.y), max(mx.z, w.z)))
    h = mx.z - mn.z
    w = mx.x - mn.x
    s = min(3.3 / h, 4.7 / w, 1.55)
    root = bpy.data.objects.new("root", None)
    bpy.context.collection.objects.link(root)
    for ob in b.parts:
        ob.parent = root
    root.scale = (s, s, s)
    root.location = (-(mn.x + mx.x) / 2 * s, -(mn.y + mx.y) / 2 * s, -mn.z * s)
    return (w * s / 2, 0.0, h * s)


def render_one(c, out_dir):
    sc = setup_scene(c)
    b = Build(c).build()
    hw, z0, z1 = fit_to_frame(b)
    spawn_props(c, random.Random(77 + c["id"]), (hw, z0, z1))
    path = os.path.join(out_dir, "%02d.png" % c["id"])
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return path


def main():
    table = json.load(open(TABLE))
    ids = [int(x) for x in OPT["--ids"].split(",") if x != ""]
    os.makedirs(OUT, exist_ok=True)
    for c in table:
        if ids and c["id"] not in ids:
            continue
        try:
            render_one(c, OUT)
            print("rendered", c["id"], c["name"], flush=True)
        except Exception as ex:  # keep going; the list of failures is printed at the end
            print("FAILED", c["id"], c["name"], repr(ex), flush=True)


main()
