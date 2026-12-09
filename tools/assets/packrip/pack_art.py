#!/usr/bin/env python3
"""Pack Rip foil packs, step one: paint each tier's label with GIMP (tools/assets/packrip/gimp/pack-art.scm).

    python3 tools/assets/packrip/pack_art.py RAWDIR OUTDIR [--tiers sprout,ember,prism] [--mascots 0,74,78]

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


def main():
    a = sys.argv[1:]
    raw, out = a[0], a[1]
    tiers = a[a.index("--tiers") + 1].split(",") if "--tiers" in a else list(TIERS)
    mascots = [int(x) for x in a[a.index("--mascots") + 1].split(",")] if "--mascots" in a else [0, 74, 78]
    os.makedirs(out, exist_ok=True)
    jobs = []
    for i, t in enumerate(tiers):
        title, tier, sub, d, m, l, g = TIERS[t]
        jobs.append('("%s" "%s" "%s" "%s" "%s" (%d %d %d) (%d %d %d) (%d %d %d) (%d %d %d) %d)' % (
            os.path.join(out, "label-%s.png" % t), os.path.join(raw, "%02d.png" % mascots[list(TIERS).index(t)]), title, tier, sub,
            *d, *m, *l, *g, 777 + i * 13))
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
