# The Gem Rush cabinet's bulb ring (art lane, 2026-11-24): the marquee bulbs around the frame, one picture per size.
#
# The ring is the frame plus 15 px on each side (css/motion.css, .machine-gem-rush .frame::before). The bulbs sit on a rounded path 12 px inside its outer edge,
# spaced 12 px apart along the path, so they follow the corners (a repeated picture cannot). Three pictures, one per frame size: the narrow one for a phone
# (ring 363 x 249 px at a 390 px screen), the middle one for a large phone or a small tablet (ring 447 x 300 px at 480 px) and the wide one for the desktop
# cabinet (ring 810 x 517 px at 1280 px). The ring is drawn at the viewport's size with background-size 100% 100%, and each picture is stretched to fill it
# (preserveAspectRatio="none"): a picture drawn at the wrong size puts its bulbs inside or outside the frame by about 12 px times the scale.
#
# Run from the repo root:   python3 tools/assets/gemrush-ring.py
# Writes assets/machine/bulb-ring.svg, bulb-ring-mid.svg and bulb-ring-wide.svg (plain SVG text: no image library needed).
import math
import os

OUT = 'assets/machine'
INSET = 12.0       # the bulb path's distance from the ring's outer edge
CORNER = 8.0       # the bulb path's corner radius
SPACING = 12.0     # distance between bulbs along the path
BULB_R = 3.0       # a bulb's radius (px at the reference size)
GLOW_R = 7.0       # the soft glow round a bulb
SEAT = 1.6         # the dark seat's width round a bulb


def rounded_path(w, h, inset, r, steps=10):
    """The closed centreline of the rounded rectangle, as points (clockwise), sampled along each corner."""
    x0, y0, x1, y1 = inset, inset, w - inset, h - inset
    pts = []
    corners = [
        (x1 - r, y0 + r, -90, 0),    # top-right: from the top edge into the right edge
        (x1 - r, y1 - r, 0, 90),     # bottom-right
        (x0 + r, y1 - r, 90, 180),   # bottom-left
        (x0 + r, y0 + r, 180, 270),  # top-left
    ]
    for cx, cy, a0, a1 in corners:
        for i in range(steps + 1):
            a = math.radians(a0 + (a1 - a0) * i / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def bulbs_on(pts, spacing):
    """Points spaced evenly along the closed polyline, starting at its first point."""
    segs = []
    total = 0.0
    n = len(pts)
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
        length = math.hypot(bx - ax, by - ay)
        segs.append((total, ax, ay, bx, by, length))
        total += length
    count = max(1, round(total / spacing))
    step = total / count
    out = []
    k = 0
    for j in range(count):
        d = j * step
        while k < len(segs) - 1 and segs[k][0] + segs[k][5] < d:
            k += 1
        start, ax, ay, bx, by, length = segs[k]
        t = 0.0 if length == 0 else (d - start) / length
        out.append((ax + (bx - ax) * t, ay + (by - ay) * t))
    return out, count


def num(v):
    """A coordinate to two decimals with the trailing zeros dropped: the same position, in fewer bytes."""
    return f'{v:.2f}'.rstrip('0').rstrip('.')


# The two palettes: GOLD is the base cabinet's ring (the picture the machine has always shown). COPPER is Boost's (art lane,
# round-fifty-two item QY): the same shapes, with the lit bulbs and their glow in copper. A hue turn cannot colour a cream bulb, so
# Boost's ring is its own picture (css/scene.css, `.stage.machine-gem-rush.boost .frame::before`). The dark seat is the same for both.
GOLD = {'glow': ('#fff6c8', '#ffe59a', '#ffd76a'), 'bulb': '#fffbe0'}
COPPER = {'glow': ('#ffc890', '#ff9e55', '#ff7a2e'), 'bulb': '#ffb866'}


def ring_svg(w, h, palette=GOLD):
    pts = rounded_path(w, h, INSET, CORNER)
    bulbs, count = bulbs_on(pts, SPACING)
    glow0, glow1, glow2 = palette['glow']
    parts = [
        # preserveAspectRatio="none": the picture fills the box it is drawn in (css/motion.css). The default ("meet") keeps the
        # aspect and centres the picture, so at a width whose frame differs in shape the bulbs sat far inside the frame (art lane, 2026-11-24)
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" width="{w:g}" height="{h:g}" preserveAspectRatio="none">',
        '<defs><radialGradient id="glow">'
        f'<stop offset="0" stop-color="{glow0}" stop-opacity="0.95"/>'
        f'<stop offset="0.45" stop-color="{glow1}" stop-opacity="0.5"/>'
        f'<stop offset="1" stop-color="{glow2}" stop-opacity="0"/>'
        '</radialGradient>'
        # each part is defined once, at the origin, and placed with <use>: about a third fewer bytes. The drawing matches the old
        # per-circle form in place; the edge pixels of the small circles differ by anti-aliasing only (up to 2 levels at 363 x 249 px)
        f'<circle id="g" r="{GLOW_R:g}" fill="url(#glow)"/>'
        # a dark seat under each bulb, so a lit bulb reads on the gold frame (cream on gold alone does not)
        f'<circle id="s" r="{BULB_R + SEAT:g}" fill="#4a2a05"/>'
        f'<circle id="b" r="{BULB_R:g}" fill="{palette["bulb"]}"/>'
        '</defs>',
    ]
    # three layers, in this order: every glow, then every seat, then every bulb (so no glow paints over a neighbouring bulb)
    for ident in ('g', 's', 'b'):
        for x, y in bulbs:
            parts.append(f'<use href="#{ident}" x="{num(x)}" y="{num(y)}"/>')
    parts.append('</svg>')
    return '\n'.join(parts) + '\n', count


def main():
    os.makedirs(OUT, exist_ok=True)
    sizes = (('', (363, 249)), ('-mid', (447, 300)), ('-wide', (810, 517)))
    for label, palette in (('bulb-ring', GOLD), ('bulb-ring-boost', COPPER)):
        for size, (w, h) in sizes:
            name = f'{label}{size}.svg'
            text, count = ring_svg(w, h, palette)
            with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
                f.write(text)
            print(f'wrote {OUT}/{name}: {count} bulbs, ring {w} x {h}')


if __name__ == '__main__':
    main()
