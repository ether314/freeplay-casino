# Draws the app icon: a jeweled gold crown on the brand violet, with a soft glow. Two SVGs:
#   assets/favicon.svg        rounded square, for the browser tab and as the source of icon-192.png and icon-512.png
#   assets/icon-maskable.svg  full-bleed square with the crown inside the safe zone, for the maskable icon and the Apple touch icon
# Plain Python, no bpy. The PNGs are rendered from these with tools/assets/render-svg.cjs (see docs/lanes/art.md, "Asset index").
# Run with: python tools/assets/icons.py
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets")

# the crown: five points, a base band and three jewels, drawn in a 512 box centred at (256, 256)
CROWN = (
    "M92 330 L70 170 L168 246 L256 118 L344 246 L442 170 L420 330 Z"
)


def sparkle(x, y, r, opacity):
    k = r * 0.22
    return (f'<path d="M{x} {y - r} Q{x + k} {y - k} {x + r} {y} Q{x + k} {y + k} {x} {y + r} Q{x - k} {y + k} {x - r} {y} Q{x - k} {y - k} {x} {y - r}Z" '
            f'fill="#fff" opacity="{opacity}"/>')


def crown_group(scale=1.0):
    gems = (
        '<circle cx="256" cy="128" r="22" fill="url(#ruby)" stroke="#7a0a1e" stroke-width="3"/><circle cx="249" cy="120" r="6" fill="#fff" opacity=".7"/>'
        '<circle cx="70" cy="170" r="17" fill="url(#sapphire)" stroke="#12408a" stroke-width="3"/><circle cx="65" cy="164" r="5" fill="#fff" opacity=".7"/>'
        '<circle cx="442" cy="170" r="17" fill="url(#emerald)" stroke="#0a5a30" stroke-width="3"/><circle cx="437" cy="164" r="5" fill="#fff" opacity=".7"/>'
        '<circle cx="168" cy="262" r="12" fill="url(#ruby)" stroke="#7a0a1e" stroke-width="2.5"/>'
        '<circle cx="344" cy="262" r="12" fill="url(#ruby)" stroke="#7a0a1e" stroke-width="2.5"/>'
    )
    return (
        f'<g transform="translate(256 256) scale({scale}) translate(-256 -256)">'
        '<ellipse cx="256" cy="400" rx="196" ry="22" fill="#000" opacity=".35"/>'
        f'<path d="{CROWN}" fill="url(#gold)" stroke="#8a5a10" stroke-width="8" stroke-linejoin="round"/>'
        '<path d="M92 330 L70 170 L168 246 L256 118" fill="none" stroke="#fffbe0" stroke-width="5" stroke-linejoin="round" opacity=".55"/>'
        '<rect x="96" y="326" width="320" height="58" rx="22" fill="url(#gold)" stroke="#8a5a10" stroke-width="8"/>'
        '<rect x="112" y="338" width="288" height="12" rx="6" fill="#fffbe0" opacity=".45"/>'
        + gems +
        '</g>'
    )


DEFS = '''<defs>
<radialGradient id="bg" cx=".5" cy=".32" r=".85"><stop offset="0" stop-color="#6a45d8"/><stop offset=".55" stop-color="#2c1a78"/><stop offset="1" stop-color="#120a38"/></radialGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe38a" stop-opacity=".55"/><stop offset="1" stop-color="#ffe38a" stop-opacity="0"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#f7c948"/><stop offset="1" stop-color="#c8902a"/></linearGradient>
<radialGradient id="ruby" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff8a9a"/><stop offset=".5" stop-color="#e0243e"/><stop offset="1" stop-color="#8a0a22"/></radialGradient>
<radialGradient id="sapphire" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#a8d8ff"/><stop offset=".5" stop-color="#2a8fe8"/><stop offset="1" stop-color="#0e3a8a"/></radialGradient>
<radialGradient id="emerald" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#9affc8"/><stop offset=".5" stop-color="#1fbf72"/><stop offset="1" stop-color="#0a5a34"/></radialGradient>
</defs>'''


def favicon():
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
{DEFS}
<rect width="512" height="512" rx="112" fill="url(#bg)"/>
<rect x="6" y="6" width="500" height="500" rx="106" fill="none" stroke="#fff" stroke-width="3" opacity=".16"/>
<circle cx="256" cy="262" r="220" fill="url(#glow)"/>
{crown_group(1.0)}
{sparkle(120, 96, 22, .9)}{sparkle(410, 84, 16, .8)}{sparkle(440, 410, 12, .7)}{sparkle(76, 396, 10, .6)}
</svg>
'''


def maskable():
    # full bleed, and the crown shrunk to sit inside the central safe zone (a circle of 80% of the width) so any mask shape keeps it whole
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
{DEFS}
<rect width="512" height="512" fill="url(#bg)"/>
<circle cx="256" cy="262" r="200" fill="url(#glow)"/>
{crown_group(0.66)}
{sparkle(150, 120, 16, .9)}{sparkle(380, 112, 12, .8)}
</svg>
'''


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, svg in (("favicon.svg", favicon()), ("icon-maskable.svg", maskable())):
        path = os.path.join(OUT, name)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(svg)
        print("WROTE", os.path.abspath(path), os.path.getsize(path), "bytes")


if __name__ == "__main__":
    main()
