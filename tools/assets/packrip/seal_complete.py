#!/usr/bin/env python3
"""Pack Rip "set complete" seal (art lane, 2026-12-10): a gold medallion with a star and a wine ribbon reading COMPLETE, 256 by 256 with alpha.

    python3 tools/assets/packrip/seal_complete.py [--out PATH]

ImageMagick only. It is shown in the Binder dialog, on the corner of the set's banner, once every card of the set has been found: a marker of a
finished collection, nothing more (no prize, no payout). Writes assets/packrip/seal-complete.webp.
"""
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
S = 256


def run(args):
    subprocess.run(args, check=True)


def star(cx, cy, ro, ri):
    import math
    pts = []
    for k in range(10):
        r = ro if k % 2 == 0 else ri
        a = -math.pi / 2 + k * math.pi / 5
        pts.append("%.1f,%.1f" % (cx + r * math.cos(a), cy + r * math.sin(a)))
    return "polygon " + " ".join(pts)


def main():
    a = sys.argv[1:]
    out = a[a.index("--out") + 1] if "--out" in a else os.path.join(ROOT, "assets", "packrip", "seal-complete.webp")
    with tempfile.TemporaryDirectory(prefix="prseal-") as t:
        disc, mask, gold = (os.path.join(t, n) for n in ("disc.png", "mask.png", "gold.png"))
        # the disc: a gold radial gradient cut to a circle, with a bevel of two rings
        run(["convert", "-size", "%dx%d" % (S, S), "radial-gradient:rgb(255,243,176)-rgb(176,104,18)", gold])
        run(["convert", "-size", "%dx%d" % (S, S), "xc:black", "-fill", "white", "-draw", "circle 128,122 128,6", mask])
        run(["convert", gold, mask, "-alpha", "off", "-compose", "copy_opacity", "-composite",
             "-stroke", "rgb(120,70,10)", "-strokewidth", "5", "-fill", "none", "-draw", "circle 128,122 128,10",
             "-stroke", "rgb(255,236,150)", "-strokewidth", "3", "-draw", "circle 128,122 128,22",
             "-stroke", "rgb(130,76,12)", "-strokewidth", "3", "-draw", "circle 128,122 128,30", disc])
        # the star, engraved: a dark offset under a light face
        run(["convert", disc,
             "-fill", "rgb(120,70,10)", "-stroke", "none", "-draw", star(128, 100, 62, 26).replace("polygon ", "translate 3,4 polygon "),
             "-fill", "rgb(255,250,214)", "-stroke", "rgb(176,104,18)", "-strokewidth", "3", "-draw", star(128, 100, 62, 26),
             os.path.join(t, "star.png")])
        # the ribbon across the lower third, with notched ends, over a soft shadow
        rib = "polygon 14,168 242,168 226,194 242,220 14,220 30,194"
        run(["convert", os.path.join(t, "star.png"),
             "(", "-size", "%dx%d" % (S, S), "xc:none", "-fill", "rgba(0,0,0,0.5)", "-draw", "translate 0,5 " + rib, "-blur", "0x3", ")", "-compose", "over", "-composite",
             "-fill", "rgb(122,22,44)", "-stroke", "rgb(255,214,120)", "-strokewidth", "3", "-draw", rib,
             "-stroke", "none", "-fill", "rgb(255,232,160)", "-font", "Cinzel-Bold", "-pointsize", "31", "-gravity", "North", "-annotate", "+0+172", "COMPLETE",
             "-define", "webp:lossless=false", "-quality", "92", "-define", "webp:method=6", out])
    print("seal", out, os.path.getsize(out), "bytes")


main()
