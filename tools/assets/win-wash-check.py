# Gem Rush's win washes must be told apart (art lane, round one hundred and three, item V103-D). Each win tints the card's rays and the
# reel window with its top symbol's colour: WIN_WASH in js/games/slots.js. Two symbols with near-equal colours light the same rays,
# so a ruby win and a 7 win (identical before this change) could not be told apart. This reads WIN_WASH from the source and compares
# every pair in CIE76 Lab (a Delta E). It exits 1 when any pair is closer than MIN_DE.
#
# Run from the repo root:   python3 tools/assets/win-wash-check.py
import itertools
import os
import re

import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
SRC = os.path.join(ROOT, "js", "games", "slots.js")
MIN_DE = 20.0


def lab(rgb):
    c = np.array(rgb, dtype=float) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = m @ c / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.array([116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])])


text = open(SRC, encoding="utf-8").read()
block = re.search(r"export const WIN_WASH = \{(.*?)\};", text, re.S)
assert block, "js/games/slots.js: WIN_WASH not found"
wash = {}
for name, r, g, b in re.findall(r"(\w+):\s*'(\d+),\s*(\d+),\s*(\d+)'", block.group(1)):
    wash[name] = (int(r), int(g), int(b))

pairs = sorted((float(np.linalg.norm(lab(wash[a]) - lab(wash[b]))), a, b) for a, b in itertools.combinations(wash, 2))
close = [p for p in pairs if p[0] < MIN_DE]
for de, a, b in pairs[:5]:
    print(f"dE {de:5.1f}  {a} and {b}")
if close:
    print(f"\n{len(close)} pair(s) closer than {MIN_DE:g}: the rays and the reel wash cannot tell these symbols' wins apart.")
    raise SystemExit(1)
print(f"\nall {len(pairs)} pairs of the {len(wash)} win washes are at least {MIN_DE:g} apart (the closest is {pairs[0][0]:.1f}).")
