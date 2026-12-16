#!/usr/bin/env python3
"""Pack Rip foil packs, step one: paint each tier's label with GIMP (tools/assets/packrip/gimp/pack-art.scm).

    python3 tools/assets/packrip/pack_art.py RAWDIR OUTDIR [--tiers sprout,ember,prism] [--mascots 0,74,78] [--set starfall|frostveil|tidepool|cindervale|cloudreach|gearwick|sandmere|gloomwood|dawnpetal|sweetmoor|gemhollow|stormcrest|hollowmoon|neonvale|papermere|fairgleam|glasshouse|rainshrine|archivale|rootholm|sailhaven|millstead]

RAWDIR holds the Blender creature renders (NN.png); OUTDIR gets label-<tier>.png (1024 by 1600). Step two is packs.py (Blender).
"""
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
# tier: (title, tier ribbon, sub line, dark, mid, light, glow)
TIERS = {
    "sprout": ("GLOWFEN", "SPROUT PACK", "5 CARDS", (6, 40, 38), (22, 128, 104), (150, 240, 200), (170, 255, 190)),
    "ember": ("GLOWFEN", "EMBER PACK", "5 CARDS", (60, 8, 8), (192, 52, 28), (255, 190, 120), (255, 170, 90)),
    "prism": ("GLOWFEN", "PRISM PACK", "5 CARDS", (28, 10, 70), (112, 60, 200), (255, 190, 245), (255, 220, 160)),
}
# Starfall: the same tiers under a night sky (the job's theme "night" adds stars and a crescent moon); its mascots are Moonpip, Supernova Lion and The Moonlit Monarch; Frostveil (theme "frost") has Snowpip, Iceheart Lion and The Frostveil Queen
FROSTVEIL = {
    "sprout": ("FROSTVEIL", "SPROUT PACK", "5 CARDS", (4, 26, 54), (24, 104, 170), (200, 238, 255), (170, 236, 255)),
    "ember": ("FROSTVEIL", "EMBER PACK", "5 CARDS", (44, 14, 42), (150, 66, 130), (255, 214, 232), (255, 190, 190)),
    "prism": ("FROSTVEIL", "PRISM PACK", "5 CARDS", (20, 14, 62), (84, 70, 190), (230, 220, 255), (210, 230, 255)),
}
TIDEPOOL = {
    "sprout": ("TIDEPOOL", "SPROUT PACK", "5 CARDS", (2, 30, 46), (14, 116, 130), (190, 245, 235), (160, 255, 225)),
    "ember": ("TIDEPOOL", "EMBER PACK", "5 CARDS", (38, 10, 26), (172, 64, 82), (255, 210, 200), (255, 180, 150)),
    "prism": ("TIDEPOOL", "PRISM PACK", "5 CARDS", (8, 18, 62), (42, 86, 192), (200, 230, 255), (190, 250, 255)),
}
CINDERVALE = {
    "sprout": ("CINDERVALE", "SPROUT PACK", "5 CARDS", (26, 4, 8), (156, 38, 24), (255, 196, 150), (255, 140, 70)),
    "ember": ("CINDERVALE", "EMBER PACK", "5 CARDS", (44, 14, 2), (208, 98, 18), (255, 226, 150), (255, 200, 90)),
    "prism": ("CINDERVALE", "PRISM PACK", "5 CARDS", (28, 6, 46), (134, 44, 152), (255, 190, 240), (255, 130, 170)),
}
CLOUDREACH = {
    "sprout": ("CLOUDREACH", "SPROUT PACK", "5 CARDS", (22, 84, 178), (112, 196, 255), (236, 250, 255), (255, 240, 190)),
    "ember": ("CLOUDREACH", "EMBER PACK", "5 CARDS", (150, 52, 98), (255, 164, 150), (255, 240, 224), (255, 220, 150)),
    "prism": ("CLOUDREACH", "PRISM PACK", "5 CARDS", (62, 44, 160), (170, 150, 255), (246, 238, 255), (255, 226, 250)),
}
GEARWICK = {
    "sprout": ("GEARWICK", "SPROUT PACK", "5 CARDS", (40, 26, 6), (150, 98, 26), (255, 236, 170), (255, 214, 120)),
    "ember": ("GEARWICK", "EMBER PACK", "5 CARDS", (50, 16, 12), (190, 96, 70), (255, 214, 190), (255, 170, 120)),
    "prism": ("GEARWICK", "PRISM PACK", "5 CARDS", (6, 40, 40), (22, 112, 100), (200, 250, 235), (170, 255, 230)),
}
SANDMERE = {
    "sprout": ("SANDMERE", "SPROUT PACK", "5 CARDS", (84, 40, 10), (196, 112, 30), (255, 232, 176), (255, 210, 120)),
    "ember": ("SANDMERE", "EMBER PACK", "5 CARDS", (70, 14, 44), (214, 82, 112), (255, 208, 216), (255, 172, 150)),
    "prism": ("SANDMERE", "PRISM PACK", "5 CARDS", (30, 16, 74), (122, 86, 196), (226, 210, 255), (255, 200, 240)),
}
GLOOMWOOD = {
    "sprout": ("GLOOMWOOD", "SPROUT PACK", "5 CARDS", (4, 28, 28), (24, 100, 92), (204, 244, 228), (255, 224, 124)),
    "ember": ("GLOOMWOOD", "EMBER PACK", "5 CARDS", (50, 20, 6), (150, 70, 20), (255, 226, 176), (255, 194, 104)),
    "prism": ("GLOOMWOOD", "PRISM PACK", "5 CARDS", (14, 10, 50), (66, 58, 156), (220, 216, 255), (196, 255, 236)),
}
DAWNPETAL = {
    "sprout": ("DAWNPETAL", "SPROUT PACK", "5 CARDS", (60, 16, 50), (150, 40, 92), (255, 216, 234), (255, 236, 170)),
    "ember": ("DAWNPETAL", "EMBER PACK", "5 CARDS", (56, 22, 16), (172, 70, 36), (255, 228, 198), (255, 206, 130)),
    "prism": ("DAWNPETAL", "PRISM PACK", "5 CARDS", (20, 16, 60), (74, 68, 168), (224, 220, 255), (255, 214, 240)),
}
SWEETMOOR = {
    "sprout": ("SWEETMOOR", "SPROUT PACK", "5 CARDS", (84, 18, 46), (196, 62, 104), (255, 222, 232), (255, 236, 190)),
    "ember": ("SWEETMOOR", "EMBER PACK", "5 CARDS", (74, 30, 26), (200, 100, 70), (255, 232, 210), (255, 214, 150)),
    "prism": ("SWEETMOOR", "PRISM PACK", "5 CARDS", (14, 62, 60), (50, 150, 140), (214, 255, 242), (255, 222, 236)),
}
GEMHOLLOW = {
    "sprout": ("GEMHOLLOW", "SPROUT PACK", "5 CARDS", (28, 12, 70), (96, 56, 176), (226, 208, 255), (214, 190, 255)),
    "ember": ("GEMHOLLOW", "EMBER PACK", "5 CARDS", (52, 18, 26), (176, 74, 62), (255, 224, 202), (255, 200, 140)),
    "prism": ("GEMHOLLOW", "PRISM PACK", "5 CARDS", (6, 30, 50), (32, 120, 156), (204, 247, 255), (170, 255, 236)),
}
STORMCREST = {
    "sprout": ("STORMCREST", "SPROUT PACK", "5 CARDS", (14, 20, 46), (54, 78, 130), (230, 236, 252), (255, 226, 110)),
    "ember": ("STORMCREST", "EMBER PACK", "5 CARDS", (42, 20, 20), (158, 84, 62), (255, 226, 206), (255, 200, 140)),
    "prism": ("STORMCREST", "PRISM PACK", "5 CARDS", (6, 30, 40), (34, 120, 132), (204, 248, 242), (150, 255, 210)),
}
HOLLOWMOON = {
    "sprout": ("HOLLOWMOON", "SPROUT PACK", "5 CARDS", (24, 8, 46), (92, 42, 108), (250, 228, 208), (255, 178, 72)),
    "ember": ("HOLLOWMOON", "EMBER PACK", "5 CARDS", (46, 14, 20), (160, 66, 46), (255, 228, 200), (255, 190, 110)),
    "prism": ("HOLLOWMOON", "PRISM PACK", "5 CARDS", (8, 30, 36), (34, 120, 112), (204, 250, 236), (170, 255, 210)),
}
NEONVALE = {
    "sprout": ("NEONVALE", "SPROUT PACK", "5 CARDS", (10, 8, 40), (64, 30, 112), (240, 226, 255), (255, 120, 220)),
    "ember": ("NEONVALE", "EMBER PACK", "5 CARDS", (40, 10, 30), (156, 46, 84), (255, 224, 236), (255, 170, 170)),
    "prism": ("NEONVALE", "PRISM PACK", "5 CARDS", (4, 24, 46), (28, 112, 152), (200, 246, 255), (130, 240, 255)),
}
PAPERMERE = {
    "sprout": ("PAPERMERE", "SPROUT PACK", "5 CARDS", (20, 26, 62), (58, 80, 156), (255, 240, 214), (255, 150, 110)),
    "ember": ("PAPERMERE", "EMBER PACK", "5 CARDS", (60, 16, 20), (172, 58, 42), (255, 232, 214), (255, 190, 120)),
    "prism": ("PAPERMERE", "PRISM PACK", "5 CARDS", (12, 38, 54), (36, 120, 146), (214, 246, 250), (170, 236, 240)),
}
FAIRGLEAM = {
    "sprout": ("FAIRGLEAM", "SPROUT PACK", "5 CARDS", (14, 38, 66), (38, 98, 128), (255, 240, 214), (255, 190, 110)),
    "ember": ("FAIRGLEAM", "EMBER PACK", "5 CARDS", (58, 14, 28), (168, 50, 54), (255, 232, 214), (255, 200, 120)),
    "prism": ("FAIRGLEAM", "PRISM PACK", "5 CARDS", (34, 12, 60), (108, 50, 138), (246, 226, 255), (255, 190, 220)),
}
ARCHIVALE = {
    "sprout": ("ARCHIVALE", "SPROUT PACK", "5 CARDS", (8, 40, 36), (24, 104, 84), (214, 248, 232), (160, 236, 200)),
    "ember": ("ARCHIVALE", "EMBER PACK", "5 CARDS", (56, 10, 28), (150, 34, 60), (255, 226, 222), (255, 180, 160)),
    "prism": ("ARCHIVALE", "PRISM PACK", "5 CARDS", (24, 24, 72), (70, 76, 160), (232, 236, 255), (190, 200, 255)),
}
RAINSHRINE = {
    "sprout": ("RAINSHRINE", "SPROUT PACK", "5 CARDS", (10, 38, 44), (28, 100, 104), (214, 244, 238), (150, 230, 200)),
    "ember": ("RAINSHRINE", "EMBER PACK", "5 CARDS", (62, 12, 20), (170, 40, 50), (255, 230, 222), (255, 190, 150)),
    "prism": ("RAINSHRINE", "PRISM PACK", "5 CARDS", (32, 22, 66), (90, 72, 150), (240, 232, 255), (200, 190, 255)),
}
GLASSHOUSE = {
    "sprout": ("GLASSHOUSE", "SPROUT PACK", "5 CARDS", (8, 42, 48), (22, 108, 120), (214, 248, 250), (150, 236, 220)),
    "ember": ("GLASSHOUSE", "EMBER PACK", "5 CARDS", (58, 14, 30), (168, 52, 82), (255, 230, 232), (255, 190, 190)),
    "prism": ("GLASSHOUSE", "PRISM PACK", "5 CARDS", (34, 12, 60), (104, 50, 144), (244, 226, 255), (255, 190, 230)),
}
STARFALL = {
    "sprout": ("STARFALL", "SPROUT PACK", "5 CARDS", (2, 10, 40), (14, 62, 138), (150, 215, 255), (150, 240, 230)),
    "ember": ("STARFALL", "EMBER PACK", "5 CARDS", (30, 6, 42), (130, 34, 122), (255, 182, 204), (255, 160, 120)),
    "prism": ("STARFALL", "PRISM PACK", "5 CARDS", (10, 6, 52), (64, 54, 178), (222, 206, 255), (255, 230, 160)),
}


