#!/usr/bin/env python3
"""The track backdrop's density ladder is built by tools/assets/backdrop-ladders.py (queue 573 item 172 moved the Horse Race lane from a 1400 and 2800 pair to one copy per density).
This wrapper keeps the old command working:  python3 tools/assets/track-backdrop-webp.py [--write | --check]   (no flag prints the plan and writes nothing)
Family: track (`.hr-track .hr-lane`). Master: assets/track/bg-track-2800.png, the Blender render of tools/assets/track-backdrop.py, lit by tools/assets/track-turf-light.py."""
import os
import runpy
import sys

sys.argv = [os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backdrop-ladders.py'), 'track'] + sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
