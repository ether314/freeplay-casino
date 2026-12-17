#!/usr/bin/env python3
"""Pack Rip glitter: the tileable speck texture the epic and legend holo uses (tools/assets/packrip/gimp/glitter.scm).

    python3 tools/assets/packrip/glitter.py OUT.png [seed] [kind]   (kind: spark, the shared tile, or petal leaf gear flake bubble ember cloud grain star sprinkle shell shard bolt crescent chevron fold bunting frond bamboo quill acorn block comb sail tulip)
    convert OUT.png -quality 80 -define webp:method=6 assets/packrip/foil-glitter.webp
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    out = os.path.abspath(sys.argv[1])
    seed = int(sys.argv[2]) if len(sys.argv) > 2 else 4242
    kind = sys.argv[3] if len(sys.argv) > 3 else "spark"
    # helpers are loaded at the top level; a second -b quits GIMP even when the first fails
    cmd = 'gimp -i -n -b \'(begin (load "%s") (load "%s") (glitter-run "%s" %d "%s"))\' -b \'(gimp-quit 0)\'' % (
        os.path.join(HERE, "gimp", "compose.scm"), os.path.join(HERE, "gimp", "glitter.scm"), out, seed, kind)
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    noise = lambda s: "\n".join(l for l in (s or "").splitlines() if "gegl copy" not in l)
    sys.stdout.write(noise(r.stdout)[-1200:] + noise(r.stderr)[-1200:])
    print("glitter", "ok" if os.path.exists(out) else "MISSING")
    sys.exit(0 if os.path.exists(out) else 1)


main()
