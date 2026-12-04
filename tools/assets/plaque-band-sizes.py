#!/usr/bin/env python3
"""The Gem Rush title plaque's copies at the sizes its border images draw (art lane, queue 428 item 13: the base plaque and the Boost plaque).

css/scene.css draws `.machine-gem-rush .plaque` (base) and `.stage.machine-gem-rush.boost .plaque` (Boost) as border images from a 480 px copy
each, so the whole copy draws at 151.58 CSS px times the stage zoom times the density (tools/playtest/plaque-boxes.py). At 1x that is 152 device
px, about 3 times smaller than the copy, so one 480 px copy costs 1x and 2x screens bytes they cannot show (the base copy is 132 KB). This
writes one copy per band in plaque-boxes.BANDS, for each family, from its 480 px reference at the band's mode (quality 95 or lossless). It
writes a copy only if its ratio on the smallest box is 1.5 or less and it reads at least 41 dB at every box in its band; the slice for each
copy in css/scene.css is 57 * W / 480, printed on the written line. The writes are deterministic: a re-run gives the same bytes.

Usage: python3 tools/assets/plaque-band-sizes.py     (from the repo root; needs Pillow with WebP support and numpy)
"""
import importlib.util
import io
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("plaque_boxes", os.path.join(HERE, "..", "playtest", "plaque-boxes.py"))
pb = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pb)

ENCODE = {"q95": {"quality": 95}, "q100": {"quality": 100}, "lossless": {"lossless": True}}


def main():
    status = 0
    for family in pb.BANDS:
        master = Image.open(pb.MASTERS[family]).convert("RGBA")
        print(f"{family} reference {pb.MASTERS[family]}")
        for width, mode, group, lo, hi in pb.BANDS[family]:
            name = pb.file_name(family, width, mode)
            buf = io.BytesIO()
            pb.prem(master, (width, width)).save(buf, "WEBP", method=6, **ENCODE[mode])
            data = buf.getvalue()
            copy = Image.open(io.BytesIO(data)).convert("RGBA")
            bx = pb.boxes(group, pb.grid_points(lo, hi))
            values, worst = pb.measure(master, copy, bx)
            ratio = width / bx[0]
            ok = ratio <= pb.RATIO and worst >= pb.TARGET
            print(f"{name} {mode}: {len(data)} bytes, ratio {ratio:.2f} at {bx[0]} px, min {worst:.2f} dB over {len(bx)} boxes "
                  f"({'passes' if ok else 'fails'})")
            if not ok:
                status = 1
                print(f"  {name}: not written")
                continue
            out = os.path.join(pb.MACHINE, name)
            with open(out, "wb") as fh:
                fh.write(data)
            print(f"  written: {out}; css slice {pb.SLICE * width / pb.REFERENCE_WIDTH:.2f}")
    return status


if __name__ == "__main__":
    sys.exit(main())
