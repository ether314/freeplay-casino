#!/usr/bin/env python3
"""Keeps the generator master PNGs out of the Firebase Hosting deploy (art lane, queue 573 item 154).

`firebase.json` publishes the whole repo (`"public": "."`) minus its `ignore` list. The art lane's generators keep their masters as PNG files one folder under assets/ (`assets/keno/bg-keno-2000.png`,
`assets/dice/die-1.png`, `assets/machine/coin-gold.png`, ...: 113 files, 129.8 MB, 47 percent of what a deploy uploaded) and the pages never load them: every request is for a `.webp`, an `.svg`, a `.glb`
or `assets/apple-touch-icon.png`. `firebase.json` ignores `assets/*/*.png` (one folder deep only, so the touch icon stays). This check is the guard for that pattern:

  1. `firebase.json` still ignores `assets/*/*.png`;
  2. no code the site loads (`index.html`, `css/*.css`, `js/**/*.js`) names a PNG one folder under assets/, or builds a `.png` name from a template or a concatenation: comments are skipped, and a
     line that has `.png` and `${` or a `+` is reported, since a name built at run time cannot be checked by reading the code.

It prints what the pattern keeps out of a deploy, and exits 1 on a finding. A page that needs a PNG from a subfolder renames it to `.webp` or moves it to `assets/` itself.

Usage (from the repo root):
    python3 tools/assets/hosting-png-ignore.py --check
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
PATTERN = "assets/*/*.png"


def code_files():
    out = [os.path.join(ROOT, "index.html")]
    out += sorted(glob.glob(os.path.join(ROOT, "css", "*.css")))
    out += sorted(glob.glob(os.path.join(ROOT, "js", "**", "*.js"), recursive=True))
    return out


def strip_comments(text, path):
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    if path.endswith(".html"):
        text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    if path.endswith(".js"):
        text = re.sub(r"(?m)(^|\s)//.*$", r"\1", text)
    return text


def findings():
    bad = []
    for path in code_files():
        rel = os.path.relpath(path, ROOT)
        with open(path, encoding="utf-8", errors="ignore") as fh:
            text = strip_comments(fh.read(), path)
        for n, line in enumerate(text.splitlines(), 1):
            if ".png" not in line:
                continue
            for ref in re.findall(r"[^\s'\"`(),=]*\.png", line):
                m = re.search(r"assets/([^/]+)/[^/]*\.png$", ref)
                if m:
                    bad.append(f"{rel}: names {ref} (a PNG one folder under assets/, which the deploy leaves out)")
            if "${" in line or "+" in line:
                bad.append(f"{rel}: a .png name built at run time: {line.strip()[:110]}")
    return bad


def check():
    bad = []
    with open(os.path.join(ROOT, "firebase.json"), encoding="utf-8") as fh:
        ignore = json.load(fh)["hosting"]["ignore"]
    if PATTERN not in ignore:
        bad.append(f"firebase.json: the hosting ignore list lacks {PATTERN!r}")
    bad += findings()
    n = size = 0
    for p in glob.glob(os.path.join(ROOT, "assets", "*", "*.png")):
        n += 1
        size += os.path.getsize(p)
    for line in bad:
        print("FOUND " + line)
    print(f"RESULT hosting-png-ignore: {n} master PNGs ({size} bytes) stay out of a deploy, {len(bad)} findings")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(check() if "--check" in sys.argv else (print(__doc__) or 0))
