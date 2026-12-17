#!/usr/bin/env python3
"""Checks that each Pack Rip set's lobby banner shows the same three creatures as its packs.

pack_art.py picks the mascot of the Sprout, Ember and Prism packs of each set (the dict after `else {"glowfen": [`), and banner.py lists the
same three ids per set for the banner strip. After round 61 moved three Prism packs from the Queen to the Hart the banners still showed the
Queen, because the two tables are edited by hand. This reads both and exits 1 on any set where they differ or where a set is missing from one.

    python3 tools/assets/packrip/check_mascots.py            # exits 1 on a difference
    python3 tools/assets/packrip/check_mascots.py --control  # plants one wrong id; passes only if the check reports it
"""
import ast, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))


def pack_table():
    s = open(os.path.join(HERE, "pack_art.py")).read()
    i = s.index('else {"glowfen": [')
    i = s.index("{", i)
    depth = 0
    for j in range(i, len(s)):
        if s[j] == "{":
            depth += 1
        elif s[j] == "}":
            depth -= 1
            if depth == 0:
                break
    return ast.literal_eval(s[i:j + 1])


def banner_table():
    s = open(os.path.join(HERE, "banner.py")).read()
    return {m.group(1): ast.literal_eval(m.group(2)) for m in re.finditer(r'"(\w+)": \((\[[0-9, ]+\])', s)}


def differences(packs, banners):
    out = []
    for setid in sorted(set(packs) | set(banners)):
        if packs.get(setid) != banners.get(setid):
            out.append((setid, packs.get(setid), banners.get(setid)))
    return out


def main():
    packs, banners = pack_table(), banner_table()
    if "--control" in sys.argv:
        wrong = dict(banners)
        k = sorted(wrong)[0]
        wrong[k] = [wrong[k][0], wrong[k][1], wrong[k][2] + 1]
        d = differences(packs, wrong)
        ok = len(d) == 1 and d[0][0] == k
        print(("ok" if ok else "FAIL") + f": the control (one banner id changed in {k}) is reported: {d}")
        return 0 if ok else 1
    d = differences(packs, banners)
    for setid, p, b in d:
        print(f"FAIL: {setid}: packs {p}, banner {b}")
    print(f"{'FAIL' if d else 'ok'}: {len(packs)} sets in pack_art.py, {len(banners)} in banner.py, {len(d)} differ")
    return 1 if d else 0


if __name__ == "__main__":
    sys.exit(main())
