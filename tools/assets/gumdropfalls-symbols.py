# Gumdrop Falls symbols (2026-12-13): the nine paying symbols, the lollipop, the candy bomb and the gold star of the win screen,
# each modeled here from primitives and rendered with Cycles as a transparent square PNG. Original shapes: nothing is traced or imported.
#
# Run from the repo root (Blender 4.0, apt: blender):
#   blender -b --python tools/assets/gumdropfalls-symbols.py -- <out dir> [--only lemon,pear] [--size 640] [--samples 200]
# The PNGs are raw renders. tools/assets/gumdropfalls-finish.py trims them, adds the outline and the soft shadow, and writes the web copies.
# Deterministic: every random placement (sugar crystals, seeds) uses a fixed seed, so a re-run gives the same pictures.
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = os.path.abspath(argv[0] if argv and not argv[0].startswith('--') else 'assets/gumdropfalls/raw')
ONLY = [s for s in arg('--only', '').split(',') if s]
SIZE = int(arg('--size', 640))
SAMPLES = int(arg('--samples', 200))
PI = math.pi


# ---------------------------------------------------------------------------------------------
# scene, camera, lights
# ---------------------------------------------------------------------------------------------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = SAMPLES
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.01
    scene.cycles.max_bounces = 6
    scene.cycles.use_denoising = False
    scene.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'
    scene.render.film_transparent = True
    scene.render.resolution_x = SIZE
    scene.render.resolution_y = SIZE
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.color_depth = '8'
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    scene.render.threads_mode = 'AUTO'

    # the camera looks along +Y from the front, a little from above
    cam_data = bpy.data.cameras.new('Cam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 2.9
    cam = bpy.data.objects.new('Cam', cam_data)
    cam.location = (0.0, -10.0, 1.6)
    look_at(cam, (0.0, 0.0, 0.0))
    scene.collection.objects.link(cam)
    scene.camera = cam

    world = bpy.data.worlds.new('World')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.86, 0.80, 1.0, 1.0)  # a pale violet room: its bounce tints the shaded side
    bg.inputs['Strength'].default_value = 0.2
    scene.world = world

    area('Key', (-3.6, -5.0, 5.2), 3.6, 560, (1.0, 0.97, 0.94))
    area('Fill', (4.6, -4.4, 0.6), 5.0, 90, (0.95, 0.9, 1.0))
    area('Rim', (3.0, 4.6, 4.2), 3.2, 520, (1.0, 0.86, 0.96))
    area('Low', (-1.0, -4.0, -4.2), 4.0, 45, (0.9, 0.85, 1.0))
    # a small bright panel: the sharp white glint that makes a surface read as glossy candy
    area('Glint', (-2.2, -6.0, 3.4), 0.9, 300, (1.0, 1.0, 1.0))
    return scene


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def area(name, loc, size, energy, color):
    data = bpy.data.lights.new(name, 'AREA')
    data.shape = 'DISK'
    data.size = size
    data.energy = energy
    data.color = color
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    bpy.context.scene.collection.objects.link(obj)
    look_at(obj, (0.0, 0.0, 0.0))
    return obj


