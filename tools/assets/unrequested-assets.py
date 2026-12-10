#!/usr/bin/env python3
"""Lists the files under assets/ that no page asked for (art lane, queue 573 item 156).

A scan of the code for literal file names cannot see a copy that a template builds (`${base}-96.webp`), so the list comes from a crawl: `tools/playtest/route-requests.cjs` with `LOG=<file>` writes every
URL a page answered with 200 while it visited each route at each view (with `ACT=1`, scrolling to the bottom and opening the Paytable and "Your numbers"). This prints the files under assets/ (`.webp`,
`.svg`, `.glb`, `.woff2`) that are in no crawl, grouped by folder with their bytes, and marks each `named` when the stem of its file name (the name without its extension and without a trailing `-<digits>`,
so `crown-220` gives `crown`) still appears in `index.html`, `css/` or `js/`: such a file may be loaded by a view the crawl did not reach, so it is a candidate to look at and not to delete.
It exits 0 (a list, not a gate); `--delete-list FILE` writes the unnamed ones, one path per line, for `git rm`.

Usage (from the repo root):
    VIEWS=390x844@3,412x915@2.625,1280x800@1,1366x768@1.5,1920x1080@1 ACT=1 LOG=/tmp/seen.json node tools/playtest/route-requests.cjs      # about 30 minutes
    python3 tools/assets/unrequested-assets.py /tmp/seen.json [--delete-list /tmp/orphans.txt]
"""
import collections
import glob
import json
import os
import re
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
EXT = (".webp", ".svg", ".glb", ".woff2")


def code_text():
    out = [open(os.path.join(ROOT, "index.html"), encoding="utf-8", errors="ignore").read()]
    for pat in ("css/*.css", "js/*.js", "js/**/*.js"):
        for f in glob.glob(os.path.join(ROOT, pat), recursive=True):
            out.append(open(f, encoding="utf-8", errors="ignore").read())
    return "\n".join(out)


def stem(name):
    base = os.path.splitext(name)[0]
    return re.sub(r"-\d+$", "", base)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        print(__doc__)
        return 0
    seen = set(json.load(open(args[0])))
    text = code_text()
    delete = None
    if "--delete-list" in sys.argv:
        delete = sys.argv[sys.argv.index("--delete-list") + 1]
    groups = collections.defaultdict(list)
    total = 0
    for dp, _, fs in os.walk(os.path.join(ROOT, "assets")):
        for f in fs:
            if not f.endswith(EXT):
                continue
            rel = os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, "/")
            total += 1
            if rel in seen or "/" + rel in seen:
                continue
            named = stem(f) in text
            groups[os.path.dirname(rel)].append((rel, os.path.getsize(os.path.join(ROOT, rel)), named))
    free = []
    for d, l in sorted(groups.items(), key=lambda x: -sum(s for _, s, _ in x[1])):
        unnamed = [x for x in l if not x[2]]
        print(f"{d}: {len(l)} files not requested ({sum(s for _, s, _ in l)} B), {len(unnamed)} of them unnamed in the code ({sum(s for _, s, _ in unnamed)} B)")
        for rel, size, named in sorted(l):
            print(f"    {'named  ' if named else 'UNNAMED'} {size:>9} {rel}")
        free += [x[0] for x in unnamed]
    n = sum(len(v) for v in groups.values())
    print(f"RESULT unrequested-assets: {total} files under assets/, {len(seen)} URLs requested, {n} files not requested, {len(free)} of them unnamed in the code ({sum(os.path.getsize(os.path.join(ROOT, p)) for p in free)} bytes)")
    if delete:
        with open(delete, "w") as fh:
            fh.write("\n".join(free) + ("\n" if free else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
