# The nine small slots' scenery (art lane, 2026-12-14): one modeled and rendered diorama per game, the way Gumdrop Falls has its candy valley.
# The owner asked for "the same visual quality as the candy game" and "diversity is key", so each slot stands in a world of its own:
#   vegas    Triple Seven    a showroom stage: red velvet curtains, a marquee of bulbs, a polished stage
#   neon     Nudge Reels     a synthwave night: a striped sun, wire-frame mountains, a glowing grid, palms
#   royal    Wild Triple     a palace hall: marble floor, fluted columns, drapes, a gold chandelier
#   saloon   Bell Bonus      a frontier saloon: plank walls, louvered doors, lanterns, barrels, a bottle shelf
#   cosmos   Star Double     deep space: a nebula, a banded ringed planet, a cratered moon, rocks, a rocket
#   deepsea  Two Reel        the sea floor: coral, weed, fish, bubbles, a treasure chest and rays of light
#   emerald  Lucky Five      green hills under a rainbow, a pot of gold, clover and daisies
#   blossom  Cherry Scatter  a cherry-blossom dusk: a mountain, a torii gate, blossoming trees, paper lanterns, a pond
#   forge    Cluster Pop     a volcano: cracked obsidian lit by lava, spikes of black glass, embers and smoke
# Every model is built here from primitives and rendered with Cycles. Original work: nothing is traced or imported.
#
# Run from the repo root (Blender 4.0, apt: blender; no denoiser in this build, so the PNGs are rendered with enough samples):
#   blender -b --python tools/assets/slot-scenes.py -- <out dir> [--only vegas,neon,...] [--samples 96] [--percent 100]
# `--percent 30 --samples 16` is a quick look. The PNGs are raw renders: tools/assets/slot-scenes-finish.py writes the web copies.
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = os.path.abspath(argv[0] if argv and not argv[0].startswith('--') else 'slot-scenes-raw')
ONLY = [s for s in arg('--only', '').split(',') if s]
SAMPLES = int(arg('--samples', 96))
PERCENT = int(arg('--percent', 100))
W, H = 1000, 667
PI = math.pi


# ---------------------------------------------------------------------------------------------
# set-up, materials, primitives
# ---------------------------------------------------------------------------------------------
def srgb(hexcolor):
    """'#rrggbb' to a linear (r, g, b), which is what the shaders take."""
    h = hexcolor.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def reset(world=('#101018', 0.3), lens=36, cam=(0.0, -13.0, 3.0), target=(0.0, 0.0, 2.3), glare=True, fog=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device = 'CPU'
    cy.samples = SAMPLES
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.012
    cy.max_bounces = 5
    cy.diffuse_bounces = 3
    cy.glossy_bounces = 4
    cy.transmission_bounces = 6
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.sample_clamp_indirect = 3.0
    cy.sample_clamp_direct = 20.0
    cy.use_denoising = False
    cy.pixel_filter_type = 'BLACKMAN_HARRIS'
    sc.render.film_transparent = False
    sc.render.resolution_x = W
    sc.render.resolution_y = H
    sc.render.resolution_percentage = PERCENT
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.view_settings.view_transform = 'Filmic'
    sc.view_settings.look = 'Medium High Contrast'
    cd = bpy.data.cameras.new('Cam')
    cd.lens = lens
    ob = bpy.data.objects.new('Cam', cd)
    ob.location = cam
    look_at(ob, target)
    sc.collection.objects.link(ob)
    sc.camera = ob
    w = bpy.data.worlds.new('World')
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (*srgb(world[0]), 1.0)
    bg.inputs['Strength'].default_value = world[1]
    sc.world = w
    if glare:
        sc.use_nodes = True
        t = sc.node_tree
        for n in list(t.nodes):
            t.nodes.remove(n)
        rl = t.nodes.new('CompositorNodeRLayers')
        gl = t.nodes.new('CompositorNodeGlare')
        gl.glare_type = 'FOG_GLOW'
        gl.quality = 'MEDIUM'
        gl.threshold = 1.2
        gl.size = 7
        gl.mix = -0.4
        co = t.nodes.new('CompositorNodeComposite')
        t.links.new(rl.outputs['Image'], gl.inputs['Image'])
        t.links.new(gl.outputs['Image'], co.inputs['Image'])
    if fog:
        # depth haze: the farther a pixel, the more of the fog colour (a cheap, noise-free stand-in for water or mist)
        sc.view_layers[0].use_pass_z = True
        sc.use_nodes = True
        t = sc.node_tree
        for n in list(t.nodes):
            t.nodes.remove(n)
        rl = t.nodes.new('CompositorNodeRLayers')
        mr = t.nodes.new('CompositorNodeMapRange')
        mr.inputs['From Min'].default_value = fog[1]
        mr.inputs['From Max'].default_value = fog[2]
        mr.inputs['To Min'].default_value = 0.0
        mr.inputs['To Max'].default_value = fog[3]
        mr.use_clamp = True
        mx = t.nodes.new('CompositorNodeMixRGB')
        mx.inputs[2].default_value = (*srgb(fog[0]), 1.0)
        co = t.nodes.new('CompositorNodeComposite')
        t.links.new(rl.outputs['Depth'], mr.inputs['Value'])
        t.links.new(mr.outputs['Value'], mx.inputs['Fac'])
        t.links.new(rl.outputs['Image'], mx.inputs[1])
        t.links.new(mx.outputs['Image'], co.inputs['Image'])
    random.seed(7)
    return sc


def look_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def mat(name, color, rough=0.5, metal=0.0, emit=0.0, coat=0.0, sheen=0.0, trans=0.0, ior=1.45, alpha=1.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*srgb(color), 1.0)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Specular IOR Level'].default_value = spec
    if emit:
        p.inputs['Emission Color'].default_value = (*srgb(color), 1.0)
        p.inputs['Emission Strength'].default_value = emit
    if coat:
        p.inputs['Coat Weight'].default_value = coat
        p.inputs['Coat Roughness'].default_value = 0.05
    if sheen:
        p.inputs['Sheen Weight'].default_value = sheen
        p.inputs['Sheen Roughness'].default_value = 0.4
    if trans:
        p.inputs['Transmission Weight'].default_value = trans
        p.inputs['IOR'].default_value = ior
    p.inputs['Alpha'].default_value = alpha
    return m


def glow(name, color, strength=8.0):
    """A pure light-emitting surface (bulbs, neon, lava, flames)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    e = t.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*srgb(color), 1.0)
    e.inputs['Strength'].default_value = strength
    o = t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(e.outputs[0], o.inputs['Surface'])
    return m


def haze(name, color, opacity=0.1, strength=2.0, fade=None):
    """A see-through glowing sheet or cone: a light ray or a halo. `fade=(z_lo, z_hi)` thins it toward z_lo (the far end of a beam that starts at z_hi)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    e = t.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*srgb(color), 1.0)
    e.inputs['Strength'].default_value = strength
    tr = t.nodes.new('ShaderNodeBsdfTransparent')
    mx = t.nodes.new('ShaderNodeMixShader')
    mx.inputs['Fac'].default_value = opacity
    if fade:
        co = t.nodes.new('ShaderNodeTexCoord')
        sp = t.nodes.new('ShaderNodeSeparateXYZ')
        mr = t.nodes.new('ShaderNodeMapRange')
        mr.inputs['From Min'].default_value = fade[0]
        mr.inputs['From Max'].default_value = fade[1]
        mr.inputs['To Min'].default_value = 0.0
        mr.inputs['To Max'].default_value = opacity
        t.links.new(co.outputs['Object'], sp.inputs['Vector'])
        t.links.new(sp.outputs['Z'], mr.inputs['Value'])
        t.links.new(mr.outputs['Result'], mx.inputs['Fac'])
    o = t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(tr.outputs[0], mx.inputs[1])
    t.links.new(e.outputs[0], mx.inputs[2])
    t.links.new(mx.outputs[0], o.inputs['Surface'])
    m.blend_method = 'BLEND'
    return m


def noise_bump(m, scale=40.0, strength=0.3, kind='NOISE'):
    """Roughens a material's surface (wood grain, rock, sand, hide)."""
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    tex = t.nodes.new('ShaderNodeTexNoise' if kind == 'NOISE' else 'ShaderNodeTexVoronoi')
    tex.inputs['Scale'].default_value = scale
    if kind == 'NOISE':
        tex.inputs['Detail'].default_value = 8.0
    bump = t.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    t.links.new(tex.outputs['Fac'] if kind == 'NOISE' else tex.outputs['Distance'], bump.inputs['Height'])
    t.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


