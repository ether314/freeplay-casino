# Draws the eight character busts in assets/girls/ (and the star scatter, star.svg) as SVG, from one shared template: a lit backdrop disc, the
# shoulders, a neck, a face with soft shading, hair in front and behind, and a rim light down one side.
# Each character has its own palette, hair, headgear and accessory (see SPECS). Seeded and deterministic.
# Run with: python tools/assets/girls.py   (plain Python, no bpy)
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "girls")

SKIN = ("#fff3e6", "#f2cdb0")
SPECS = {
    "mage": dict(bg=("#e8dcff", "#7a5ad0"), hair=("#8a5cf0", "#4a2a9a"), hair_style="long", eye="#3a1f7a", outfit=("#3a2a8a", "#1d1450"),
                 head="pointed_hat", head_col=("#2e2470", "#1a1244"), trim="#ffd76a", acc="star_pin"),
    "archer": dict(bg=("#d8f5e0", "#3f9a68"), hair=("#d8703a", "#8a3416"), hair_style="ponytail", eye="#2a5a3a", outfit=("#3d8a58", "#1f5034"),
                   head="hood", head_col=("#2f7a4a", "#174a2c"), trim="#e8c48a", acc="feather"),
    "explorer": dict(bg=("#fff0c8", "#b8823a"), hair=("#f0c460", "#b8862a"), hair_style="bob", eye="#4a3018", outfit=("#b89a5c", "#7a6234"),
                     head="safari_hat", head_col=("#d6aa6e", "#a77a3e"), trim="#8a3a2a", acc="neckerchief"),
    "chef": dict(bg=("#ffffff", "#8aa0c8"), hair=("#5a3a24", "#2a180c"), hair_style="short", eye="#3a2414", outfit=("#ffffff", "#d8dce6"),
                 head="toque", head_col=("#ffffff", "#dfe4ee"), trim="#c8ccd8", acc="none"),
    "astronaut": dict(bg=("#d6f0ff", "#2a6ab8"), hair=("#2a2a3e", "#12121e"), hair_style="short", eye="#1f3a5a", outfit=("#f2f6fb", "#b8c6d8"),
                      head="helmet", head_col=("#9fe0ff", "#2a80c0"), trim="#ff9a3a", acc="visor_stripe"),
    "musician": dict(bg=("#ffd6ec", "#b8307a"), hair=("#f06aa8", "#a0205a"), hair_style="wavy", eye="#5a1a3a", outfit=("#2a2a34", "#121218"),
                     head="headphones", head_col=("#3a3a48", "#16161e"), trim="#ff6aa8", acc="none"),
    "painter": dict(bg=("#d6f2ee", "#2a8a80"), hair=("#2a9d8f", "#16645c"), hair_style="wavy", eye="#1a4a46", outfit=("#4a78b8", "#2a4a80"),
                    head="beret", head_col=("#d03a3a", "#8a1818"), trim="#ffd76a", acc="paint_dab"),
    "queen": dict(bg=("#fff2c0", "#b8801c"), hair=("#f6d46a", "#b8862a"), hair_style="long", eye="#4a2a6a", outfit=("#8a2aa0", "#4a1058"),
                  head="crown", head_col=("#ffd45c", "#b8862a"), trim="#ffffff", acc="ermine"),
}


def hair_back(style, c):
    if style in ("long", "wavy"):
        return f'<path d="M62 86 C56 130 58 160 52 196 L148 196 C142 160 144 130 138 86 C136 52 118 34 100 34 C82 34 64 52 62 86 Z" fill="url(#hb)"/>'
    if style == "bob":
        return f'<path d="M64 84 C62 62 78 46 100 46 C122 46 138 62 136 84 C138 108 134 124 128 128 L72 128 C66 124 62 108 64 84 Z" fill="url(#hb)"/>'
    if style == "ponytail":
        return f'<path d="M136 70 C166 80 168 130 150 150 C146 138 142 120 130 104 Z" fill="url(#hb)"/>'
    return ""


