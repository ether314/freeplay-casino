#!/usr/bin/env python3
"""Pack Rip card frame, step one and three (art lane).

    python3 tools/assets/packrip/frame_maps.py maps DIR      writes DIR/height-<rarity>.png (16 bit) and DIR/mask-<rarity>.png
    blender -b --python tools/assets/packrip/frames.py -- DIR  renders DIR/render-<rarity>.png from those height maps
    python3 tools/assets/packrip/frame_maps.py post DIR OUT   cuts each render to its mask, adds the bezel's shadow, writes OUT/frame-<rarity>.png

The card is 640 by 896 design pixels (5:7). Every shape is an exact signed-distance shape, so the metal, the holes where the picture and the
text show through, and css/packrip.css all agree to the pixel: LAYOUT below is the one list of boxes, and `css` prints the matching CSS.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

W, H = 640, 896
S = 2  # supersample

# the boxes of the card: (center x, center y, half width, half height, corner radius), the holes the content shows through
LAYOUT = {
    "plate": (320, 70, 281, 30, 8),  # the name bar, the attribute orb at its right end
    "art": (320, 413, 248, 248, 5),  # the picture
    "text": (320, 777, 276, 65, 7),  # the type line, the lore and the ATK / DEF line
    "orb": (566, 70, 24),  # center x, center y, radius
    "stars": (574, 127),  # the right edge of the star row and its center y
    "code": (572, 691),  # the right edge of the set code and its center y, under the art
    "seal": (586, 861, 13),  # the foil seal at the bottom right
}
RARITIES = ["common", "uncommon", "rare", "epic", "legend", "mythic"]


def grid():
    ys, xs = np.mgrid[0:H * S, 0:W * S]
    return (xs + 0.5) / S, (ys + 0.5) / S


def sd_rrect(X, Y, cx, cy, hw, hh, r):
    qx = np.abs(X - cx) - (hw - r)
    qy = np.abs(Y - cy) - (hh - r)
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def sd_circle(X, Y, cx, cy, r):
    return np.hypot(X - cx, Y - cy) - r


def bump(d, c, w):
    t = np.clip((d - c) / w, -1, 1)
    return 0.5 * (1 + np.cos(t * np.pi))


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def build(rarity):
    """(height 0..1, mask 0..1) at supersampled size for one rarity."""
    X, Y = grid()
    rk = RARITIES.index(rarity)
    h = np.zeros(X.shape, np.float32)
    m = np.zeros(X.shape, bool)

    def add(region, height):
        nonlocal h, m
        h = np.where(region, np.maximum(h, height), h)
        m |= region

    # 1. the outer molding: a lip, a plate-like band and an inner lip
    u = -sd_rrect(X, Y, 320, 448, 320, 448, 26)  # depth from the card's edge
    ring = (u >= 0) & (u <= 21)
    band = smoothstep(4.5, 7, u) * (1 - smoothstep(15, 17.5, u))
    knurl = 0.5 + 0.5 * np.sin((X + Y) * 0.9) * np.sin((X - Y) * 0.9)
    dome = np.sin(np.pi * np.clip((u - 5) / 12.0, 0, 1))  # the band is gently domed, so it shades like cast metal
    if rk >= 1:
        band_h = 0.3 + 0.2 * dome + 0.06 * knurl
    else:
        band_h = 0.3 + 0.2 * dome
    hh = 0.95 * bump(u, 2.6, 3.0) + band * band_h + 0.9 * bump(u, 18.6, 2.6)
    if rk >= 4:  # an extra beaded line along the band for the top rarities
        hh += band * 0.12 * (0.5 + 0.5 * np.cos(u * 1.2))
    add(ring, np.clip(hh, 0.05, 1.0))

    # 2. borders around the holes
    def border(box, t, peak, kind="rr"):
        cx, cy, hw, hh_, r = box
        d = sd_rrect(X, Y, cx, cy, hw, hh_, r)
        region = (d >= -0.5) & (d <= t)
        add(region, np.clip(peak * (0.25 + 0.75 * bump(d, t * 0.45, t * 0.6)), 0.05, 1.0))

    border(LAYOUT["plate"], 7, 0.8)
    border(LAYOUT["text"], 6, 0.8)
    # the art window: a wider bezel with a chamfer that falls into the picture
    cx, cy, hw, hh_, r = LAYOUT["art"]
    d = sd_rrect(X, Y, cx, cy, hw, hh_, r)
    reg = (d >= -3) & (d <= 15)
    prof = 0.9 * bump(d, 4.5, 4.5) + 0.45 * smoothstep(7, 9, d) * (1 - smoothstep(12.5, 14.5, d)) + 0.25 * (d < 0) * (1 + d / 3)
    add(reg, np.clip(prof, 0.06, 1.0))

    # 3. the element orb's socket: a ring and a thin lip
    ox, oy, orad = LAYOUT["orb"]
    d = sd_circle(X, Y, ox, oy, orad)
    reg = (d >= -1) & (d <= 7)
    add(reg, np.clip(0.95 * (0.3 + 0.7 * bump(d, 2.8, 3.8)), 0.06, 1.0))

    # 4. studs at the corners of the art window, from the rare cards up
    if rk >= 2:
        for sx in (-1, 1):
            for sy in (-1, 1):
                px, py = cx + sx * (hw + 9), cy + sy * (hh_ + 9)
                d = sd_circle(X, Y, px, py, 9)
                reg = d <= 0
                dome = np.sqrt(np.clip(1 - (np.hypot(X - px, Y - py) / 9) ** 2, 0, 1))
                add(reg, 0.55 + 0.45 * dome)
    # 5. corner ornaments on the outer molding for the epic cards and up: concentric arcs
    if rk >= 3:
        for sx, sy in ((0, 0), (1, 0), (0, 1), (1, 1)):
            px, py = 34 + sx * (W - 68), 34 + sy * (H - 68)
            r_ = np.hypot(X - px, Y - py)
            reg = (r_ <= 22) & (u > 0)
            add(reg, 0.45 + 0.4 * (0.5 + 0.5 * np.cos(r_ * 0.9)) + 0.15 * (r_ < 6))
    # 6. a second inner line for legend and mythic, hugging the text box and the plate
    if rk >= 4:
        for box in (LAYOUT["plate"], LAYOUT["text"]):
            cx2, cy2, hw2, hh2, r2 = box
            d = sd_rrect(X, Y, cx2, cy2, hw2 + 9, hh2 + 9, r2 + 9)
            reg = (d >= 0) & (d <= 2.2)
            add(reg, 0.55)
    if rk >= 5:  # mythic: a scalloped bead row inside the outer molding
        for sx in (-1, 1):
            for k in range(14):
                py = 130 + k * 50
                px = 320 + sx * 304
                d = sd_circle(X, Y, px, py, 3.0)
                dome = np.sqrt(np.clip(1 - (np.hypot(X - px, Y - py) / 3.0) ** 2, 0, 1))
                add(d <= 0, 0.7 + 0.3 * dome)
    # the holes stay empty whatever was drawn
    for key in ("plate", "art", "text"):
        cx_, cy_, hw_, hh2_, r_ = LAYOUT[key]
        hole = sd_rrect(X, Y, cx_, cy_, hw_, hh2_, r_) < 0
        h = np.where(hole, 0, h)
        m &= ~hole
    ox, oy, orad = LAYOUT["orb"]
    hole = sd_circle(X, Y, ox, oy, orad) < 0
    h = np.where(hole, 0, h)
    m &= ~hole
    outside = sd_rrect(X, Y, 320, 448, 320, 448, 26) > 0
    h = np.where(outside, 0, h)
    m &= ~outside
    return h, m


def write_maps(out):
    os.makedirs(out, exist_ok=True)
    for r in RARITIES:
        h, m = build(r)
        Image.fromarray((np.clip(h, 0, 1) * 65535).astype(np.uint16)).save(os.path.join(out, "height-%s.png" % r))
        Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(out, "mask-%s.png" % r))
        print("maps", r)


def post(src, out):
    os.makedirs(out, exist_ok=True)
    ow = int(os.environ.get("FRAME_OUT_W", "960"))  # the card is 640 wide in design pixels; 960 keeps it sharp on a phone's 3x screen
    for r in RARITIES:
        if not os.path.exists(os.path.join(src, "render-%s.png" % r)):
            continue  # not rendered yet: post what exists
        render = Image.open(os.path.join(src, "render-%s.png" % r)).convert("RGB")
        mask = Image.open(os.path.join(src, "mask-%s.png" % r)).convert("L")
        if render.size != mask.size:
            render = render.resize(mask.size, Image.LANCZOS)
        # the molding casts a soft shadow on the card around it
        sh = mask.filter(ImageFilter.GaussianBlur(5 * S)).point(lambda v: int(v * 0.62))
        sh = Image.fromarray(np.roll(np.roll(np.array(sh), 3 * S, axis=0), 2 * S, axis=1))
        rgba = Image.new("RGBA", mask.size, (0, 0, 0, 0))
        shadow = Image.new("RGBA", mask.size, (6, 4, 12, 0))
        shadow.putalpha(sh)
        rgba = Image.alpha_composite(rgba, shadow)
        metal = render.convert("RGBA")
        metal.putalpha(mask)
        rgba = Image.alpha_composite(rgba, metal)
        rgba = rgba.resize((ow, ow * H // W), Image.LANCZOS)
        rgba.save(os.path.join(out, "frame-%s.png" % r))
        print("frame", r)


def css():
    """The layout as CSS percentages of the card, for css/packrip.css."""
    def box(k):
        cx, cy, hw, hh, _ = LAYOUT[k]
        return "left:%.3f%%;top:%.3f%%;width:%.3f%%;height:%.3f%%" % ((cx - hw) / W * 100, (cy - hh) / H * 100, 2 * hw / W * 100, 2 * hh / H * 100)
    for k in ("plate", "art", "text"):
        print(".pc-%s{%s}" % (k, box(k)))
    ox, oy, r = LAYOUT["orb"]
    print(".pc-orb{left:%.3f%%;top:%.3f%%;width:%.3f%%}" % ((ox - r) / W * 100, (oy - r) / H * 100, 2 * r / W * 100))


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "maps":
        write_maps(sys.argv[2])
    elif cmd == "post":
        post(sys.argv[2], sys.argv[3])
    elif cmd == "css":
        css()
    elif cmd == "layout":
        print(json.dumps(LAYOUT))