def color_noise(m, a, b, scale=6.0, detail=6.0):
    """Mottles the base colour between two colours (hills, weathered wood, stone)."""
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    tex = t.nodes.new('ShaderNodeTexNoise')
    tex.inputs['Scale'].default_value = scale
    tex.inputs['Detail'].default_value = detail
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*srgb(a), 1.0)
    ramp.color_ramp.elements[1].color = (*srgb(b), 1.0)
    t.links.new(tex.outputs['Fac'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    return m


def ramp_z(m, stops, lo, hi, emit=0.0, axis='Z'):
    """Colour that changes with height (a sun, a sky dome, a banded planet). stops = [(0..1, '#hex'), ...]."""
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    co = t.nodes.new('ShaderNodeTexCoord')
    sep = t.nodes.new('ShaderNodeSeparateXYZ')
    mp = t.nodes.new('ShaderNodeMapRange')
    mp.inputs['From Min'].default_value = lo
    mp.inputs['From Max'].default_value = hi
    ramp = t.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    while len(el) < len(stops):
        el.new(0.5)
    for e, (pos, c) in zip(el, stops):
        e.position = pos
        e.color = (*srgb(c), 1.0)
    t.links.new(co.outputs['Object'], sep.inputs['Vector'])
    t.links.new(sep.outputs[axis], mp.inputs['Value'])
    t.links.new(mp.outputs['Result'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    if emit:
        t.links.new(ramp.outputs['Color'], p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value = emit
    return m


def put(obj, m, loc, scale, rot, smooth=True):
    obj.location = loc
    obj.scale = scale
    obj.rotation_euler = tuple(math.radians(a) for a in rot)
    if m is not None:
        obj.data.materials.append(m)
    if smooth and obj.type == 'MESH':
        for poly in obj.data.polygons:
            poly.use_smooth = True
    return obj


def box(m, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = put(bpy.context.object, m, loc, scale, rot, smooth=False)
    if bevel:
        b = o.modifiers.new('Bevel', 'BEVEL')
        b.width = bevel
        b.segments = 3
    return o


def ball(m, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), seg=32, ring=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=1)
    return put(bpy.context.object, m, loc, scale, rot)


def rock(m, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), rough=0.35, sub=3):
    """A lumpy stone: an icosphere pushed about by clouds."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1)
    o = put(bpy.context.object, m, loc, scale, rot)
    tex = bpy.data.textures.new('rk', 'CLOUDS')
    tex.noise_scale = 0.9
    d = o.modifiers.new('D', 'DISPLACE')
    d.texture = tex
    d.strength = rough
    return o


def cyl(m, loc=(0, 0, 0), r=1.0, h=1.0, rot=(0, 0, 0), r2=None, seg=32, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return put(bpy.context.object, m, loc, scale, rot)


def torus(m, loc=(0, 0, 0), major=1.0, minor=0.1, rot=(0, 0, 0), scale=(1, 1, 1), seg=64, mseg=16):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=seg, minor_segments=mseg)
    return put(bpy.context.object, m, loc, scale, rot)


def plane(m, loc=(0, 0, 0), size=1.0, rot=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_plane_add(size=size)
    return put(bpy.context.object, m, loc, scale, rot, smooth=False)


def lathe(m, profile, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), steps=40, subdiv=1):
    """Spins a profile of (radius, height) points about Z (lanterns, bottles, pots, barrels, vases)."""
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0.0, z)) for r, z in profile]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * PI, steps=steps, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('lathe')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('lathe', me)
    bpy.context.scene.collection.objects.link(o)
    put(o, m, loc, scale, rot)
    if subdiv:
        s = o.modifiers.new('S', 'SUBSURF')
        s.levels = subdiv
        s.render_levels = subdiv
    return o


def tube(m, pts, r, taper=1.0, res=6):
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = r
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    sp = cu.splines.new('NURBS')
    sp.points.add(len(pts) - 1)
    for i, pt in enumerate(pts):
        sp.points[i].co = (*pt, 1.0)
        sp.points[i].radius = 1.0 + (taper - 1.0) * i / max(1, len(pts) - 1)
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(pts))
    o = bpy.data.objects.new('tube', cu)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def grid_cloth(m, x0, x1, z0, z1, y_of, nx=60, nz=30):
    """A hanging sheet (a curtain, a drape): y_of(x, z) says how far each point hangs from the wall."""
    bm = bmesh.new()
    g = [[bm.verts.new((x0 + (x1 - x0) * i / nx, y_of(x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz), z0 + (z1 - z0) * j / nz)) for j in range(nz + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(nz):
            bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('cloth')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('cloth', me)
    bpy.context.scene.collection.objects.link(o)
    for poly in me.polygons:
        poly.use_smooth = True
    o.data.materials.append(m)
    return o


def light(kind, loc, energy, color='#ffffff', size=2.0, target=None, spot=0.9, blend=0.4):
    d = bpy.data.lights.new('L', kind)
    d.energy = energy
    d.color = srgb(color)
    if kind == 'AREA':
        d.size = size
    if kind == 'POINT':
        d.shadow_soft_size = size
    if kind == 'SPOT':
        d.spot_size = spot
        d.spot_blend = blend
        d.shadow_soft_size = size
    o = bpy.data.objects.new('L', d)
    o.location = loc
    bpy.context.scene.collection.objects.link(o)
    if target is not None:
        look_at(o, target)
    return o


def sun(rot, energy, color='#ffffff'):
    d = bpy.data.lights.new('Sun', 'SUN')
    d.energy = energy
    d.color = srgb(color)
    o = bpy.data.objects.new('Sun', d)
    o.rotation_euler = tuple(math.radians(a) for a in rot)
    bpy.context.scene.collection.objects.link(o)
    return o


def scatter(n, fn):
    for i in range(n):
        fn(i)


# ---------------------------------------------------------------------------------------------
# 1. vegas: a showroom stage
# ---------------------------------------------------------------------------------------------
def scene_vegas():
    reset(world=('#1a0508', 0.15), lens=34, cam=(0, -13.5, 3.2), target=(0, 0, 2.6))
    floor = mat('Stage', '#150608', rough=0.12, coat=0.6)
    color_noise(floor, '#0e0305', '#2a0a10', 3.0)
    plane(floor, (0, 2, 0), 40)
    # a gold stripe at the lip of the stage and a checkered runway
    box(mat('GoldLip', '#e8b020', rough=0.25, metal=1.0), (0, -3.6, 0.07), (13, 0.18, 0.14))
    wall = mat('Wall', '#4a0810', rough=0.8)
    color_noise(wall, '#3a060c', '#5a0c14', 2.0)
    plane(wall, (0, 7.5, 4), 40, rot=(90, 0, 0))
    # velvet curtains: folds that deepen toward the floor, swept back at the middle
    velvet = mat('Velvet', '#a30f22', rough=0.75, sheen=1.0)
    for side in (-1, 1):
        x_in, x_out = (2.6, 7.4)

        def hang(x, z, side=side):
            u = (abs(x) - x_in) / (x_out - x_in)
            return 3.0 + 0.32 * math.sin(abs(x) * 5.4 + z * 0.15) * (0.5 + 0.5 * (1 - z / 9.0)) + 0.5 * (1 - u) ** 2
        o = grid_cloth(velvet, side * x_in, side * x_out, 0.0, 9.0, hang, nx=90, nz=24)
        if side < 0:
            o.scale = (1, 1, 1)
    # the gold valance and tassels
    gold = mat('Gold', '#e9b324', rough=0.22, metal=1.0)
    box(gold, (0, 2.45, 8.3), (15, 0.5, 0.5), bevel=0.08)
    for i in range(-14, 15):
        x = i * 0.5
        cyl(gold, (x, 2.42, 7.85), 0.12, 0.5, r2=0.02, rot=(0, 0, 0), seg=12)
        ball(gold, (x, 2.42, 8.12), (0.1, 0.1, 0.1), seg=12, ring=8)
    # marquee: two arcs of bulbs and a light strip along the stage lip
    bulb = glow('Bulb', '#ffe9a0', 45)
    for i in range(0, 61):
        a = PI * i / 60
        x, z = 6.4 * math.cos(a), 2.4 + 5.6 * math.sin(a)
        ball(bulb, (x, 2.2, z), (0.17, 0.17, 0.17), seg=12, ring=8)
        ball(bulb, (x * 0.93, 2.2, 2.4 + (z - 2.4) * 0.93), (0.1, 0.1, 0.1), seg=10, ring=6)
    for i in range(-18, 19):
        ball(bulb, (i * 0.36, -3.6, 0.35), (0.1, 0.1, 0.1), seg=10, ring=6)
    # spotlight pools and rays
    ray = haze('Ray', '#ffd890', 0.05, 4, fade=(-4.6, 4.6))
    for x, rz in ((-4.4, -12), (4.4, 12), (0.0, 0)):
        cyl(ray, (x * 0.55, 2.4, 4.4), 2.4, 9.2, r2=0.25, rot=(0, rz, 0), seg=40)
        light('SPOT', (x * 0.4, 0.5, 9.5), 2600, '#ffd9a0', 0.4, target=(x * 0.6, 0.5, 0), spot=0.55, blend=0.6)
    light('AREA', (0, -8, 6), 600, '#ffe8d0', 8, target=(0, 0, 2))
    # confetti and stars on the stage
    for i in range(46):
        c = random.choice(['#ffd23f', '#ff3b5c', '#ffffff', '#ffb02e', '#e8253c'])
        ball(glow('Conf', c, 3), (random.uniform(-6, 6), random.uniform(-1, 3.5), random.uniform(0.3, 7.5)), (0.11, 0.04, 0.07), rot=[random.uniform(0, 180)] * 3, seg=8, ring=4)


# ---------------------------------------------------------------------------------------------
# 2. neon: a synthwave night
# ---------------------------------------------------------------------------------------------
def scene_neon():
    reset(world=('#07021c', 0.25), lens=30, cam=(0, -12, 2.2), target=(0, 0, 2.7))
    dark = mat('Night', '#0a0330', rough=0.12, metal=0.0, coat=1.0)
    plane(dark, (0, 20, 0), 120)
    cy_, mg_ = glow('GridC', '#18f0ff', 9), glow('GridM', '#ff2bd6', 9)
    # the floor grid: lines that converge to the horizon
    for i in range(-24, 25):
        box(mg_ if i % 2 == 0 else cy_, (i * 1.1, 14, 0.015), (0.03, 60, 0.02))
    for j in range(0, 36):
        d = -4 + j * j * 0.07 + j * 0.5
        box(cy_ if j % 2 == 0 else mg_, (0, d, 0.015), (60, 0.03 + j * 0.002, 0.02))
    # the sun: a disc that fades from yellow to magenta, with dark bars cut across the lower half
    sun_m = mat('Sun', '#ffd23f', rough=1, emit=7)
    ramp_z(sun_m, [(0.0, '#ff2bd6'), (0.55, '#ff6a4a'), (1.0, '#ffe45a')], -7, 7, emit=7, axis='Y')
    bpy.ops.mesh.primitive_circle_add(vertices=96, radius=7, fill_type='NGON')
    s = put(bpy.context.object, sun_m, (0, 44, 5.3), (1, 1, 1), (90, 0, 0), smooth=False)
    bar = mat('Bar', '#0a0330', rough=1)
    for k in range(7):
        h = 0.18 + k * 0.11
        box(bar, (0, 43.5, 5.3 - 1.1 - k * 0.78), (16, 0.2, h))
    # wire-frame mountains: a dark solid under a glowing wire
    wire_c = glow('Wire', '#18f0ff', 14)
    solid = mat('MtnSolid', '#150548', rough=0.6)
    for x, h, r in ((-17, 7.5, 7), (-8.5, 5, 6), (9.5, 6, 6.5), (18, 8.5, 8), (1, 3.4, 5)):
        for scale_, m in ((1.0, solid), (1.01, wire_c)):
            bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r * scale_, radius2=0.0, depth=h * scale_)
            o = put(bpy.context.object, m, (x, 34, h / 2), (1.5, 0.5, 1), (0, 0, 17), smooth=False)
            if m is wire_c:
                w = o.modifiers.new('W', 'WIREFRAME')
                w.thickness = 0.12
                w.use_replace = True
    # palms: black fronds with a magenta rim
    palm = mat('Palm', '#0b0224', rough=0.5)
    for side, bend in ((-1, 0.8), (1, -0.8)):
        base = (side * 6.0, 4.0, 0.0)
        pts = [(base[0], base[1], 0), (base[0] + bend * 0.15, base[1], 1.8), (base[0] + bend * 0.6, base[1], 3.5), (base[0] + bend * 1.5, base[1], 5.0), (base[0] + bend * 2.6, base[1], 5.7)]
        tube(palm, pts, 0.2, 0.55)
        top = Vector(pts[-1])
        for a in range(0, 360, 36):
            r = math.radians(a)
            tip = top + Vector((math.cos(r) * 2.1, math.sin(r) * 0.4, -0.9 - 0.4 * abs(math.sin(r))))
            mid = top + Vector((math.cos(r) * 1.0, math.sin(r) * 0.2, 0.35))
            tube(palm, [tuple(top), tuple(mid), tuple(tip)], 0.075, 0.2)
    # a rim light from the sun, stars, and an arcade cabinet's glow
    light('AREA', (0, 30, 6), 9000, '#ff4fd8', 10, target=(0, 0, 2))
    light('AREA', (0, -9, 3), 260, '#68c8ff', 6, target=(0, 0, 2))
    for i in range(80):
        ball(glow('Star', '#ffffff', 40), (random.uniform(-40, 40), 50, random.uniform(7, 30)), (0.09, 0.09, 0.09), seg=6, ring=4)


# ---------------------------------------------------------------------------------------------
# 3. royal: a palace hall
# ---------------------------------------------------------------------------------------------
def scene_royal():
    reset(world=('#1a0a10', 0.2), lens=32, cam=(0, -13, 3.3), target=(0, 0, 2.8))
    marble = mat('Marble', '#f2ead8', rough=0.06, coat=1.0)
    # a black-and-white chequerboard, built from tiles
    dark = mat('MarbleD', '#17100f', rough=0.06, coat=1.0)
    for i in range(-10, 11):
        for j in range(-4, 12):
            plane(marble if (i + j) % 2 == 0 else dark, (i * 1.4, j * 1.4, 0), 1.4)
    wall = mat('Wall', '#6a1226', rough=0.7, sheen=0.6)
    color_noise(wall, '#55101f', '#7a1a30', 8.0)
    plane(wall, (0, 10, 4.5), 40, rot=(90, 0, 0))
    gold = mat('Gold', '#e6b02c', rough=0.2, metal=1.0)
    for z in (0.7, 5.3, 8.7):
        box(gold, (0, 9.9, z), (30, 0.2, 0.22), bevel=0.04)
    for x in range(-6, 7, 2):
        for z0, z1 in ((0.9, 5.1), (5.5, 8.5)):
            for xx in (x - 0.8, x + 0.8):
                box(gold, (xx, 9.9, (z0 + z1) / 2), (0.1, 0.1, z1 - z0))
            box(gold, (x, 9.9, z0), (1.7, 0.1, 0.1))
            box(gold, (x, 9.9, z1), (1.7, 0.1, 0.1))
    # fluted columns with capitals and bases
    stone = mat('Stone', '#efe5d0', rough=0.25, coat=0.4)
    for x, y, s in ((-5.4, 1.8, 1.0), (5.4, 1.8, 1.0), (-8.0, 5.0, 0.85), (8.0, 5.0, 0.85), (-3.0, 6.5, 0.7), (3.0, 6.5, 0.7)):
        h = 9.0 * s
        cyl(stone, (x, y, h / 2), 0.55 * s, h, seg=24)
        for k in range(12):
            a = 2 * PI * k / 12
            cyl(mat('Flute', '#d8cdb4', rough=0.4), (x + math.cos(a) * 0.55 * s, y + math.sin(a) * 0.55 * s, h / 2), 0.07 * s, h * 0.96, seg=8)
        box(stone, (x, y, 0.22 * s), (1.5 * s, 1.5 * s, 0.44 * s), bevel=0.05)
        box(gold, (x, y, h + 0.15 * s), (1.6 * s, 1.6 * s, 0.3 * s), bevel=0.06)
        box(stone, (x, y, h - 0.15 * s), (1.35 * s, 1.35 * s, 0.35 * s), bevel=0.05)
    # velvet swags hanging between the near columns
    velvet = mat('Velvet', '#8d1230', rough=0.7, sheen=1.0)
    for x0, x1, zt in ((-5.4, -2.5, 8.6), (2.5, 5.4, 8.6)):
        grid_cloth(velvet, x0, x1, zt - 2.6, zt, lambda x, z, x0=x0, x1=x1, zt=zt: 1.8 + 0.25 * math.sin((x - x0) * 6.0) + 0.4 * (1 - (z - (zt - 2.6)) / 2.6) * math.sin(PI * (x - x0) / (x1 - x0)), nx=50, nz=14)
    # the chandelier: rings, arms, candles with flames
    flame = glow('Flame', '#ffd990', 60)
    cp = (0.0, 3.2, 7.4)
    torus(gold, cp, 1.5, 0.08, rot=(90, 0, 0), scale=(1, 1, 1))
    torus(gold, (cp[0], cp[1], cp[2] - 0.6), 1.0, 0.07, rot=(90, 0, 0))
    tube(gold, [(0, 3.2, 10), (0, 3.2, 8.8), (0, 3.2, 7.6)], 0.05)
    for k in range(12):
        a = 2 * PI * k / 12
        x, z = cp[0] + math.cos(a) * 1.5, cp[2] + math.sin(a) * 1.5 * 0.0
        cyl(mat('Candle', '#fff3d6', rough=0.6), (x, cp[1] + math.sin(a) * 1.5, cp[2] + 0.22), 0.07, 0.4, seg=10)
        ball(flame, (x, cp[1] + math.sin(a) * 1.5, cp[2] + 0.55), (0.07, 0.07, 0.13), seg=10, ring=6)
    for k in range(8):
        a = 2 * PI * k / 8
        ball(mat('Crystal', '#ffffff', rough=0.0, trans=1.0, ior=1.5), (cp[0] + math.cos(a), cp[1] + math.sin(a), cp[2] - 1.0), (0.08, 0.08, 0.22), seg=12, ring=8)
    light('POINT', (0, 2.8, 7.6), 2200, '#ffd9a0', 0.4)
    light('AREA', (0, -9, 6), 700, '#ffeedd', 9, target=(0, 0, 2))
    # a red carpet runner
    plane(mat('Carpet', '#a3122c', rough=0.9, sheen=1.0), (0, 3, 0.02), 1, scale=(3.4, 30, 1))
    plane(gold, (0, 3, 0.03), 1, scale=(0.08, 30, 1))


# ---------------------------------------------------------------------------------------------
# 4. saloon: a frontier saloon
# ---------------------------------------------------------------------------------------------
def scene_saloon():
    reset(world=('#1a0e06', 0.2), lens=32, cam=(0, -13, 3.0), target=(0, 0, 2.6))
    wood = mat('Wood', '#7a4a22', rough=0.55)
    color_noise(wood, '#5a3416', '#8a5a2c', 14.0, 3.0)
    noise_bump(wood, 40.0, 0.06)
    dark_wood = mat('DarkWood', '#3e2410', rough=0.6)
    color_noise(dark_wood, '#2e1a0a', '#4a2c14', 14.0, 3.0)
    for i in range(-10, 11):
        box(wood if i % 2 else dark_wood, (i * 1.0, 8.0, 4.5), (0.96, 0.4, 9.2 + random.uniform(-0.05, 0.05)))
    for j in range(0, 16):
        box(dark_wood if j % 2 else wood, (0, -2 + j * 0.9, -0.02), (22, 0.88, 0.1))
    brass = mat('Brass', '#d9a53a', rough=0.28, metal=1.0)
    # rails and beams
    box(dark_wood, (0, 7.6, 8.7), (22, 0.7, 0.7), bevel=0.05)
    box(dark_wood, (-6.6, 7.6, 4.5), (0.7, 0.7, 9.4), bevel=0.05)
    box(dark_wood, (6.6, 7.6, 4.5), (0.7, 0.7, 9.4), bevel=0.05)
    # a shelf of bottles
    box(dark_wood, (0, 7.2, 4.6), (9, 0.6, 0.18), bevel=0.03)
    for i in range(-8, 9):
        c = random.choice([('#2a8a3a', 0.0), ('#c47a10', 0.0), ('#7a1818', 0.0), ('#1a5a9a', 0.0)])
        bm = mat('Bottle', c[0], rough=0.04, trans=0.85, ior=1.5)
        lathe(bm, [(0.0, 0.0), (0.22, 0.0), (0.24, 0.6), (0.2, 0.9), (0.09, 1.1), (0.09, 1.5), (0.11, 1.55), (0.0, 1.55)], (i * 0.5, 7.1, 4.7), (1, 1, 1))
    # the sheriff's star over the shelf
    bm_ = bmesh.new()
    pts = []
    for k in range(10):
        a = PI / 2 + PI * k / 5
        r = 1.0 if k % 2 == 0 else 0.45
        pts.append(bm_.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
    bm_.faces.new(pts)
    me = bpy.data.meshes.new('star')
    bm_.to_mesh(me)
    bm_.free()
    st = bpy.data.objects.new('star', me)
    bpy.context.scene.collection.objects.link(st)
    sol = st.modifiers.new('S', 'SOLIDIFY')
    sol.thickness = 0.12
    bv = st.modifiers.new('B', 'BEVEL')
    bv.width = 0.03
    st.location = (0, 7.0, 6.9)
    st.scale = (1.0, 1.0, 1.0)
    st.data.materials.append(brass)
    for k in range(5):
        a = PI / 2 + 2 * PI * k / 5
        ball(brass, (math.cos(a), 7.0, 6.9 + math.sin(a)), (0.1, 0.1, 0.1), seg=12, ring=8)
    # louvered swing doors at both edges
    for side in (-1, 1):
        cx = side * 5.3
        box(dark_wood, (cx, 5.6, 2.2), (2.9, 0.18, 0.18))
        box(dark_wood, (cx, 5.6, 4.9), (2.9, 0.18, 0.18))
        for xx in (cx - 1.4, cx + 1.4):
            box(dark_wood, (xx, 5.6, 3.55), (0.2, 0.2, 2.9))
        for k in range(11):
            box(wood, (cx, 5.5, 2.45 + k * 0.23), (2.7, 0.06, 0.2), rot=(-28, 0, 0))
    # lanterns on chains, each lighting the room
    glass = glow('Lamp', '#ffb347', 30)
    for x, z in ((-3.6, 7.0), (3.6, 7.0), (0.0, 7.9)):
        tube(brass, [(x, 4.6, 9.8), (x, 4.6, z + 0.8)], 0.03)
        lathe(brass, [(0.0, 0.0), (0.3, 0.0), (0.34, 0.1), (0.2, 0.15), (0.0, 0.15)], (x, 4.6, z - 0.5))
        cyl(glass, (x, 4.6, z), 0.26, 0.55, seg=16)
        cyl(brass, (x, 4.6, z + 0.38), 0.3, 0.12, r2=0.06, seg=16)
        light('POINT', (x, 4.0, z), 4200, '#ffb050', 0.3)
    # barrels and crates in the corners
    barrel_m = mat('Barrel', '#6a4220', rough=0.6)
    color_noise(barrel_m, '#4a2c12', '#7c5028', 20.0)
    iron = mat('Iron', '#2a2a2e', rough=0.4, metal=1.0)
    for x, y, s in ((-5.6, 1.0, 1.1), (5.9, 0.4, 1.2), (-4.2, 3.0, 0.9)):
        lathe(barrel_m, [(0.0, 0.0), (0.55, 0.0), (0.68, 0.45), (0.72, 0.9), (0.68, 1.35), (0.55, 1.8), (0.0, 1.8)], (x, y, 0), (s, s, s))
        for hz in (0.25, 0.7, 1.1, 1.55):
            r = 0.54 + 0.17 * math.sin(PI * hz / 1.8) ** 1.2 * 1.0
            torus(iron, (x, y, hz * s), r * s, 0.03 * s, seg=48, mseg=8)
    for x, y, z in ((6.4, 2.3, 0.45), (5.6, 2.2, 0.45), (6.0, 2.3, 1.35)):
        box(wood, (x, y, z), (0.9, 0.9, 0.9), bevel=0.03)
    light('AREA', (0, -8, 6), 1400, '#ffe0b8', 10, target=(0, 0, 2))


# ---------------------------------------------------------------------------------------------
# 5. cosmos: deep space
# ---------------------------------------------------------------------------------------------
def scene_cosmos():
    sc = reset(world=('#000000', 1.0), lens=32, cam=(0, -13, 2.6), target=(0, 0, 3.0))
    # the world: a nebula of coloured clouds, with a thin dusting of stars
    t = sc.world.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    co = t.nodes.new('ShaderNodeTexCoord')
    mp = t.nodes.new('ShaderNodeMapping')
    n1 = t.nodes.new('ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 1.1
    n1.inputs['Detail'].default_value = 10.0
    n1.inputs['Distortion'].default_value = 1.2
    r1 = t.nodes.new('ShaderNodeValToRGB')
    el = r1.color_ramp.elements
    el[0].position, el[0].color = 0.38, (*srgb('#06041c'), 1)
    el[1].position, el[1].color = 0.75, (*srgb('#8a3cf0'), 1)
    el.new(0.55)
    el[1].color = (*srgb('#2a1a8a'), 1)
    n2 = t.nodes.new('ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 0.8
    n2.inputs['Detail'].default_value = 8.0
    r2 = t.nodes.new('ShaderNodeValToRGB')
    r2.color_ramp.elements[0].position = 0.5
    r2.color_ramp.elements[0].color = (0, 0, 0, 1)
    r2.color_ramp.elements[1].position = 0.78
    r2.color_ramp.elements[1].color = (*srgb('#ff4fa0'), 1)
    add = t.nodes.new('ShaderNodeMixRGB')
    add.blend_type = 'ADD'
    add.inputs['Fac'].default_value = 1.0
    st_n = t.nodes.new('ShaderNodeTexNoise')
    st_n.inputs['Scale'].default_value = 520.0
    st_n.inputs['Detail'].default_value = 0.0
    st_r = t.nodes.new('ShaderNodeValToRGB')
    st_r.color_ramp.elements[0].position = 0.855
    st_r.color_ramp.elements[0].color = (0, 0, 0, 1)
    st_r.color_ramp.elements[1].position = 0.875
    st_r.color_ramp.elements[1].color = (1, 1, 1, 1)
    sm = t.nodes.new('ShaderNodeMath')
    sm.operation = 'MULTIPLY'
    sm.inputs[1].default_value = 9.0
    add2 = t.nodes.new('ShaderNodeMixRGB')
    add2.blend_type = 'ADD'
    add2.inputs['Fac'].default_value = 1.0
    bg = t.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 0.9
    out = t.nodes.new('ShaderNodeOutputWorld')
    L = t.links.new
    L(co.outputs['Generated'], mp.inputs['Vector'])
    L(mp.outputs['Vector'], n1.inputs['Vector'])
    L(mp.outputs['Vector'], n2.inputs['Vector'])
    L(mp.outputs['Vector'], st_n.inputs['Vector'])
    L(n1.outputs['Fac'], r1.inputs['Fac'])
    L(n2.outputs['Fac'], r2.inputs['Fac'])
    L(r1.outputs['Color'], add.inputs['Color1'])
    L(r2.outputs['Color'], add.inputs['Color2'])
    L(st_n.outputs['Fac'], st_r.inputs['Fac'])
    L(st_r.outputs['Color'], sm.inputs[0])
    L(add.outputs['Color'], add2.inputs['Color1'])
    L(sm.outputs[0], add2.inputs['Color2'])
    L(add2.outputs['Color'], bg.inputs['Color'])
    L(bg.outputs[0], out.inputs['Surface'])
    # the planet: bands, a ring, an atmosphere
    pl = mat('Planet', '#e0a060', rough=0.7)
    ramp_z(pl, [(0.0, '#7a3a2a'), (0.2, '#e8a868'), (0.4, '#f6d8a0'), (0.6, '#c8703a'), (0.8, '#f0c488'), (1.0, '#8a4a2a')], -3, 3)
    noise_bump(pl, 8.0, 0.05)
    ball(pl, (-3.6, 9, 5.2), (3.2, 3.2, 3.2), seg=64, ring=32)
    ring_m = mat('Ring', '#e8d4b0', rough=0.6)
    ramp_z(ring_m, [(0.0, '#c8a878'), (0.5, '#f0e0c0'), (1.0, '#b08858')], -1, 1)
    for r_, w, c in ((4.5, 0.42, '#e8d4b0'), (5.25, 0.22, '#c8a878'), (5.75, 0.1, '#f0e0c0')):
        torus(mat('RingB', c, rough=0.6), (-3.6, 9, 5.2), r_, w, rot=(72, 0, -14), scale=(1, 1, 0.05), seg=140, mseg=12)
    ball(haze('Atmo', '#ffb070', 0.18, 3), (-3.6, 9, 5.2), (3.45, 3.45, 3.45), seg=48, ring=24)
    # the moon
    moon = mat('Moon', '#b9bcc8', rough=0.85)
    noise_bump(moon, 6.0, 0.9, kind='VORONOI')
    ball(moon, (4.6, 6, 1.1), (1.5, 1.5, 1.5), seg=48, ring=24)
    # drifting rocks
    rm = mat('Rock', '#6e6a78', rough=0.9)
    noise_bump(rm, 14.0, 0.6)
    for x, y, z, s in ((-6, 3, 0.8, 0.5), (6.3, 2.4, 5.6, 0.4), (1.5, 4.5, 6.2, 0.3), (-1.8, 5, -0.3, 0.45), (-6.8, 6, 3.4, 0.35), (3.0, 3.2, 0.2, 0.3)):
        rock(rm, (x, y, z), (s * 1.3, s, s * 0.9), rot=(random.uniform(0, 90), random.uniform(0, 90), 0), rough=0.35 * s * 2)
    # a little rocket on a tilt
    white, red, blue = mat('RWhite', '#f4f4f8', rough=0.25, coat=0.6), mat('RRed', '#e8283c', rough=0.3, coat=0.6), mat('RBlue', '#58c8ff', rough=0.05, trans=0.6)
    rx = (5.2, 1.0, 3.8)
    body = lathe(white, [(0.0, -0.9), (0.4, -0.9), (0.5, -0.3), (0.5, 0.6), (0.34, 1.1), (0.0, 1.5)], rx, (1, 1, 1), rot=(0, 28, 18))
    nose = lathe(red, [(0.0, 1.5), (0.34, 1.1), (0.2, 1.48), (0.0, 1.78)], rx, (1, 1, 1), rot=(0, 28, 18))
    for k in range(3):
        a = k * 120
        box(red, rx, (0.08, 0.7, 0.8), rot=(0, 28, 18 + a), bevel=0.02).location = Vector(rx) + Vector((0, 0, -0.55)).copy()
    ball(blue, (rx[0] + 0.16, rx[1] - 0.45, rx[2] + 0.2), (0.2, 0.2, 0.2))
    ball(glow('Jet', '#ffb347', 20), (rx[0] - 0.45, rx[1] + 0.3, rx[2] - 1.0), (0.22, 0.22, 0.6), rot=(0, 28, 18))
    # the sun that lights it all
    sun((55, 0, -35), 4.2, '#fff0dc')
    light('AREA', (-8, -6, 4), 380, '#8a9aff', 8, target=(0, 4, 3))


# ---------------------------------------------------------------------------------------------
# 6. deepsea: the sea floor
# ---------------------------------------------------------------------------------------------
def scene_deepsea():
    sc = reset(world=('#0c6a86', 1.0), lens=32, cam=(0, -13, 2.8), target=(0, 0, 3.0), glare=False, fog=('#2ab0c4', 10.0, 34.0, 0.72))
    # water: a world gradient and a haze that thickens with distance
    t = sc.world.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    co = t.nodes.new('ShaderNodeTexCoord')
    sp = t.nodes.new('ShaderNodeSeparateXYZ')
    mr = t.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -0.3
    mr.inputs['From Max'].default_value = 0.7
    rp = t.nodes.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].color = (*srgb('#0a5a78'), 1)
    rp.color_ramp.elements[1].color = (*srgb('#6fe6e0'), 1)
    bg = t.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 1.6
    out = t.nodes.new('ShaderNodeOutputWorld')
    L = t.links.new
    L(co.outputs['Window'], sp.inputs['Vector'])
    L(co.outputs['Generated'], sp.inputs['Vector'])
    L(sp.outputs['Z'], mr.inputs['Value'])
    L(mr.outputs['Result'], rp.inputs['Fac'])
    L(rp.outputs['Color'], bg.inputs['Color'])
    L(bg.outputs[0], out.inputs['Surface'])
    sand = mat('Sand', '#e8d29a', rough=0.95)
    color_noise(sand, '#d8c084', '#f2e0b0', 5.0)
    noise_bump(sand, 60.0, 0.6)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=160, size=60)
    fl = put(bpy.context.object, sand, (0, 12, 0), (1, 1, 1), (0, 0, 0))
    tx = bpy.data.textures.new('dune', 'CLOUDS')
    tx.noise_scale = 1.6
    d = fl.modifiers.new('D', 'DISPLACE')
    d.texture = tx
    d.strength = 0.5
    # corals
    cols = ['#ff7a3c', '#ff5a8a', '#b45af0', '#ffd23f', '#ff4a4a']
    for k in range(16):
        c = mat('Coral', random.choice(cols), rough=0.5, coat=0.3)
        noise_bump(c, 30.0, 0.5, kind='VORONOI')
        x = random.choice([-1, 1]) * random.uniform(2.4, 7.0)
        y = random.uniform(-2.0, 5.0)
        kind = random.choice(['brain', 'tube', 'fan', 'tube'])
        s = random.uniform(1.0, 1.9)
        if kind == 'brain':
            ball(c, (x, y, 0.45 * s), (0.9 * s, 0.9 * s, 0.6 * s))
        elif kind == 'tube':
            for q in range(5):
                a = random.uniform(0, 2 * PI)
                cyl(c, (x + math.cos(a) * 0.25 * s, y + math.sin(a) * 0.25 * s, 0.9 * s), 0.13 * s, random.uniform(1.0, 2.0) * s, r2=0.17 * s, seg=14)
        else:
            bpy.ops.mesh.primitive_circle_add(vertices=40, radius=1, fill_type='NGON')
            o = put(bpy.context.object, c, (x, y, 1.1 * s), (s * 1.1, 0.12, s * 1.3), (90, 0, random.uniform(-20, 20)))
    # weed
    green = mat('Weed', '#2fa85a', rough=0.5, coat=0.3)
    for k in range(16):
        x = random.choice([-1, 1]) * random.uniform(2.0, 7.5)
        y = random.uniform(-1.0, 6.0)
        h = random.uniform(2.5, 6.0)
        tube(green, [(x, y, 0), (x + random.uniform(-0.3, 0.3), y, h * 0.35), (x + random.uniform(-0.6, 0.6), y, h * 0.7), (x + random.uniform(-0.6, 0.6), y, h)], 0.07, 0.3)
    # rays of light from the surface
    ray = haze('Ray', '#d8fff4', 0.05, 4, fade=(-6.5, 6.5))
    for x, rz in ((-5, -16), (-1.5, -8), (2.5, 6), (6, 14)):
        cyl(ray, (x, 9.5, 5.0), 2.2, 13.0, r2=0.6, rot=(0, rz, 0), seg=24)
    sun((52, 0, -10), 9.0, '#f0fff8')
    light('AREA', (0, -8, 7), 900, '#c8fff0', 9, target=(0, 2, 1))
    # bubbles and fish
    glass = mat('Bubble', '#ffffff', rough=0.0, trans=1.0, ior=1.1)
    for k in range(46):
        r = random.choice([0.06, 0.08, 0.12, 0.2, 0.34])
        ball(glass, (random.uniform(-6.5, 6.5), random.uniform(-2, 6), random.uniform(0.6, 7.5)), (r, r, r), seg=20, ring=12)
    for x, y, z, c, s, flip in ((-4.4, 2.0, 4.6, '#ff8a2a', 1.0, 1), (4.0, 3.0, 5.4, '#2a8aff', 0.9, -1), (-1.2, 5.0, 6.6, '#ffd23f', 0.8, 1), (5.6, 1.0, 2.8, '#ff5a8a', 0.7, -1), (-5.8, 4.0, 2.2, '#2adca0', 0.75, 1)):
        fm = mat('Fish', c, rough=0.25, coat=1.0)
        ball(fm, (x, y, z), (0.7 * s, 0.22 * s, 0.38 * s), seg=32, ring=16)
        cyl(fm, (x - flip * 0.78 * s, y, z), 0.32 * s, 0.5 * s, r2=0.02, rot=(0, 90 * flip, 0), seg=3)
        ball(mat('Eye', '#ffffff', rough=0.1), (x + flip * 0.4 * s, y - 0.17 * s, z + 0.07 * s), (0.1 * s, 0.05 * s, 0.1 * s), seg=12, ring=8)
        ball(mat('Pupil', '#000000', rough=0.1), (x + flip * 0.43 * s, y - 0.2 * s, z + 0.07 * s), (0.05 * s, 0.03 * s, 0.05 * s), seg=8, ring=6)
        box(mat('Stripe', '#ffffff', rough=0.3), (x + flip * 0.1 * s, y - 0.01, z), (0.09 * s, 0.46 * s, 0.7 * s), rot=(0, 0, 0))
    # a treasure chest spilling gold
    wood = mat('Chest', '#7a4a22', rough=0.55)
    color_noise(wood, '#5a3416', '#8a5a2c', 14.0)
    gold = mat('Gold', '#f0b82a', rough=0.2, metal=1.0)
    box(wood, (0.2, 1.0, 0.55), (2.0, 1.2, 1.1), bevel=0.05)
    cyl(wood, (0.2, 1.0, 1.1), 0.6, 2.0, rot=(0, 90, 0), seg=24, scale=(1, 1, 1.0))
    box(gold, (0.2, 0.38, 0.55), (2.06, 0.06, 0.2))
    for k in range(34):
        ball(gold, (random.uniform(-0.6, 1.2), random.uniform(-0.6, 0.9), random.uniform(0.1, 0.9)), (0.18, 0.18, 0.04), rot=(random.uniform(0, 60), random.uniform(0, 60), 0), seg=14, ring=6)


# ---------------------------------------------------------------------------------------------
# 7. emerald: green hills under a rainbow
# ---------------------------------------------------------------------------------------------
def scene_emerald():
    sc = reset(world=('#a8d8ff', 1.0), lens=30, cam=(0, -13, 2.6), target=(0, 0, 3.2), glare=False)
    t = sc.world.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    co = t.nodes.new('ShaderNodeTexCoord')
    sp = t.nodes.new('ShaderNodeSeparateXYZ')
    mr = t.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -0.1
    mr.inputs['From Max'].default_value = 0.65
    rp = t.nodes.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].color = (*srgb('#fff4d8'), 1)
    rp.color_ramp.elements[1].color = (*srgb('#4aa6f0'), 1)
    bg = t.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 1.15
    out = t.nodes.new('ShaderNodeOutputWorld')
    L = t.links.new
    L(co.outputs['Generated'], sp.inputs['Vector'])
    L(sp.outputs['Z'], mr.inputs['Value'])
    L(mr.outputs['Result'], rp.inputs['Fac'])
    L(rp.outputs['Color'], bg.inputs['Color'])
    L(bg.outputs[0], out.inputs['Surface'])
    # hills, layered
    for x, y, z, sx, sy, sz, c1, c2 in ((0, 24, -4.0, 20, 6, 8.0, '#2b8a46', '#3fae5c'), (-9, 14, -3.0, 9, 5, 5.5, '#2f9d4a', '#46b862'), (10, 15, -3.4, 9, 5, 6.0, '#1f7d38', '#34a050'), (-3, 5.5, -1.4, 8, 3.6, 2.4, '#3fb85a', '#5ad278'), (7.5, 4.5, -1.6, 6, 3.4, 2.6, '#2f9d4a', '#4cc068'), (-8.5, 2.5, -1.2, 5.5, 2.6, 1.9, '#2a8a3e', '#3fae56')):
        g = mat('Hill', c1, rough=0.9, sheen=0.6)
        color_noise(g, c1, c2, 6.0, 6.0)
        noise_bump(g, 260.0, 0.4)
        ball(g, (x, y, z), (sx, sy, sz), seg=64, ring=32)
    # a rainbow: seven arcs
    for i, c in enumerate(['#e8283c', '#ff8a1c', '#ffd62a', '#38b84a', '#2a8ae8', '#4a3ad8', '#a43ad0']):
        torus(mat('Rb', c, rough=0.4, emit=0.5), (0, 18, -2.0), 8.6 - i * 0.34, 0.2, rot=(90, 0, 0), scale=(1.0, 1.0, 0.18), seg=96, mseg=12)
    # clouds
    cloud = mat('Cloud', '#ffffff', rough=1.0, sheen=0.4)
    for cx, cz, s in ((-6.2, 7.0, 1.0), (6.4, 7.4, 1.15), (0.5, 8.2, 0.7)):
        for dx, dz, r in ((0, 0, 1.0), (0.9, -0.1, 0.8), (-0.9, -0.1, 0.8), (0.4, 0.5, 0.7), (-0.4, 0.45, 0.7)):
            ball(cloud, (cx + dx * s, 8.0, cz + dz * s), (r * s, r * s * 0.8, r * s * 0.7))
    # a pot of gold
    pot = mat('Pot', '#1a1a20', rough=0.3, metal=0.9)
    lathe(pot, [(0.0, 0.0), (0.4, 0.0), (0.75, 0.3), (0.85, 0.7), (0.7, 1.0), (0.78, 1.08), (0.7, 1.12), (0.0, 1.12)], (4.6, 0.6, 0.0), (1, 1, 1))
    gold = mat('Gold', '#ffc82a', rough=0.18, metal=1.0)
    for k in range(60):
        a = random.uniform(0, 2 * PI)
        r = random.uniform(0, 0.62) ** 0.8
        cyl(gold, (4.6 + math.cos(a) * r, 0.6 + math.sin(a) * r, 1.1 + random.uniform(0, 0.38) * (1 - r)), 0.15, 0.04, rot=(random.uniform(-40, 40), random.uniform(-40, 40), 0), seg=20)
    for k in range(8):
        cyl(gold, (4.6 + random.uniform(-1.4, 1.2), random.uniform(-1.0, 0.0), 0.05), 0.15, 0.04, rot=(random.uniform(-10, 10), random.uniform(-10, 10), 0), seg=20)
    # clover and daisies along the front
    leafm = mat('Clover', '#27a155', rough=0.4, coat=0.5)
    for k in range(9):
        x, y = random.uniform(-7, 6), random.uniform(-3.5, -1.0)
        for q in range(3):
            a = 120 * q + 20
            for sgn in (-1, 1):
                ball(leafm, (x + math.cos(math.radians(a)) * 0.28 + sgn * 0.07 * math.sin(math.radians(a)), y + math.sin(math.radians(a)) * 0.28, 0.12), (0.14, 0.14, 0.03), rot=(0, 0, a + sgn * 28), seg=16, ring=8)
        tube(leafm, [(x, y, 0.1), (x + 0.1, y, 0.04), (x + 0.2, y, 0.0)], 0.012)
    petal, cent = mat('Petal', '#ffffff', rough=0.5), mat('Cent', '#ffcc22', rough=0.4)
    for k in range(8):
        x, y = random.uniform(-7, 7), random.uniform(-3.6, -0.6)
        h = random.uniform(0.5, 0.9)
        tube(leafm, [(x, y, 0), (x + 0.05, y, h * 0.5), (x, y, h)], 0.02)
        for q in range(10):
            a = 36 * q
            ball(petal, (x + math.cos(math.radians(a)) * 0.15, y - 0.02, h + math.sin(math.radians(a)) * 0.15), (0.1, 0.02, 0.05), rot=(0, -a, 0), seg=12, ring=6)
        ball(cent, (x, y - 0.04, h), (0.07, 0.04, 0.07), seg=12, ring=8)
    sun((50, 0, -30), 3.4, '#fff2d0')


# ---------------------------------------------------------------------------------------------
# 8. blossom: a cherry-blossom dusk
# ---------------------------------------------------------------------------------------------
def scene_blossom():
    sc = reset(world=('#ffc8d8', 1.0), lens=30, cam=(0, -13, 2.8), target=(0, 0, 3.4))
    t = sc.world.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    co = t.nodes.new('ShaderNodeTexCoord')
    sp = t.nodes.new('ShaderNodeSeparateXYZ')
    mr = t.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -0.05
    mr.inputs['From Max'].default_value = 0.7
    rp = t.nodes.new('ShaderNodeValToRGB')
    el = rp.color_ramp.elements
    el[0].color = (*srgb('#ffd8a8'), 1)
    el[1].color = (*srgb('#7a4aa8'), 1)
    el.new(0.4)
    el[1].color = (*srgb('#ff9ab8'), 1)
    bg = t.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 1.0
    out = t.nodes.new('ShaderNodeOutputWorld')
    L = t.links.new
    L(co.outputs['Generated'], sp.inputs['Vector'])
    L(sp.outputs['Z'], mr.inputs['Value'])
    L(mr.outputs['Result'], rp.inputs['Fac'])
    L(rp.outputs['Color'], bg.inputs['Color'])
    L(bg.outputs[0], out.inputs['Surface'])
    # the sun and Mount Fuji-like peak
    bpy.ops.mesh.primitive_circle_add(vertices=96, radius=5, fill_type='NGON')
    put(bpy.context.object, glow('Sun', '#fff0e0', 5.0), (3.0, 60, 7.0), (1, 1, 1), (90, 0, 0), smooth=False)
    mt = mat('Mtn', '#8a78b8', rough=0.9)
    ramp_z(mt, [(0.0, '#6a5aa0'), (0.72, '#9a88c8'), (0.8, '#ffffff')], -4.3, 4.3)
    cyl(mt, (-3.0, 48, 4.2), 18, 8.6, r2=1.0, seg=64)
    cyl(mat('Mtn2', '#7468a8', rough=0.9), (13, 42, 2.4), 12, 5.0, r2=0.6, seg=48)
    # water in front, with petals floating on it
    water = mat('Pond', '#ffc0d4', rough=0.02, coat=1.0)
    plane(water, (0, 2.0, -0.05), 50)
    stone = mat('Stone', '#8a8494', rough=0.8)
    for x, y in ((-5.2, -1.8), (-3.6, -2.5), (4.8, -2.0), (6.2, -1.2)):
        ball(stone, (x, y, 0.0), (0.6, 0.45, 0.2))
    pet = glow('PetalF', '#ffd8e4', 1.2)
    for k in range(70):
        ball(mat('Petal', '#ffe0ea', rough=0.5), (random.uniform(-8, 8), random.uniform(-3.5, 5.0), 0.02), (0.1, 0.06, 0.012), rot=(0, 0, random.uniform(0, 180)), seg=10, ring=6)
    # a torii gate
    red = mat('Torii', '#d8261c', rough=0.35, coat=0.5)
    blk = mat('ToriiBlk', '#1a1414', rough=0.4)
    for x in (-1.5, 1.5):
        cyl(red, (x + 2.0 * 0, 7, 2.6), 0.3, 5.2, seg=24)
        cyl(blk, (x, 7, 0.1), 0.38, 0.3, seg=24)
    box(red, (0, 7, 4.3), (4.6, 0.4, 0.28))
    box(blk, (0, 7, 5.35), (6.2, 0.55, 0.32), rot=(0, 0, 0))
    box(blk, (-3.0, 7, 5.5), (0.9, 0.55, 0.3), rot=(0, 18, 0))
    box(blk, (3.0, 7, 5.5), (0.9, 0.55, 0.3), rot=(0, -18, 0))
    box(red, (0, 7, 5.0), (5.4, 0.45, 0.3))
    box(red, (0, 7, 5.15), (0.35, 0.45, 0.9))
    # two cherry trees at the edges: bark, branches and clouds of blossom
    bark = mat('Bark', '#3a2418', rough=0.9)
    noise_bump(bark, 30.0, 0.7)
    bl1, bl2 = mat('Blossom', '#ffb7cc', rough=0.7), mat('Blossom2', '#ffd9e4', rough=0.7)
    for side in (-1, 1):
        bx = side * 6.2
        tube(bark, [(bx, 2.0, -0.3), (bx - side * 0.2, 2.0, 1.6), (bx - side * 0.9, 2.0, 3.0), (bx - side * 1.8, 2.0, 4.0)], 0.3, 0.45)
        tube(bark, [(bx - side * 0.5, 2.0, 2.4), (bx - side * 1.9, 2.0, 3.6), (bx - side * 3.1, 2.0, 4.8)], 0.12, 0.4)
        tube(bark, [(bx - side * 0.9, 2.0, 3.0), (bx + side * 0.2, 2.0, 4.2), (bx + side * 0.6, 2.0, 5.5)], 0.1, 0.4)
        for k in range(48):
            cx = bx - side * random.uniform(0.0, 3.6)
            cz = random.uniform(3.8, 8.2)
            r = random.uniform(0.35, 0.8)
            ball(bl1 if k % 3 else bl2, (cx, 1.7 + random.uniform(-0.4, 0.6), cz), (r, r * 0.8, r * 0.85), seg=16, ring=10)
    for k in range(90):
        ball(mat('PetalA', random.choice(['#ffd0dc', '#ffffff', '#ffb0c4']), rough=0.5), (random.uniform(-7.5, 7.5), random.uniform(-2, 4), random.uniform(0.5, 8.5)), (0.1, 0.06, 0.012), rot=[random.uniform(0, 180) for _ in range(3)], seg=10, ring=6)
    # paper lanterns
    for x, z in ((-2.9, 7.4), (2.9, 7.4), (0.0, 8.2)):
        tube(blk, [(x, 3.4, 10), (x, 3.4, z + 0.8)], 0.02)
        lathe(glow('Lantern', '#ff6a3a', 7), [(0.0, -0.5), (0.3, -0.45), (0.46, 0.0), (0.3, 0.45), (0.0, 0.5)], (x, 3.4, z), (1, 1, 1.0))
        cyl(blk, (x, 3.4, z + 0.52), 0.2, 0.08, seg=20)
        cyl(blk, (x, 3.4, z - 0.52), 0.2, 0.08, seg=20)
    sun((62, 0, 22), 3.2, '#ffd8c8')
    light('AREA', (0, -8, 6), 260, '#ffe4ee', 9, target=(0, 2, 2))


# ---------------------------------------------------------------------------------------------
# 9. forge: a volcano
# ---------------------------------------------------------------------------------------------
def lava_rock(name, scale=3.0, vein=0.06, emit=14.0):
    """Black glass cut by glowing cracks: a cell texture's edges, hot where the cells meet."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    vo = t.nodes.new('ShaderNodeTexVoronoi')
    vo.voronoi_dimensions = '2D'
    vo.feature = 'DISTANCE_TO_EDGE'
    vo.inputs['Scale'].default_value = scale
    uvc = t.nodes.new('ShaderNodeTexCoord')
    t.links.new(uvc.outputs['UV'], vo.inputs['Vector'])
    vo.inputs['Randomness'].default_value = 1.0
    mp = t.nodes.new('ShaderNodeMapRange')
    mp.inputs['From Min'].default_value = 0.0
    mp.inputs['From Max'].default_value = vein
    mp.inputs['To Min'].default_value = 1.0
    mp.inputs['To Max'].default_value = 0.0
    mp.clamp = True
    # warm the crack: yellow at the core, red at the edge
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].color = (*srgb('#ff7a10'), 1)
    ramp.color_ramp.elements[1].position = 0.75
    em = t.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = emit
    pr = t.nodes.new('ShaderNodeBsdfPrincipled')
    pr.inputs['Base Color'].default_value = (*srgb('#120c0c'), 1)
    pr.inputs['Roughness'].default_value = 0.22
    pr.inputs['Coat Weight'].default_value = 0.8
    bump = t.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.5
    nz = t.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 8.0
    nz.inputs['Detail'].default_value = 8.0
    mix = t.nodes.new('ShaderNodeMixShader')
    out = t.nodes.new('ShaderNodeOutputMaterial')
    L = t.links.new
    L(vo.outputs['Distance'], mp.inputs['Value'])
    L(mp.outputs['Result'], ramp.inputs['Fac'])
    L(ramp.outputs['Color'], em.inputs['Color'])
    L(mp.outputs['Result'], mix.inputs['Fac'])
    L(pr.outputs[0], mix.inputs[1])
    L(em.outputs[0], mix.inputs[2])
    L(nz.outputs['Fac'], bump.inputs['Height'])
    L(bump.outputs['Normal'], pr.inputs['Normal'])
    L(mix.outputs[0], out.inputs['Surface'])
    return m


def scene_forge():
    reset(world=('#240604', 0.5), lens=30, cam=(0, -13, 2.4), target=(0, 0, 3.0))
    ground = lava_rock('Ground', 16.0, 0.05, 10)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=120, y_subdivisions=120, size=60)
    g = put(bpy.context.object, ground, (0, 18, 0), (1, 1, 1), (0, 0, 0))
    tx = bpy.data.textures.new('gr', 'CLOUDS')
    tx.noise_scale = 1.2
    d = g.modifiers.new('D', 'DISPLACE')
    d.texture = tx
    d.strength = 0.35
    # the volcano, veined with lava, with a glowing crater
    vm = lava_rock('Volcano', 22.0, 0.05, 9)
    cyl(vm, (0, 30, 6.5), 17, 13.0, r2=3.6, seg=96)
    ball(glow('Crater', '#ffb040', 30), (0, 30, 12.6), (3.9, 3.9, 0.7), seg=40, ring=10)
    # smoke over the crater, lit from below
    smoke = mat('Smoke', '#40302e', rough=1.0, emit=0.15)
    for k in range(18):
        r = random.uniform(1.4, 3.0)
        ball(smoke, (random.uniform(-3, 3), 30 + random.uniform(-1, 2), 13.5 + k * 0.5 + random.uniform(-0.3, 0.5)), (r, r * 0.9, r * 0.8))
    # black-glass crystals at the edges, lit orange from the ground
    glass = mat('Glass', '#0e0a0c', rough=0.05, coat=1.0, spec=1.0, metal=0.2)
    for x, y, h, tilt in ((-5.6, 1.6, 4.6, 8), (-4.4, 2.6, 3.0, -12), (-6.6, 3.0, 3.4, 16), (5.4, 1.8, 4.2, -9), (6.4, 3.2, 3.2, 14), (4.2, 2.8, 2.4, 6), (-2.6, 6.0, 2.4, -6), (2.8, 6.4, 2.0, 10)):
        cyl(glass, (x, y, h / 2), 0.55 + h * 0.07, h, r2=0.02, rot=(tilt * 0.4, tilt, 0), seg=6)
        for q in range(3):
            cyl(glass, (x + random.uniform(-0.6, 0.6), y + random.uniform(-0.5, 0.5), h * 0.2), 0.2, h * 0.5, r2=0.01, rot=(random.uniform(-25, 25), random.uniform(-25, 25), 0), seg=5)
    # embers
    for k in range(90):
        c = random.choice(['#ffb040', '#ff7a1a', '#ffd070', '#ff5a10'])
        r = random.choice([0.03, 0.04, 0.05, 0.08])
        ball(glow('Ember', c, 60), (random.uniform(-8, 8), random.uniform(-1, 9), random.uniform(0.4, 9)), (r, r, r), seg=8, ring=6)
    light('POINT', (0, 25, 9), 30000, '#ff7a24', 3.0)
    light('POINT', (-6, 3, 1.4), 600, '#ff8a30', 1.0)
    light('POINT', (6, 3, 1.4), 600, '#ff8a30', 1.0)
    light('AREA', (0, -8, 5), 90, '#ffb080', 8, target=(0, 2, 2))


SCENES = {
    'vegas': scene_vegas, 'neon': scene_neon, 'royal': scene_royal, 'saloon': scene_saloon, 'cosmos': scene_cosmos,
    'deepsea': scene_deepsea, 'emerald': scene_emerald, 'blossom': scene_blossom, 'forge': scene_forge,
}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for key, build in SCENES.items():
        if ONLY and key not in ONLY:
            continue
        build()
        sc = bpy.context.scene
        sc.render.filepath = os.path.join(OUT, key + '.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', key, flush=True)
