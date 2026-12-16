# The Roulette stage's walnut (art lane, 2026-12-14, the owner's goal: make the table games look hyper realistic, one game at a time).
#
# Roulette's wheel is drawn live (js/wheel3d.js) and sat on a flat purple panel. Two pictures lift it, both from one procedural walnut:
#   stage  - a lacquered walnut bar-top lit by a big overhead softbox: the picture behind the wheel, its result puck and the status line
#            (css/feltskin.css, `.game.roulette .rl-top`). The wheel's pool of light is a CSS gradient over it, so the picture holds no
#            light pool and works at any wheel position.
#   bowl   - the same wood as a flat, evenly lit strip: the grain the live wheel's bowl wraps (js/wheel3d.js). It is mirrored at both
#            ends so the seam of the turned bowl does not show.
#
# Run from the repo root:
#   blender -b --python tools/assets/roulette-stage.py -- <work dir> [--part stage|bowl|both] [--samples 96]
# Output: <work dir>/roulette-stage.png and <work dir>/roulette-bowl.png (tools/assets/roulette-stage.sh turns them into the webp files).
# Blender 4.0 (apt), Cycles on the CPU, fixed seed.
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WORK = os.path.abspath(argv[0])
opt = lambda name, default: argv[argv.index(name) + 1] if name in argv else default
PART = opt('--part', 'both')
SAMPLES = int(opt('--samples', '96'))
SCALE = int(opt('--scale', '100'))      # percent of the final size: 50 for a quick look
os.makedirs(WORK, exist_ok=True)


