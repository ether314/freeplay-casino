# The nine small slots' reel-cell plates (art lane, 2026-12-14): a modeled tile per world, rendered top-down on a transparent background.
# Gumdrop Falls puts each symbol on a rendered tile; the other slots' cells were CSS gradients. The cells are square and fixed in size (96 px in six games,
# 84 in Cherry Scatter, 58 in Lucky Five), so one square plate per world, stretched to the cell, does it. The symbols are the games' own and were drawn for
# these tones (cream, dark violet, ivory, parchment, navy, aqua, porcelain, pink), so each plate keeps its world's tone and adds a rim, a bevel and a material.
#   vegas     cream enamel in a brass rim with a red inlay line
#   neon      black violet glass in a dark chrome rim with a cyan neon line
#   royal     ivory marble in a gilded rim
#   saloon    parchment in a plank rim, with four brass nails
#   cosmos    deep navy glass with star specks in a titanium bezel
#   deepsea   aqua glass in a pearl rim, with bubbles
#   emerald   porcelain in a green enamel rim with gold studs
#   blossom   pink lacquer in a rose-gold rim, with fallen petals
# Units: one unit is 1 CSS pixel * 0.01; the plate is 96 px square, drawn at 3 samples a pixel (the finisher keeps 288 px).
# Original work, built here from primitives and rendered with Cycles.
#
#   blender -b --python tools/assets/slot-plates.py -- <out dir> [--only vegas,...] [--samples 128] [--win [--win-strength 7]]
# tools/assets/slot-plates-finish.py writes the web copies (assets/slotscenes/plate-<key>.webp).
import importlib.util
import math
import os
import random
import sys

import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('slot_frames', os.path.join(HERE, 'slot-frames.py'))
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)
S = F.S
mat, glow, srgb, noise_bump, color_noise = S.mat, S.glow, S.srgb, S.noise_bump, S.color_noise
PI = math.pi
# the frames module draws a 120 px picture; a plate is 96 px (its helpers read these module values when called)
F.H = 48.0
F.SCALE = 3
F.RES = int(2 * F.H * F.SCALE)
R = 18.0                      # the cells' corner radius at 96 px
K = F.K


def face(inset, h, m, name='face'):
    """A flat rounded face inside the rim, `inset` px in from the edge, h px toward the camera."""
    path = F.outline(R, step=4.0, n_arc=20)
    bm = bmesh.new()
    vs = [bm.verts.new(((x - nx * inset) * K, -h * K, (z - nz * inset) * K)) for (x, z, nx, nz, s) in path]
    f = bm.faces.new(vs)
    f.smooth = True
    uvl = bm.loops.layers.uv.new('UVMap')
    for lp in f.loops:
        lp[uvl].uv = (lp.vert.co.x / (2 * F.H * K) + 0.5, lp.vert.co.z / (2 * F.H * K) + 0.5)
    bm.normal_update()
    if f.normal.y > 0:
        bmesh.ops.reverse_faces(bm, faces=[f])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def rim(w, h, m, r=1.6):
    return F.sweep('rim', F.outline(R, step=4.0, n_arc=20), F.slab(0, w, h, r), m)


def stud(m, x, z, r=2.2, h=7.0):
    F.ball(m, x, -h, z, r, r * 0.55, r, seg=16, ring=10)


def corners(w):
    """The middle of each corner of the rim, `w` px in from the edge (for studs and nails)."""
    a = F.H - R
    r = (R - w) * math.sqrt(0.5)
    return [(-a - r, a + r), (-a - r, -a - r), (a + r, -a - r), (a + r, a + r)]


def vgrad(m, top, bottom):
    """Colour that runs from `top` to `bottom` down the face (glass and enamel are never one flat tone)."""
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    tc = t.nodes.new('ShaderNodeTexCoord')
    sep = t.nodes.new('ShaderNodeSeparateXYZ')
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*srgb(bottom), 1)
    ramp.color_ramp.elements[1].color = (*srgb(top), 1)
    t.links.new(tc.outputs['Generated'], sep.inputs[0])
    t.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    return m


