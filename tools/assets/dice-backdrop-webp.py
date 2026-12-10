#!/usr/bin/env python3
"""The dice backdrop's density ladder is now built by tools/assets/backdrop-ladders.py (family `dice`; queue 573 item 133 generalized this script's ladder to every backdrop).
This wrapper keeps the old command working:  python3 tools/assets/dice-backdrop-webp.py [--write | --check]
Master: assets/dice/bg-dice-2560.png, the Blender render of tools/assets/dice-backdrop.py."""
import os
import runpy
import sys

sys.argv = [os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backdrop-ladders.py'), 'dice'] + sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
