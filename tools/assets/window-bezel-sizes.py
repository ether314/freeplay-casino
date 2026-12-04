#!/usr/bin/env python3
"""The Gem Rush reel bezel's copies at the sizes its border image draws (art lane, queue 428 item 9).

css/scene.css draws `.machine-gem-rush .frame::after` as a border image from window-bezel.webp (480 px), so the whole copy draws at
123.43 CSS px times the stage zoom times the density (tools/playtest/bezel-boxes.py). At 1x on a window at or above 901 px high that is 123 device
px, 3.9 times smaller than the copy; on the short windows (zoom 0.65 to 0.80) it is smaller still. This writes one copy per band in
bezel-boxes.BANDS, from window-bezel.png at quality 100, or lossless when quality 100 fails a box (the lane's rule). A copy is written only if
its ratio on the smallest box is 1.5 or less and it reads at least 41 dB at every box in its band. The slice for each copy in css/scene.css
is 35 * W / 480, printed on the written line.

Usage: python3 tools/assets/window-bezel-sizes.py     (from the repo root; needs Pillow with WebP support and numpy)
"""
import importlib.util
import io
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("bezel_boxes", os.path.join(HERE, "..", "playtest", "bezel-boxes.py"))
bb = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(bb)


def main():
    master = Image.open(os.path.join(bb.MACHINE, "window-bezel.png")).convert("RGBA")
    status = 0
    for width, group, lo, hi in bb.BANDS:
        boxes = bb.boxes(group, lo, hi)
        ratio = width / boxes[0]
        done = None
        for mode in ("q100", "lossless"):
            buf = io.BytesIO()
            options = {"quality": 100} if mode == "q100" else {"lossless": True}
            bb.prem(master, (width, width)).save(buf, "WEBP", method=6, **options)
            data = buf.getvalue()
            copy = Image.open(io.BytesIO(data)).convert("RGBA")
            worst = min(bb.psnr(bb.over_ground(bb.prem(master, (d, d))), bb.over_ground(bb.prem(copy, (d, d)))) for d in boxes)
            ok = ratio <= bb.RATIO and worst >= bb.TARGET
            print(f"window-bezel-{width} {mode}: {len(data)} bytes, ratio {ratio:.2f} at {boxes[0]} px, min {worst:.2f} dB over "
                  f"{len(boxes)} boxes ({'passes' if ok else 'fails'})")
            if ok:
                done = (mode, data)
                break
        if done is None:
            status = 1
            print(f"  window-bezel-{width}: not written")
            continue
        out = os.path.join(bb.MACHINE, f"window-bezel-{width}.webp")
        with open(out, "wb") as fh:
            fh.write(done[1])
        print(f"  written: {out} ({done[0]}); css slice {bb.SLICE * width / 480:.2f}")
    return status


if __name__ == "__main__":
    sys.exit(main())