# round 60: the shape each set stamps along its crimp seals (the glitter kinds of gimp/glitter.scm; Glowfen and Starfall a star, Papermere a folded diamond)
PLAYMOOR = {
    "sprout": ("PLAYMOOR", "SPROUT PACK", "5 CARDS", (20, 44, 100), (62, 122, 214), (216, 236, 255), (160, 204, 255)),
    "ember": ("PLAYMOOR", "EMBER PACK", "5 CARDS", (96, 18, 18), (214, 58, 50), (255, 228, 214), (255, 178, 150)),
    "prism": ("PLAYMOOR", "PRISM PACK", "5 CARDS", (44, 24, 84), (124, 78, 180), (246, 234, 255), (218, 196, 255)),
}
ROOTHOLM = {
    "sprout": ("ROOTHOLM", "SPROUT PACK", "5 CARDS", (20, 40, 18), (70, 120, 52), (228, 246, 200), (190, 234, 150)),
    "ember": ("ROOTHOLM", "EMBER PACK", "5 CARDS", (70, 26, 10), (176, 76, 28), (255, 232, 204), (255, 190, 124)),
    "prism": ("ROOTHOLM", "PRISM PACK", "5 CARDS", (40, 22, 66), (104, 64, 150), (240, 228, 255), (214, 192, 255)),
}
# (Honeyglen, round 69: Sprout meadow green, Ember honey amber, Prism lavender)
HONEYGLEN = {
    "sprout": ("HONEYGLEN", "SPROUT PACK", "5 CARDS", (18, 52, 22), (74, 150, 74), (226, 250, 200), (186, 240, 150)),
    "ember": ("HONEYGLEN", "EMBER PACK", "5 CARDS", (84, 44, 4), (222, 140, 16), (255, 240, 196), (255, 214, 120)),
    "prism": ("HONEYGLEN", "PRISM PACK", "5 CARDS", (46, 24, 88), (128, 84, 190), (246, 236, 255), (220, 200, 255)),
}
# round 71: a pack whose mascot has a small body (a Phoenix with thin wings) runs bigger; (set, tier) -> factor on the 920 px default
SIZES = {("cloudreach", "ember"): 1.25, ("glasshouse", "ember"): 1.25, ("hollowmoon", "ember"): 1.15, ("cindervale", "ember"): 1.15}