def plate_vegas():
    brass = mat('Brass', '#e8b830', rough=0.2, metal=1.0)
    rim(7.0, 5.0, brass)
    F.sweep('inlay', F.outline(R), F.slab(7.0, 9.0, 4.6, 0.6), mat('Inlay', '#b3121c', rough=0.25, coat=1.0))
    face(9.0, 3.0, mat('Enamel', '#f8ecc8', rough=0.22, coat=1.0, spec=0.6))
    for x, z in corners(3.5):
        stud(mat('Rivet', '#fff0b0', rough=0.2, metal=1.0), x, z, 1.6, 6.0)


def plate_neon():
    chrome = mat('Chrome', '#2c2c4c', rough=0.22, metal=1.0)
    rim(6.0, 4.6, chrome, 1.8)
    F.sweep('line', F.outline(R), F.dome(6.0, 8.2, 4.9, 8), F.neon_mat('NeonLine', '#00b4ff', 5.0))
    face(8.2, 3.0, vgrad(mat('Glass', '#1d1258', rough=0.08, coat=1.0, spec=0.8), '#3b2a9a', '#120a3c'))
    for x, z in corners(3.0):
        F.ball(F.neon_mat('Dot', '#ff22c8', 4.0), x, -4.6, z, 1.5, 1.0, 1.5, seg=12, ring=8)


def plate_royal():
    gold = mat('Gilt', '#dca52a', rough=0.24, metal=1.0)
    rim(6.4, 5.2, gold, 1.8)
    F.sweep('bead', F.outline(R), F.dome(6.4, 8.4, 4.6, 8), gold)
    marble = mat('Marble', '#f7f1e2', rough=0.12, coat=1.0, spec=0.7)
    t = marble.node_tree
    p = t.nodes['Principled BSDF']
    tc = t.nodes.new('ShaderNodeTexCoord')
    nz = t.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 3.2
    nz.inputs['Detail'].default_value = 8.0
    nz.inputs['Distortion'].default_value = 0.9
    mp = t.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 1.0, 1.0)
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.47
    ramp.color_ramp.elements[0].color = (*srgb('#d9d0bd'), 1)
    ramp.color_ramp.elements[1].position = 0.55
    ramp.color_ramp.elements[1].color = (*srgb('#fbf7ec'), 1)
    t.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
    t.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
    t.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    face(8.4, 3.0, marble)


def plate_saloon():
    wood = F.wood_mat('Plank', '#6a4423', '#3c2310', '#8b5e30')
    rim(7.0, 5.2, wood, 2.2)
    paper = mat('Parchment', '#ecd9a8', rough=0.82)
    color_noise(paper, '#d9bf86', '#f4e6bd', 9.0, 6.0)
    noise_bump(paper, 70.0, 0.08)
    face(7.0, 3.2, paper)
    nail = mat('Nail', '#e6bd55', rough=0.28, metal=1.0)
    for x, z in corners(3.5):
        stud(nail, x, z, 1.9, 6.4)


def plate_cosmos():
    ti = mat('Titanium', '#c4cfe6', rough=0.26, metal=1.0)
    rim(5.4, 4.6, ti, 1.8)
    face(5.4, 3.0, vgrad(mat('Navy', '#0a1450', rough=0.07, coat=1.0, spec=0.8), '#16217a', '#070d33'))
    random.seed(11)
    star = glow('Star', '#cfe0ff', 8.0)
    for _ in range(16):
        x, z = random.uniform(-36, 36), random.uniform(-36, 36)
        F.ball(star, x, -3.4, z, random.uniform(0.5, 1.0), 0.4, random.uniform(0.5, 1.0), seg=8, ring=6)
    F.ball(glow('Big', '#ffffff', 14.0), -24, -3.6, 24, 1.5, 0.5, 1.5, seg=10, ring=6)