def walnut(name, ramp, lacquer):
    """Procedural walnut: growth rings (a distorted wave), long pores (noise stretched along the grain) and, for the lacquered top, a clear coat."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N = nt.nodes.new
    L = nt.links.new
    out = N('ShaderNodeOutputMaterial')
    coord = N('ShaderNodeTexCoord')
    # warp the lookup so the rings wander like a sawn board, not like a ruler
    warp = N('ShaderNodeTexNoise')
    warp.inputs['Scale'].default_value = 0.9
    warp.inputs['Detail'].default_value = 5
    warp.inputs['Roughness'].default_value = 0.55
    L(coord.outputs['Object'], warp.inputs['Vector'])
    add = N('ShaderNodeVectorMath')
    add.operation = 'ADD'
    scale = N('ShaderNodeVectorMath')
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = (0.32, 0.32, 0.32)
    L(warp.outputs['Color'], scale.inputs[0])
    L(coord.outputs['Object'], add.inputs[0])
    L(scale.outputs['Vector'], add.inputs[1])
    # the rings: bands that change along Y, so the grain runs along X
    wave = N('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'Y'
    wave.wave_profile = 'SAW'
    wave.inputs['Scale'].default_value = 19.0
    wave.inputs['Distortion'].default_value = 2.6
    wave.inputs['Detail'].default_value = 2.0
    wave.inputs['Detail Scale'].default_value = 3.2
    wave.inputs['Detail Roughness'].default_value = 0.6
    L(add.outputs['Vector'], wave.inputs['Vector'])
    # a slow second wave: some boards run wide and pale, some tight and dark, as in a real plank
    slow = N('ShaderNodeTexWave')
    slow.wave_type = 'BANDS'
    slow.bands_direction = 'Y'
    slow.wave_profile = 'SIN'
    slow.inputs['Scale'].default_value = 3.1
    slow.inputs['Distortion'].default_value = 4.0
    slow.inputs['Detail'].default_value = 1.0
    L(add.outputs['Vector'], slow.inputs['Vector'])
    # the pores: a noise squeezed 40 to 1 across the grain
    squeeze = N('ShaderNodeMapping')
    squeeze.inputs['Scale'].default_value = (0.5, 120.0, 6.0)
    L(coord.outputs['Object'], squeeze.inputs['Vector'])
    pore = N('ShaderNodeTexNoise')
    pore.inputs['Scale'].default_value = 4.0
    pore.inputs['Detail'].default_value = 6
    pore.inputs['Roughness'].default_value = 0.65
    L(squeeze.outputs['Vector'], pore.inputs['Vector'])
    cr = N('ShaderNodeValToRGB')
    for i, (pos, col) in enumerate(ramp):
        if i >= len(cr.color_ramp.elements):
            cr.color_ramp.elements.new(pos)
        cr.color_ramp.elements[i].position = pos
        cr.color_ramp.elements[i].color = col
    # rings drive the ramp, pores darken it a little
    mixv = N('ShaderNodeMath')
    mixv.operation = 'MULTIPLY_ADD'
    mixv.inputs[1].default_value = 0.42
    L(pore.outputs['Fac'], mixv.inputs[0])
    both = N('ShaderNodeMath')
    both.operation = 'MULTIPLY_ADD'
    both.inputs[1].default_value = 0.45
    L(slow.outputs['Fac'], both.inputs[0])
    L(wave.outputs['Fac'], both.inputs[2])
    L(both.outputs['Value'], mixv.inputs[2])
    sq = N('ShaderNodeMath')
    sq.operation = 'MULTIPLY'
    sq.inputs[1].default_value = 0.72
    L(mixv.outputs['Value'], sq.inputs[0])
    L(sq.outputs['Value'], cr.inputs['Fac'])
    shade = N('ShaderNodeMix')
    shade.data_type = 'RGBA'
    shade.blend_type = 'MULTIPLY'
    shade.inputs['Factor'].default_value = 0.8
    pr = N('ShaderNodeMath')
    pr.operation = 'POWER'
    pr.inputs[1].default_value = 0.8
    L(pore.outputs['Fac'], pr.inputs[0])
    L(cr.outputs['Color'], shade.inputs['A'])
    gray = N('ShaderNodeCombineColor')
    for ch in ('Red', 'Green', 'Blue'):
        L(pr.outputs['Value'], gray.inputs[ch])
    L(gray.outputs['Color'], shade.inputs['B'])
    if lacquer:
        bump = N('ShaderNodeBump')
        bump.inputs['Strength'].default_value = 0.2
        bump.inputs['Distance'].default_value = 0.002
        L(pore.outputs['Fac'], bump.inputs['Height'])
        bsdf = N('ShaderNodeBsdfPrincipled')
        bsdf.inputs['Roughness'].default_value = 0.42
        bsdf.inputs['Specular IOR Level'].default_value = 0.35
        bsdf.inputs['Coat Weight'].default_value = 1.0
        bsdf.inputs['Coat Roughness'].default_value = 0.2
        L(shade.outputs['Result'], bsdf.inputs['Base Color'])
        L(bump.outputs['Normal'], bsdf.inputs['Normal'])
        L(bsdf.outputs['BSDF'], out.inputs['Surface'])
    else:
        # flat albedo for the strip the live wheel wraps: the game's own lights shade it
        em = N('ShaderNodeEmission')
        L(shade.outputs['Result'], em.inputs['Color'])
        L(em.outputs['Emission'], out.inputs['Surface'])
    return m


def reset(w, h):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.seed = 3
    sc.cycles.use_denoising = False
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.01
    sc.cycles.max_bounces = 4
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = SCALE
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.film_transparent = False
    return sc


def plane(sx, sy, mat):
    bpy.ops.mesh.primitive_plane_add(size=1)
    p = bpy.context.object
    p.scale = (sx, sy, 1)
    p.data.materials.append(mat)
    return p


def stage():
    sc = reset(1600, 900)
    sc.view_settings.view_transform = 'Filmic' if 'Filmic' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0.0
    # darker, redder walnut with a few pale rings: the picture sits behind cream text and a bright wheel
    ramp = [(0.0, (0.030, 0.010, 0.004, 1)), (0.30, (0.120, 0.038, 0.014, 1)), (0.58, (0.250, 0.088, 0.032, 1)), (0.82, (0.100, 0.032, 0.012, 1)), (1.0, (0.045, 0.014, 0.006, 1))]
    plane(14, 9, walnut('walnut-top', ramp, True))
    # the camera looks down at 66 degrees, X across the picture
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    bpy.context.collection.objects.link(cam)
    cam.data.lens = 38
    cam.data.sensor_width = 36
    elev = math.radians(66)
    dist = 3.3
    cam.location = (0, -math.cos(elev) * dist, math.sin(elev) * dist)
    d = Vector((0, 0, 0)) - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    # one big softbox over the table, a little toward the camera, so a wide soft sheen crosses the lacquer
    sb = bpy.data.objects.new('softbox', bpy.data.lights.new('softbox', 'AREA'))
    bpy.context.collection.objects.link(sb)
    sb.data.shape = 'RECTANGLE'
    sb.data.size, sb.data.size_y = 10.0, 6.0
    sb.data.energy = 120
    sb.data.color = (1.0, 0.70, 0.42)
    sb.location = (0.0, 2.2, 2.9)
    sb.rotation_euler = (math.radians(-28), 0, 0)
    # a thin warm strip low on the far side: the lacquer picks up its streak at the top edge
    st = bpy.data.objects.new('strip', bpy.data.lights.new('strip', 'AREA'))
    bpy.context.collection.objects.link(st)
    st.data.shape = 'RECTANGLE'
    st.data.size, st.data.size_y = 6.0, 0.25
    st.data.energy = 40
    st.data.color = (1.0, 0.72, 0.42)
    st.location = (0, 2.4, 1.1)
    st.rotation_euler = (math.radians(-70), 0, 0)
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.018, 0.010, 0.008, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    sc.render.filepath = os.path.join(WORK, 'roulette-stage.png')
    bpy.ops.render.render(write_still=True)
    print('wrote', sc.render.filepath)


def bowl():
    sc = reset(1024, 384)
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    # warmer and lighter than the table: the live wheel's lights shade it, so it must hold detail in both its lights and its darks
    ramp = [(0.0, (0.115, 0.045, 0.018, 1)), (0.30, (0.230, 0.098, 0.040, 1)), (0.58, (0.360, 0.165, 0.066, 1)), (0.82, (0.190, 0.080, 0.032, 1)), (1.0, (0.130, 0.052, 0.020, 1))]
    plane(8, 3, walnut('walnut-bowl', ramp, False))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    bpy.context.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 2.0
    cam.location = (0, 0, 4)
    sc.camera = cam
    sc.render.filepath = os.path.join(WORK, 'roulette-bowl.png')
    bpy.ops.render.render(write_still=True)
    print('wrote', sc.render.filepath)


if PART in ('stage', 'both'):
    stage()
if PART in ('bowl', 'both'):
    bowl()
