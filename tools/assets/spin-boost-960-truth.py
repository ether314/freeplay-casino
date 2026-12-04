#!/usr/bin/env python3
"""The Boost SPIN's 960 px render, spin-gem-boost-960.png, the reference for spin-gem-boost-904.webp (art lane, queue 407 item 9).

spin-gem-boost-904.webp is spin-gem-960.png with the copper hue shift of tools/assets/gemrush-boost-pieces.py (-18 degrees), and
tools/assets/spin-904-origin.py builds it from that shifted render. Nothing kept the shifted render, so the probe measured the Boost face
against the 560 px master, which is not its origin, and read 38 dB. This writes the shifted render as a PNG (the same `warm` the origin
script uses, so it is the same picture), and the probe measures the Boost 904 face against it.

Usage: python3 tools/assets/spin-boost-960-truth.py     (run from the repo root; needs Pillow and numpy)
"""
import importlib.util
import os
import sys

from PIL import Image

MACHINE = os.path.join("assets", "machine")
ORIGIN = os.path.join(MACHINE, "spin-gem-960.png")
OUT = os.path.join(MACHINE, "spin-gem-boost-960.png")
HERE = os.path.dirname(os.path.abspath(__file__))


def load_origin_module():
    spec = importlib.util.spec_from_file_location("spin904", os.path.join(HERE, "spin-904-origin.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def main():
    mod = load_origin_module()
    origin = Image.open(ORIGIN).convert("RGBA")
    shifted = mod.warm(origin, mod.BOOST_SHIFT)
    shifted.save(OUT, "PNG")
    print("wrote", OUT, shifted.size)
    return 0


if __name__ == "__main__":
    sys.exit(main())