def plate_deepsea():
    pearl = mat('Pearl', '#fbfdff', rough=0.16, sheen=0.5, coat=1.0)
    rim(6.4, 5.0, pearl, 2.2)
    F.sweep('ring', F.outline(R), F.slab(6.4, 8.0, 4.2, 0.6), mat('Aqua', '#2fbfcb', rough=0.1, coat=1.0))
    face(8.0, 3.0, mat('SeaGlass', '#c4f4f0', rough=0.06, coat=1.0, spec=0.8))
    bub = mat('Bubble', '#ffffff', rough=0.04, coat=1.0, alpha=0.55)
    for x, z, r in ((-29, -27, 3.0), (-22, -32, 1.8), (30, 28, 2.4), (24, 33, 1.3), (-31, 30, 1.6)):
        F.ball(bub, x, -4.6, z, r, r * 0.6, r, seg=16, ring=10)


def plate_emerald():
    green = mat('Enamel', '#0e7a3b', rough=0.16, coat=1.0)
    gold = mat('Gold', '#e6b82c', rough=0.2, metal=1.0)
    rim(6.4, 5.0, green, 2.0)
    F.sweep('bead', F.outline(R), F.dome(5.6, 7.6, 5.6, 8), gold)
    face(7.6, 3.0, mat('Porcelain', '#f4fbe9', rough=0.14, coat=1.0, spec=0.7))
    for x, z in corners(3.4):
        stud(gold, x, z, 1.9, 6.4)


def plate_blossom():
    rose = mat('RoseGold', '#e8a0a8', rough=0.22, metal=1.0)
    rim(6.0, 5.0, rose, 2.0)
    face(6.0, 3.0, mat('Lacquer', '#ffe4ee', rough=0.08, coat=1.0, spec=0.8))
    petal = mat('Petal', '#ffb3cc', rough=0.45, sheen=1.0)
    random.seed(5)
    for x, z in ((-28, 26), (-20, 31), (27, -29), (31, -21), (-33, -30)):
        a = random.uniform(0, 180)
        F.ball(petal, x, -4.0, z, 3.1, 0.7, 2.2, rot=(0, a, 0), seg=16, ring=8)


PLATES = {'vegas': plate_vegas, 'neon': plate_neon, 'royal': plate_royal, 'saloon': plate_saloon, 'cosmos': plate_cosmos, 'deepsea': plate_deepsea,
          'emerald': plate_emerald, 'blossom': plate_blossom}

# The 'win' plates (--win): the same plate with a luminous channel set into the face, just inside the rim. It is a real emissive ring in the world's glow
# colour (a white-hot middle fading to the colour at its sides), so the path tracer lights the rim and the edge of the face with it and the glow comes from
# inside the tile. The middle of the face is left at the plate's own tone, because the symbols were drawn for that tone and have to stay readable.
# key: (the face's inset in px, the face's height, the ring's colour: the world's win glow, pushed to a stronger tone where the face is pale)
WIN = {
    'vegas': (9.0, 3.0, '#ffcf3a'), 'neon': (8.2, 3.0, '#ff3cd8'), 'royal': (8.4, 3.0, '#ffd75a'), 'saloon': (7.0, 3.2, '#ffc65a'),
    'cosmos': (5.4, 3.0, '#6ab4ff'), 'deepsea': (8.0, 3.0, '#19e0d0'), 'emerald': (7.6, 3.0, '#ffe07a'), 'blossom': (6.0, 3.0, '#ff6fa0'),
}


def win_ring(key):
    inset, fh, color = WIN[key]
    F.sweep('winring', F.outline(R), F.dome(inset + 0.9, inset + 4.1, fh + 1.5, 8), F.neon_mat('WinRing', color, WIN_STRENGTH))


WIN_STRENGTH = float(F.arg('--win-strength', 7.0))

if __name__ == '__main__':
    os.makedirs(F.OUT, exist_ok=True)
    WIN_MODE = '--win' in F.argv
    for key in (F.ONLY or list(PLATES)):
        sc = F.setup()
        PLATES[key]()
        if WIN_MODE:
            win_ring(key)
        sc.render.filepath = os.path.join(F.OUT, key + ('-win' if WIN_MODE else '') + '.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', key)
