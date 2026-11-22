# Draws the six Horse Race runners as SVG: assets/horse-1.svg ... horse-6.svg, a galloping horse with a jockey in that lane's silks.
# The silks match the lane colours in js/games/horses.js (COLOURS), in the same order, and each horse has its own coat. The saddlecloth sits at
# the middle of the body, where the game's own lane number is drawn on top as real text. It covers the barrel top to bottom, so the number never spills onto the coat (a dark coat failed the contrast check). Plain Python, no bpy.
# Run with: python tools/assets/horses.py
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets")

# (silks, coat, mane and tail, name) per lane, in the order of COLOURS in horses.js: red, yellow, green, cyan, purple, pink
RUNNERS = [
    ("#ff5d6c", "#b5651d", "#4a2a10", "chestnut"),
    ("#ffd24a", "#8a4a1e", "#1c1008", "bay"),
    ("#22d283", "#d9dde2", "#8a909a", "grey"),
    ("#7be8ff", "#2e2a36", "#0c0a10", "black"),
    ("#b07aff", "#e3b25c", "#f6e6b0", "palomino"),
    ("#ff9ac8", "#b99a6a", "#4a3a22", "dun"),
]


def shade(hexcol, k):
    n = int(hexcol[1:], 16)
    ch = [n >> 16, (n >> 8) & 255, n & 255]
    ch = [round(c * (1 + k)) if k < 0 else round(c + (255 - c) * k) for c in ch]
    return "#" + "".join(f"{max(0, min(255, c)):02x}" for c in ch)


def horse(silks, coat, hair):
    dark = shade(coat, -0.35)
    leg = shade(coat, -0.18)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 92 68" width="92" height="68">
<defs>
<linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{shade(coat, 0.18)}"/><stop offset="1" stop-color="{dark}"/></linearGradient>
</defs>
<g stroke-linecap="round" stroke-linejoin="round">
<ellipse cx="46" cy="64" rx="26" ry="2.6" fill="#000" opacity=".28"/>
<g fill="none" stroke="{leg}" stroke-width="5.6">
<path d="M31 42 L13 58"/>
<path d="M35 43 L41 55 L33 63"/>
<path d="M54 43 L51 55 L59 63"/>
<path d="M58 41 L74 57"/>
</g>
<g fill="#1b1230"><circle cx="12.5" cy="58.5" r="3.2"/><circle cx="32.5" cy="63.5" r="3.2"/><circle cx="59.5" cy="63.5" r="3.2"/><circle cx="74.5" cy="57.5" r="3.2"/></g>
<path d="M25 30 Q6 25 3 41 Q12 33 25 38 Z" fill="{hair}"/>
<ellipse cx="44" cy="34" rx="23" ry="12.5" fill="url(#body)"/>
<path d="M54 31 Q62 13 73 12 L80 21 Q69 26 62 40 Z" fill="url(#body)"/>
<path d="M71 10 Q63 13 56 28 Q61 21 67 15 Z" fill="{hair}"/>
<ellipse cx="81" cy="19" rx="10" ry="5.2" transform="rotate(32 81 19)" fill="url(#body)"/>
<path d="M75 10 L78 4 L81 11 Z" fill="{dark}"/>
<circle cx="84" cy="17" r="1.2" fill="#1b1230"/>
<rect x="28" y="22" width="33" height="24" rx="5.5" fill="{silks}" stroke="#fff" stroke-width="1.5"/>
<ellipse cx="46" cy="19" rx="9" ry="6.4" transform="rotate(-18 46 19)" fill="{silks}" stroke="#fff" stroke-width="1"/>
<path d="M52 18 Q58 18 63 23" fill="none" stroke="{silks}" stroke-width="4"/>
<circle cx="57" cy="11.5" r="4.6" fill="#f2c9a0"/>
<path d="M52.4 11.5 A4.7 4.7 0 0 1 61.6 11.5 Z" fill="{silks}" stroke="#fff" stroke-width=".9"/>
<path d="M40 22 L36 36" fill="none" stroke="#fff" stroke-width="1.6" opacity=".55"/>
</g>
<ellipse cx="44" cy="34" rx="23" ry="12.5" fill="none" stroke="#fff" stroke-width="1" opacity=".22"/>
</svg>
'''


def main():
    os.makedirs(OUT, exist_ok=True)
    for i, (silks, coat, hair, _name) in enumerate(RUNNERS, start=1):
        path = os.path.join(OUT, f"horse-{i}.svg")
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(horse(silks, coat, hair))
        print("WROTE", os.path.abspath(path), os.path.getsize(path), "bytes")


if __name__ == "__main__":
    main()
