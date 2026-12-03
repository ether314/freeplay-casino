#!/usr/bin/env python3
"""Reads one screenshot for tools/playtest/bigwin-rule.cjs (art lane, round forty-eight item 1, 2026-12-03).

Usage: python3 tools/playtest/bigwin-rule.py <png> <x> <y> <w> <h>   (device pixels)
Prints JSON: for each row of the amount's box, the share of gold pixels (the ribbon's gold rule) and the count of cream
pixels (the amount's digits). Called by bigwin-rule.cjs; needs Pillow and numpy.
"""
import json
import sys

import numpy as np
from PIL import Image

png, x, y, w, h = sys.argv[1], *map(int, sys.argv[2:6])
a = np.asarray(Image.open(png).convert('RGB')).astype(int)
box = a[y:y + h, x:x + w]
r, g, b = box[..., 0], box[..., 1], box[..., 2]
gold = ((r > 200) & (g > 160) & (b < 150)).mean(axis=1)
cream = ((r > 235) & (g > 225) & (b > 200)).sum(axis=1)
print(json.dumps({'gold': gold.round(4).tolist(), 'cream': cream.tolist()}))
