#!/usr/bin/env python3
"""The sin backdrop's density ladder is now built by tools/assets/backdrop-ladders.py (queue 573 item 134 moved every backdrop from a fixed 1x and 2x pair to one copy per density).
This wrapper keeps the old command working:  python3 tools/assets/sin-backdrop-webp.py [--write | --check]   (no flag prints the plan and writes nothing)
Families: sin-envy sin-gluttony sin-greed sin-lust sin-pride sin-sloth sin-wrath. Masters: assets/sin-backdrops/bg-sin-envy-2400.png, assets/sin-backdrops/bg-sin-gluttony-2400.png, assets/sin-backdrops/bg-sin-greed-2400.png, assets/sin-backdrops/bg-sin-lust-2400.png, assets/sin-backdrops/bg-sin-pride-2400.png, assets/sin-backdrops/bg-sin-sloth-2400.png, assets/sin-backdrops/bg-sin-wrath-2400.png, the Blender renders of tools/assets/sin-backdrop.py."""
import os
import runpy
import sys

sys.argv = [os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backdrop-ladders.py'), 'sin-envy', 'sin-gluttony', 'sin-greed', 'sin-lust', 'sin-pride', 'sin-sloth', 'sin-wrath'] + sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
