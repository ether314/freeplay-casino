#!/usr/bin/env python3
"""Checks that the three packs of each Pack Rip set (Sprout, Ember, Prism) do not show mascots of the same hue.

The mascots come from the dict in pack_art.py (the one check_mascots.py compares with banner.py); each mascot's hue is the `hue` field of its
creature in js/games/packrip-cards.js, which the Blender builder uses as the body color. Rounds 63 and 67 found the rows that repeat a hue by
looking at 200 px sheets of the packs; this does the same by number, so a new set or a changed mascot is checked before it ships. Two mascots of one
set closer than --min degrees on the hue circle are a clash, unless the pair is in KNOWN with its reason. Exits 1 on a clash that is not known,
and on a KNOWN entry that no longer clashes (so the list cannot rot).

    python3 tools/assets/packrip/row_hues.py [--min 30]
    python3 tools/assets/packrip/row_hues.py --control   # plants a clash in one set; passes only if the check reports it
    python3 tools/assets/packrip/row_hues.py --list      # prints every set's three hues
    python3 tools/assets/packrip/row_hues.py --shapes    # counts the Sprout mascots by body and feature, and names the empty cells (a measurement, exits 0)

It also checks, across sets, that no two Sprout mascots are the same creature: the same body shape and the same feature (ears, fins ...) in hues
under --min degrees apart (round 80 found Hollowmoon's Wispkin and Cindervale's Geyserling were both a wide teal blob with fins). The Ember and
Prism mascots are not compared: every set's Ember is a Lion or Drake and its Prism a Queen or Hart by design. A pair in KNOWN_TWINS stays with its reason.
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, HERE)
from check_mascots import pack_table  # noqa: E402  (check_mascots exits on import only when run as a script, see below)

TIERS = ("sprout", "ember", "prism")
# (set, tier a, tier b): the reason the pair stays
KNOWN = {
    ("frostveil", "ember", "prism"): "every Legend (195, 160, 200) and Mythic (205, 170) of this ice set is blue or cyan, so the pair cannot be separated by the choice of mascot; the Sprout (orange) breaks the row instead",
    ("sandmere", "ember", "prism"): "tried the Hart (350, red) in round 68: it blends into the magenta sunset of the Prism backdrop, the gold Queen (50) is the only mascot that pops there; the orange Drake (24) is the Ember",
    ("papermere", "ember", "prism"): "a yellow Lion (48) and an orange Queen (20) on pale paper; the Hart (225, blue) would repeat the blue Sprout, and the Mythic halo and finish set the Queen apart",
}
# (set a, set b) in alphabetical order: why two Sprout mascots of the same shape stay
KNOWN_TWINS = {
}


def creatures():
    js = ("import { SETS, setById } from '%s/js/games/packrip-cards.js';"
          "const o = {}; for (const s of SETS) o[s.id] = setById(s.id).creatures.map((c) => [c.hue, c.body, c.feature, c.name]);"
          "console.log(JSON.stringify(o));" % ROOT)
    out = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


BODIES = ("round", "tall", "wide", "drop", "spike")
FEATURES = ("ears", "horns", "wings", "antlers", "tail", "crest", "fins", "halo")


def shapes(table, crs):
    """Prints how many Sprout mascots have each body and feature (round 83: 15 of the 25 were wide blobs before round 81), so a new set picks a silhouette the row lacks."""
    grid = {}
    for setid, ids in sorted(table.items()):
        c = crs[setid][ids[0]]
        grid.setdefault((c[1], c[2]), []).append("%s %s" % (setid, c[3]))
    print("Sprout mascots by body (rows) and feature (columns), %d sets" % len(table))
    print("".ljust(7) + "".join(f.ljust(8) for f in FEATURES) + "total")
    for b, bn in enumerate(BODIES):
        print(bn.ljust(7) + "".join(str(len(grid.get((b, f), []))).ljust(8) for f in range(len(FEATURES))) + str(sum(len(grid.get((b, f), [])) for f in range(len(FEATURES)))))
    empty = ["%s %s" % (BODIES[b], FEATURES[f]) for b in range(len(BODIES)) for f in range(len(FEATURES)) if (b, f) not in grid]
    print("empty cells (%d of %d): %s" % (len(empty), len(BODIES) * len(FEATURES), ", ".join(empty)))
    crowded = sorted(grid.items(), key=lambda kv: -len(kv[1]))[:3]
    for (b, f), names in crowded:
        print("most used: %s %s x%d: %s" % (BODIES[b], FEATURES[f], len(names), ", ".join(names)))


def hues():
    return {k: [c[0] for c in v] for k, v in creatures().items()}


def twins(table, crs, limit):
    """Pairs of sets whose Sprout mascots have the same body and feature in hues closer than `limit`."""
    sprouts = [(setid, crs[setid][ids[0]]) for setid, ids in sorted(table.items())]
    found = []
    for x in range(len(sprouts)):
        for y in range(x + 1, len(sprouts)):
            (sa, a), (sb, b) = sprouts[x], sprouts[y]
            if a[1] == b[1] and a[2] == b[2] and gap(a[0], b[0]) < limit:
                found.append((sa, sb, a[3], b[3], a[0], b[0], gap(a[0], b[0])))
    return found


def gap(a, b):
    d = abs(a - b) % 360
    return min(d, 360 - d)


def clashes(table, hue, limit):
    found = []
    for setid, ids in sorted(table.items()):
        h = [hue[setid][i] for i in ids]
        for a in range(3):
            for b in range(a + 1, 3):
                if gap(h[a], h[b]) < limit:
                    found.append((setid, TIERS[a], TIERS[b], h[a], h[b], gap(h[a], h[b])))
    return found


def main():
    limit = int(sys.argv[sys.argv.index("--min") + 1]) if "--min" in sys.argv else 30
    table, hue = pack_table(), hues()
    if "--list" in sys.argv:
        for setid, ids in sorted(table.items()):
            print(setid.ljust(11), " ".join("%s %3d" % (t, hue[setid][i]) for t, i in zip(TIERS, ids)))
        return 0
    if "--shapes" in sys.argv:
        shapes(table, creatures())
        return 0
    if "--control" in sys.argv:
        k = sorted(table)[0]
        bent = dict(table)
        ids = list(bent[k])
        # point the Prism mascot at a creature whose hue is within a few degrees of the Sprout's
        target = hue[k][ids[0]]
        ids[2] = min(range(len(hue[k])), key=lambda i: (gap(hue[k][i], target), i == ids[0]))
        bent[k] = ids
        got = [c for c in clashes(bent, hue, limit) if c[0] == k]
        ok = bool(got)
        print(("ok" if ok else "FAIL") + f": the control (a Prism mascot of the Sprout's hue in {k}) is reported: {got}")
        fake = {"a": [[100, 2, 6, "x"]], "b": [[115, 2, 6, "y"]], "c": [[100, 2, 5, "z"]], "d": [[200, 2, 6, "w"]]}
        tw = twins({k2: [0, 0, 0] for k2 in fake}, fake, limit)
        ok2 = [(t[0], t[1]) for t in tw] == [("a", "b")]
        print(("ok" if ok2 else "FAIL") + f": the twin control (same body and feature, 15 degrees apart, among decoys that differ in feature or hue) reports only a and b: {tw}")
        return 0 if ok and ok2 else 1
    crs = creatures()
    found = clashes(table, hue, limit)
    bad = 0
    seen = set()
    for setid, ta, tb, ha, hb, g in found:
        key = (setid, ta, tb)
        seen.add(key)
        if key in KNOWN:
            print(f"known: {setid} {ta} {ha} and {tb} {hb} ({g} apart): {KNOWN[key]}")
        else:
            print(f"FAIL: {setid}: {ta} hue {ha} and {tb} hue {hb} are {g} degrees apart (under {limit})")
            bad += 1
    for key in sorted(KNOWN):
        if key not in seen:
            print(f"FAIL: KNOWN lists {key} but it no longer clashes; remove it")
            bad += 1
    tw = twins(table, crs, limit)
    seen_t = set()
    for sa, sb, na, nb, ha, hb, g in tw:
        seen_t.add((sa, sb))
        if (sa, sb) in KNOWN_TWINS:
            print(f"known twin: {sa} {na} ({ha}) and {sb} {nb} ({hb}), {g} apart: {KNOWN_TWINS[(sa, sb)]}")
        else:
            print(f"FAIL: the Sprout mascots of {sa} ({na}, hue {ha}) and {sb} ({nb}, hue {hb}) have the same shape and are {g} degrees apart (under {limit})")
            bad += 1
    for key in sorted(KNOWN_TWINS):
        if key not in seen_t:
            print(f"FAIL: KNOWN_TWINS lists {key} but it no longer matches; remove it")
            bad += 1
    print(f"{'FAIL' if bad else 'ok'}: {len(table)} sets, {len(found)} close pairs under {limit} degrees, {len(tw)} Sprout twins, {bad} not accepted")
    return 1 if bad else 0


sys.exit(main())
