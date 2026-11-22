# Generates the stage backdrops as SVG: assets/bg-gem.svg (Gem Rush), assets/bg-vault.svg (Vault Rush) and
# assets/bg-table.svg (the felt on the card and table games), assets/bg-pegs.svg (the Plinko board) and assets/bg-crash.svg
# (the Crash chart) and assets/bg-pusher.svg (the Coin Pusher cabinet; the canvas games draw it through js/backdrop.js) assets/bg-track.svg (one Horse Race lane), and assets/bg-stadium.svg and assets/bg-pitch.svg (the Penalty Shootout), and assets/bg-marbles.svg (the Marble Race canvas).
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
    # A card-table felt, seen from above under one warm lamp: a woven green cloth (a noise weave), a pool of lamp light high in the
    # middle, faint gold betting arcs, then a dark vignette so text and cards stay readable on top.
    # the betting layout: faint arcs across the lower half (no card spots: every game places its cards differently)
    arcs = (
        '<path d="M110 700 Q600 380 1090 700" fill="none" stroke="#e8c26a" stroke-width="3" opacity=".30"/>'
        '<path d="M150 716 Q600 430 1050 716" fill="none" stroke="#e8c26a" stroke-width="1.5" opacity=".20"/>'
        '<path d="M250 760 Q600 560 950 760" fill="none" stroke="#e8c26a" stroke-width="1.5" opacity=".20"/>'
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="cloth" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#1fb27c"/><stop offset=".55" stop-color="#0d6044"/><stop offset="1" stop-color="#06382a"/></radialGradient>
<radialGradient id="lamp" gradientUnits="userSpaceOnUse" cx="600" cy="150" r="720"><stop offset="0" stop-color="#fff1c4" stop-opacity=".34"/><stop offset=".3" stop-color="#ffeab0" stop-opacity=".17"/><stop offset=".65" stop-color="#ffe7a0" stop-opacity=".06"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></radialGradient>
<radialGradient id="hot" gradientUnits="userSpaceOnUse" cx="600" cy="140" r="300"><stop offset="0" stop-color="#ffffff" stop-opacity=".16"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".06"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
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


def main():
    os.makedirs(ASSETS, exist_ok=True)
    for name, svg in (("bg-gem.svg", gem_svg()), ("bg-vault.svg", vault_svg()), ("bg-table.svg", table_svg()), ("bg-pegs.svg", pegs_svg()), ("bg-crash.svg", crash_svg()), ("bg-pusher.svg", pusher_svg()), ("bg-track.svg", track_svg()), ("bg-stadium.svg", stadium_svg()), ("bg-pitch.svg", pitch_svg()), ("bg-marbles.svg", marbles_svg())):
        path = os.path.join(ASSETS, name)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(svg)
        print("WROTE", os.path.abspath(path), os.path.getsize(path), "bytes")


if __name__ == "__main__":
    main()