def hair_front(style):
    if style == "long":
        return ('<path d="M66 82 C64 56 80 44 100 44 C120 44 136 56 134 82 C122 70 104 64 86 68 C76 72 70 76 66 82 Z" fill="url(#hf)"/>'
                '<path d="M70 82 C78 96 80 106 74 124 C68 112 64 98 70 82 Z" fill="url(#hb)" opacity=".9"/>')
    if style == "wavy":
        return ('<path d="M64 84 C60 56 80 42 100 42 C122 42 140 56 136 84 C128 72 116 66 102 70 C88 64 76 70 64 84 Z" fill="url(#hf)"/>'
                '<path d="M70 92 C64 104 70 116 62 126 C78 122 82 108 74 96 Z" fill="url(#hb)"/>'
                '<path d="M130 92 C136 104 130 116 138 126 C122 122 118 108 126 96 Z" fill="url(#hb)"/>')
    if style == "bob":
        return ('<path d="M66 84 C62 58 80 46 100 46 C120 46 138 58 134 84 C122 74 110 68 100 68 C88 68 76 74 66 84 Z" fill="url(#hf)"/>')
    if style == "ponytail":
        return ('<path d="M66 82 C64 58 80 46 100 46 C120 46 136 58 134 82 C122 70 104 66 88 70 C78 74 70 78 66 82 Z" fill="url(#hf)"/>'
                '<path d="M86 52 C96 42 116 44 124 56 C112 50 98 50 86 52 Z" fill="#fff" opacity=".25"/>')
    return ('<path d="M66 82 C64 58 80 46 100 46 C120 46 136 58 134 82 C124 70 112 64 100 64 C86 64 74 72 66 82 Z" fill="url(#hf)"/>')


def headgear(kind, c, trim):
    if kind == "pointed_hat":
        return (f'<path d="M30 80 C60 68 140 68 170 80 C160 88 40 88 30 80 Z" fill="{trim}" opacity=".0"/>'
                f'<path d="M100 2 C118 26 142 58 150 84 C120 92 80 92 50 84 C58 58 82 26 100 2 Z" fill="url(#hat)"/>'
                f'<ellipse cx="100" cy="74" rx="62" ry="10" fill="url(#hat)"/>'
                f'<path d="M92 40 l4 -7 l4 7 l7 2 l-6 4 l2 8 l-7 -4 l-7 4 l2 -8 l-6 -4 Z" fill="{trim}"/>')
    if kind == "hood":
        return (f'<path d="M54 92 C50 46 72 22 100 22 C128 22 150 46 146 92 C140 70 126 62 100 62 C74 62 60 70 54 92 Z" fill="url(#hat)"/>'
                f'<path d="M58 96 C56 70 64 60 70 58 C64 74 66 88 74 96 Z" fill="url(#hat)" opacity=".9"/>'
                f'<path d="M140 96 C144 70 136 60 130 58 C136 74 134 88 126 96 Z" fill="url(#hat)" opacity=".9"/>')
    if kind == "safari_hat":
        return (f'<ellipse cx="100" cy="66" rx="70" ry="13" fill="url(#hat)"/>'
                f'<path d="M62 66 C64 40 80 30 100 30 C120 30 136 40 138 66 Z" fill="url(#hat)"/>'
                f'<path d="M62 60 C80 66 120 66 138 60 L138 66 C120 72 80 72 62 66 Z" fill="{trim}"/>')
    if kind == "toque":
        return (f'<path d="M70 52 C60 28 78 6 100 8 C122 6 140 28 130 52 Z" fill="url(#hat)"/>'
                f'<rect x="68" y="48" width="64" height="14" rx="5" fill="url(#hat)"/>'
                f'<path d="M78 30 C86 24 92 34 100 28 C108 34 114 24 122 30" fill="none" stroke="#c8ccd8" stroke-width="2" opacity=".7"/>')
    if kind == "helmet":
        return (f'<circle cx="100" cy="92" r="66" fill="none" stroke="url(#hat)" stroke-width="9"/>'
                f'<path d="M50 88 C54 58 74 40 100 40 C126 40 146 58 150 88 C134 74 118 68 100 68 C82 68 66 74 50 88 Z" fill="#ffffff" opacity=".18"/>'
                f'<path d="M60 56 C70 44 84 38 96 36" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity=".5"/>')
    if kind == "headphones":
        return (f'<path d="M58 92 C56 40 78 22 100 22 C122 22 144 40 142 92" fill="none" stroke="url(#hat)" stroke-width="9"/>'
                f'<rect x="50" y="84" width="18" height="30" rx="8" fill="url(#hat)"/>'
                f'<rect x="132" y="84" width="18" height="30" rx="8" fill="url(#hat)"/>'
                f'<rect x="54" y="90" width="8" height="18" rx="4" fill="{trim}" opacity=".8"/>'
                f'<rect x="138" y="90" width="8" height="18" rx="4" fill="{trim}" opacity=".8"/>')
    if kind == "beret":
        return (f'<ellipse cx="104" cy="44" rx="48" ry="16" transform="rotate(-8 104 44)" fill="url(#hat)"/>'
                f'<circle cx="122" cy="32" r="4" fill="#8a1818"/>')
    if kind == "crown":
        return (f'<path d="M62 56 L70 24 L84 44 L100 16 L116 44 L130 24 L138 56 Z" fill="url(#hat)"/>'
                f'<rect x="62" y="52" width="76" height="10" rx="3" fill="{trim}" opacity=".0"/>'
                f'<circle cx="100" cy="36" r="5" fill="#ff4a6a"/><circle cx="76" cy="44" r="3.5" fill="#4ad0ff"/>'
                f'<circle cx="124" cy="44" r="3.5" fill="#4ad0ff"/>')
    return ""


