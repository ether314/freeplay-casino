# Draws the two Coin Flip coin faces as SVG: assets/coin-face-gold.svg (heads) and assets/coin-face-cyan.svg (tails).
# Each is a coin with a milled edge of beads, a beveled rim, a recessed field and a soft shine, and nothing on the field: the game
# puts its own "H" or "T" over it, so the letter stays real text. Plain Python, no bpy. Run with: python tools/assets/coinfaces.py
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets")

PALETTES = {
    "gold": dict(rim=("#fff3b0", "#c8902a", "#7a4b10"), field=("#fff7c2", "#ffd24a", "#d98f0c", "#8a5200"), bead="#a9741e", line="#7a4b10", edge="#fff0b8"),
    "cyan": dict(rim=("#f2fbff", "#7be8ff", "#134a66"), field=("#e7f7ff", "#7be8ff", "#2a8fb8", "#134a66"), bead="#2a7da0", line="#0e3a52", edge="#d6f6ff"),
}


def face(p):
    beads = []
    n = 56
    for i in range(n):
        a = 2 * math.pi * i / n
        x, y = 100 + 91 * math.cos(a), 100 + 91 * math.sin(a)
        beads.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.1" fill="{p["bead"]}" opacity=".85"/><circle cx="{x - 0.8:.1f}" cy="{y - 0.8:.1f}" r="1.1" fill="#fff" opacity=".55"/>')
    r1, r2, r3 = p["rim"]
    f1, f2, f3, f4 = p["field"]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
<defs>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{r1}"/><stop offset=".5" stop-color="{r2}"/><stop offset="1" stop-color="{r3}"/></linearGradient>
<radialGradient id="field" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="{f1}"/><stop offset=".45" stop-color="{f2}"/><stop offset=".8" stop-color="{f3}"/><stop offset="1" stop-color="{f4}"/></radialGradient>
<radialGradient id="shine" cx=".3" cy=".25" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<clipPath id="fieldclip"><circle cx="100" cy="100" r="78"/></clipPath>
</defs>
<circle cx="100" cy="100" r="99" fill="url(#rim)"/>
<circle cx="100" cy="100" r="99" fill="none" stroke="{p["edge"]}" stroke-width="2" opacity=".8"/>
<g>{"".join(beads)}</g>
<circle cx="100" cy="100" r="82" fill="none" stroke="{p["line"]}" stroke-width="2.4" opacity=".55"/>
<circle cx="100" cy="100" r="80.5" fill="none" stroke="#fff" stroke-width="1" opacity=".35"/>
<circle cx="100" cy="100" r="78" fill="url(#field)"/>
<g clip-path="url(#fieldclip)"><ellipse cx="72" cy="62" rx="64" ry="42" fill="url(#shine)" transform="rotate(-24 72 62)"/></g>
<circle cx="100" cy="100" r="78" fill="none" stroke="{p["line"]}" stroke-width="2" opacity=".5"/>
<circle cx="100" cy="100" r="68" fill="none" stroke="{p["line"]}" stroke-width="1.2" opacity=".28"/>
</svg>
'''


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, p in PALETTES.items():
        path = os.path.join(OUT, f"coin-face-{name}.svg")
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(face(p))
        print("WROTE", os.path.abspath(path), os.path.getsize(path), "bytes")


if __name__ == "__main__":
    main()
