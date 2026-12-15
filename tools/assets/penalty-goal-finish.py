#!/usr/bin/env python3
"""Shrink the Penalty goal render to the two sizes the page loads (art lane, 2026-12-15, queue item 11).

    python3 tools/assets/penalty-goal-finish.py RAW.png [NAME]

NAME is frame or net for the two layers of tools/assets/penalty-goal.py --layer (assets/penalty/goal-frame-640.webp, goal-net-640.webp and the 960 pair, 2026-12-15, queue item 18,
so the net can ripple on a score while the posts stay still); without it the output is the whole goal as before (goal-640.webp and goal-960.webp).

RAW.png is the output of tools/assets/penalty-goal.py (RGBA, supersampled). It is shrunk to 640 px wide (for 1x and 1.5x screens) and 960 px wide (2x and up) and written as
assets/penalty/goal-640.webp and goal-960.webp, which css/penaltyskin.css lays behind the zones as the goal's background (image-set). Both keep the transparent background, so the
stadium shows through the net.
"""
import os
import sys

from PIL import Image, ImageFilter


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    raw = Image.open(sys.argv[1]).convert("RGBA")
    name = "goal" if len(sys.argv) < 3 else "goal-" + sys.argv[2]
    os.makedirs(os.path.join("assets", "penalty"), exist_ok=True)
    for width in (640, 960):
        h = int(round(width * raw.height / raw.width))
        im = raw.resize((width, h), Image.LANCZOS)
        r, g, b, a = im.split()
        # the render has no denoiser (this Blender build has none), so the strands carry grain: a light blur on the color, and a flat color under every transparent pixel,
        # so the codec has little to encode (the first try was 131 KB and 287 KB)
        rgb = Image.merge("RGB", (r, g, b)).filter(ImageFilter.GaussianBlur(0.8))
        mask = a.point(lambda v: 255 if v > 8 else 0).filter(ImageFilter.MaxFilter(3))
        rgb = Image.composite(rgb, Image.new("RGB", (width, h), (235, 238, 248)), mask)
        out = os.path.join("assets", "penalty", f"{name}-{width}.webp")
        Image.merge("RGBA", (*rgb.split(), a)).save(out, "WEBP", quality=65, alpha_quality=70, method=6)
        print(out, (width, h), os.path.getsize(out), "bytes")

if __name__ == "__main__":
    main()
