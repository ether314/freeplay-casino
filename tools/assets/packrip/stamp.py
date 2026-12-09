#!/usr/bin/env python3
"""Pack Rip holo seal: the round foil stamp on a Mythic card's picture (tools/assets/packrip/gimp/stamp.scm).

    python3 tools/assets/packrip/stamp.py OUT.png
    convert OUT.png -quality 88 -define webp:method=6 assets/packrip/foil-stamp.webp
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    out = os.path.abspath(sys.argv[1])
    # helpers are loaded at the top level; a second -b quits GIMP even when the first fails
    cmd = 'gimp -i -n -b \'(begin (load "%s") (load "%s") (stamp-run "%s"))\' -b \'(gimp-quit 0)\'' % (
        os.path.join(HERE, "gimp", "compose.scm"), os.path.join(HERE, "gimp", "stamp.scm"), out)
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    noise = lambda s: "\n".join(l for l in (s or "").splitlines() if "gegl copy" not in l)
    sys.stdout.write(noise(r.stdout)[-1200:] + noise(r.stderr)[-1200:])
    print("stamp", "ok" if os.path.exists(out) else "MISSING")
    sys.exit(0 if os.path.exists(out) else 1)


main()