def accessory(kind, trim):
    if kind == "star_pin":
        return f'<path d="M140 150 l3 -7 l3 7 l7 1 l-5 5 l2 7 l-7 -4 l-7 4 l2 -7 l-5 -5 Z" fill="{trim}"/>'
    if kind == "feather":
        return '<path d="M156 66 C172 40 170 22 164 10 C160 26 150 46 150 66 Z" fill="#f2f6ff" opacity=".9"/>'
    if kind == "neckerchief":
        return ('<path d="M74 146 L100 168 L126 146 L120 140 L100 156 L80 140 Z" fill="#c8402a"/>')
    if kind == "visor_stripe":
        return '<path d="M52 92 C68 86 132 86 148 92 C146 100 134 104 100 104 C66 104 54 100 52 92 Z" fill="#ff9a3a" opacity=".35"/>'
    if kind == "paint_dab":
        return ('<circle cx="142" cy="150" r="7" fill="#ff5a8a"/><circle cx="154" cy="142" r="5" fill="#ffd76a"/>'
                '<circle cx="132" cy="162" r="4" fill="#4ad0ff"/>')
    if kind == "ermine":
        dots = "".join(f'<circle cx="{x}" cy="{y}" r="2.2" fill="#2a1a2a"/>' for x, y in ((72, 170), (88, 176), (104, 178), (120, 176), (136, 170), (80, 186), (112, 186)))
        return ('<path d="M58 160 C70 150 130 150 142 160 C146 172 130 180 100 180 C70 180 54 172 58 160 Z" fill="#fff8ee"/>' + dots)
    return ""


def girl(name, s):
    bg1, bg2 = s["bg"]
    h1, h2 = s["hair"]
    o1, o2 = s["outfit"]
    k1, k2 = SKIN
    style = s["hair_style"]
    trim = s["trim"]
    head = headgear(s["head"], s, trim)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
