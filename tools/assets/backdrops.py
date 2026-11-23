# Generates the stage backdrops as SVG: assets/bg-gem.svg (Gem Rush), assets/bg-vault.svg (Vault Rush) and
# assets/bg-table.svg (the felt on the card and table games), assets/bg-pegs.svg (the Plinko board) and assets/bg-crash.svg
# (the Crash chart) and assets/bg-pusher.svg (the Coin Pusher cabinet; the canvas games draw it through js/backdrop.js) assets/bg-track.svg (one Horse Race lane), and assets/bg-stadium.svg and assets/bg-pitch.svg (the Penalty Shootout), assets/bg-marbles.svg (the Marble Race canvas), assets/bg-dice.svg (the dice lobby tiles), and assets/bg-sin-<name>.svg (one stage for each of the seven sin machines).
# Run with: python tools/assets/backdrops.py   (plain Python, no bpy needed). The layers, from back to front:
# a glow behind the reels, light beams from above, soft bokeh, a faint grid of light on the floor, then the
# foreground: faceted crystals (gem) or coin stacks and a vault wheel (vault). Seeded, so the output is stable.
import math, os, random

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, "..", "..", "assets")
W, H = 1200, 800


def f(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def sparkle(x, y, r, colour, opacity):
    k = r * 0.22
    d = f"M{f(x)} {f(y - r)} Q{f(x + k)} {f(y - k)} {f(x + r)} {f(y)} Q{f(x + k)} {f(y + k)} {f(x)} {f(y + r)} Q{f(x - k)} {f(y + k)} {f(x - r)} {f(y)} Q{f(x - k)} {f(y - k)} {f(x)} {f(y - r)}Z"
    return f'<path d="{d}" fill="{colour}" opacity="{opacity}"/>'


def bokeh(rng, colours, count, rmin, rmax, ymax):
    out = []
    for _ in range(count):
        x, y = rng.uniform(0, W), rng.uniform(0, ymax)
        r = rng.uniform(rmin, rmax)
        c = rng.choice(colours)
        out.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{c}" opacity="{f(rng.uniform(0.18, 0.5))}"/>')
    return "\n".join(out)


def beams(rng, colour, count):
    out = []
    for i in range(count):
        cx = W * (i + 0.5) / count + rng.uniform(-60, 60)
        spread = rng.uniform(40, 110)
        out.append(f'<polygon points="{f(cx - 14)},0 {f(cx + 14)},0 {f(cx + spread * 2.4)},{H} {f(cx - spread * 2.4)},{H}" fill="{colour}" opacity="{f(rng.uniform(0.10, 0.22))}"/>')
    return "\n".join(out)


def floor_grid(colour):
    # perspective lines converging on a point above the frame, on the lower third: a stage floor catching light
    out = []
    vx, vy = W / 2, 430
    for i in range(-9, 10):
        bx = W / 2 + i * 160
        out.append(f'<line x1="{f(vx)}" y1="{vy}" x2="{f(bx)}" y2="{H}" stroke="{colour}" stroke-width="1.4" opacity="0.16"/>')
    for k in range(1, 9):
        y = vy + (H - vy) * (k / 8) ** 1.7
        out.append(f'<line x1="0" y1="{f(y)}" x2="{W}" y2="{f(y)}" stroke="{colour}" stroke-width="1.2" opacity="0.14"/>')
    return "\n".join(out)


def crystal(x, base_y, w, h, lean, light, dark, edge):
    """A faceted crystal: a pointed prism whose left face is lit and right face shaded, with a bright edge."""
    apex = (x + lean, base_y - h)
    bl, br = (x - w / 2, base_y), (x + w / 2, base_y)
    mid = (x + w * 0.08, base_y)  # the ridge where the two faces meet, just right of centre
    left = f'<polygon points="{f(apex[0])},{f(apex[1])} {f(bl[0])},{f(bl[1])} {f(mid[0])},{f(mid[1])}" fill="{light}"/>'
    right = f'<polygon points="{f(apex[0])},{f(apex[1])} {f(mid[0])},{f(mid[1])} {f(br[0])},{f(br[1])}" fill="{dark}"/>'
    ridge = f'<line x1="{f(apex[0])}" y1="{f(apex[1])}" x2="{f(mid[0])}" y2="{f(mid[1])}" stroke="{edge}" stroke-width="2" opacity="0.7"/>'
    glint = f'<polygon points="{f(apex[0] - w * 0.06)},{f(apex[1] + h * 0.18)} {f(apex[0] - w * 0.18)},{f(apex[1] + h * 0.42)} {f(apex[0] - w * 0.04)},{f(apex[1] + h * 0.40)}" fill="#fff" opacity="0.45"/>'
    return left + right + ridge + glint


def gem_svg():
    rng = random.Random(7)
    crystals = []
    # left cluster and right cluster, tall centre crystal in each, shorter ones around it
    spec = [
        (40, 800, 150, 470, 30, "#b57cff", "#6a2ad6", "#e9d4ff"),
        (165, 800, 120, 300, -20, "#4fd0ff", "#1f6fd6", "#d8f6ff"),
        (250, 800, 90, 190, 14, "#ff6fc1", "#a3186e", "#ffd6ee"),
        (-10, 800, 90, 260, -10, "#ff6fc1", "#8a1666", "#ffd6ee"),
        (1160, 800, 150, 490, -28, "#4fd0ff", "#1f5fc0", "#d8f6ff"),
        (1035, 800, 120, 290, 18, "#b57cff", "#5a1fb8", "#e9d4ff"),
        (950, 800, 90, 185, -12, "#ff6fc1", "#a3186e", "#ffd6ee"),
        (1210, 800, 90, 250, 10, "#ff6fc1", "#8a1666", "#ffd6ee"),
    ]
    for s in spec:
        crystals.append(crystal(*s))
    # small crystals rising out of the floor between the clusters, for depth
    for x in (430, 520, 680, 770):
        crystals.append(crystal(x, 800, rng.uniform(40, 60), rng.uniform(70, 120), rng.uniform(-8, 8), "#c9a7ff", "#7b45e0", "#f4eaff"))
    sparks = "\n".join(sparkle(rng.uniform(60, 1140), rng.uniform(40, 520), rng.uniform(5, 13), "#ffe9a0", f(rng.uniform(0.4, 0.9))) for _ in range(14))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">
<defs>
<radialGradient id="core" cx=".5" cy=".3" r=".6"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".55"/><stop offset=".5" stop-color="#c77dff" stop-opacity=".18"/><stop offset="1" stop-color="#c77dff" stop-opacity="0"/></radialGradient>
<radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd0ff" stop-opacity=".5"/><stop offset="1" stop-color="#ffd0ff" stop-opacity="0"/></radialGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="bokehblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
</defs>
<rect width="{W}" height="{H}" fill="#1b0b3f"/>
<ellipse cx="600" cy="260" rx="720" ry="520" fill="url(#core)"/>
<g filter="url(#soft)" fill="url(#beam)">{beams(rng, "#fff3c4", 5)}</g>
<g filter="url(#bokehblur)">{bokeh(rng, ["#ffd76a", "#b57cff", "#4fd0ff", "#ff6fc1"], 22, 14, 46, 560)}</g>
<g>{floor_grid("#e9d4ff")}</g>
<ellipse cx="600" cy="800" rx="520" ry="150" fill="url(#pool)"/>
<g>{sparks}</g>
<g>{"".join(crystals)}</g>
<rect width="{W}" height="{H}" filter="url(#grain)"/>
</svg>
'''


def vault_svg():
    rng = random.Random(11)
    # a vault wheel, faint, behind the reels: a ring, spokes and rivets
    wheel = []
    cx, cy, R = 600, 400, 330
    wheel.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="#ffcf5a" stroke-width="18" opacity=".12"/>')
    wheel.append(f'<circle cx="{cx}" cy="{cy}" r="{R - 60}" fill="none" stroke="#ffcf5a" stroke-width="8" opacity=".10"/>')
    for k in range(8):
        a = 2 * math.pi * k / 8
        wheel.append(f'<line x1="{f(cx + 70 * math.cos(a))}" y1="{f(cy + 70 * math.sin(a))}" x2="{f(cx + (R - 60) * math.cos(a))}" y2="{f(cy + (R - 60) * math.sin(a))}" stroke="#ffcf5a" stroke-width="14" stroke-linecap="round" opacity=".10"/>')
    for k in range(24):
        a = 2 * math.pi * k / 24
        wheel.append(f'<circle cx="{f(cx + (R - 9) * math.cos(a))}" cy="{f(cy + (R - 9) * math.sin(a))}" r="5" fill="#ffe08a" opacity=".16"/>')
    wheel.append(f'<circle cx="{cx}" cy="{cy}" r="64" fill="#ffcf5a" opacity=".08"/>')

    def coin_stack(x, y, count, rx=62, ry=20, t=16):
        parts = []
        for i in range(count):
            yy = y - i * t
            parts.append(f'<ellipse cx="{x}" cy="{yy + t}" rx="{rx}" ry="{ry}" fill="#8a5a12"/>')
            parts.append(f'<rect x="{x - rx}" y="{yy}" width="{2 * rx}" height="{t}" fill="#c98a1e"/>')
            parts.append(f'<ellipse cx="{x}" cy="{yy}" rx="{rx}" ry="{ry}" fill="#ffd45c"/>')
            parts.append(f'<ellipse cx="{x}" cy="{yy}" rx="{rx - 12}" ry="{ry - 6}" fill="none" stroke="#fff0a8" stroke-width="2" opacity=".6"/>')
        return "".join(parts)

    def gold_bar(x, y, w=170, h=54, d=24):
        """A gold bar as a box: a front face, a lit top and a shaded right side. (x, y) is the front bottom-left."""
        return (f'<rect x="{x}" y="{y - h}" width="{w}" height="{h}" fill="#e8a52a"/>'
                f'<polygon points="{x},{y - h} {x + w},{y - h} {x + w + d},{y - h - d * 0.8} {x + d},{y - h - d * 0.8}" fill="#ffe08a"/>'
                f'<polygon points="{x + w},{y - h} {x + w + d},{y - h - d * 0.8} {x + w + d},{y - d * 0.8} {x + w},{y}" fill="#b5741a"/>'
                f'<rect x="{x + 10}" y="{y - h + 8}" width="{w - 20}" height="5" fill="#fff3c4" opacity=".55"/>')

    foreground = [
        coin_stack(120, 800, 6), coin_stack(230, 800, 4), coin_stack(1080, 800, 6), coin_stack(975, 800, 3),
        gold_bar(320, 786), gold_bar(346, 732), gold_bar(790, 786), gold_bar(816, 732),
    ]
    coins = []
    for _ in range(26):
        x, y = rng.uniform(0, W), rng.uniform(0, 740)
        r = rng.uniform(6, 12)
        coins.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="#ffd45c" opacity="{f(rng.uniform(0.08, 0.2))}"/>')
    sparks = "\n".join(sparkle(rng.uniform(60, 1140), rng.uniform(40, 500), rng.uniform(5, 12), "#fff3c4", f(rng.uniform(0.4, 0.9))) for _ in range(12))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">
<defs>
<radialGradient id="core" cx=".5" cy=".3" r=".6"><stop offset="0" stop-color="#ffd45c" stop-opacity=".5"/><stop offset=".55" stop-color="#e07a10" stop-opacity=".16"/><stop offset="1" stop-color="#e07a10" stop-opacity="0"/></radialGradient>
<radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe08a" stop-opacity=".45"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
</defs>
<rect width="{W}" height="{H}" fill="#2a1406"/>
<ellipse cx="600" cy="300" rx="720" ry="520" fill="url(#core)"/>
<g filter="url(#soft)" fill="url(#beam)" opacity=".8">{beams(rng, "#ffe49a", 4)}</g>
<g>{"".join(wheel)}</g>
<g>{"".join(coins)}</g>
<ellipse cx="600" cy="800" rx="520" ry="150" fill="url(#pool)"/>
<g>{sparks}</g>
<g>{"".join(foreground)}</g>
</svg>
'''


def table_svg():
    # A card-table felt, seen from above under one warm lamp (kept dim: text sits on it, and a brighter lamp pool failed the contrast check, see check-contrast.cjs): a woven green cloth (a noise weave), a pool of lamp light high in the
    # middle, faint gold betting arcs, then a dark vignette so text and cards stay readable on top.
    # the betting layout: faint arcs across the lower half (no card spots: every game places its cards differently)
    arcs = (
        '<path d="M110 700 Q600 380 1090 700" fill="none" stroke="#e8c26a" stroke-width="3" opacity=".15"/>'
        '<path d="M150 716 Q600 430 1050 716" fill="none" stroke="#e8c26a" stroke-width="1.5" opacity=".10"/>'
        '<path d="M250 760 Q600 560 950 760" fill="none" stroke="#e8c26a" stroke-width="1.5" opacity=".08"/>'
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="cloth" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#127e5a"/><stop offset=".55" stop-color="#0a4a38"/><stop offset="1" stop-color="#06382a"/></radialGradient>
<radialGradient id="lamp" gradientUnits="userSpaceOnUse" cx="600" cy="150" r="720"><stop offset="0" stop-color="#fff1c4" stop-opacity=".09"/><stop offset=".3" stop-color="#ffeab0" stop-opacity=".05"/><stop offset=".65" stop-color="#ffe7a0" stop-opacity=".02"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></radialGradient>
<radialGradient id="hot" gradientUnits="userSpaceOnUse" cx="600" cy="140" r="300"><stop offset="0" stop-color="#ffffff" stop-opacity=".04"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".02"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".45" r=".78"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<filter id="weave" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75 .95" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 .34 0"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .045 0"/></filter>
</defs>
<rect width="{W}" height="{H}" fill="url(#cloth)"/>
<rect width="{W}" height="{H}" filter="url(#weave)"/>
<g>{arcs}</g>
<rect width="{W}" height="{H}" fill="url(#lamp)"/>
<rect width="{W}" height="{H}" fill="url(#hot)"/>
<rect width="{W}" height="{H}" fill="url(#vig)"/>
<rect width="{W}" height="{H}" filter="url(#grain)"/>
</svg>
'''


def pegs_svg():
    # The Plinko board, behind the pegs: deep indigo, a spotlight cone from the top where the ball drops, soft bokeh, and a warm
    # pool along the bottom behind the bins. Sized 1200 x 1000 to match the board's 6:5 shape. The pegs and bins are the game's.
    rng = random.Random(31)
    w, h = 1200, 1000
    lights = []
    for _ in range(18):
        x, y, r = rng.uniform(0, w), rng.uniform(0, h * 0.9), rng.uniform(14, 40)
        lights.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{rng.choice(["#b57cff", "#4fd0ff", "#ffd76a", "#ff6fc1"])}" opacity="{f(rng.uniform(0.10, 0.28))}"/>')
    sparks = "\n".join(sparkle(rng.uniform(60, w - 60), rng.uniform(40, h * 0.7), rng.uniform(6, 13), "#ffe9a0", f(rng.uniform(0.35, 0.8))) for _ in range(9))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="top" cx=".5" cy="0" r=".95"><stop offset="0" stop-color="#8a4dff" stop-opacity=".45"/><stop offset=".55" stop-color="#4a24b0" stop-opacity=".2"/><stop offset="1" stop-color="#4a24b0" stop-opacity="0"/></radialGradient>
<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1e6ff" stop-opacity=".34"/><stop offset="1" stop-color="#f1e6ff" stop-opacity="0"/></linearGradient>
<radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd76a" stop-opacity=".34"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".45" r=".8"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
<filter id="soft" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="22"/></filter>
<filter id="bokehblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="#120a2e"/>
<rect width="{w}" height="{h}" fill="url(#top)"/>
<polygon points="520,0 680,0 1010,{h} 190,{h}" fill="url(#cone)" filter="url(#soft)"/>
<g filter="url(#bokehblur)">{"".join(lights)}</g>
<ellipse cx="600" cy="{h}" rx="760" ry="230" fill="url(#pool)"/>
<g>{sparks}</g>
<rect width="{w}" height="{h}" fill="url(#vig)"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def crash_svg():
    # The Crash chart, behind the line and the multiplier: a night sky with a starfield, soft nebula, and the lit limb of a
    # planet along the bottom edge. Sized 1200 x 640 to match the chart's 15:8 shape.
    rng = random.Random(41)
    w, h = 1200, 640
    stars = []
    for _ in range(170):
        x, y = rng.uniform(0, w), rng.uniform(0, h * 0.82)
        r = rng.choice([0.7, 0.9, 1.2, 1.2, 1.6, 2.1])
        stars.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{r}" fill="{rng.choice(["#ffffff", "#ffffff", "#cfe6ff", "#ffe9a0"])}" opacity="{f(rng.uniform(0.3, 0.95))}"/>')
    sparks = "\n".join(sparkle(rng.uniform(60, w - 60), rng.uniform(30, h * 0.6), rng.uniform(7, 14), "#ffffff", f(rng.uniform(0.5, 0.9))) for _ in range(6))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070320"/><stop offset=".6" stop-color="#190c47"/><stop offset="1" stop-color="#3d1b8a"/></linearGradient>
<radialGradient id="planet" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#2a1166"/><stop offset="1" stop-color="#0c0624"/></radialGradient>
<linearGradient id="limb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7be8ff" stop-opacity="0"/><stop offset=".5" stop-color="#9ff0ff" stop-opacity=".9"/><stop offset="1" stop-color="#7be8ff" stop-opacity="0"/></linearGradient>
<filter id="neb" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="46"/></filter>
<filter id="glow" x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="6"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .045 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#sky)"/>
<g filter="url(#neb)"><ellipse cx="260" cy="230" rx="260" ry="120" fill="#7b3fe4" opacity=".32"/><ellipse cx="900" cy="170" rx="280" ry="110" fill="#ff6fc1" opacity=".16"/><ellipse cx="640" cy="380" rx="340" ry="90" fill="#4fd0ff" opacity=".14"/></g>
<g>{"".join(stars)}</g>
<g>{sparks}</g>
<circle cx="600" cy="1420" r="900" fill="url(#planet)"/>
<circle cx="600" cy="1420" r="900" fill="none" stroke="url(#limb)" stroke-width="7" filter="url(#glow)" opacity=".85"/>
<circle cx="600" cy="1420" r="900" fill="none" stroke="url(#limb)" stroke-width="2" opacity=".9"/>
<ellipse cx="600" cy="560" rx="780" ry="70" fill="#9a6bff" opacity=".2" filter="url(#neb)"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def pusher_svg():
    # The Coin Pusher cabinet, behind the shelf and coins: a vault interior in brushed bronze panels with rivets, one warm lamp
    # above the shelf, a pool of light where the coins sit, and shadow toward the tray. Sized 720 x 1080 to match the 2:3
    # canvas (the shelf is at 70% of the height). The shelf, coins and tray are the game's.
    rng = random.Random(53)
    w, h = 720, 1080
    seams, rivets = [], []
    for i in range(7):
        x = i * (w / 6)
        seams.append(f'<rect x="{f(x - 2)}" y="0" width="4" height="{h}" fill="#000" opacity=".5"/><rect x="{f(x + 2)}" y="0" width="2" height="{h}" fill="#ffd89a" opacity=".10"/>')
    for i in range(6):
        for y in (60, 330, 600, 870):
            cx = i * (w / 6) + w / 12
            for dx in (-38, 38):
                rivets.append(f'<circle cx="{f(cx + dx)}" cy="{y}" r="5" fill="#8a6430" opacity=".55"/><circle cx="{f(cx + dx - 1.5)}" cy="{y - 1.5}" r="1.8" fill="#ffe3a8" opacity=".6"/>')
    sparks = "\n".join(sparkle(rng.uniform(40, w - 40), rng.uniform(30, 700), rng.uniform(5, 11), "#ffe9a0", f(rng.uniform(0.3, 0.75))) for _ in range(10))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2210"/><stop offset=".7" stop-color="#22120a"/><stop offset="1" stop-color="#0c0604"/></linearGradient>
<linearGradient id="brush" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#ffd89a" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0c0" stop-opacity=".5"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></linearGradient>
<radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd76a" stop-opacity=".42"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
<radialGradient id="vig" cx=".5" cy=".4" r=".8"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<filter id="soft" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="24"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#wall)"/>
<g>{"".join(f'<rect x="{f(i * (w / 6))}" y="0" width="{f(w / 6)}" height="{h}" fill="url(#brush)"/>' for i in range(6))}</g>
<g>{"".join(seams)}</g>
<g>{"".join(rivets)}</g>
<polygon points="300,0 420,0 700,760 20,760" fill="url(#cone)" filter="url(#soft)"/>
<ellipse cx="360" cy="760" rx="340" ry="90" fill="url(#pool)"/>
<g>{sparks}</g>
<rect y="640" width="{w}" height="{h - 640}" fill="url(#floor)"/>
<rect width="{w}" height="{h}" fill="url(#vig)"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def track_svg():
    # One Horse Race lane, stretched to fit (preserveAspectRatio none, so the finish strip stays at the same share of the lane at
    # any width): dark turf with mown stripes, white lane rails, a start line and a checkered finish strip. The winning horse
    # stops at 92% of the lane and the others at 60-83%, so the finish strip sits at about 94%. Sized 1000 x 72.
    w, h = 1000, 72
    stripes = "".join(f'<rect x="{i * 40}" y="0" width="40" height="{h}" fill="#fff" opacity="{0.05 if i % 2 else 0.0}"/>' for i in range(25))
    cells = []
    for row in range(6):
        for col in range(2):
            if (row + col) % 2 == 0:
                cells.append(f'<rect x="{936 + col * 12}" y="{row * 12}" width="12" height="12" fill="#10081f"/>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="none">
<defs>
<linearGradient id="turf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17855a"/><stop offset=".5" stop-color="#126d48"/><stop offset="1" stop-color="#0b4a31"/></linearGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="fadeR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".0"/><stop offset=".93" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
</defs>
<rect width="{w}" height="{h}" fill="url(#turf)"/>
<g>{stripes}</g>
<rect width="{w}" height="{h}" fill="url(#sheen)"/>
<rect x="0" y="3" width="{w}" height="3" fill="#fff" opacity=".6"/>
<rect x="0" y="{h - 6}" width="{w}" height="3" fill="#fff" opacity=".45"/>
<rect x="40" y="6" width="3" height="{h - 12}" fill="#fff" opacity=".4"/>
<rect x="930" y="0" width="36" height="{h}" fill="#fff" opacity=".92"/>
<g>{"".join(cells)}</g>
<rect x="926" y="0" width="4" height="{h}" fill="#ffd76a" opacity=".8"/>
<rect x="966" y="0" width="4" height="{h}" fill="#ffd76a" opacity=".8"/>
<rect width="{w}" height="{h}" fill="url(#fadeR)"/>
</svg>
'''


def stadium_svg():
    # The Penalty Shootout stage behind the goal, seen through the net: a night sky, floodlights with beams, a crowd of small heads in
    # rows (a few holding up bright phones), and a strip of dark advertising boards at the foot. Sized 760 x 700 to match the stage's
    # shape (the goal covers most of it, so the crowd and the lights show through the net and around its frame).
    rng = random.Random(61)
    w, h = 760, 700
    palette = ["#3a2a6a", "#5a2a5a", "#2a3a6a", "#6a4a2a", "#2a5a5a", "#6a2a3a"]
    heads, phones = [], []
    for row in range(11):
        y = 228 + row * 16
        depth = row / 10  # 0 at the back (dark, small), 1 at the front (brighter, larger)
        x = rng.uniform(-6, 10)
        while x < w + 10:
            r = 4.2 + depth * 2.4
            heads.append(f'<circle cx="{f(x)}" cy="{f(y + rng.uniform(-3, 3))}" r="{f(r)}" fill="{rng.choice(palette)}" opacity="{f(0.30 + depth * 0.5)}"/>')
            if rng.random() < 0.035:
                phones.append(f'<circle cx="{f(x)}" cy="{f(y - 7)}" r="1.8" fill="{rng.choice(["#ffffff", "#fff0b0", "#bfe8ff"])}"/>')
            x += rng.uniform(11, 16)
    boards = "".join(f'<rect x="{i * 95}" y="404" width="93" height="22" fill="#0c1038"/><rect x="{i * 95}" y="404" width="93" height="3" fill="#ffd76a" opacity="{0.9 if i % 2 else 0.5}"/><rect x="{i * 95 + 14}" y="412" width="{30 + (i * 17) % 30}" height="6" rx="3" fill="#7be8ff" opacity=".45"/>' for i in range(9))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050216"/><stop offset=".6" stop-color="#150a3c"/><stop offset="1" stop-color="#2a1366"/></linearGradient>
<radialGradient id="bloom" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="#fff2c8" stop-opacity=".5"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></radialGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d8" stop-opacity=".30"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></linearGradient>
<linearGradient id="roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02010c" stop-opacity=".9"/><stop offset="1" stop-color="#02010c" stop-opacity="0"/></linearGradient>
<filter id="soft" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="18"/></filter>
<filter id="depth" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.3"/></filter>
<filter id="spark" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="12"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#sky)"/>
<g filter="url(#soft)"><polygon points="40,50 100,50 330,420 -60,420" fill="url(#beam)"/><polygon points="660,50 720,50 820,420 430,420" fill="url(#beam)"/></g>
<circle cx="70" cy="52" r="86" fill="url(#bloom)"/><circle cx="690" cy="52" r="86" fill="url(#bloom)"/>
<g fill="#fff">{"".join(f'<circle cx="{cx + dx}" cy="{cy + dy}" r="4.2"/>' for cx in (70, 690) for dx in (-9, 0, 9) for cy, dy in ((52, -5), (52, 6)))}</g>
<rect y="200" width="{w}" height="70" fill="url(#roof)"/>
<g filter="url(#depth)">{"".join(heads)}</g>
<g filter="url(#spark)" opacity=".8">{"".join(phones)}</g><g>{"".join(phones)}</g>
<g>{boards}</g>
<rect y="426" width="{w}" height="{h - 426}" fill="#07041a" opacity=".55"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def pitch_svg():
    # The Penalty Shootout pitch, seen from behind the penalty spot looking at the goal: mown stripes that fan out toward the viewer, the
    # goal line, the six-yard box and the penalty box in perspective, and a pool of floodlight near the goal. Stretched to the pitch
    # (preserveAspectRatio none), sized 1200 x 400. The penalty spot itself is the game's own element, at about 20% down.
    w, h = 1200, 400
    stripes = "".join(
        f'<polygon points="{f(600 + (i - 8) * 64)},0 {f(600 + (i - 7) * 64)},0 {f(600 + (i - 7) * 160)},{h} {f(600 + (i - 8) * 160)},{h}" fill="#fff" opacity="{0.06 if i % 2 else 0.0}"/>'
        for i in range(-2, 18)
    )
    lines = (
        '<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" opacity=".85">'
        '<line x1="0" y1="10" x2="1200" y2="10" stroke-width="5"/>'
        '<polyline points="460,10 436,52 764,52 740,10" stroke-width="4"/>'
        '<polyline points="230,10 130,214 1070,214 970,10" stroke-width="4"/>'
        '</g>'
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="none">
<defs>
<linearGradient id="turf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b7d4c"/><stop offset="1" stop-color="#14663d"/></linearGradient>
<radialGradient id="light" cx=".5" cy="0" r=".7"><stop offset="0" stop-color="#fff6d8" stop-opacity=".30"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
<linearGradient id="near" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="14"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .06 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#turf)"/>
<g>{stripes}</g>
{lines}
<rect width="{w}" height="{h}" fill="url(#light)"/>
<rect width="{w}" height="{h}" fill="url(#near)"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def marbles_svg():
    # The Marble Race track, behind the ramps and marbles: a tall lane in a toy-run cabinet, rows of lights down both side walls, a soft
    # spotlight from the top, and a glowing finish band with a checkered strip where the game draws its finish line (87% of the height).
    # Sized 720 x 1080 to match the 2:3 canvas.
    rng = random.Random(71)
    w, h = 720, 1080
    finish = 940  # 87% of 1080
    lights = []
    for i, y in enumerate(range(70, finish - 20, 64)):
        colour = ["#ff6fc1", "#ffd76a", "#4fd0ff", "#b57cff"][i % 4]
        for x in (22, w - 22):
            lights.append(f'<circle cx="{x}" cy="{y}" r="11" fill="{colour}" opacity=".35" filter="url(#bloom)"/><circle cx="{x}" cy="{y}" r="5" fill="{colour}"/><circle cx="{x - 1.5}" cy="{y - 1.5}" r="1.8" fill="#fff" opacity=".8"/>')
    sparks = "\n".join(sparkle(rng.uniform(70, w - 70), rng.uniform(40, finish - 60), rng.uniform(5, 11), "#ffe9a0", f(rng.uniform(0.3, 0.7))) for _ in range(9))
    checks = []
    for col in range(30):
        for row in range(2):
            if (col + row) % 2 == 0:
                checks.append(f'<rect x="{col * 24}" y="{finish + 6 + row * 12}" width="24" height="12" fill="#fff" opacity=".85"/>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d1b78"/><stop offset=".8" stop-color="#150b40"/><stop offset="1" stop-color="#07041a"/></linearGradient>
<linearGradient id="lane" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#cdbdff" stop-opacity=".10"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe6ff" stop-opacity=".38"/><stop offset="1" stop-color="#efe6ff" stop-opacity="0"/></linearGradient>
<linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd76a" stop-opacity="0"/><stop offset="1" stop-color="#ffd76a" stop-opacity=".5"/></linearGradient>
<linearGradient id="tray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a5a"/><stop offset="1" stop-color="#0a0620"/></linearGradient>
<radialGradient id="vig" cx=".5" cy=".4" r=".8"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
<filter id="soft" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="24"/></filter>
<filter id="bloom" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="15"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#base)"/>
<rect x="50" width="{w - 100}" height="{finish}" fill="url(#lane)"/>
<rect x="44" width="3" height="{finish}" fill="#fff" opacity=".12"/><rect x="{w - 47}" width="3" height="{finish}" fill="#fff" opacity=".12"/>
<polygon points="300,0 420,0 640,{finish} 80,{finish}" fill="url(#cone)" filter="url(#soft)"/>
<g>{"".join(lights)}</g>
<g>{sparks}</g>
<rect y="{finish - 150}" width="{w}" height="150" fill="url(#glow)"/>
<rect y="{finish}" width="{w}" height="{h - finish}" fill="url(#tray)"/>
<g>{"".join(checks)}</g>
<rect y="{finish}" width="{w}" height="4" fill="#ffd76a" opacity=".85"/>
<rect width="{w}" height="{h}" fill="url(#vig)"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


# ---- the seven sin machines: one illustrated stage each (assets/bg-sin-<name>.svg) ---------------------------------------------------
# Every machine keeps its own colour scheme from css/sins.css and gets a motif that hugs the sides and the floor, so the reels in the
# middle stay clear: grand columns (pride), coin stacks (greed), embers and flames (wrath), vines (envy), a moonlit hillside (sloth),
# warm bokeh and fruit (gluttony) and falling petals (lust). Nothing occult: those were removed from these machines on purpose.
SIN_THEMES = {
    "pride": dict(c=("#3a2a7a", "#1c1446", "#08051c"), accent="#ffd76a"),
    "greed": dict(c=("#1e6a44", "#0c3a24", "#04150d"), accent="#ffd76a"),
    "wrath": dict(c=("#9a2a12", "#4a0e0a", "#140404"), accent="#ff9a3a"),
    "envy": dict(c=("#386d26", "#1d3d14", "#081406"), accent="#b6ff6a"),  # a little darker than sins.css's green at the centre: the tagline sits there and was 4.48:1 at 320 px
    "sloth": dict(c=("#2e6464", "#163a3c", "#061416"), accent="#bfeff0"),
    "gluttony": dict(c=("#7a3262", "#3c1632", "#120510"), accent="#ffb36a"),
    "lust": dict(c=("#9a1c4a", "#4a0c24", "#14040a"), accent="#ff7fa8"),
}


def _motif_pride(rng, accent):
    out = []
    for x in (110, 1090):  # two tall columns with a capital and a base, catching light on their inner edge
        out.append(f'<rect x="{x - 46}" y="120" width="92" height="640" fill="url(#col)"/><rect x="{x - 62}" y="96" width="124" height="30" rx="6" fill="{accent}" opacity=".55"/><rect x="{x - 62}" y="750" width="124" height="34" rx="6" fill="{accent}" opacity=".45"/>')
        out.append(f'<rect x="{x - 46 + (62 if x < 600 else 0)}" y="126" width="30" height="620" fill="#fff" opacity=".10"/>')
    for i in range(7):  # gold rays fanning from above the reels
        a = -62 + i * 20.7
        out.append(f'<polygon points="600,-40 {f(600 + 1100 * math.tan(math.radians(a - 3)))},900 {f(600 + 1100 * math.tan(math.radians(a + 3)))},900" fill="{accent}" opacity=".07"/>')
    return "".join(out)


def _motif_greed(rng, accent):
    out = []
    for x, n in ((120, 6), (1080, 7), (230, 3), (970, 3)):  # coin stacks, tallest at the edges
        for k in range(n):
            y = 770 - k * 22
            out.append(f'<ellipse cx="{x}" cy="{y}" rx="62" ry="17" fill="#8a5a10"/><ellipse cx="{x}" cy="{y - 7}" rx="62" ry="17" fill="url(#coin)"/><ellipse cx="{x - 8}" cy="{y - 10}" rx="30" ry="6" fill="#fff" opacity=".28"/>')
    for _ in range(16):  # coins drifting down, out of focus
        x, y, r = rng.uniform(40, 1160), rng.uniform(40, 600), rng.uniform(9, 22)
        out.append(f'<g opacity="{f(rng.uniform(.25, .6))}" filter="url(#blur3)"><circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="url(#coin)"/></g>')
    return "".join(out)


def _motif_wrath(rng, accent):
    out = []
    # flames along the floor: a row of pointed tongues, tall at the edges and low behind the reels, drawn back to front so the
    # brightest sit in front; blurred a little so they glow but their tips stay pointed
    for layer, (colour, lift, alpha) in enumerate((("#b02a0a", 0, .85), ("#ff5a1a", 26, .9), ("#ffb03a", 56, .9))):
        for i in range(15):
            cx = 40 + i * 80 + rng.uniform(-24, 24)
            edge = abs(cx - 600) / 600  # 0 in the middle, 1 at the sides
            h = (120 + 330 * edge ** 1.4) * rng.uniform(.7, 1.15) - lift
            w = rng.uniform(34, 56)
            lean = rng.uniform(-30, 30)
            base = 840
            out.append(f'<path d="M{f(cx - w)} {base} Q{f(cx - w * .7)} {f(base - h * .55)} {f(cx + lean)} {f(base - h)} Q{f(cx + w * .7)} {f(base - h * .5)} {f(cx + w)} {base} Z" fill="{colour}" opacity="{alpha}" filter="url(#blur3)"/>')
    for _ in range(46):  # embers
        x, y = rng.uniform(0, 1200), rng.uniform(80, 780)
        out.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(rng.uniform(1.4, 4.2))}" fill="{rng.choice([accent, "#ffd24a", "#ff5a2a"])}" opacity="{f(rng.uniform(.4, .95))}"/>')
    return "".join(out)


def _motif_envy(rng, accent):
    out = []
    for side in (0, 1):  # a vine up each side, with leaves
        x0 = 40 if side == 0 else 1160
        d = f'M{x0} 800 C{x0 + (80 if side == 0 else -80)} 600 {x0 - (40 if side == 0 else -40)} 420 {x0 + (60 if side == 0 else -60)} 200 S{x0} 60 {x0 + (40 if side == 0 else -40)} -20'
        out.append(f'<path d="{d}" fill="none" stroke="#143a0e" stroke-width="12" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{accent}" stroke-width="3" opacity=".5" stroke-linecap="round"/>')
        for k in range(11):
            y = 760 - k * 64
            lx = x0 + (rng.uniform(20, 90) if side == 0 else -rng.uniform(20, 90))
            out.append(f'<ellipse cx="{f(lx)}" cy="{y}" rx="34" ry="14" fill="#2f7a1e" opacity=".85" transform="rotate({f(rng.uniform(-50, 50))} {f(lx)} {y})"/><ellipse cx="{f(lx)}" cy="{y}" rx="26" ry="3" fill="{accent}" opacity=".2" transform="rotate({f(rng.uniform(-50, 50))} {f(lx)} {y})"/>')
    out.append("".join(f'<circle cx="{f(rng.uniform(0, 1200))}" cy="{f(rng.uniform(40, 700))}" r="{f(rng.uniform(6, 16))}" fill="{accent}" opacity="{f(rng.uniform(.05, .12))}" filter="url(#blur3)"/>' for _ in range(14)))
    return "".join(out)


def _motif_sloth(rng, accent):
    out = [f'<circle cx="930" cy="190" r="150" fill="url(#moonglow)"/><circle cx="930" cy="190" r="70" fill="#eaffff" opacity=".9"/><circle cx="905" cy="172" r="12" fill="#bfeff0" opacity=".6"/><circle cx="950" cy="214" r="8" fill="#bfeff0" opacity=".5"/>']
    for _ in range(60):  # a still sky of stars
        out.append(f'<circle cx="{f(rng.uniform(0, 1200))}" cy="{f(rng.uniform(0, 520))}" r="{f(rng.uniform(.6, 1.8))}" fill="#fff" opacity="{f(rng.uniform(.3, .9))}"/>')
    for y, c, o in ((620, "#1f4a4c", .85), (690, "#12383a", .95), (760, "#0a2628", 1)):  # layered hills
        pts = " ".join(f"{x},{f(y + 40 * math.sin(x / 190 + y))}" for x in range(0, 1261, 60))
        out.append(f'<polygon points="0,900 {pts} 1260,900" fill="{c}" opacity="{o}"/>')
    for x, y, rx in ((260, 150, 170), (700, 90, 210), (1040, 330, 150)):  # slow clouds
        out.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="30" fill="#cfeeee" opacity=".16" filter="url(#blur6)"/>')
    return "".join(out)


def _motif_gluttony(rng, accent):
    out = []
    for _ in range(22):  # warm bokeh
        out.append(f'<circle cx="{f(rng.uniform(0, 1200))}" cy="{f(rng.uniform(60, 700))}" r="{f(rng.uniform(16, 50))}" fill="{rng.choice([accent, "#ff8fc8", "#ffd76a"])}" opacity="{f(rng.uniform(.10, .26))}" filter="url(#blur6)"/>')
    for x in range(40, 1200, 130):  # a row of round fruit along the floor, peaches and plums
        r = rng.uniform(34, 58)
        y = 790 - r * 0.2
        col = rng.choice([("#ffb08a", "#e0663a"), ("#9a3a8a", "#4a1646"), ("#ffd76a", "#e0902a")])
        out.append(f'<circle cx="{x + rng.uniform(-20, 20):.0f}" cy="{f(y)}" r="{f(r)}" fill="{col[1]}"/><circle cx="{x - r * .25 + rng.uniform(-20, 20):.0f}" cy="{f(y - r * .3)}" r="{f(r * .6)}" fill="{col[0]}" opacity=".7"/>')
    for x in (180, 1020):  # steam curling up
        out.append(f'<path d="M{x} 700 C{x - 60} 600 {x + 60} 520 {x - 20} 420 S{x + 40} 280 {x} 200" fill="none" stroke="#fff" stroke-width="14" opacity=".08" filter="url(#blur6)"/>')
    return "".join(out)


def _motif_lust(rng, accent):
    out = []
    for _ in range(48):  # petals falling, some out of focus
        x, y = rng.uniform(0, 1200), rng.uniform(0, 800)
        rx, ry = rng.uniform(8, 24), rng.uniform(5, 13)
        blur = ' filter="url(#blur3)"' if rng.random() < .35 else ""
        out.append(f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(rx)}" ry="{f(ry)}" fill="{rng.choice([accent, "#ff4f86", "#ffb3cb"])}" opacity="{f(rng.uniform(.3, .8))}" transform="rotate({f(rng.uniform(0, 180))} {f(x)} {f(y)})"{blur}/>')
    out.append(f'<ellipse cx="600" cy="800" rx="640" ry="120" fill="{accent}" opacity=".16" filter="url(#blur6)"/>')
    return "".join(out)


SIN_MOTIFS = {"pride": _motif_pride, "greed": _motif_greed, "wrath": _motif_wrath, "envy": _motif_envy, "sloth": _motif_sloth, "gluttony": _motif_gluttony, "lust": _motif_lust}


def sin_svg(name):
    th = SIN_THEMES[name]
    c0, c1, c2 = th["c"]
    accent = th["accent"]
    rng = random.Random(100 + list(SIN_THEMES).index(name))
    motif = SIN_MOTIFS[name](rng, accent)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">
<defs>
<radialGradient id="base" cx=".5" cy=".3" r=".85"><stop offset="0" stop-color="{c0}"/><stop offset=".45" stop-color="{c1}"/><stop offset=".85" stop-color="{c2}"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".45" r=".8"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
<linearGradient id="col" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{accent}" stop-opacity=".12"/><stop offset=".5" stop-color="{accent}" stop-opacity=".30"/><stop offset="1" stop-color="{accent}" stop-opacity=".10"/></linearGradient>
<radialGradient id="coin" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#e0a82a"/><stop offset="1" stop-color="#8a5a10"/></radialGradient>
<linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff5a1a"/><stop offset=".6" stop-color="#ff9a2a"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></linearGradient>
<radialGradient id="moonglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#eaffff" stop-opacity=".55"/><stop offset="1" stop-color="#eaffff" stop-opacity="0"/></radialGradient>
<filter id="blur3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="blur6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="{20 + list(SIN_THEMES).index(name)}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
</defs>
<rect width="{W}" height="{H}" fill="url(#base)"/>
<g>{motif}</g>
<rect width="{W}" height="{H}" fill="url(#vig)"/>
<rect width="{W}" height="{H}" filter="url(#grain)"/>
</svg>
'''


def dice_svg():
    # The dice lobby tiles, behind two dice: a dark crimson velvet tray under one hot light, with a thin gold rim line inside the frame, a faint diamond quilting, and a pool of
    # light where the dice land. Sized 1200 x 800 like the other stage backdrops; the tiles show it as a cover background.
    rng = random.Random(83)
    w, h = 1200, 800
    quilt = []
    for row in range(-1, 13):
        for col in range(-1, 19):
            x = col * 72 + (36 if row % 2 else 0)
            y = row * 72
            quilt.append(f'<path d="M{x} {y - 36} L{x + 36} {y} L{x} {y + 36} L{x - 36} {y} Z" fill="none" stroke="#000" stroke-width="2" opacity=".22"/>')
            quilt.append(f'<circle cx="{x}" cy="{y}" r="2.6" fill="#ffd9a0" opacity=".16"/>')
    sparks = "\n".join(sparkle(rng.uniform(80, w - 80), rng.uniform(60, h - 60), rng.uniform(5, 10), "#ffe9a0", f(rng.uniform(0.25, 0.6))) for _ in range(8))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="velvet" cx=".5" cy=".42" r=".78"><stop offset="0" stop-color="#8a1d3a"/><stop offset=".55" stop-color="#4a0f26"/><stop offset="1" stop-color="#1a0510"/></radialGradient>
<radialGradient id="lamp" gradientUnits="userSpaceOnUse" cx="600" cy="330" r="560"><stop offset="0" stop-color="#ffd9b0" stop-opacity=".34"/><stop offset=".45" stop-color="#ffb8a0" stop-opacity=".12"/><stop offset="1" stop-color="#ffb8a0" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".45" r=".8"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#c8902a"/><stop offset="1" stop-color="#fff3b0"/></linearGradient>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="16"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .06 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#velvet)"/>
<g>{"".join(quilt)}</g>
<rect width="{w}" height="{h}" fill="url(#lamp)"/>
<g>{sparks}</g>
<rect x="46" y="46" width="{w - 92}" height="{h - 92}" rx="40" fill="none" stroke="url(#rim)" stroke-width="5" opacity=".7"/>
<rect x="64" y="64" width="{w - 128}" height="{h - 128}" rx="30" fill="none" stroke="#ffe9a0" stroke-width="1.5" opacity=".35"/>
<rect width="{w}" height="{h}" fill="url(#vig)"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def catch_svg():
    # Gem Catch: a crystal cave seen from inside. Stalactites hang across the top, two faint shafts of light come down the middle, and crystal clusters glow in the bottom corners.
    # The centre lane stays dark and plain because gems, crowns and bombs fall through it. Sized 900 x 600 (3:2): with background-size: cover a phone's tall stage shows the middle 55%, a desktop's wide one nearly all of it.
    rng = random.Random(61)
    w, h = 900, 600
    stalactites = []
    x = -20.0
    while x < w + 20:
        bw = rng.uniform(38, 84)
        bh = rng.choice([34, 48, 62, 78, 96, 120]) * rng.uniform(0.8, 1.15)
        if w * 0.32 < x + bw / 2 < w * 0.68:
            bh *= 0.55  # shorter over the middle, so the falling lane reads as open
        tip = x + bw / 2 + rng.uniform(-8, 8)
        stalactites.append(f'<path d="M{f(x)} -4 L{f(x + bw)} -4 Q{f(x + bw * 0.62)} {f(bh * 0.55)} {f(tip)} {f(bh)} Q{f(x + bw * 0.34)} {f(bh * 0.5)} {f(x)} -4Z" fill="url(#rock)"/>')
        stalactites.append(f'<path d="M{f(x + bw * 0.12)} 2 Q{f(x + bw * 0.34)} {f(bh * 0.5)} {f(tip - 1)} {f(bh - 4)}" fill="none" stroke="#a98bff" stroke-width="1.6" opacity=".38"/>')
        x += bw * rng.uniform(0.62, 0.9)
    dust = []
    for _ in range(110):
        dust.append(f'<circle cx="{f(rng.uniform(0, w))}" cy="{f(rng.uniform(40, h - 80))}" r="{f(rng.uniform(0.7, 1.9))}" fill="{rng.choice(["#cfd8ff", "#ffe9a0", "#b9a2ff"])}" opacity="{f(rng.uniform(0.18, 0.6))}"/>')
    sparks = "\n".join(sparkle(rng.uniform(40, w - 40), rng.uniform(120, h - 140), rng.uniform(5, 9), "#ffffff", f(rng.uniform(0.35, 0.7))) for _ in range(9))
    clusters = []
    for cx, base, scale, mirror in ((w * 0.12, h + 6, 1.0, 1), (w * 0.27, h + 6, 0.7, 1), (w * 0.88, h + 6, 1.05, -1), (w * 0.73, h + 6, 0.68, -1)):
        for dx, hh, ww, lean, light, dark in ((0, 150, 52, -10, "#73f0e3", "#1e8f9c"), (34 * mirror, 108, 40, 14 * mirror, "#ff9ad8", "#a52c86"), (-30 * mirror, 82, 34, -6, "#9fb6ff", "#4458c9"), (62 * mirror, 64, 30, 10 * mirror, "#73f0e3", "#1e8f9c")):
            clusters.append(crystal(cx + dx * scale, base, ww * scale, hh * scale, lean * scale, light, dark, "#ffffff"))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#090520"/><stop offset=".55" stop-color="#170b3f"/><stop offset="1" stop-color="#2b1470"/></linearGradient>
<linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0620"/><stop offset="1" stop-color="#2a1a63"/></linearGradient>
<linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9d4ff" stop-opacity=".16"/><stop offset="1" stop-color="#b9d4ff" stop-opacity="0"/></linearGradient>
<radialGradient id="pool" cx=".5" cy="1" r=".6"><stop offset="0" stop-color="#7b5cff" stop-opacity=".38"/><stop offset="1" stop-color="#7b5cff" stop-opacity="0"/></radialGradient>
<filter id="blur" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .04 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#bg)"/>
<g filter="url(#blur)"><polygon points="{w * 0.36},0 {w * 0.46},0 {w * 0.58},{h} {w * 0.26},{h}" fill="url(#shaft)"/>
<polygon points="{w * 0.56},0 {w * 0.62},0 {w * 0.86},{h} {w * 0.64},{h}" fill="url(#shaft)" opacity=".7"/></g>
<ellipse cx="{w / 2}" cy="{h + 40}" rx="{w * 0.62}" ry="150" fill="url(#pool)"/>
<g>{"".join(dust)}</g>
<g>{sparks}</g>
<g filter="url(#glow)" opacity=".55">{"".join(clusters)}</g>
<g>{"".join(clusters)}</g>
<g>{"".join(stalactites)}</g>
<rect y="{h - 10}" width="{w}" height="10" fill="#0b0620"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def stack_svg():
    # Stack Tower: a city at dusk with a tower crane. Sky from deep indigo to a magenta and amber horizon, a moon, two layers of skyline with a few lit windows, the crane on the left.
    # The centre top stays clear for the sliding slab. Sized 900 x 600 (3:2), like the cave; the stage keeps the bottom in view (background-position: center 70%).
    rng = random.Random(73)
    w, h = 900, 600
    stars = []
    for _ in range(130):
        stars.append(f'<circle cx="{f(rng.uniform(0, w))}" cy="{f(rng.uniform(0, h * 0.5))}" r="{rng.choice([0.7, 0.9, 1.2, 1.5])}" fill="{rng.choice(["#ffffff", "#ffffff", "#cfe6ff", "#ffe9a0"])}" opacity="{f(rng.uniform(0.3, 0.9))}"/>')

    def skyline(seed, base, hmin, hmax, fill, windows, wmin=34, wmax=72):
        r = random.Random(seed)
        x, parts, lit = -10.0, [], []
        while x < w + 10:
            bw = r.uniform(wmin, wmax)
            bh = r.uniform(hmin, hmax)
            parts.append(f'<rect x="{f(x)}" y="{f(base - bh)}" width="{f(bw)}" height="{f(bh + 2)}" fill="{fill}"/>')
            if r.random() < 0.3:
                parts.append(f'<rect x="{f(x + bw * 0.42)}" y="{f(base - bh - 16)}" width="3" height="16" fill="{fill}"/>')  # an antenna
            if windows:
                for row in range(int(bh // 17)):
                    for col in range(int(bw // 13)):
                        if r.random() < 0.16:
                            lit.append(f'<rect x="{f(x + 6 + col * 13)}" y="{f(base - bh + 9 + row * 17)}" width="5" height="7" fill="{windows}" opacity="{f(r.uniform(0.45, 0.9))}"/>')
            x += bw - r.uniform(2, 8)  # overlap the next building, so the sky never shows as a bright line between two
        return "".join(parts), "".join(lit)

    back, back_lit = skyline(5, h - 50, 60, 190, "#2a1470", "#ffd98a")
    front, front_lit = skyline(9, h, 40, 125, "#120930", "#ffd98a", 44, 90)
    # a tower crane: mast, jib, counter-jib, cable and a hanging slab, drawn as thin lines in the front layer's colour
    mx, top = 252, 178  # the mast's left edge and the height of its top
    crane = (
        '<g stroke="#0c0624" stroke-width="3" fill="none" stroke-linecap="square">'
        f'<line x1="{mx}" y1="{h}" x2="{mx}" y2="{top}"/><line x1="{mx + 12}" y1="{h}" x2="{mx + 12}" y2="{top}"/>'
        + "".join(f'<line x1="{mx}" y1="{y}" x2="{mx + 12}" y2="{y - 16}"/>' for y in range(h, top + 16, -32))
        + f'<line x1="{mx - 62}" y1="{top - 4}" x2="{mx + 290}" y2="{top - 4}" stroke-width="4"/><line x1="{mx + 6}" y1="{top - 24}" x2="{mx + 6}" y2="{top}"/>'
        f'<line x1="{mx + 6}" y1="{top - 26}" x2="{mx - 62}" y2="{top - 4}" stroke-width="1.6"/><line x1="{mx + 6}" y1="{top - 26}" x2="{mx + 286}" y2="{top - 4}" stroke-width="1.6"/>'
        f'<line x1="{mx + 240}" y1="{top - 2}" x2="{mx + 240}" y2="{top + 70}" stroke-width="1.6"/></g>'
        f'<rect x="{mx + 216}" y="{top + 68}" width="48" height="12" rx="2" fill="#0c0624"/>'
        f'<rect x="{mx - 58}" y="{top - 4}" width="26" height="16" fill="#0c0624"/>'
        f'<circle cx="{mx + 6}" cy="{top - 28}" r="4" fill="#ff5a6e"/><circle cx="{mx + 6}" cy="{top - 28}" r="11" fill="#ff5a6e" opacity=".3" filter="url(#glow)"/>'
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#080421"/><stop offset=".4" stop-color="#1c0d52"/><stop offset=".72" stop-color="#6a2790"/><stop offset=".9" stop-color="#d4596f"/><stop offset="1" stop-color="#ff9a5c"/></linearGradient>
<radialGradient id="moon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d8" stop-opacity=".9"/><stop offset=".35" stop-color="#ffe9a0" stop-opacity=".25"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
<filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="haze" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .04 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#sky)"/>
<g>{"".join(stars)}</g>
<circle cx="{w * 0.7}" cy="135" r="92" fill="url(#moon)"/>
<circle cx="{w * 0.7}" cy="135" r="26" fill="#fff6d8"/>
<ellipse cx="{w / 2}" cy="{h - 70}" rx="{w * 0.7}" ry="70" fill="#ff9a5c" opacity=".3" filter="url(#haze)"/>
<g>{back}</g><g>{back_lit}</g>
<g>{front}</g><g>{front_lit}</g>
{crane}
<rect y="{h - 8}" width="{w}" height="8" fill="#0a0620"/><rect y="{h - 9}" width="{w}" height="1.5" fill="#e8c46a" opacity=".7"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def gemstack_svg():
    # Gem Stack: aurora over snowy mountains. Violet night sky with two soft ribbons of green and violet light across the upper half, stars, three layers of peaks at the bottom.
    # Drawn at the canvas's own 360 x 540; js/backdrop.js paints it as a cover background, and the game's old sky gradient stays underneath as the fallback.
    rng = random.Random(83)
    w, h = 360, 540
    stars = "".join(
        f'<circle cx="{f(rng.uniform(0, w))}" cy="{f(rng.uniform(0, h * 0.66))}" r="{rng.choice([0.6, 0.8, 1.0, 1.3, 1.7])}" fill="{rng.choice(["#ffffff", "#ffffff", "#cfe6ff", "#ffe9a0"])}" opacity="{f(rng.uniform(0.25, 0.9))}"/>'
        for _ in range(110)
    )

    def peaks(seed, base, hmin, hmax, step, fill, cap=None):
        r = random.Random(seed)
        pts = [(-10, base)]
        x = -10.0
        tops = []
        while x < w + 20:
            x += r.uniform(step * 0.6, step * 1.2)
            top = base - r.uniform(hmin, hmax)
            valley = base - r.uniform(0, hmin * 0.5)
            pts.append((x - step * 0.3, valley))
            pts.append((x, top))
            tops.append((x, top))
        pts.append((w + 20, base))
        pts.append((w + 20, h))
        pts.append((-10, h))
        body = f'<polygon points="{" ".join(f(a) + "," + f(b) for a, b in pts)}" fill="{fill}"/>'
        snow = ""
        if cap:
            for tx, ty in tops:
                if ty < base - hmin * 1.1:
                    snow += f'<polygon points="{f(tx)},{f(ty)} {f(tx - 13)},{f(ty + 20)} {f(tx - 4)},{f(ty + 16)} {f(tx + 2)},{f(ty + 24)} {f(tx + 8)},{f(ty + 15)} {f(tx + 14)},{f(ty + 21)}" fill="{cap}" opacity=".75"/>'
        return body + snow

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#150d44"/><stop offset=".55" stop-color="#23197a"/><stop offset="1" stop-color="#0b0630"/></linearGradient>
<linearGradient id="rib1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#37e8c4" stop-opacity="0"/><stop offset=".35" stop-color="#37e8c4" stop-opacity=".55"/><stop offset=".7" stop-color="#8a5cff" stop-opacity=".5"/><stop offset="1" stop-color="#8a5cff" stop-opacity="0"/></linearGradient>
<linearGradient id="rib2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6fc1" stop-opacity="0"/><stop offset=".4" stop-color="#8a5cff" stop-opacity=".45"/><stop offset=".8" stop-color="#37e8c4" stop-opacity=".4"/><stop offset="1" stop-color="#37e8c4" stop-opacity="0"/></linearGradient>
<filter id="aur" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur stdDeviation="13"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="12"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .04 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#sky)"/>
<g>{stars}</g>
<g filter="url(#aur)">
<path d="M-20 170 C60 90 120 210 200 150 S320 70 390 130 L390 190 C320 130 250 230 190 200 S60 150 -20 230 Z" fill="url(#rib1)"/>
<path d="M-20 270 C70 200 140 300 220 240 S330 190 390 240 L390 280 C320 235 250 320 200 300 S80 250 -20 320 Z" fill="url(#rib2)"/>
</g>
<mask id="cres"><rect width="{w}" height="{h}" fill="#fff"/><circle cx="71" cy="59" r="13" fill="#000"/></mask>
<circle cx="64" cy="64" r="15" fill="#fff6d8" opacity=".85" mask="url(#cres)"/>
<g>{peaks(2, 470, 70, 150, 54, "#251c7e", "#dfe9ff")}</g>
<g>{peaks(4, 500, 40, 100, 46, "#14105a")}</g>
<g>{peaks(6, 530, 22, 60, 38, "#0a0834")}</g>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def breaker_svg():
    # Gem Breaker: a synthwave horizon. Deep violet sky with stars, a striped sun low behind the middle, a dark ridge on the horizon, and a glowing perspective grid under the paddle.
    # 360 x 540, the canvas's own size; the bricks sit in the sky above, the ball and paddle cross the sun and grid.
    rng = random.Random(97)
    w, h = 360, 540
    hz = 430  # the horizon
    stars = "".join(
        f'<circle cx="{f(rng.uniform(0, w))}" cy="{f(rng.uniform(0, hz * 0.8))}" r="{rng.choice([0.6, 0.8, 1.0, 1.4])}" fill="{rng.choice(["#ffffff", "#cfe6ff", "#ffd0f0"])}" opacity="{f(rng.uniform(0.25, 0.85))}"/>'
        for _ in range(90)
    )
    vlines = "".join(f'<line x1="{w / 2}" y1="{hz}" x2="{f(w / 2 + i * 70)}" y2="{h}" stroke="#ff6fc1" stroke-width="1.2" opacity=".42"/>' for i in range(-9, 10))
    hlines = "".join(
        f'<line x1="0" y1="{f(hz + (h - hz) * (k / 6) ** 1.8)}" x2="{w}" y2="{f(hz + (h - hz) * (k / 6) ** 1.8)}" stroke="#7be8ff" stroke-width="1.2" opacity=".34"/>'
        for k in range(1, 7)
    )
    # stripes cut out of the sun: thin near the top, thick near the horizon
    cuts = "".join(f'<rect x="0" y="{f(hz - 8 - i * 17 + i * i * 0.9)}" width="{w}" height="{f(2 + i * 1.7)}" fill="#000"/>' for i in range(0, 7))
    ridge = [(0, hz - 12)]
    x = 0.0
    r = random.Random(5)
    while x < w:
        x += r.uniform(14, 34)
        ridge.append((x, hz - r.uniform(6, 34)))
    ridge += [(w, hz), (0, hz)]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120a3a"/><stop offset=".55" stop-color="#2a1170"/><stop offset=".8" stop-color="#5a1a86"/><stop offset="1" stop-color="#0b0524"/></linearGradient>
<linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd36b"/><stop offset=".55" stop-color="#ff6fa8"/><stop offset="1" stop-color="#9a35d8"/></linearGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0f58"/><stop offset="1" stop-color="#06031a"/></linearGradient>
<mask id="stripes"><rect width="{w}" height="{h}" fill="#fff"/>{cuts}</mask>
<filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .04 0"/></filter>
<clipPath id="above"><rect width="{w}" height="{hz}"/></clipPath>
</defs>
<rect width="{w}" height="{h}" fill="url(#sky)"/>
<g>{stars}</g>
<g clip-path="url(#above)"><circle cx="{w / 2}" cy="{hz - 10}" r="150" fill="#ff6fc1" opacity=".35" filter="url(#blur)"/>
<g mask="url(#stripes)" opacity=".62"><circle cx="{w / 2}" cy="{hz - 10}" r="118" fill="url(#sun)"/></g></g>
<polygon points="{" ".join(f(a) + "," + f(b) for a, b in ridge)}" fill="#0d0733"/>
<rect y="{hz}" width="{w}" height="{h - hz}" fill="url(#floor)"/>
<line x1="0" y1="{hz}" x2="{w}" y2="{hz}" stroke="#ff9ad8" stroke-width="2" opacity=".8"/>
<g>{vlines}</g><g>{hlines}</g>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def whack_svg():
    # Whack-a-Gem: a fairground booth at night. A striped tent canopy with a scalloped edge across the top, a string of coloured bulbs under it, blurred festival lights behind, and a plank counter along the bottom.
    # The middle stays dark and plain for the nine holes. 900 x 600 (3:2), shown with background-size: cover.
    rng = random.Random(101)
    w, h = 900, 600
    stripes = "".join(f'<rect x="{i * 60}" y="-4" width="60" height="96" fill="{"#c8344c" if i % 2 == 0 else "#f6e7c6"}"/>' for i in range(15))
    scallops = "".join(f'<path d="M{i * 60} 90 A30 30 0 0 0 {i * 60 + 60} 90 Z" fill="{"#c8344c" if i % 2 == 0 else "#f6e7c6"}"/>' for i in range(15))
    trim = "".join(f'<path d="M{i * 60 + 1} 91 A29 29 0 0 0 {i * 60 + 59} 91" fill="none" stroke="#e8c46a" stroke-width="2.4" opacity=".9"/>' for i in range(15))
    # a string of bulbs hanging in a shallow curve under the canopy
    bulbs, glows = [], []
    for i in range(23):
        x = 20 + i * 38.5
        y = 150 + 24 * math.sin(math.pi * (x / w)) * 1.0 + (6 if i % 2 else 0)
        c = ["#ffd36b", "#ff7fbf", "#7be8ff", "#9dffb8", "#ffd36b", "#c9a0ff"][i % 6]
        glows.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="22" fill="{c}" opacity=".5"/>')
        bulbs.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="6" fill="{c}"/><circle cx="{f(x - 1.6)}" cy="{f(y - 1.8)}" r="2" fill="#fff" opacity=".8"/><rect x="{f(x - 2)}" y="{f(y - 11)}" width="4" height="6" fill="#2a1a40"/>')
    wire = "M0 140 " + " ".join(f"L{f(20 + i * 38.5)} {f(142 + 24 * math.sin(math.pi * ((20 + i * 38.5) / w)))}" for i in range(24))
    bokeh_c = "".join(
        f'<circle cx="{f(rng.uniform(0, w))}" cy="{f(rng.uniform(190, 520))}" r="{f(rng.uniform(10, 34))}" fill="{rng.choice(["#ffd36b", "#ff7fbf", "#7be8ff", "#b890ff"])}" opacity="{f(rng.uniform(0.07, 0.2))}"/>'
        for _ in range(26)
    )
    planks = "".join(f'<line x1="0" y1="{y}" x2="{w}" y2="{y}" stroke="#2a1608" stroke-width="2" opacity=".6"/>' for y in (540, 566))
    grain = "".join(
        f'<line x1="{f(x)}" y1="{y}" x2="{f(x + rng.uniform(40, 120))}" y2="{y + rng.uniform(-1, 1)}" stroke="#5a3418" stroke-width="1.2" opacity=".5"/>'
        for y in (520, 552, 580) for x in [rng.uniform(0, w) for _ in range(7)]
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b0c40"/><stop offset=".6" stop-color="#2b1366"/><stop offset="1" stop-color="#150a30"/></linearGradient>
<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a22"/><stop offset="1" stop-color="#3e2210"/></linearGradient>
<filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="21"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .04 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#bg)"/>
<g filter="url(#blur)">{bokeh_c}</g>
<g>{stripes}{scallops}</g><rect y="0" width="{w}" height="120" fill="url(#shade)"/>{trim}
<path d="{wire}" fill="none" stroke="#1a0f2e" stroke-width="2"/>
<g filter="url(#blur)" opacity=".7">{"".join(glows)}</g><g>{"".join(bulbs)}</g>
<rect y="510" width="{w}" height="{h - 510}" fill="url(#wood)"/>{planks}{grain}
<rect y="508" width="{w}" height="4" fill="#e8c46a" opacity=".85"/><rect y="500" width="{w}" height="12" fill="#000" opacity=".25" filter="url(#blur)"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def pairs_svg():
    # Gem Pairs: a burgundy velvet card table in a lounge. A damask lattice of gold diamonds, a warm pool of light in the middle, a gold inset frame, a few sparkles.
    # 900 x 600 (3:2), shown with background-size: cover. The card backs are violet and gold, so the cloth is a warm red-brown that sets them off.
    rng = random.Random(113)
    w, h = 900, 600
    lattice = []
    for row in range(-1, 10):
        for col in range(-1, 13):
            cx = col * 78 + (39 if row % 2 else 0)
            cy = row * 69
            lattice.append(f'<path d="M{cx} {cy - 27} L{cx + 18} {cy} L{cx} {cy + 27} L{cx - 18} {cy} Z" fill="none" stroke="#e8c46a" stroke-width="1.3" opacity=".16"/>')
            lattice.append(f'<circle cx="{cx}" cy="{cy}" r="2.6" fill="#e8c46a" opacity=".2"/>')
    sparks = "\n".join(sparkle(rng.uniform(40, w - 40), rng.uniform(40, h - 40), rng.uniform(6, 11), "#ffe9a0", f(rng.uniform(0.35, 0.75))) for _ in range(9))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="cloth" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#6a1838"/><stop offset=".6" stop-color="#3d0f27"/><stop offset="1" stop-color="#1e0716"/></radialGradient>
<radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".2"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#cloth)"/>
<g>{"".join(lattice)}</g>
<ellipse cx="{w / 2}" cy="{h * 0.48}" rx="{w * 0.42}" ry="{h * 0.5}" fill="url(#pool)"/>
<rect x="14" y="14" width="{w - 28}" height="{h - 28}" rx="18" fill="none" stroke="#e8c46a" stroke-width="2.2" opacity=".55"/>
<rect x="24" y="24" width="{w - 48}" height="{h - 48}" rx="12" fill="none" stroke="#e8c46a" stroke-width="1" opacity=".3"/>
<g>{sparks}</g>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def draw_svg():
    # Quick Draw: a desert dusk. Violet sky with stars over a low amber horizon, mesas and a cactus in silhouette, the sun off to one side so the middle (where the red and green signal circle sits) stays violet.
    # 900 x 600 (3:2), shown with background-size: cover.
    rng = random.Random(127)
    w, h = 900, 600
    hz = 470
    stars = "".join(
        f'<circle cx="{f(rng.uniform(0, w))}" cy="{f(rng.uniform(0, hz * 0.7))}" r="{rng.choice([0.7, 0.9, 1.2, 1.6])}" fill="{rng.choice(["#ffffff", "#cfe6ff", "#ffe9a0"])}" opacity="{f(rng.uniform(0.3, 0.9))}"/>'
        for _ in range(120)
    )

    def mesas(seed, base, hmin, hmax, fill):
        r = random.Random(seed)
        pts = [(0, base)]
        x = 0.0
        while x < w:
            bw = r.uniform(70, 190)
            bh = r.uniform(hmin, hmax)
            slope = r.uniform(10, 26)
            pts += [(x + slope, base - bh), (x + bw - slope, base - bh), (x + bw, base)]
            x += bw + r.uniform(10, 90)
        pts += [(w, base), (w, h), (0, h)]
        return f'<polygon points="{" ".join(f(a) + "," + f(b) for a, b in pts)}" fill="{fill}"/>'

    def cactus(x, base, scale, fill):
        return (
            f'<g fill="{fill}" transform="translate({x} {base}) scale({scale})">'
            '<rect x="-7" y="-90" width="14" height="90" rx="7"/>'
            '<path d="M-7 -48 H-26 a8 8 0 0 1 -8 -8 V-70 a8 8 0 0 1 16 0 V-60 H-7 Z"/>'
            '<path d="M7 -34 H24 a8 8 0 0 0 8 -8 V-56 a8 8 0 0 0 -16 0 V-46 H7 Z"/></g>'
        )

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0830"/><stop offset=".45" stop-color="#2c1468"/><stop offset=".72" stop-color="#7a2f84"/><stop offset=".86" stop-color="#d4607a"/><stop offset="1" stop-color="#ff9a5c"/></linearGradient>
<radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff0b0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffb46b" stop-opacity=".5"/><stop offset="1" stop-color="#ff8a5c" stop-opacity="0"/></radialGradient>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="15"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .04 0"/></filter>
<clipPath id="above"><rect width="{w}" height="{hz + 6}"/></clipPath>
</defs>
<rect width="{w}" height="{h}" fill="url(#sky)"/>
<g>{stars}</g>
<g clip-path="url(#above)"><circle cx="{w * 0.8}" cy="{hz + 10}" r="190" fill="url(#sun)"/><circle cx="{w * 0.8}" cy="{hz + 10}" r="42" fill="#fff0b0" opacity=".95"/></g>
<g>{mesas(3, hz + 4, 26, 70, "#4a1f6e")}</g>
<g>{mesas(7, hz + 50, 24, 62, "#2a1048")}</g>
<rect y="{hz + 40}" width="{w}" height="{h - hz - 40}" fill="#1a0a30"/>
{cactus(110, hz + 52, 1.25, "#12071f")}{cactus(176, hz + 52, 0.8, "#12071f")}{cactus(760, hz + 58, 1.0, "#12071f")}
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def mines_svg():
    # Mines: the rock face behind the tiles. Wavy strata in dark violet-browns, thin glowing ore veins in teal and gold, a few faceted gems set in the rock. The tiles are opaque, so the picture
    # shows in the gaps and the frame: the veins are bright enough to read through 8 px of gap. 600 x 600, shown with background-size: cover.
    rng = random.Random(131)
    w, h = 600, 600
    tones = ["#1b0f3a", "#24134a", "#2d1a55", "#21123f", "#2a1b4c", "#1a0e33"]
    strata = []
    y = -20.0
    i = 0
    while y < h + 40:
        th = rng.uniform(46, 92)
        amp = rng.uniform(8, 20)
        ph = rng.uniform(0, 6.28)
        top = " ".join(f"L{x} {f(y + amp * math.sin(x / 70 + ph))}" for x in range(0, w + 60, 30))
        bot = " ".join(f"L{x} {f(y + th + amp * math.sin(x / 70 + ph + 0.6))}" for x in range(w + 30, -31, -30))
        strata.append(f'<path d="M-30 {f(y)} {top} {bot} Z" fill="{tones[i % len(tones)]}"/>')
        y += th * 0.82
        i += 1
    veins = []
    for k in range(9):
        y0 = rng.uniform(20, h - 20)
        amp = rng.uniform(14, 40)
        ph = rng.uniform(0, 6.28)
        col = rng.choice(["#37e8c4", "#ffd36b", "#8a5cff", "#37e8c4"])
        d = "M-10 " + f(y0) + " " + " ".join(f"L{x} {f(y0 + amp * math.sin(x / 60 + ph))}" for x in range(0, w + 40, 20))
        veins.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{f(rng.uniform(2, 4.5))}" stroke-linecap="round" opacity="{f(rng.uniform(0.35, 0.7))}"/>')
    gems = "".join(
        crystal(rng.uniform(30, w - 30), rng.uniform(60, h - 20), rng.uniform(16, 30), rng.uniform(22, 40), rng.uniform(-6, 6), c[0], c[1], "#ffffff")
        for c in [("#73f0e3", "#1e8f9c"), ("#ff9ad8", "#a52c86"), ("#ffe28a", "#b98a1e"), ("#9fb6ff", "#4458c9"), ("#73f0e3", "#1e8f9c"), ("#ff9ad8", "#a52c86"), ("#ffe28a", "#b98a1e"), ("#9fb6ff", "#4458c9")]
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<filter id="glow" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="light" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="#8a5cff" stop-opacity=".3"/><stop offset="1" stop-color="#8a5cff" stop-opacity="0"/></radialGradient>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="31"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="#150a2e"/>
<g>{"".join(strata)}</g>
<g filter="url(#glow)" opacity=".8">{"".join(veins)}</g><g>{"".join(veins)}</g>
<g>{gems}</g>
<rect width="{w}" height="{h}" fill="url(#light)"/>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def keno_svg():
    # Keno: a marquee. A deep navy-violet stage with a faint starburst from the middle and a frame of gold bulbs around the edge (no sparkles: one behind a cell's digits took a 2-digit number to 3.2:1). The cells are translucent, so the middle stays dark
    # (white text on it must keep 4.5:1); the bulbs sit in the 10 px frame. 1000 x 800, shown with background-size: cover.
    rng = random.Random(137)
    w, h = 1000, 800
    rays = "".join(
        f'<polygon points="{w / 2},{h / 2} {f(w / 2 + 1400 * math.cos(a))},{f(h / 2 + 1400 * math.sin(a))} {f(w / 2 + 1400 * math.cos(a + 0.09))},{f(h / 2 + 1400 * math.sin(a + 0.09))}" fill="#b890ff" opacity=".07"/>'
        for a in [i * math.pi / 14 for i in range(28)]
    )
    bulbs, glows = [], []
    def bulb(x, y, c):
        glows.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="16" fill="{c}" opacity=".6"/>')
        bulbs.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="6.5" fill="{c}"/><circle cx="{f(x - 1.8)}" cy="{f(y - 2)}" r="2" fill="#fff" opacity=".85"/>')
    n = 0
    for x in range(18, w, 38):
        for y in (14, h - 14):
            bulb(x, y, "#ffd36b" if n % 2 else "#ff9ad8")
        n += 1
    for y in range(52, h - 30, 38):
        for x in (14, w - 14):
            bulb(x, y, "#ffd36b" if n % 2 else "#7be8ff")
        n += 1
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="stage" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#241466"/><stop offset=".7" stop-color="#150b3d"/><stop offset="1" stop-color="#0a0524"/></radialGradient>
<filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="41"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .04 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#stage)"/>
<g>{rays}</g>
<g filter="url(#blur)">{"".join(glows)}</g><g>{"".join(bulbs)}</g>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def lucky_svg():
    # Lucky Numbers: a field of four-leaf clovers. A dark emerald-violet panel with large faint clover silhouettes, a scatter of gold coins and sparkles. Everything is low contrast, because
    # the cells and the picks above and below are small text. 600 x 900 (2:3), shown with background-size: cover.
    rng = random.Random(149)
    w, h = 600, 900

    def clover(cx, cy, r, rot, fill, op):
        leaves = ""
        for k in range(4):
            a = rot + k * 90
            leaves += f'<g transform="rotate({a} {f(cx)} {f(cy)})"><path d="M{f(cx)} {f(cy)} C{f(cx - r * 0.95)} {f(cy - r * 0.2)} {f(cx - r * 0.7)} {f(cy - r * 1.15)} {f(cx)} {f(cy - r * 0.62)} C{f(cx + r * 0.7)} {f(cy - r * 1.15)} {f(cx + r * 0.95)} {f(cy - r * 0.2)} {f(cx)} {f(cy)} Z" fill="{fill}"/></g>'
        stem = f'<path d="M{f(cx)} {f(cy)} q{f(r * 0.1)} {f(r * 0.7)} {f(r * 0.45)} {f(r * 1.1)}" fill="none" stroke="{fill}" stroke-width="{f(max(2, r * 0.08))}" stroke-linecap="round"/>'
        return f'<g opacity="{op}">{leaves}{stem}</g>'

    clovers = "".join(  # a jittered 4 x 6 grid, so they spread over the whole panel instead of clumping
        clover((col + 0.5) * w / 4 + rng.uniform(-55, 55), (row + 0.5) * h / 6 + rng.uniform(-45, 45), rng.uniform(50, 105), rng.uniform(0, 90), rng.choice(["#2fe0a0", "#37c98a", "#8a5cff", "#2fe0a0"]), f(rng.uniform(0.07, 0.15)))
        for row in range(6) for col in range(4)
    )
    coins = "".join(
        f'<circle cx="{f(rng.uniform(20, w - 20))}" cy="{f(rng.uniform(20, h - 20))}" r="{f(rng.uniform(9, 16))}" fill="none" stroke="#ffd36b" stroke-width="2.2" opacity="{f(rng.uniform(0.12, 0.26))}"/>'
        for _ in range(18)
    )
    sparks = "\n".join(sparkle(rng.uniform(30, w - 30), rng.uniform(30, h - 30), rng.uniform(6, 11), "#ffe9a0", f(rng.uniform(0.25, 0.55))) for _ in range(12))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f2a3e"/><stop offset=".5" stop-color="#1a1650"/><stop offset="1" stop-color="#0e0a30"/></linearGradient>
<radialGradient id="pool" cx=".5" cy=".35" r=".6"><stop offset="0" stop-color="#2fe0a0" stop-opacity=".18"/><stop offset="1" stop-color="#2fe0a0" stop-opacity="0"/></radialGradient>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="51"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .045 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#bg)"/>
<rect width="{w}" height="{h}" fill="url(#pool)"/>
<g>{clovers}</g><g>{coins}</g><g>{sparks}</g>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def swap_svg():
    # Gem Swap: a reef seen from just under the surface. Teal water fading to deep blue, light caustics from above, bubbles rising, kelp and coral silhouettes on a sandy floor at the bottom.
    # The middle is kept calm for the gem grid. 900 x 600 (3:2), shown with background-size: cover on the board.
    rng = random.Random(157)
    w, h = 900, 600
    rays = "".join(
        f'<polygon points="{f(x)},0 {f(x + rng.uniform(26, 60))},0 {f(x + rng.uniform(120, 220))},{h} {f(x + rng.uniform(60, 130))},{h}" fill="#bff6ff" opacity="{f(rng.uniform(0.05, 0.13))}"/>'
        for x in [rng.uniform(-40, w) for _ in range(9)]
    )
    bubbles = "".join(
        f'<circle cx="{f(rng.uniform(0, w))}" cy="{f(rng.uniform(120, h - 90))}" r="{f(rng.uniform(2, 6.5))}" fill="none" stroke="#dff9ff" stroke-width="1.3" opacity="{f(rng.uniform(0.2, 0.5))}"/>'
        for _ in range(38)
    )

    def kelp(x, base, height, sway, fill):
        pts_l, pts_r = [], []
        steps = 9
        for k in range(steps + 1):
            t = k / steps
            y = base - height * t
            off = sway * math.sin(t * 3.1 + x * 0.01) * (0.4 + t)
            wdt = 9 * (1 - t * 0.6)
            pts_l.append(f"{f(x + off - wdt)},{f(y)}")
            pts_r.append(f"{f(x + off + wdt)},{f(y)}")
        return f'<polygon points="{" ".join(pts_l + pts_r[::-1])}" fill="{fill}"/>'

    kelps = "".join(
        kelp(x, h + 4, rng.uniform(150, 260), rng.uniform(14, 26), rng.choice(["#0d4a46", "#0a3d3b", "#11585a"]))
        for x in [40, 120, 210, 690, 780, 862]
    )
    coral = "".join(
        f'<ellipse cx="{f(x)}" cy="{f(h - 6)}" rx="{f(rng.uniform(34, 60))}" ry="{f(rng.uniform(18, 34))}" fill="{rng.choice(["#8a2f5e", "#b8486f", "#6f3a8f"])}" opacity=".85"/>'
        for x in [18, 250, 470, 650, 880]
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f7d86"/><stop offset=".45" stop-color="#0a4f7a"/><stop offset="1" stop-color="#06163a"/></linearGradient>
<linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3566"/><stop offset="1" stop-color="#120e2e"/></linearGradient>
<radialGradient id="glow" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#d9fbff" stop-opacity=".35"/><stop offset="1" stop-color="#d9fbff" stop-opacity="0"/></radialGradient>
<filter id="soft" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="61"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .04 0"/></filter>
</defs>
<rect width="{w}" height="{h}" fill="url(#water)"/>
<rect width="{w}" height="{h * 0.6}" fill="url(#glow)"/>
<g filter="url(#soft)">{rays}</g>
<g>{"".join(bubbles)}</g>
<rect y="{h - 120}" width="{w}" height="120" fill="url(#sand)"/>
<g>{kelps}</g><g>{coral}</g>
<rect width="{w}" height="{h}" filter="url(#grain)"/>
</svg>
'''


def main():
    os.makedirs(ASSETS, exist_ok=True)
    for name, svg in (("bg-gem.svg", gem_svg()), ("bg-vault.svg", vault_svg()), ("bg-table.svg", table_svg()), ("bg-pegs.svg", pegs_svg()), ("bg-crash.svg", crash_svg()), ("bg-catch.svg", catch_svg()), ("bg-stack.svg", stack_svg()), ("bg-gemstack.svg", gemstack_svg()), ("bg-breaker.svg", breaker_svg()), ("bg-whack.svg", whack_svg()), ("bg-pairs.svg", pairs_svg()), ("bg-draw.svg", draw_svg()), ("bg-mines.svg", mines_svg()), ("bg-keno.svg", keno_svg()), ("bg-lucky.svg", lucky_svg()), ("bg-swap.svg", swap_svg()), ("bg-pusher.svg", pusher_svg()), ("bg-track.svg", track_svg()), ("bg-stadium.svg", stadium_svg()), ("bg-pitch.svg", pitch_svg()), ("bg-marbles.svg", marbles_svg()), ("bg-dice.svg", dice_svg())) + tuple((f"bg-sin-{n}.svg", sin_svg(n)) for n in SIN_THEMES):
        path = os.path.join(ASSETS, name)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(svg)
        print("WROTE", os.path.abspath(path), os.path.getsize(path), "bytes")


if __name__ == "__main__":
    main()
