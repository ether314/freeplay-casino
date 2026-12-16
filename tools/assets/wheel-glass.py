#!/usr/bin/env python3
"""Lucky Wheel's glass: a still picture laid over the turning face (art lane, 2026-12-15).

  python3 -I tools/assets/wheel-glass.py        writes assets/wheel/glass.webp (512 px square, transparent, about 15 KB)

The wheel's face is a flat SVG that turns under the stage's fixed light, so nothing on it ever catches a highlight. This picture does not turn: css/wheelstage.css
lays it over the face (`.wheel-stage::after`), so the face reads as sitting under a domed glass crystal. It covers the face only (the slices stop at 84 of the
100 units of the wheel's radius, js/wheelart.js SLICE_R, so the disc here is 84% of the canvas' half-width), never the brass rim, and holds:
  - an inner shadow where the rim overhangs the face (darker toward the edge, nothing in the middle third),
  - a soft window reflection in the upper left, as a bent softbox would give,
  - a sharper, thin streak inside it, and a small bright point at its lower end,
  - a faint counter-glow low on the right, the light that comes back through the glass,
  - a thin pale ring at the glass' edge.
The numbers were chosen by eye on the rendered page at 340 and 252 px.
"""
import os

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'wheel', 'glass.webp')
N = 512
SS = 2                       # draw at twice the size, shrink at the end
C = N * SS / 2
R = C * 0.84                 # the face's radius (SLICE_R = 84 of 100)


def disc(r, cx=C, cy=C):
    m = Image.new('L', (N * SS, N * SS), 0)
    ImageDraw.Draw(m).ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
    return m


def layer(color, alpha_mask, strength):
    """A flat color through a mask, strength 0..1."""
    im = Image.new('RGBA', (N * SS, N * SS), color + (0,))
    im.putalpha(alpha_mask.point(lambda v: int(v * strength)))
    return im


def main():
    face = disc(R)
    out = Image.new('RGBA', (N * SS, N * SS), (0, 0, 0, 0))

    # 1. the rim's shadow on the face: a ring that is clear in the middle and dark at the edge
    ring = Image.new('L', (N * SS, N * SS), 0)
    d = ImageDraw.Draw(ring)
    steps = 40
    for i in range(steps):
        t = i / (steps - 1)                       # 0 at the middle third, 1 at the edge
        r = R * (0.62 + 0.38 * t)
        d.ellipse((C - r, C - r, C + r, C + r), outline=int(255 * (t ** 2.2)), width=int(R * 0.38 / steps) + 2)
    ring = ImageChops.multiply(ring.filter(ImageFilter.GaussianBlur(R * 0.02)), face)
    out.alpha_composite(layer((10, 4, 0), ring, 0.55))

    # 2. the window reflection: a big soft ellipse in the upper left, cut to the face
    win = Image.new('L', (N * SS, N * SS), 0)
    ImageDraw.Draw(win).ellipse((C - R * 0.86, C - R * 0.92, C - R * 0.02, C - R * 0.12), fill=255)
    win = win.rotate(-28, center=(C, C), resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(R * 0.10))
    win = ImageChops.multiply(win, face)
    # fade it toward the middle so it is a crescent hugging the edge, not a blob
    fade = Image.new('L', (N * SS, N * SS), 0)
    ImageDraw.Draw(fade).ellipse((C - R * 0.55, C - R * 0.55 + R * 0.12, C + R * 0.55 + R * 0.25, C + R * 0.55 + R * 0.25), fill=255)
    fade = fade.filter(ImageFilter.GaussianBlur(R * 0.12))
    win = ImageChops.subtract(win, fade.point(lambda v: int(v * 0.75)))
    out.alpha_composite(layer((255, 250, 240), win, 0.34))

    # 3. a thin sharp streak inside it, along the same curve, and a point of light at its lower end
    streak = Image.new('L', (N * SS, N * SS), 0)
    d = ImageDraw.Draw(streak)
    d.arc((C - R * 0.80, C - R * 0.80, C + R * 0.80, C + R * 0.80), start=198, end=262, fill=255, width=int(R * 0.035))
    streak = streak.filter(ImageFilter.GaussianBlur(R * 0.008))
    streak = ImageChops.multiply(streak, face)
    out.alpha_composite(layer((255, 255, 255), streak, 0.62))
    glint = Image.new('L', (N * SS, N * SS), 0)
    import math
    gx = C + R * 0.80 * math.cos(math.radians(262))
    gy = C + R * 0.80 * math.sin(math.radians(262))
    ImageDraw.Draw(glint).ellipse((gx - R * 0.04, gy - R * 0.04, gx + R * 0.04, gy + R * 0.04), fill=255)
    glint = glint.filter(ImageFilter.GaussianBlur(R * 0.012))
    out.alpha_composite(layer((255, 255, 255), glint, 0.85))

    # 4. the counter-glow low on the right: light that comes back through the glass
    back = Image.new('L', (N * SS, N * SS), 0)
    ImageDraw.Draw(back).ellipse((C + R * 0.05, C + R * 0.25, C + R * 0.92, C + R * 0.97), fill=255)
    back = back.rotate(-28, center=(C, C), resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(R * 0.12))
    back = ImageChops.multiply(back, face)
    inner = Image.new('L', (N * SS, N * SS), 0)
    ImageDraw.Draw(inner).ellipse((C - R * 0.62, C - R * 0.62, C + R * 0.62, C + R * 0.62), fill=255)
    back = ImageChops.subtract(back, inner.filter(ImageFilter.GaussianBlur(R * 0.1)).point(lambda v: int(v * 0.9)))
    out.alpha_composite(layer((255, 214, 160), back, 0.13))

    # 5. the glass' edge: a thin pale ring just inside the face
    edge = ImageChops.subtract(disc(R), disc(R - R * 0.012)).filter(ImageFilter.GaussianBlur(R * 0.004))
    out.alpha_composite(layer((255, 246, 230), edge, 0.30))

    out = out.resize((N, N), Image.LANCZOS)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    out.save(OUT, 'WEBP', quality=70, method=6, alpha_quality=55)
    print(OUT, out.size, os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    main()
