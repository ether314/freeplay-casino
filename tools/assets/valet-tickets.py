#!/usr/bin/env python3
"""Parking Lot's valet ticket face (casino lane, 2026-12-25): a brass stub with notched sides, a cream label, a dashed tear line and two
punched holes. css/lotskin.css lays it behind each car row; the car's colour (a small emblem), its text and its parked or turned-away tint
are drawn in CSS on top. Writes assets/pieces/valet-ticket.webp (320 by 96 px, drawn at 4x and reduced for smooth edges).

Usage: python3 tools/assets/valet-tickets.py        (run from anywhere; the repo root comes from this file's place)
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "pieces" / "valet-ticket.webp"
W, H = 320, 96
S = 4  # supersampling factor
w, h = W * S, H * S


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def brass(canvas):
    """Vertical brass gradient: bright gold at the top, deeper bronze at the foot."""
    top, mid, bot = (255, 226, 122), (242, 181, 43), (184, 121, 26)
    px = ImageDraw.Draw(canvas)
    for y in range(h):
        t = y / (h - 1)
        c = lerp(top, mid, t / 0.55) if t < 0.55 else lerp(mid, bot, (t - 0.55) / 0.45)
        px.line([(0, y), (w, y)], fill=c + (255,))


def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    # the ticket's outline: a rounded rectangle with a half-circle notch on each side at mid height
    mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(mask)
    r = 22 * S
    md.rounded_rectangle([0, 0, w - 1, h - 1], radius=r, fill=255)
    notch = 14 * S
    cy = h // 2
    md.ellipse([-notch, cy - notch, notch, cy + notch], fill=0)
    md.ellipse([w - notch, cy - notch, w + notch, cy + notch], fill=0)

    body = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    brass(body)
    # the cream label, inset from the edges and clear of the notches
    label = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(label)
    ld.rounded_rectangle([14 * S, 12 * S, w - 14 * S, h - 12 * S], radius=12 * S, fill=(255, 249, 226, 255), outline=(138, 82, 0, 255), width=3 * S)
    # a thin highlight along the top of the stub
    ld.rounded_rectangle([18 * S, 16 * S, w - 18 * S, 26 * S], radius=5 * S, fill=(255, 255, 255, 70))
    body.alpha_composite(label)

    # the dashed tear line before the stub, with punched holes at its foot
    tear = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    td = ImageDraw.Draw(tear)
    x = int(w * 0.80)
    y = 12 * S
    while y < h - 12 * S:
        td.line([(x, y), (x, min(y + 6 * S, h - 12 * S))], fill=(120, 72, 0, 230), width=2 * S)
        y += 11 * S
    for hy in (cy - 22 * S, cy + 22 * S):
        td.ellipse([x - 4 * S, hy - 4 * S, x + 4 * S, hy + 4 * S], fill=(90, 52, 0, 255))
    body.alpha_composite(tear)

    body.putalpha(mask)
    out = body.resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1, percent=60, threshold=2))
    out.save(OUT, "WEBP", quality=92, method=6)
    print(f"wrote {OUT} ({W}x{H})")


if __name__ == "__main__":
    main()
