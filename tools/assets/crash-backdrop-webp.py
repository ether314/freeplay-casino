#!/usr/bin/env python3
"""The crash backdrop's density ladder is now built by tools/assets/backdrop-ladders.py (queue 573 item 134 moved every backdrop from a fixed 1x and 2x pair to one copy per density).
This wrapper keeps the old command working:  python3 tools/assets/crash-backdrop-webp.py [--write | --check]   (no flag prints the plan and writes nothing)
Family: crash. Master: assets/crash/bg-crash-2400.png, the Blender render of tools/assets/crash-backdrop.py."""
import os
import runpy
import sys

sys.argv = [os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backdrop-ladders.py'), 'crash'] + sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
