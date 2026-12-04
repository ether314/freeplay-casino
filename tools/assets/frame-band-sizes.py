#!/usr/bin/env python3
"""The Gem Rush reel frame's copies at the sizes its border images draw (art lane, queue 428 item 12: the base frame and the Boost frame).

css/scene.css draws `.machine-gem-rush .frame` (base) and `.stage.machine-gem-rush.boost .frame` (Boost) as border images from a 1024 px copy
each, so the whole copy draws at 250.78 CSS px times the stage zoom times the density (tools/playtest/frame-boxes.py). At 1x that is 251 device
px, 4.1 times smaller than the copy, so one 1024 px copy costs 1x and 2x screens bytes they cannot show. This writes one copy per band in
frame-boxes.BANDS, for each family, from its 1024 px reference at the band's mode (quality 95, quality 100 or lossless). It writes a copy only
if its ratio on the smallest box is 1.5 or less and it reads at least 41 dB at every box in its band; the slice for each copy in css/scene.css
is 98 * W / 1024, printed on the written line. The writes are deterministic: a re-run gives the same bytes.

Usage: python3 tools/assets/frame-band-sizes.py     (from the repo root; needs Pillow with WebP support and numpy)
"""
import importlib.util
import io
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("frame_boxes", os.path.join(HERE, "..", "playtest", "frame-boxes.py"))
fb = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(fb)

ENCODE = {"q95": {"quality": 95}, "q100": {"quality": 100}, "lossless": {"lossless": True}}


def main():
    status = 0
    for family in fb.BANDS:
        master = Image.open(fb.MASTERS[family]).convert("RGBA")
        print(f"{family} reference {fb.MASTERS[family]}")
        for width, mode, group, lo, hi in fb.BANDS[family]:
            name = fb.file_name(family, width, mode)
            buf = io.BytesIO()
            fb.prem(master, (width, width)).save(buf, "WEBP", method=6, **ENCODE[mode])
            data = buf.getvalue()
            copy = Image.open(io.BytesIO(data)).convert("RGBA")
            bx = fb.boxes(group, fb.grid_points(lo, hi))
            values, worst = fb.measure(master, copy, bx)
            ratio = width / bx[0]
            ok = ratio <= fb.RATIO and worst >= fb.TARGET
            print(f"{name} {mode}: {len(data)} bytes, ratio {ratio:.2f} at {bx[0]} px, min {worst:.2f} dB over {len(bx)} boxes "
                  f"({'passes' if ok else 'fails'})")
            if not ok:
                status = 1
                print(f"  {name}: not written")
                continue
            out = os.path.join(fb.MACHINE, name)
            with open(out, "wb") as fh:
                fh.write(data)
            print(f"  written: {out}; css slice {fb.SLICE * width / 1024:.2f}")
    return status


if __name__ == "__main__":
    sys.exit(main())
