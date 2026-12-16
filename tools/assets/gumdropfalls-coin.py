# Gumdrop Falls candy coin (2026-12-13): the coin of the win screen's fountain. A thick gold coin with a raised rim and a raspberry candy
# star set in both faces, rendered at eight angles of a half turn (both faces are alike, so half a turn loops). Original work: modeled
# here from primitives. The star, the materials and the light rig come from gumdropfalls-symbols.py, which this file imports.
#
# Run from the repo root (Blender 4.0, apt: blender):
#   blender -b --python tools/assets/gumdropfalls-coin.py -- <out dir> [--size 192] [--samples 96]
# It writes coin-0.png to coin-7.png. tools/assets/gumdropfalls-finish.py --scene <out dir> joins them into coin-spin-1024.webp
# (eight frames of 128 px in a row), which js/games/gumdropfalls-fx.js draws.
import importlib.util
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('gumdropfalls_symbols', os.path.join(HERE, 'gumdropfalls-symbols.py'))
sym = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sym)

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = os.path.abspath(argv[0] if argv and not argv[0].startswith('--') else 'assets/gumdropfalls/raw-scene')
sym.SIZE = int(arg('--size', 192))
sym.SAMPLES = int(arg('--samples', 96))
FRAMES = 8
PI = math.pi


def build_coin():
    # the disc: a flat field, a step up to the rim, a rounded edge (radius, height); the lathe spins it around Z
    profile = [(0.0, 0.085), (0.70, 0.085), (0.77, 0.15), (0.93, 0.15), (1.0, 0.09), (1.0, -0.09), (0.93, -0.15), (0.77, -0.15), (0.70, -0.085), (0.0, -0.085)]
    disc = sym.lathe('Coin', profile, steps=64, subdiv=1)
    disc.rotation_euler = (PI / 2, 0.0, 0.0)  # the faces look along Y, at the camera
    disc.data.materials.append(sym.candy('CoinGold', (1.0, 0.60, 0.05), rough=0.2, coat=1.0, metallic=0.5, emit=0.14))
    # one pillowy star through the middle shows on both faces
    star = sym.build_star()
    star.scale = (0.68, 0.68, 0.4)
    star.data.materials.append(sym.candy('CoinStar', (1.0, 0.10, 0.46), rough=0.1, coat=1.0, sss=0.12, emit=0.04))
    return sym.parent_all('coin', [disc, star])


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    scene = sym.reset()
    scene.camera.data.ortho_scale = 2.3
    coin = build_coin()
    for i in range(FRAMES):
        coin.rotation_euler = (0.0, 0.0, i * PI / FRAMES)
        scene.render.filepath = os.path.join(OUT, f'coin-{i}.png')
        bpy.ops.render.render(write_still=True)
        print('rendered coin', i)
