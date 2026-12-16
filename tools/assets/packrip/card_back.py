#!/usr/bin/env python3
"""Pack Rip card backs: one per pack tier, and a gold one for the last card of every pack, painted with GIMP (tools/assets/packrip/gimp/card-back.scm).

    python3 tools/assets/packrip/card_back.py OUTDIR [--tiers sprout,ember,prism,gold] [--set starfall|frostveil|tidepool|cindervale|cloudreach|gearwick|sandmere|gloomwood|dawnpetal|sweetmoor|gemhollow|stormcrest|hollowmoon|neonvale|papermere|fairgleam|glasshouse|rainshrine|archivale|rootholm|sailhaven|millstead]

OUTDIR gets back-<tier>.png (640 by 896); webp.sh-style conversion is done by the caller (`convert ... -quality 86`).
"""
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
# tier: (title, dark, mid, light, glow)
TIERS = {
    "sprout": ("GLOWFEN", (4, 34, 30), (24, 130, 100), (170, 245, 210), (150, 255, 190)),
    "ember": ("GLOWFEN", (50, 6, 6), (190, 56, 30), (255, 200, 140), (255, 160, 80)),
    "prism": ("GLOWFEN", (22, 8, 60), (110, 60, 200), (255, 200, 250), (255, 215, 150)),
    "gold": ("GLOWFEN", (38, 20, 2), (134, 86, 12), (255, 228, 150), (255, 214, 110)),  # the last card of every pack
}
# Starfall: the same three tiers under a night sky (the job's theme "night" adds the stars and the crescent)
FROSTVEIL = {
    "sprout": ("FROSTVEIL", (4, 26, 52), (22, 104, 168), (200, 238, 255), (170, 236, 255)),
    "ember": ("FROSTVEIL", (44, 14, 40), (150, 66, 128), (255, 214, 232), (255, 190, 190)),
    "prism": ("FROSTVEIL", (20, 14, 60), (84, 70, 188), (230, 220, 255), (210, 230, 255)),
    "gold": ("FROSTVEIL", (40, 24, 6), (124, 86, 24), (255, 232, 170), (255, 222, 130)),
}
TIDEPOOL = {
    "sprout": ("TIDEPOOL", (2, 28, 44), (14, 112, 128), (190, 245, 235), (160, 255, 225)),
    "ember": ("TIDEPOOL", (36, 10, 24), (170, 62, 80), (255, 210, 200), (255, 180, 150)),
    "prism": ("TIDEPOOL", (8, 18, 60), (40, 84, 190), (200, 230, 255), (190, 250, 255)),
    "gold": ("TIDEPOOL", (30, 24, 8), (118, 96, 28), (255, 232, 160), (255, 222, 130)),
}
CINDERVALE = {
    "sprout": ("CINDERVALE", (24, 4, 6), (150, 36, 22), (255, 196, 150), (255, 140, 70)),
    "ember": ("CINDERVALE", (42, 14, 2), (206, 96, 16), (255, 226, 150), (255, 200, 90)),
    "prism": ("CINDERVALE", (26, 6, 44), (130, 42, 150), (255, 190, 240), (255, 130, 170)),
    "gold": ("CINDERVALE", (34, 20, 4), (128, 88, 16), (255, 230, 150), (255, 214, 110)),
}
CLOUDREACH = {
    "sprout": ("CLOUDREACH", (6, 34, 86), (46, 120, 214), (206, 238, 255), (255, 240, 190)),
    "ember": ("CLOUDREACH", (62, 16, 42), (222, 108, 122), (255, 216, 204), (255, 222, 150)),
    "prism": ("CLOUDREACH", (24, 14, 74), (108, 88, 212), (228, 216, 255), (255, 222, 250)),
    "gold": ("CLOUDREACH", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
GEARWICK = {
    "sprout": ("GEARWICK", (24, 14, 8), (112, 76, 42), (236, 204, 158), (255, 196, 120)),
    "ember": ("GEARWICK", (52, 16, 12), (176, 88, 66), (255, 214, 190), (255, 176, 124)),
    "prism": ("GEARWICK", (6, 38, 38), (34, 140, 126), (200, 250, 235), (170, 255, 230)),
    "gold": ("GEARWICK", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
SANDMERE = {
    "sprout": ("SANDMERE", (58, 26, 8), (216, 142, 52), (255, 234, 180), (255, 214, 130)),
    "ember": ("SANDMERE", (66, 14, 40), (208, 84, 112), (255, 208, 216), (255, 176, 150)),
    "prism": ("SANDMERE", (28, 14, 70), (118, 82, 196), (224, 210, 255), (255, 198, 238)),
    "gold": ("SANDMERE", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
GLOOMWOOD = {
    "sprout": ("GLOOMWOOD", (4, 24, 24), (26, 104, 92), (192, 240, 222), (255, 222, 122)),
    "ember": ("GLOOMWOOD", (44, 18, 6), (170, 86, 26), (255, 222, 172), (255, 192, 100)),
    "prism": ("GLOOMWOOD", (14, 10, 46), (72, 64, 164), (214, 210, 255), (190, 255, 232)),
    "gold": ("GLOOMWOOD", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
DAWNPETAL = {
    "sprout": ("DAWNPETAL", (66, 18, 54), (190, 72, 128), (255, 214, 232), (255, 236, 170)),
    "ember": ("DAWNPETAL", (60, 24, 16), (206, 104, 60), (255, 226, 196), (255, 214, 140)),
    "prism": ("DAWNPETAL", (24, 18, 66), (96, 92, 196), (226, 222, 255), (255, 214, 240)),
    "gold": ("DAWNPETAL", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
SWEETMOOR = {
    "sprout": ("SWEETMOOR", (64, 22, 44), (200, 84, 124), (255, 226, 236), (255, 236, 196)),
    "ember": ("SWEETMOOR", (52, 24, 28), (204, 110, 92), (255, 232, 214), (255, 224, 168)),
    "prism": ("SWEETMOOR", (16, 44, 44), (66, 160, 150), (222, 255, 244), (255, 224, 236)),
    "gold": ("SWEETMOOR", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
GEMHOLLOW = {
    "sprout": ("GEMHOLLOW", (34, 16, 82), (112, 66, 198), (222, 204, 255), (214, 190, 255)),
    "ember": ("GEMHOLLOW", (56, 20, 28), (190, 84, 70), (255, 222, 200), (255, 200, 140)),
    "prism": ("GEMHOLLOW", (8, 36, 56), (36, 134, 170), (200, 246, 255), (170, 255, 236)),
    "gold": ("GEMHOLLOW", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
STORMCREST = {
    "sprout": ("STORMCREST", (16, 24, 52), (62, 86, 134), (230, 236, 252), (255, 226, 110)),
    "ember": ("STORMCREST", (44, 22, 22), (168, 90, 66), (255, 226, 206), (255, 200, 140)),
    "prism": ("STORMCREST", (8, 34, 44), (40, 130, 140), (206, 250, 244), (150, 255, 210)),
    "gold": ("STORMCREST", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
HOLLOWMOON = {
    "sprout": ("HOLLOWMOON", (26, 10, 48), (98, 46, 112), (250, 228, 208), (255, 178, 72)),
    "ember": ("HOLLOWMOON", (52, 16, 22), (176, 70, 48), (255, 228, 200), (255, 190, 110)),
    "prism": ("HOLLOWMOON", (10, 34, 40), (36, 128, 120), (206, 250, 238), (170, 255, 210)),
    "gold": ("HOLLOWMOON", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
NEONVALE = {
    "sprout": ("NEONVALE", (12, 10, 44), (70, 34, 120), (240, 226, 255), (255, 120, 220)),
    "ember": ("NEONVALE", (44, 12, 34), (170, 50, 90), (255, 224, 236), (255, 170, 170)),
    "prism": ("NEONVALE", (6, 28, 50), (30, 120, 160), (200, 246, 255), (130, 240, 255)),
    "gold": ("NEONVALE", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
PAPERMERE = {
    "sprout": ("PAPERMERE", (22, 28, 66), (62, 84, 160), (255, 240, 214), (255, 150, 110)),
    "ember": ("PAPERMERE", (62, 18, 22), (176, 60, 44), (255, 232, 214), (255, 190, 120)),
    "prism": ("PAPERMERE", (14, 40, 56), (40, 124, 150), (220, 248, 250), (170, 236, 240)),
    "gold": ("PAPERMERE", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
FAIRGLEAM = {
    "sprout": ("FAIRGLEAM", (14, 40, 70), (40, 100, 130), (255, 240, 214), (255, 190, 110)),
    "ember": ("FAIRGLEAM", (60, 16, 30), (170, 52, 56), (255, 232, 214), (255, 200, 120)),
    "prism": ("FAIRGLEAM", (36, 14, 62), (110, 52, 140), (246, 226, 255), (255, 190, 220)),
    "gold": ("FAIRGLEAM", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
ARCHIVALE = {
    "sprout": ("ARCHIVALE", (8, 40, 36), (24, 104, 84), (214, 248, 232), (160, 236, 200)),
    "ember": ("ARCHIVALE", (56, 10, 28), (150, 34, 60), (255, 226, 222), (255, 180, 160)),
    "prism": ("ARCHIVALE", (24, 24, 72), (70, 76, 160), (232, 236, 255), (190, 200, 255)),
    "gold": ("ARCHIVALE", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
PLAYMOOR = {
    "sprout": ("PLAYMOOR", (20, 44, 100), (62, 122, 214), (216, 236, 255), (160, 204, 255)),
    "ember": ("PLAYMOOR", (96, 18, 18), (214, 58, 50), (255, 228, 214), (255, 178, 150)),
    "prism": ("PLAYMOOR", (44, 24, 84), (124, 78, 180), (246, 234, 255), (218, 196, 255)),
    "gold": ("PLAYMOOR", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
HONEYGLEN = {
    "sprout": ("HONEYGLEN", (18, 52, 22), (74, 150, 74), (226, 250, 200), (186, 240, 150)),
    "ember": ("HONEYGLEN", (84, 44, 4), (222, 140, 16), (255, 240, 196), (255, 214, 120)),
    "prism": ("HONEYGLEN", (46, 24, 88), (128, 84, 190), (246, 236, 255), (220, 200, 255)),
    "gold": ("HONEYGLEN", (40, 26, 4), (140, 96, 16), (255, 236, 168), (255, 214, 110)),
}
MILLSTEAD = {
    "sprout": ("MILLSTEAD", (22, 52, 120), (70, 110, 200), (222, 238, 255), (170, 210, 255)),
    "ember": ("MILLSTEAD", (120, 16, 32), (226, 50, 70), (255, 232, 226), (255, 170, 160)),
    "prism": ("MILLSTEAD", (84, 20, 96), (176, 70, 190), (255, 236, 252), (240, 190, 250)),
    "gold": ("MILLSTEAD", (40, 28, 6), (150, 104, 20), (255, 238, 176), (255, 216, 110)),
}
PALMSHORE = {
    "sprout": ("PALMSHORE", (6, 70, 96), (28, 170, 190), (214, 252, 250), (170, 236, 240)),
    "ember": ("PALMSHORE", (128, 28, 24), (240, 96, 60), (255, 234, 216), (255, 190, 150)),
    "prism": ("PALMSHORE", (96, 12, 64), (222, 56, 128), (255, 230, 242), (255, 176, 214)),
    "gold": ("PALMSHORE", (40, 28, 6), (150, 104, 20), (255, 238, 176), (255, 216, 110)),
}
SAILHAVEN = {
    "sprout": ("SAILHAVEN", (12, 56, 80), (46, 140, 170), (214, 248, 248), (170, 240, 236)),
    "ember": ("SAILHAVEN", (86, 28, 18), (214, 90, 58), (255, 236, 214), (255, 196, 140)),
    "prism": ("SAILHAVEN", (34, 38, 104), (100, 110, 206), (236, 238, 255), (210, 214, 255)),
    "gold": ("SAILHAVEN", (36, 26, 6), (138, 96, 20), (255, 236, 170), (255, 214, 110)),
}
ROOTHOLM = {
    "sprout": ("ROOTHOLM", (20, 40, 18), (70, 120, 52), (228, 246, 200), (190, 234, 150)),
    "ember": ("ROOTHOLM", (70, 26, 10), (176, 76, 28), (255, 232, 204), (255, 190, 124)),
    "prism": ("ROOTHOLM", (40, 22, 66), (104, 64, 150), (240, 228, 255), (214, 192, 255)),
    "gold": ("ROOTHOLM", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
RAINSHRINE = {
    "sprout": ("RAINSHRINE", (10, 38, 44), (28, 100, 104), (214, 244, 238), (150, 230, 200)),
    "ember": ("RAINSHRINE", (64, 12, 20), (172, 40, 50), (255, 228, 220), (255, 186, 150)),
    "prism": ("RAINSHRINE", (32, 22, 66), (90, 72, 150), (240, 232, 255), (200, 190, 255)),
    "gold": ("RAINSHRINE", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
GLASSHOUSE = {
    "sprout": ("GLASSHOUSE", (8, 44, 50), (24, 112, 122), (214, 248, 250), (150, 236, 220)),
    "ember": ("GLASSHOUSE", (60, 16, 32), (172, 56, 84), (255, 230, 232), (255, 190, 190)),
    "prism": ("GLASSHOUSE", (36, 14, 62), (108, 52, 146), (244, 226, 255), (255, 190, 230)),
    "gold": ("GLASSHOUSE", (36, 24, 6), (128, 92, 20), (255, 232, 160), (255, 214, 110)),
}
STARFALL = {
    "sprout": ("STARFALL", (2, 8, 34), (12, 38, 104), (170, 225, 255), (160, 245, 235)),
    "ember": ("STARFALL", (22, 5, 34), (84, 22, 92), (255, 192, 204), (255, 170, 130)),
    "prism": ("STARFALL", (8, 5, 42), (42, 34, 142), (228, 212, 255), (255, 236, 172)),
    "gold": ("STARFALL", (30, 16, 4), (112, 72, 14), (255, 226, 150), (255, 214, 110)),
}


def main():
    a = sys.argv[1:]
    out = a[0]
    setid = a[a.index("--set") + 1] if "--set" in a else "glowfen"
    table = {"glowfen": TIERS, "starfall": STARFALL, "frostveil": FROSTVEIL, "tidepool": TIDEPOOL, "cindervale": CINDERVALE, "cloudreach": CLOUDREACH, "gearwick": GEARWICK, "sandmere": SANDMERE, "gloomwood": GLOOMWOOD, "dawnpetal": DAWNPETAL, "sweetmoor": SWEETMOOR, "gemhollow": GEMHOLLOW, "stormcrest": STORMCREST, "hollowmoon": HOLLOWMOON, "neonvale": NEONVALE, "papermere": PAPERMERE, "fairgleam": FAIRGLEAM, "glasshouse": GLASSHOUSE, "rainshrine": RAINSHRINE, "archivale": ARCHIVALE, "rootholm": ROOTHOLM, "playmoor": PLAYMOOR, "honeyglen": HONEYGLEN, "sailhaven": SAILHAVEN, "millstead": MILLSTEAD, "palmshore": PALMSHORE}[setid]
    theme = {"starfall": "night", "frostveil": "frost", "tidepool": "deep", "cindervale": "cinder", "cloudreach": "sky", "gearwick": "gear", "sandmere": "dune", "gloomwood": "wood", "dawnpetal": "bloom", "sweetmoor": "sweet", "gemhollow": "cave", "stormcrest": "storm", "hollowmoon": "moon", "neonvale": "neon", "papermere": "paper", "fairgleam": "fair", "glasshouse": "glass", "rainshrine": "shrine", "archivale": "library", "rootholm": "burrow", "playmoor": "playroom", "honeyglen": "apiary", "sailhaven": "harbor", "millstead": "mill", "palmshore": "shore"}.get(setid, "")
    tiers = a[a.index("--tiers") + 1].split(",") if "--tiers" in a else list(table)
    os.makedirs(out, exist_ok=True)
    jobs = []
    for i, t in enumerate(tiers):
        title, d, m, l, g = table[t]
        jobs.append('("%s" "%s" (%d %d %d) (%d %d %d) (%d %d %d) (%d %d %d) %d%s)' % (os.path.join(out, "back-%s.png" % t), title, *d, *m, *l, *g, 31 + list(table).index(t), ' "%s"%s' % (theme or "gold", ("" if t == "gold" or not theme else " %d" % (1 + ("sprout", "ember", "prism").index(t)))) if (theme or t == "gold") else ""))
    jobs_path = os.path.join(tempfile.mkdtemp(prefix="prback-"), "jobs.scm")
    with open(jobs_path, "w") as f:
        f.write("(define *back-jobs* '(\n" + "\n".join(jobs) + "\n))\n")
    scm = os.path.join(HERE, "gimp", "card-back.scm")
    # helpers are loaded at the top level (a load inside a function defines them only there); a second -b quits GIMP even when the first fails
    cmd = 'gimp -i -n -b \'(begin (load "%s") (load "%s") (card-back-run "%s"))\' -b \'(gimp-quit 0)\'' % (os.path.join(HERE, "gimp", "compose.scm"), scm, jobs_path)
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    noise = lambda s: "\n".join(l for l in (s or "").splitlines() if "gegl copy" not in l)
    sys.stdout.write(noise(r.stdout)[-1500:] + noise(r.stderr)[-1500:])
    done = [t for t in tiers if os.path.exists(os.path.join(out, "back-%s.png" % t))]
    print("backs", done)
    sys.exit(0 if len(done) == len(tiers) else 1)


main()