# (Sailhaven, round 75: Sprout harbor teal, Ember coral roof, Prism sail periwinkle)
SAILHAVEN = {
    "sprout": ("SAILHAVEN", "SPROUT PACK", "5 CARDS", (12, 56, 80), (46, 140, 170), (214, 248, 248), (255, 232, 160)),
    "ember": ("SAILHAVEN", "EMBER PACK", "5 CARDS", (86, 28, 18), (214, 90, 58), (255, 236, 214), (255, 204, 140)),
    "prism": ("SAILHAVEN", "PRISM PACK", "5 CARDS", (34, 38, 104), (100, 110, 206), (236, 238, 255), (255, 226, 190)),
}
# (Millstead, round 78: Sprout Delft blue, Ember tulip red, Prism tulip magenta-violet)
MILLSTEAD = {
    "sprout": ("MILLSTEAD", "SPROUT PACK", "5 CARDS", (22, 52, 120), (70, 110, 200), (222, 238, 255), (255, 232, 160)),
    "ember": ("MILLSTEAD", "EMBER PACK", "5 CARDS", (120, 16, 32), (226, 50, 70), (255, 232, 226), (255, 214, 130)),
    "prism": ("MILLSTEAD", "PRISM PACK", "5 CARDS", (84, 20, 96), (176, 70, 190), (255, 236, 252), (255, 226, 170)),
}
# (Palmshore, round 84: Sprout turquoise lagoon, Ember coral sunset, Prism hibiscus pink)
PALMSHORE = {
    "sprout": ("PALMSHORE", "SPROUT PACK", "5 CARDS", (6, 70, 96), (28, 170, 190), (214, 252, 250), (255, 238, 170)),
    "ember": ("PALMSHORE", "EMBER PACK", "5 CARDS", (128, 28, 24), (240, 96, 60), (255, 234, 216), (255, 220, 140)),
    "prism": ("PALMSHORE", "PRISM PACK", "5 CARDS", (96, 12, 64), (222, 56, 128), (255, 230, 242), (255, 226, 160)),
}
STAMPS = {"glowfen": "star", "starfall": "star", "frostveil": "flake", "tidepool": "bubble", "cindervale": "ember", "cloudreach": "cloud", "gearwick": "gear", "sandmere": "grain", "gloomwood": "leaf", "dawnpetal": "petal", "sweetmoor": "sprinkle", "gemhollow": "shard", "stormcrest": "bolt", "hollowmoon": "crescent", "neonvale": "chevron", "papermere": "fold", "fairgleam": "bunting", "glasshouse": "frond", "rainshrine": "bamboo", "archivale": "quill", "rootholm": "acorn", "playmoor": "block", "honeyglen": "comb", "sailhaven": "sail", "millstead": "tulip", "palmshore": "shell"}


