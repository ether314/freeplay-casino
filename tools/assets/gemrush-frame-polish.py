#!/usr/bin/env python3
"""The Gem Rush cabinet frame's outer edge, as the GIMP polish leaves it (art lane, round 234, item EB).

`gemrush-frame.py` renders the frame in Blender, but the frame PNG the lane ships (`assets/machine/gemrush-frame.png`, 624 px) has a
dark red outer edge that the render does not make: its outermost rows read (130, 68, 19), (120, 50, 0), (114, 5, 0), (128, 0, 0) and then
the gold (255, 150, 13), where the render reads brown, (139, 84, 26) to (175, 111, 36), and then (255, 184, 69). The GIMP polish is a step after
the render (commits 9f27ef39, f1168648 and 6fa806a9), so a frame rendered at another size needs it written as a script to look the same.

This takes a render (RGBA PNG, any size, transparent outside the frame) and recolours the outer band to the 624 px rows, scaled to the
render's size: the depth of each opaque pixel from the transparent edge, in 624 px rows, sets its colour from the palette below. Pixels
deeper than the band keep the render's colour. The alpha is not changed.

The depth is the distance from the frame's outside, found by growing the transparent area that touches the image border (numpy only:
scipy is not installed here). The window cut-out inside the frame is not outside, so its edge keeps the render's colour.

Usage: python3 tools/assets/gemrush-frame-polish.py [--profile frame|plaque] IN.png OUT.png     (run from the repo root; needs Pillow and numpy)
"""
import os
import sys

import numpy as np
from PIL import Image

# Profiles: the reference size of each picture's PNG, its palette (depth in rows of that size, colour) and the band the palette covers.
# frame: gemrush-frame.png (624 px), its rows read at column 312 from the top edge (round 234, EA).
# plaque: gemrush-plaque.png (480 px), its rows read at column 240 from the top edge (round 235, MN): three dark red rows, then the bright row.
PROFILES = {
    "frame": {
        "ref": 624,
        "band": 5.0,
        "palette": [
            (0.0, (130, 68, 19)),   # the anti-aliased first row
            (1.0, (120, 50, 0)),
            (2.0, (114, 5, 0)),
            (3.0, (128, 0, 0)),
            (4.0, (255, 150, 13)),  # the gold row that follows the dark red; the render's own colour is past this depth
        ],
    },
    "plaque": {
        "ref": 480,
        "band": 4.0,
        "palette": [
            (0.0, (102, 0, 0)),
            (1.0, (98, 0, 0)),
            (2.0, (108, 0, 0)),
            (3.0, (255, 255, 23)),  # the bright row that follows the dark red
        ],
    },
}


def erode(mask):
    """One step of binary erosion with a 3 by 3 square (a pixel stays only if all its eight neighbours are opaque)."""
    p = np.pad(mask, 1, constant_values=False)
    out = mask.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            out &= p[1 + dy: 1 + dy + mask.shape[0], 1 + dx: 1 + dx + mask.shape[1]]
    return out


def dilate(mask):
    """One step of binary dilation with a 3 by 3 square."""
    p = np.pad(mask, 1, constant_values=False)
    out = mask.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            out |= p[1 + dy: 1 + dy + mask.shape[0], 1 + dx: 1 + dx + mask.shape[1]]
    return out


def outside_mask(alpha):
    """The transparent area connected to the image's border: the outside of the frame, not the window cut-out inside it."""
    transparent = ~alpha
    reached = np.zeros(alpha.shape, dtype=bool)
    reached[0, :] = reached[-1, :] = reached[:, 0] = reached[:, -1] = True
    reached &= transparent
    while True:
        grow = dilate(reached) & transparent
        if (grow == reached).all():
            return reached
        reached = grow


def depth_px(alpha, limit):
    """For each opaque pixel, its distance in pixels from the outside of the frame (1 on the outer edge), up to `limit`."""
    reached = outside_mask(alpha)
    depth = np.zeros(alpha.shape, dtype=float)
    for k in range(1, limit + 1):
        grow = dilate(reached)
        newly = grow & ~reached & alpha
        depth[newly] = k
        reached = reached | grow
    return depth


def polish(im, profile="frame"):
    prof = PROFILES[profile]
    palette, band, ref = prof["palette"], prof["band"], prof["ref"]
    rgba = np.asarray(im.convert("RGBA")).astype(float)
    alpha = rgba[..., 3] > 127
    scale = max(im.size) / ref
    limit = int(np.ceil(band * scale)) + 1
    d_px = depth_px(alpha, limit)        # 1 on the outer edge, 0 where the band does not reach
    d_rows = np.where(d_px > 0, d_px, 1e9) / scale  # the same depth in the profile's rows; unreached pixels are far beyond the band
    out = rgba.copy()
    for (r0, col), (r1, _) in zip(palette[:-1], palette[1:]):
        band_mask = alpha & (d_rows >= r0) & (d_rows < r1) & (d_rows < band)
        out[band_mask, :3] = col
    last_col = palette[-1][1]
    band_mask = alpha & (d_rows >= palette[-1][0]) & (d_rows < band)
    out[band_mask, :3] = last_col
    out[..., 3] = rgba[..., 3]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


def main(argv):
    profile = "frame"
    if argv[:1] == ["--profile"] and len(argv) >= 2:
        profile, argv = argv[1], argv[2:]
    if len(argv) != 2 or profile not in PROFILES:
        print("usage: gemrush-frame-polish.py [--profile frame|plaque] IN.png OUT.png")
        return 2
    src, dst = argv
    im = Image.open(src)
    polished = polish(im, profile)
    polished.save(dst)
    prof = PROFILES[profile]
    print(f"wrote {os.path.normpath(dst)} ({polished.size[0]} by {polished.size[1]}): the outer {prof['band']:g} rows of the {prof['ref']} px {profile} recoloured")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
