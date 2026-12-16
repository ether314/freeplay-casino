#!/usr/bin/env python3
"""Pack Rip card art, step two: put each Blender render on its element's backdrop with GIMP (tools/assets/packrip/gimp/compose.scm).

    python3 tools/assets/packrip/compose.py creatures.json RAWDIR OUTDIR [--ids 0,5] [--size 384] [--theme night|frost|deep|cinder|sky|gear|dune|wood|bloom|sweet|cave|storm|moon|neon|paper|fair|glass|shrine|library|burrow|playroom|apiary|harbor|mill]

RAWDIR holds the Blender output (00.png ...); OUTDIR gets the composed PNGs. WebP conversion is `webp.sh`.
"""
import colorsys
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ELEMENT_HUE = {"ember": 14, "aurum": 46, "grove": 118, "gale": 182, "tide": 214, "umbra": 280}


def rgb(h, s, l):
    r, g, b = colorsys.hls_to_rgb((h % 360) / 360.0, l, s)
    return "(%d %d %d)" % (round(r * 255), round(g * 255), round(b * 255))


def main():
    a = sys.argv[1:]
    table = json.load(open(a[0]))
    raw, out = a[1], a[2]
    ids = []
    size = 384
    if "--ids" in a:
        ids = [int(x) for x in a[a.index("--ids") + 1].split(",") if x]
    if "--size" in a:
        size = int(a[a.index("--size") + 1])
    theme = a[a.index("--theme") + 1] if "--theme" in a else ""  # night: Starfall's sky
    os.makedirs(out, exist_ok=True)
    jobs = []
    for c in table:
        if ids and c["id"] not in ids:
            continue
        src = os.path.join(raw, "%02d.png" % c["id"])
        if not os.path.exists(src):
            print("missing", src)
            continue
        h = ELEMENT_HUE[c["element"]]
        jobs.append('(%d "%s" "%s" %d %d %d %s %s %s %s "%s" "%s")' % (
            c["id"], src, os.path.join(out, "%02d.png" % c["id"]), size, c["rarity"], 9000 + c["id"] * 31,
            rgb(h, 0.62, 0.075), rgb(h, 0.58, 0.27), rgb(h, 0.72, 0.58), rgb(h, 0.95, 0.64), c["element"], theme))
    jobs_path = os.path.join(tempfile.mkdtemp(prefix="prjobs-"), "jobs.scm")
    with open(jobs_path, "w") as f:
        f.write("(define *jobs* '(\n" + "\n".join(jobs) + "\n))\n")
    scm = os.path.join(HERE, "gimp", "compose.scm")
    cmd = 'gimp -i -n -b \'(begin (load "%s") (compose-all "%s"))\' -b \'(gimp-quit 0)\'' % (scm, jobs_path)  # the second -b quits GIMP even if the first fails
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    sys.stdout.write((r.stdout or "")[-1500:] + (r.stderr or "")[-1500:])
    done = sum(1 for j in jobs if os.path.exists(j.split('"')[3]))
    print("composed %d of %d" % (done, len(jobs)))
    sys.exit(0 if done == len(jobs) else 1)


main()