<defs>
<radialGradient id="bg" cx=".5" cy=".38" r=".72"><stop offset="0" stop-color="{bg1}"/><stop offset="1" stop-color="{bg2}"/></radialGradient>
<linearGradient id="hb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{h1}"/><stop offset="1" stop-color="{h2}"/></linearGradient>
<linearGradient id="hf" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="{h1}"/><stop offset="1" stop-color="{h2}"/></linearGradient>
<linearGradient id="hat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{s["head_col"][0]}"/><stop offset="1" stop-color="{s["head_col"][1]}"/></linearGradient>
<linearGradient id="ou" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{o1}"/><stop offset="1" stop-color="{o2}"/></linearGradient>
<radialGradient id="sk" cx=".42" cy=".34" r=".8"><stop offset="0" stop-color="{k1}"/><stop offset="1" stop-color="{k2}"/></radialGradient>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".6" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".0"/></linearGradient>
</defs>
<circle cx="100" cy="100" r="96" fill="url(#bg)"/>
<circle cx="100" cy="100" r="92" fill="none" stroke="#fff" stroke-width="1.2" opacity=".25"/>
{hair_back(style, s)}
<path d="M30 200 C34 150 64 132 100 132 C136 132 166 150 170 200 Z" fill="url(#ou)"/>
<path d="M30 200 C34 150 64 132 100 132 C136 132 166 150 170 200" fill="none" stroke="url(#rim)" stroke-width="3"/>
<rect x="88" y="112" width="24" height="26" rx="8" fill="url(#sk)"/>
<ellipse cx="100" cy="92" rx="34" ry="40" fill="url(#sk)"/>
<ellipse cx="100" cy="128" rx="22" ry="5" fill="#b8806a" opacity=".18"/>
{accessory(s["acc"], trim)}
{hair_front(style)}
{head}
<ellipse cx="88" cy="94" rx="4.6" ry="5.6" fill="{s["eye"]}"/>
<ellipse cx="112" cy="94" rx="4.6" ry="5.6" fill="{s["eye"]}"/>
<circle cx="89.6" cy="92" r="1.6" fill="#fff"/><circle cx="113.6" cy="92" r="1.6" fill="#fff"/>
<path d="M81 86 Q88 83 94 86" fill="none" stroke="{h2}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<path d="M106 86 Q112 83 119 86" fill="none" stroke="{h2}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<circle cx="83" cy="106" r="5" fill="#ff8aa6" opacity=".45"/><circle cx="117" cy="106" r="5" fill="#ff8aa6" opacity=".45"/>
<path d="M97 103 Q100 106 103 103" fill="none" stroke="#b8806a" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
<path d="M91 115 Q100 124 109 115" fill="none" stroke="#b5405a" stroke-width="2.6" stroke-linecap="round"/>
</svg>
'''


def scatter_star():
    # The Girls machine's scatter: a faceted gold star on the same medallion as the busts (a lit disc and a pale ring), with a soft
    # glow behind it and a few sparkles. Each arm is split into a light and a dark half, which is what makes it read as solid.
    cx, cy, big, small = 100, 104, 64, 27
    pts = []
    for i in range(10):
        ang = math.radians(-90 + i * 36)
        rad = big if i % 2 == 0 else small
        pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    p = lambda q: f"{q[0]:.1f},{q[1]:.1f}"
    light, dark = [], []
    for k in range(5):
        tip, before, after = pts[2 * k], pts[(2 * k - 1) % 10], pts[2 * k + 1]
        light.append(f'<polygon points="{cx},{cy} {p(before)} {p(tip)}" fill="#fff6c0"/>')
        dark.append(f'<polygon points="{cx},{cy} {p(tip)} {p(after)}" fill="#e0a21c"/>')
    outline = " ".join(p(q) for q in pts)

    def sparkle(x, y, r, opacity):
        k = r * 0.22
        return (f'<path d="M{x} {y - r} Q{x + k} {y - k} {x + r} {y} Q{x + k} {y + k} {x} {y + r} Q{x - k} {y + k} {x - r} {y} Q{x - k} {y - k} {x} {y - r}Z" '
                f'fill="#fff" opacity="{opacity}"/>')

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
<defs>
<radialGradient id="bg" cx=".5" cy=".38" r=".72"><stop offset="0" stop-color="#8a6af0"/><stop offset="1" stop-color="#241660"/></radialGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
<radialGradient id="shine" cx=".34" cy=".3" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<clipPath id="starclip"><polygon points="{outline}"/></clipPath>
</defs>
<circle cx="100" cy="100" r="96" fill="url(#bg)"/>
<circle cx="100" cy="100" r="92" fill="none" stroke="#fff" stroke-width="1.2" opacity=".25"/>
<circle cx="100" cy="104" r="80" fill="url(#glow)"/>
<g>{"".join(light)}{"".join(dark)}</g>
<g clip-path="url(#starclip)"><circle cx="100" cy="104" r="70" fill="url(#shine)"/></g>
<polygon points="{outline}" fill="none" stroke="#8a5a00" stroke-width="3.4" stroke-linejoin="round"/>
<polygon points="{outline}" fill="none" stroke="#ffe9a0" stroke-width="1" stroke-linejoin="round" opacity=".6" transform="translate(-0.8 -0.8)"/>
{sparkle(42, 52, 9, 0.9)}{sparkle(160, 60, 7, 0.8)}{sparkle(150, 156, 8, 0.7)}{sparkle(52, 150, 5, 0.6)}
</svg>
'''


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, s in SPECS.items():
        path = os.path.join(OUT, f"{name}.svg")
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(girl(name, s))
        print("WROTE", os.path.abspath(path), os.path.getsize(path), "bytes")
    path = os.path.join(OUT, "star.svg")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(scatter_star())
    print("WROTE", os.path.abspath(path), os.path.getsize(path), "bytes")


if __name__ == "__main__":
    main()