# ---------------------------------------------------------------------------------------------
# materials
# ---------------------------------------------------------------------------------------------
def principled(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    return mat, mat.node_tree.nodes['Principled BSDF'], mat.node_tree


def candy(name, color, rough=0.16, coat=1.0, sss=0.0, emit=0.0, spec=0.5, metallic=0.0):
    """A glossy sweet: saturated colour, a clear coat, and optional light bleeding through (sss) for gummies."""
    mat, p, _ = principled(name)
    rgba = (*color, 1.0)
    p.inputs['Base Color'].default_value = rgba
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metallic
    p.inputs['Specular IOR Level'].default_value = spec
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = 0.04
    if sss:
        p.inputs['Subsurface Weight'].default_value = sss
        p.inputs['Subsurface Radius'].default_value = (1.0, 0.6, 0.5)
        p.inputs['Subsurface Scale'].default_value = 0.22
    if emit:
        p.inputs['Emission Color'].default_value = rgba
        p.inputs['Emission Strength'].default_value = emit
    return mat


def ramp_material(name, stops, axis='Z', lo=-1.0, hi=1.0, constant=False, rough=0.16, coat=1.0, sss=0.0, emit=0.0, bump=None):
    """Colour that changes along an object axis. stops = [(position 0..1, (r, g, b)), ...]."""
    mat, p, tree = principled(name)
    nodes, links = tree.nodes, tree.links
    coord = nodes.new('ShaderNodeTexCoord')
    sep = nodes.new('ShaderNodeSeparateXYZ')
    links.new(coord.outputs['Object'], sep.inputs['Vector'])
    rng = nodes.new('ShaderNodeMapRange')
    rng.inputs['From Min'].default_value = lo
    rng.inputs['From Max'].default_value = hi
    links.new(sep.outputs[axis], rng.inputs['Value'])
    ramp = nodes.new('ShaderNodeValToRGB')
    fill_ramp(ramp, stops, constant)
    links.new(rng.outputs['Result'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = 0.04
    if sss:
        p.inputs['Subsurface Weight'].default_value = sss
        p.inputs['Subsurface Radius'].default_value = (1.0, 0.6, 0.5)
        p.inputs['Subsurface Scale'].default_value = 0.2
    if emit:
        links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value = emit
    if bump:
        add_bump(tree, p, *bump)
    return mat


def fill_ramp(ramp, stops, constant=False):
    cr = ramp.color_ramp
    cr.interpolation = 'CONSTANT' if constant else 'LINEAR'
    while len(cr.elements) > 1:
        cr.elements.remove(cr.elements[-1])
    cr.elements[0].position = stops[0][0]
    cr.elements[0].color = (*stops[0][1], 1.0)
    for pos, col in stops[1:]:
        e = cr.elements.new(pos)
        e.color = (*col, 1.0)


def add_bump(tree, p, scale, strength, kind='NOISE'):
    """A fine surface texture (peel pores, sugar): a noise or cell pattern driving the normal."""
    nodes, links = tree.nodes, tree.links
    coord = nodes.new('ShaderNodeTexCoord')
    if kind == 'VORONOI':
        tex = nodes.new('ShaderNodeTexVoronoi')
        tex.inputs['Scale'].default_value = scale
        out = tex.outputs['Distance']
    else:
        tex = nodes.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value = scale
        tex.inputs['Detail'].default_value = 3.0
        out = tex.outputs['Fac']
    links.new(coord.outputs['Object'], tex.inputs['Vector'])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    bump.inputs['Distance'].default_value = 0.05
    links.new(out, bump.inputs['Height'])
    links.new(bump.outputs['Normal'], p.inputs['Normal'])


def with_bump(mat, scale, strength, kind='NOISE'):
    add_bump(mat.node_tree, mat.node_tree.nodes['Principled BSDF'], scale, strength, kind)
    return mat


LEAF = (0.10, 0.62, 0.08)
LEAF_DARK = (0.03, 0.36, 0.05)


def leaf_material(name='Leaf'):
    return ramp_material(name, [(0.0, LEAF_DARK), (0.55, LEAF), (1.0, (0.45, 0.85, 0.12))], axis='X', lo=0.0, hi=1.0, rough=0.3, coat=0.6)


# ---------------------------------------------------------------------------------------------
# shapes
# ---------------------------------------------------------------------------------------------
def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def finish_mesh(obj, subdiv=2, smooth=True):
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    if subdiv:
        m = obj.modifiers.new('Subdiv', 'SUBSURF')
        m.levels = subdiv
        m.render_levels = subdiv
    return obj


def lathe(name, profile, steps=48, subdiv=2):
    """Spins a profile of (radius, height) points around the Z axis."""
    bm = bmesh.new()
    verts = [bm.verts.new((r, 0.0, z)) for r, z in profile]
    edges = [bm.edges.new((verts[i], verts[i + 1])) for i in range(len(verts) - 1)]
    bmesh.ops.spin(bm, geom=verts + edges, cent=(0.0, 0.0, 0.0), axis=(0.0, 0.0, 1.0), angle=2 * PI, steps=steps, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return finish_mesh(link(bpy.data.objects.new(name, me)), subdiv)


def sphere(name, radius=1.0, loc=(0, 0, 0), scale=(1, 1, 1), segments=48, rings=24):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = link(bpy.data.objects.new(name, me))
    obj.location = loc
    obj.scale = scale
    return finish_mesh(obj, 1)


def cylinder(name, radius, depth, loc=(0, 0, 0), rot=(0, 0, 0), segments=32, bevel=0.0, radius2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments, radius1=radius, radius2=radius if radius2 is None else radius2, depth=depth)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = link(bpy.data.objects.new(name, me))
    obj.location = loc
    obj.rotation_euler = rot
    if bevel:
        m = obj.modifiers.new('Bevel', 'BEVEL')
        m.width = bevel
        m.segments = 4
        m.limit_method = 'ANGLE'
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def leaf(name, length=0.7, width=0.3, bend=0.25, fold=0.12, mat=None):
    """A leaf lying along +X from the origin, cupped along its midrib and arched along its length."""
    nu, nv = 14, 6
    bm = bmesh.new()
    grid = []
    for i in range(nu + 1):
        u = i / nu
        half = width * 0.5 * (math.sin(PI * u) ** 0.75) * (1.0 - 0.25 * u) + 0.004
        row = []
        for j in range(nv + 1):
            v = j / nv * 2.0 - 1.0
            x = u * length
            y = v * half
            z = -bend * (u * u) * length + fold * abs(v) * half * 2.0
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = link(bpy.data.objects.new(name, me))
    sol = obj.modifiers.new('Solid', 'SOLIDIFY')
    sol.thickness = 0.035
    finish_mesh(obj, 2)
    obj.data.materials.append(mat or leaf_material())
    return obj


def tube(name, points, radius, mat, taper_end=1.0):
    """A round tube through a list of points (a stem, a stick, a fuse)."""
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 6
    curve.use_fill_caps = True
    sp = curve.splines.new('NURBS')
    sp.points.add(len(points) - 1)
    for i, pt in enumerate(points):
        sp.points[i].co = (*pt, 1.0)
        sp.points[i].radius = 1.0 + (taper_end - 1.0) * i / max(1, len(points) - 1)
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(points))
    obj = link(bpy.data.objects.new(name, curve))
    obj.data.materials.append(mat)
    return obj


def parent_all(name, objs, rot=(0, 0, 0), scale=1.0, loc=(0, 0, 0)):
    root = link(bpy.data.objects.new(name, None))
    for o in objs:
        o.parent = root
    root.rotation_euler = rot
    root.scale = (scale, scale, scale)
    root.location = loc
    return root


# ---------------------------------------------------------------------------------------------
# the symbols
# ---------------------------------------------------------------------------------------------
def build_lemon():
    body = lathe('Lemon', [(0.0, -1.08), (0.07, -1.05), (0.13, -0.97), (0.2, -0.9), (0.44, -0.72), (0.66, -0.4), (0.73, 0.0), (0.66, 0.4), (0.44, 0.72), (0.2, 0.9), (0.14, 0.98), (0.08, 1.05), (0.0, 1.08)])
    m = ramp_material('LemonSkin', [(0.0, (1.0, 0.62, 0.0)), (0.35, (1.0, 0.80, 0.02)), (1.0, (1.0, 0.93, 0.18))], axis='X', lo=-0.9, hi=0.6, rough=0.26, coat=0.75, sss=0.1, bump=(34.0, 0.22))
    body.data.materials.append(m)
    body.rotation_euler = (0.0, PI / 2, 0.0)
    lf = leaf('LemonLeaf', 0.62, 0.34, 0.2, 0.2)
    lf.location = (0.72, -0.12, 0.42)
    lf.rotation_euler = (0.5, -0.55, 0.35)
    lf2 = leaf('LemonLeaf2', 0.42, 0.24, 0.25, 0.2)
    lf2.location = (0.78, -0.05, 0.36)
    lf2.rotation_euler = (0.3, -1.25, -0.2)
    return parent_all('lemon', [body, lf, lf2], rot=(0.0, -0.42, 0.0), scale=1.02)


def build_orange():
    body = sphere('Orange', 0.95, scale=(1.0, 1.0, 0.94))
    m = ramp_material('OrangeSkin', [(0.0, (0.82, 0.13, 0.0)), (0.5, (1.0, 0.27, 0.0)), (1.0, (1.0, 0.4, 0.01))], axis='Z', lo=-0.95, hi=0.8, rough=0.3, coat=0.7, sss=0.08, bump=(42.0, 0.3, 'VORONOI'))
    body.data.materials.append(m)
    calyx = cylinder('Calyx', 0.085, 0.05, loc=(0.0, -0.18, 0.865), rot=(-0.2, 0.0, 0.0), bevel=0.015)
    calyx.data.materials.append(candy('CalyxGreen', LEAF_DARK, rough=0.4, coat=0.3))
    lf = leaf('OrangeLeaf', 0.78, 0.4, 0.3, 0.2)
    lf.location = (0.03, -0.2, 0.88)
    lf.rotation_euler = (0.25, -0.55, 0.5)
    lf2 = leaf('OrangeLeaf2', 0.5, 0.28, 0.32, 0.2)
    lf2.location = (-0.03, -0.2, 0.88)
    lf2.rotation_euler = (0.3, -0.35, 2.5)
    return parent_all('orange', [body, calyx, lf, lf2], scale=1.0, loc=(0.0, 0.0, -0.12))


def build_pear():
    body = lathe('Pear', [(0.0, -0.98), (0.3, -0.97), (0.56, -0.86), (0.72, -0.62), (0.76, -0.34), (0.69, -0.04), (0.52, 0.26), (0.37, 0.5), (0.3, 0.7), (0.24, 0.86), (0.13, 0.97), (0.0, 1.0)])
    m = ramp_material('PearSkin', [(0.0, (0.25, 0.62, 0.02)), (0.5, (0.52, 0.82, 0.04)), (1.0, (0.86, 0.93, 0.12))], axis='Z', lo=-1.0, hi=0.9, rough=0.24, coat=0.85, sss=0.12, bump=(60.0, 0.06))
    body.data.materials.append(m)
    stem = tube('PearStem', [(0.0, 0.0, 0.95), (0.02, 0.0, 1.1), (0.08, 0.0, 1.22), (0.17, -0.02, 1.3)], 0.05, candy('Stem', (0.32, 0.17, 0.05), rough=0.5, coat=0.2), taper_end=0.8)
    lf = leaf('PearLeaf', 0.66, 0.36, 0.35, 0.22)
    lf.location = (0.05, -0.05, 1.05)
    lf.rotation_euler = (0.35, -0.3, 0.25)
    return parent_all('pear', [body, stem, lf], rot=(0.0, 0.2, 0.0), scale=0.93, loc=(-0.08, 0.0, -0.14))


def build_blueberry():
    skin = ramp_material('BerrySkin', [(0.0, (0.02, 0.03, 0.34)), (0.5, (0.04, 0.1, 0.68)), (1.0, (0.18, 0.32, 1.0))], axis='Z', lo=-0.6, hi=0.6, rough=0.3, coat=0.8, sss=0.15)
    crown_mat = candy('BerryCrown', (0.02, 0.03, 0.2), rough=0.45, coat=0.3)
    objs = []
    for i, (loc, tilt) in enumerate([((-0.5, 0.1, -0.33), (0.95, -0.3, 0.0)), ((0.52, 0.12, -0.28), (0.9, 0.4, 0.0)), ((0.02, -0.12, 0.42), (1.05, 0.05, 0.0))]):
        berry = sphere(f'Berry{i}', 0.56, scale=(1.0, 1.0, 0.93))
        berry.data.materials.append(skin)
        # the crown: a small five-pointed ring where the flower was
        parts = [berry]
        ring = lathe(f'Crown{i}', [(0.0, 0.5), (0.1, 0.51), (0.15, 0.56), (0.19, 0.53), (0.21, 0.47), (0.12, 0.44), (0.0, 0.45)], steps=10, subdiv=1)
        ring.data.materials.append(crown_mat)
        parts.append(ring)
        root = parent_all(f'BerryRoot{i}', parts, rot=tilt, loc=loc)
        objs.append(root)
    lf = leaf('BerryLeaf', 0.7, 0.36, 0.3, 0.2)
    lf.location = (0.2, 0.3, 0.55)
    lf.rotation_euler = (0.9, -0.5, 0.5)
    objs.append(lf)
    lf2 = leaf('BerryLeaf2', 0.6, 0.32, 0.3, 0.2)
    lf2.location = (-0.2, 0.3, 0.5)
    lf2.rotation_euler = (0.9, -0.6, 2.6)
    objs.append(lf2)
    return parent_all('blueberry', objs, scale=0.94, loc=(0.0, 0.0, 0.0))


def build_strawberry():
    profile = [(0.0, -1.0), (0.1, -0.98), (0.3, -0.82), (0.55, -0.46), (0.74, -0.04), (0.8, 0.3), (0.72, 0.58), (0.5, 0.76), (0.24, 0.83), (0.0, 0.84)]
    body = lathe('Strawberry', profile)
    m = ramp_material('StrawberrySkin', [(0.0, (0.72, 0.0, 0.04)), (0.55, (0.95, 0.02, 0.07)), (1.0, (1.0, 0.2, 0.16))], axis='Z', lo=-1.0, hi=0.85, rough=0.18, coat=1.0, sss=0.3)
    body.data.materials.append(m)
    # seeds on a golden-angle spiral over the surface, each set into the skin
    seed_mat = candy('Seed', (1.0, 0.84, 0.25), rough=0.3, coat=0.6)
    bm = bmesh.new()
    n = 74
    for i in range(n):
        t = 0.08 + 0.84 * (i + 0.5) / n
        z = -1.0 + 1.84 * t
        r = radius_at(profile, z)
        ang = i * 2.39996
        nx, nz = normal_at(profile, z)
        pos = Vector((r * math.cos(ang), r * math.sin(ang), z))
        normal = Vector((nx * math.cos(ang), nx * math.sin(ang), nz)).normalized()
        mtx = Matrix.Translation(pos + normal * 0.012) @ normal.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Diagonal((0.034, 0.05, 0.02, 1.0))
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1.0, matrix=mtx)
    me = bpy.data.meshes.new('Seeds')
    bm.to_mesh(me)
    bm.free()
    seeds = finish_mesh(link(bpy.data.objects.new('Seeds', me)), 0)
    seeds.data.materials.append(seed_mat)
    objs = [body, seeds]
    cap_mat = leaf_material('Cap')
    for k in range(7):
        a = k / 7 * 2 * PI + 0.2
        lf = leaf(f'Cap{k}', 0.86, 0.36, 0.62, 0.15, mat=cap_mat)
        lf.location = (0.0, 0.0, 0.94)
        lf.rotation_euler = (0.0, 0.0, a)
        objs.append(lf)
    stem = tube('StrawStem', [(0.0, 0.0, 0.9), (0.02, 0.0, 1.06), (0.1, -0.02, 1.2)], 0.045, candy('StemG', LEAF_DARK, rough=0.4, coat=0.3))
    objs.append(stem)
    return parent_all('strawberry', objs, rot=(-0.12, 0.22, 0.0), scale=0.92, loc=(-0.05, 0.0, -0.06))


def radius_at(profile, z):
    for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
        if z0 <= z <= z1:
            k = (z - z0) / (z1 - z0) if z1 != z0 else 0.0
            return r0 + (r1 - r0) * k
    return 0.0


def normal_at(profile, z):
    """The outward normal of a lathe profile at a height, as (radial, vertical)."""
    for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
        if z0 <= z <= z1:
            dr, dz = r1 - r0, z1 - z0
            ln = math.hypot(dr, dz) or 1.0
            return dz / ln, -dr / ln
    return 1.0, 0.0


def build_twist():
    # the sweet lies along X: a striped barrel with a fanned, ruffled wrapper at each end
    stripes = [(0.0, (1.0, 1.0, 1.0)), (0.5, (0.93, 0.02, 0.16))]
    mat, p, tree = principled('TwistStripes')
    nodes, links = tree.nodes, tree.links
    coord = nodes.new('ShaderNodeTexCoord')
    sep = nodes.new('ShaderNodeSeparateXYZ')
    links.new(coord.outputs['Object'], sep.inputs['Vector'])
    # diagonal stripes: the angle around the X axis plus a turn along it
    ang = nodes.new('ShaderNodeMath')
    ang.operation = 'ARCTAN2'
    links.new(sep.outputs['Y'], ang.inputs[0])
    links.new(sep.outputs['Z'], ang.inputs[1])
    twist = nodes.new('ShaderNodeMath')
    twist.operation = 'MULTIPLY_ADD'
    twist.inputs[1].default_value = 2.6
    links.new(sep.outputs['X'], twist.inputs[0])
    links.new(ang.outputs[0], twist.inputs[2])
    frac = nodes.new('ShaderNodeMath')
    frac.operation = 'MULTIPLY_ADD'
    frac.inputs[1].default_value = 5.0 / (2 * PI)
    frac.inputs[2].default_value = 0.5
    links.new(twist.outputs[0], frac.inputs[0])
    wrap = nodes.new('ShaderNodeMath')
    wrap.operation = 'FRACT'
    links.new(frac.outputs[0], wrap.inputs[0])
    ramp = nodes.new('ShaderNodeValToRGB')
    fill_ramp(ramp, stripes, constant=True)
    links.new(wrap.outputs[0], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.12
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Coat Roughness'].default_value = 0.03
    p.inputs['Subsurface Weight'].default_value = 0.15
    p.inputs['Subsurface Radius'].default_value = (1.0, 0.5, 0.5)
    p.inputs['Subsurface Scale'].default_value = 0.1

    body = lathe('TwistBody', [(0.0, -0.62), (0.2, -0.6), (0.38, -0.5), (0.5, -0.3), (0.54, 0.0), (0.5, 0.3), (0.38, 0.5), (0.2, 0.6), (0.0, 0.62)])
    body.rotation_euler = (0.0, PI / 2, 0.0)
    body.data.materials.append(mat)
    objs = [body]
    wrap_mat = ramp_material('Wrapper', [(0.0, (1.0, 0.25, 0.4)), (0.4, (1.0, 0.72, 0.8)), (1.0, (1.0, 1.0, 1.0))], axis='Z', lo=0.0, hi=0.62, rough=0.14, coat=1.0, sss=0.35)
    for side in (-1, 1):
        # a fan: a cone opening outward, its rim waved like twisted cellophane
        bm = bmesh.new()
        seg, rows = 40, 7
        grid = []
        for i in range(rows + 1):
            t = i / rows
            row = []
            for j in range(seg):
                a = j / seg * 2 * PI
                rad = (0.07 + 0.5 * t ** 0.8) * (1.0 + 0.2 * t * math.sin(a * 8))
                z = 0.6 * t + 0.07 * t * math.cos(a * 8)
                row.append(bm.verts.new((rad * math.cos(a), rad * math.sin(a), z)))
            grid.append(row)
        for i in range(rows):
            for j in range(seg):
                bm.faces.new((grid[i][j], grid[i][(j + 1) % seg], grid[i + 1][(j + 1) % seg], grid[i + 1][j]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('Fan')
        bm.to_mesh(me)
        bm.free()
        fan = link(bpy.data.objects.new('Fan', me))
        sol = fan.modifiers.new('Solid', 'SOLIDIFY')
        sol.thickness = 0.03
        finish_mesh(fan, 2)
        fan.data.materials.append(wrap_mat)
        fan.location = (side * 0.56, 0.0, 0.0)
        fan.rotation_euler = (0.0, side * PI / 2, 0.0)
        objs.append(fan)
        knot = sphere('Knot', 0.1, loc=(side * 0.6, 0.0, 0.0), scale=(0.7, 1.0, 1.0))
        knot.data.materials.append(candy('KnotPink', (1.0, 0.3, 0.45), rough=0.2))
        objs.append(knot)
    return parent_all('twist', objs, rot=(0.0, 0.72, 0.0), scale=1.0)


def build_bear():
    # one mesh from overlapping balls, remeshed and smoothed so the limbs flow into the body like a moulded gummy
    balls = [
        ((0.0, 0.0, -0.22), 0.56, (0.92, 0.74, 1.0)),  # body
        ((0.0, -0.03, 0.5), 0.47, (1.0, 0.86, 0.94)),  # head
        ((-0.34, 0.0, 0.9), 0.19, (1.0, 0.7, 1.0)),  # ears
        ((0.34, 0.0, 0.9), 0.19, (1.0, 0.7, 1.0)),
        ((-0.56, -0.12, 0.02), 0.22, (1.15, 0.9, 0.95)),  # arms
        ((0.56, -0.12, 0.02), 0.22, (1.15, 0.9, 0.95)),
        ((-0.3, -0.12, -0.78), 0.27, (0.95, 0.95, 1.0)),  # legs
        ((0.3, -0.12, -0.78), 0.27, (0.95, 0.95, 1.0)),
        ((0.0, -0.4, 0.4), 0.17, (1.1, 0.8, 0.85)),  # muzzle
        ((0.0, -0.36, -0.2), 0.3, (1.0, 0.6, 1.0)),  # belly
    ]
    bm = bmesh.new()
    for loc, rad, sc in balls:
        mtx = Matrix.Translation(loc) @ Matrix.Diagonal((*sc, 1.0))
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=rad, matrix=mtx)
    me = bpy.data.meshes.new('Bear')
    bm.to_mesh(me)
    bm.free()
    bear = link(bpy.data.objects.new('Bear', me))
    rm = bear.modifiers.new('Remesh', 'REMESH')
    rm.mode = 'VOXEL'
    rm.voxel_size = 0.028
    rm.use_smooth_shade = True
    sm = bear.modifiers.new('Smooth', 'SMOOTH')
    sm.factor = 0.9
    sm.iterations = 22
    m = ramp_material('Gummy', [(0.0, (0.0, 0.3, 0.6)), (0.5, (0.0, 0.58, 0.85)), (1.0, (0.1, 0.86, 1.0))], axis='Z', lo=-1.0, hi=1.0, rough=0.1, coat=1.0, sss=0.6, emit=0.03)
    bear.data.materials.append(m)
    objs = [bear]
    dark = candy('BearDark', (0.0, 0.2, 0.42), rough=0.1, coat=1.0, sss=0.4)
    for x in (-0.17, 0.17):
        eye = sphere('Eye', 0.052, loc=(x, -0.44, 0.6))
        eye.data.materials.append(dark)
        objs.append(eye)
    nose = sphere('Nose', 0.062, loc=(0.0, -0.56, 0.43), scale=(1.2, 0.8, 0.85))
    nose.data.materials.append(dark)
    objs.append(nose)
    return parent_all('bear', objs, rot=(0.0, 0.0, 0.0), scale=0.98, loc=(0.0, 0.0, -0.06))


def build_star():
    # a pillowy five-pointed star: a flat star outline, thickened, then rounded by subdivision
    bm = bmesh.new()
    pts = []
    for i in range(10):
        a = PI / 2 + i * PI / 5
        r = 1.12 if i % 2 == 0 else 0.5
        pts.append((r * math.cos(a), r * math.sin(a)))
    depth = 0.26
    front_c = bm.verts.new((0.0, 0.0, depth + 0.3))
    back_c = bm.verts.new((0.0, 0.0, -depth - 0.3))
    front = [bm.verts.new((x * 0.93, y * 0.93, depth)) for x, y in pts]
    back = [bm.verts.new((x * 0.93, y * 0.93, -depth)) for x, y in pts]
    mid = [bm.verts.new((x, y, 0.0)) for x, y in pts]
    for i in range(10):
        j = (i + 1) % 10
        bm.faces.new((front_c, front[i], front[j]))
        bm.faces.new((back_c, back[j], back[i]))
        bm.faces.new((front[i], mid[i], mid[j], front[j]))
        bm.faces.new((mid[i], back[i], back[j], mid[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('Star')
    bm.to_mesh(me)
    bm.free()
    star = finish_mesh(link(bpy.data.objects.new('Star', me)), 3)
    star.rotation_euler = (PI / 2, 0.0, 0.0)
    return star


def build_starcandy():
    star = build_star()
    m = ramp_material('StarViolet', [(0.0, (0.2, 0.02, 0.58)), (0.5, (0.4, 0.07, 0.95)), (1.0, (0.62, 0.28, 1.0))], axis='Y', lo=-1.0, hi=1.0, rough=0.08, coat=1.0, sss=0.12, emit=0.0)
    star.data.materials.append(m)
    return parent_all('star', [star], rot=(0.14, 0.1, 0.0), scale=1.0, loc=(0.0, 0.0, -0.05))


def build_goldstar():
    star = build_star()
    m = ramp_material('StarGold', [(0.0, (1.0, 0.42, 0.0)), (0.5, (1.0, 0.72, 0.05)), (1.0, (1.0, 0.95, 0.4))], axis='Y', lo=-1.0, hi=1.0, rough=0.1, coat=1.0, sss=0.1, emit=0.05)
    star.data.materials.append(m)
    return parent_all('goldstar', [star], rot=(0.1, 0.0, 0.0), scale=1.02, loc=(0.0, 0.0, -0.05))


def build_gumdrop():
    profile = [(0.0, -0.66), (0.5, -0.66), (0.7, -0.64), (0.8, -0.56), (0.83, -0.42), (0.8, -0.16), (0.7, 0.2), (0.55, 0.5), (0.36, 0.7), (0.18, 0.79), (0.0, 0.82)]
    body = lathe('Gumdrop', profile)
    m = ramp_material('GumdropJelly', [(0.0, (0.78, 0.0, 0.3)), (0.5, (1.0, 0.06, 0.48)), (1.0, (1.0, 0.42, 0.7))], axis='Z', lo=-0.7, hi=0.85, rough=0.3, coat=0.6, sss=0.6, emit=0.05, bump=(90.0, 0.3))
    body.data.materials.append(m)
    # the sugar coat: small clear crystals scattered over the skin
    rnd = random.Random(20261213)
    sugar = candy('Sugar', (1.0, 0.9, 0.97), rough=0.05, coat=1.0, emit=0.12)
    bm = bmesh.new()
    count = 0
    while count < 900:
        z = rnd.uniform(-0.6, 0.8)
        r = radius_at(profile, z)
        if rnd.random() > r / 0.83:  # even cover: fewer crystals where the ring is short
            continue
        ang = rnd.uniform(0.0, 2 * PI)
        nx, nz = normal_at(profile, z)
        pos = Vector((r * math.cos(ang), r * math.sin(ang), z))
        normal = Vector((nx * math.cos(ang), nx * math.sin(ang), nz)).normalized()
        size = rnd.uniform(0.008, 0.019)
        rot = Euler((rnd.uniform(0, PI), rnd.uniform(0, PI), rnd.uniform(0, PI))).to_matrix().to_4x4()
        mtx = Matrix.Translation(pos + normal * size * 0.4) @ rot @ Matrix.Diagonal((size, size, size, 1.0))
        bmesh.ops.create_cube(bm, size=2.0, matrix=mtx)
        count += 1
    me = bpy.data.meshes.new('SugarCrystals')
    bm.to_mesh(me)
    bm.free()
    crystals = link(bpy.data.objects.new('SugarCrystals', me))
    crystals.data.materials.append(sugar)
    return parent_all('gumdrop', [body, crystals], rot=(-0.1, 0.0, 0.0), scale=1.12, loc=(0.0, 0.0, -0.1))


RAINBOW = [(0.9, 0.02, 0.08), (1.0, 0.32, 0.0), (1.0, 0.78, 0.0), (0.08, 0.7, 0.08), (0.0, 0.42, 0.95), (0.36, 0.08, 0.9), (1.0, 0.1, 0.5)]


def build_lollipop():
    # the sweet: a thick disc facing the camera, with a pinwheel of colour spiralling out from its middle
    mat, p, tree = principled('Swirl')
    nodes, links = tree.nodes, tree.links
    coord = nodes.new('ShaderNodeTexCoord')
    sep = nodes.new('ShaderNodeSeparateXYZ')
    links.new(coord.outputs['Object'], sep.inputs['Vector'])
    ang = nodes.new('ShaderNodeMath')
    ang.operation = 'ARCTAN2'
    links.new(sep.outputs['Y'], ang.inputs[0])
    links.new(sep.outputs['X'], ang.inputs[1])
    length = nodes.new('ShaderNodeVectorMath')
    length.operation = 'LENGTH'
    flat = nodes.new('ShaderNodeCombineXYZ')
    links.new(sep.outputs['X'], flat.inputs['X'])
    links.new(sep.outputs['Y'], flat.inputs['Y'])
    links.new(flat.outputs['Vector'], length.inputs[0])
    turn = nodes.new('ShaderNodeMath')
    turn.operation = 'MULTIPLY_ADD'  # the angle, plus a turn that grows with the distance from the middle
    turn.inputs[1].default_value = 5.2
    links.new(length.outputs['Value'], turn.inputs[0])
    links.new(ang.outputs[0], turn.inputs[2])
    norm = nodes.new('ShaderNodeMath')
    norm.operation = 'MULTIPLY_ADD'
    norm.inputs[1].default_value = 1.0 / (2 * PI)
    norm.inputs[2].default_value = 0.5
    links.new(turn.outputs[0], norm.inputs[0])
    wrap = nodes.new('ShaderNodeMath')
    wrap.operation = 'FRACT'
    links.new(norm.outputs[0], wrap.inputs[0])
    ramp = nodes.new('ShaderNodeValToRGB')
    bands = [(1.0, 0.03, 0.36), (1.0, 1.0, 1.0), (0.0, 0.55, 0.95), (1.0, 1.0, 1.0), (1.0, 0.7, 0.0), (1.0, 1.0, 1.0)]
    fill_ramp(ramp, [(i / len(bands), c) for i, c in enumerate(bands)], constant=True)
    links.new(wrap.outputs[0], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.07
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Coat Roughness'].default_value = 0.02
    p.inputs['Subsurface Weight'].default_value = 0.2
    p.inputs['Subsurface Radius'].default_value = (1.0, 0.6, 0.6)
    p.inputs['Subsurface Scale'].default_value = 0.1
    links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 0.04

    disc = lathe('Disc', [(0.0, -0.17), (0.6, -0.17), (0.78, -0.13), (0.86, 0.0), (0.78, 0.13), (0.6, 0.17), (0.0, 0.2)], steps=64)
    disc.data.materials.append(mat)
    disc.rotation_euler = (-PI / 2, 0.0, 0.0)
    disc.location = (0.0, 0.0, 0.3)
    white = candy('Stick', (1.0, 1.0, 1.0), rough=0.2, coat=0.8)
    stick = cylinder('Stick', 0.07, 1.05, loc=(0.0, 0.08, -0.9), bevel=0.03)
    stick.data.materials.append(white)
    # a ribbon bow where the stick meets the sweet
    bow_mat = candy('Bow', (1.0, 0.1, 0.42), rough=0.18, coat=1.0, sss=0.2)
    objs = [disc, stick]
    for side in (-1, 1):
        loop = sphere('BowLoop', 0.2, loc=(side * 0.24, -0.1, -0.52), scale=(1.25, 0.55, 0.75))
        loop.rotation_euler = (0.0, side * -0.45, 0.0)
        loop.data.materials.append(bow_mat)
        objs.append(loop)
        tail = leaf('BowTail', 0.42, 0.2, 0.3, 0.1, mat=bow_mat)
        tail.location = (side * 0.04, -0.12, -0.56)
        tail.rotation_euler = (PI / 2, 0.0, -PI / 2 + side * 0.5)
        objs.append(tail)
    knot = sphere('BowKnot', 0.11, loc=(0.0, -0.14, -0.52))
    knot.data.materials.append(bow_mat)
    objs.append(knot)
    return parent_all('lollipop', objs, rot=(0.0, 0.3, 0.0), scale=0.98, loc=(0.1, 0.0, 0.12))


def build_bomb():
    ball = sphere('Bomb', 0.86, segments=64, rings=32)
    stops = []
    n = 9
    for i in range(n):
        stops.append((i / n, RAINBOW[i % len(RAINBOW)]))
    m = ramp_material('BombBands', stops, axis='Z', lo=-0.86, hi=0.86, constant=True, rough=0.06, coat=1.0, sss=0.1, emit=0.03)
    ball.data.materials.append(m)
    ball.rotation_euler = (0.25, 0.55, 0.0)
    dark = candy('Cap', (0.16, 0.04, 0.3), rough=0.25, coat=0.8)
    cap = cylinder('Cap', 0.26, 0.2, loc=(0.42, -0.2, 0.74), rot=(-0.24, 0.5, 0.0), bevel=0.04)
    cap.data.materials.append(dark)
    rope = candy('Fuse', (0.96, 0.82, 0.55), rough=0.6, coat=0.1)
    fuse = tube('Fuse', [(0.46, -0.22, 0.8), (0.56, -0.26, 1.0), (0.72, -0.28, 1.12), (0.9, -0.3, 1.1), (1.0, -0.3, 0.98)], 0.045, rope)
    # the spark: a small bright star at the end of the fuse
    spark_mat = candy('Spark', (1.0, 0.9, 0.3), rough=0.3, coat=0.0, emit=9.0)
    objs = [ball, cap, fuse]
    for k in range(4):
        ray = sphere('Ray', 0.05, loc=(1.0, -0.32, 0.98), scale=(4.2, 0.8, 0.8))
        ray.rotation_euler = (0.0, k * PI / 4, 0.0)
        ray.data.materials.append(spark_mat)
        objs.append(ray)
    return parent_all('bomb', objs, scale=0.98, loc=(-0.12, 0.0, -0.14))


BUILDERS = {
    'gumdrop': build_gumdrop,
    'star': build_starcandy,
    'bear': build_bear,
    'twist': build_twist,
    'strawberry': build_strawberry,
    'blueberry': build_blueberry,
    'pear': build_pear,
    'orange': build_orange,
    'lemon': build_lemon,
    'lollipop': build_lollipop,
    'bomb': build_bomb,
    'goldstar': build_goldstar,
}

# The renders run only when Blender is given this file: tools/assets/gumdropfalls-scene.py imports it for the builders and the light rig.
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, build in BUILDERS.items():
        if ONLY and name not in ONLY:
            continue
        scene = reset()
        build()
        scene.render.filepath = os.path.join(OUT, name + '.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', name)