def main():
    a = sys.argv[1:]
    raw, out = a[0], a[1]
    setid = a[a.index("--set") + 1] if "--set" in a else "glowfen"
    table = {"glowfen": TIERS, "starfall": STARFALL, "frostveil": FROSTVEIL, "tidepool": TIDEPOOL, "cindervale": CINDERVALE, "cloudreach": CLOUDREACH, "gearwick": GEARWICK, "sandmere": SANDMERE, "gloomwood": GLOOMWOOD, "dawnpetal": DAWNPETAL, "sweetmoor": SWEETMOOR, "gemhollow": GEMHOLLOW, "stormcrest": STORMCREST, "hollowmoon": HOLLOWMOON, "neonvale": NEONVALE, "papermere": PAPERMERE, "fairgleam": FAIRGLEAM, "glasshouse": GLASSHOUSE, "rainshrine": RAINSHRINE, "archivale": ARCHIVALE, "rootholm": ROOTHOLM, "playmoor": PLAYMOOR, "honeyglen": HONEYGLEN, "sailhaven": SAILHAVEN, "millstead": MILLSTEAD, "palmshore": PALMSHORE}[setid]
    theme = {"starfall": "night", "frostveil": "frost", "tidepool": "deep", "cindervale": "cinder", "cloudreach": "sky", "gearwick": "gear", "sandmere": "dune", "gloomwood": "wood", "dawnpetal": "bloom", "sweetmoor": "sweet", "gemhollow": "cave", "stormcrest": "storm", "hollowmoon": "moon", "neonvale": "neon", "papermere": "paper", "fairgleam": "fair", "glasshouse": "glass", "rainshrine": "shrine", "archivale": "library", "rootholm": "burrow", "playmoor": "playroom", "honeyglen": "apiary", "sailhaven": "harbor", "millstead": "mill", "palmshore": "shore"}.get(setid, "")
    tiers = a[a.index("--tiers") + 1].split(",") if "--tiers" in a else list(table)
    mascots = [int(x) for x in a[a.index("--mascots") + 1].split(",")] if "--mascots" in a else {"glowfen": [0, 73, 78], "starfall": [8, 49, 53], "frostveil": [6, 40, 43], "tidepool": [12, 41, 43], "cindervale": [12, 42, 43], "cloudreach": [13, 42, 43], "gearwick": [13, 41, 44], "sandmere": [14, 41, 43], "gloomwood": [11, 41, 43], "dawnpetal": [10, 40, 43], "sweetmoor": [6, 41, 43], "gemhollow": [13, 41, 43], "stormcrest": [3, 41, 43], "hollowmoon": [10, 42, 43], "neonvale": [4, 40, 44], "papermere": [4, 40, 43], "fairgleam": [0, 40, 44], "glasshouse": [14, 42, 43], "rainshrine": [7, 40, 43], "archivale": [10, 40, 44], "rootholm": [12, 41, 43], "playmoor": [2, 41, 44], "honeyglen": [12, 40, 43], "sailhaven": [7, 40, 43], "millstead": [9, 40, 43], "palmshore": [13, 42, 43]}[setid]
    stamp = "" if os.environ.get("PACK_STAMP") == "0" else STAMPS.get(setid, "star")  # round 60: the shape stamped along the crimp seals (a glitter kind); PACK_STAMP=0 leaves the seals plain
    os.makedirs(out, exist_ok=True)
    jobs = []
    for i, t in enumerate(tiers):
        title, tier, sub, d, m, l, g = table[t]
        size = int(round(920 * (float(os.environ.get("PACK_PRISM_SCALE", "1.15")) if t == "prism" else 1.0) * float(os.environ.get("PACK_SCALE", SIZES.get((setid, t), 1.0)))))  # round 58: the Prism tier's mascot can run bigger (a narrower egg); round 71: so can a small Phoenix (SIZES), PACK_SCALE overrides for a test
        jobs.append('("%s" "%s" "%s" "%s" "%s" (%d %d %d) (%d %d %d) (%d %d %d) (%d %d %d) %d "%s" %d "%s")' % (
            os.path.join(out, "label-%s.png" % t), os.path.join(raw, "%02d.png" % mascots[list(table).index(t)]), title, tier, sub,
            *d, *m, *l, *g, 777 + i * 13, theme, size, stamp))
    jobs_path = os.path.join(tempfile.mkdtemp(prefix="prpack-"), "jobs.scm")
    with open(jobs_path, "w") as f:
        f.write("(define *pack-jobs* '(\n" + "\n".join(jobs) + "\n))\n")
    scm = os.path.join(HERE, "gimp", "pack-art.scm")
    cmd = 'gimp -i -n -b \'(begin (load "%s") (pack-art-run "%s" "%s"))\' -b \'(gimp-quit 0)\'' % (scm, os.path.join(HERE, "gimp"), jobs_path)  # the second -b quits GIMP even if the first fails
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    noise = lambda s: "\n".join(l for l in (s or "").splitlines() if "gegl copy" not in l)
    sys.stdout.write(noise(r.stdout)[-1500:] + noise(r.stderr)[-1500:])
    done = [t for t in tiers if os.path.exists(os.path.join(out, "label-%s.png" % t))]
    print("labels", done)
    sys.exit(0 if len(done) == len(tiers) else 1)


main()
