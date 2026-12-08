#!/usr/bin/env python3
"""Tests candidate re-encodes of one machine copy at its drawn box, and restores the original (art lane, queue 589 item 2).

Usage (from the repo root):
  python3 tools/assets/alt-copy-test.py NAME MASTER ROUTE VIEW [--size WxH]
    NAME    the copy in assets/machine, e.g. crest-gem-288.webp
    MASTER  the master PNG in assets/machine it is cut from, e.g. crest-gem.png
    ROUTE   the route to measure on, e.g. lobby or slots
    VIEW    the view, e.g. 360x800@4, or a comma list (390x844@4,430x932@4): each candidate is measured at each view
    --size  the copy's pixel size if it is not the master's (default: the master's)
    --report FILE  also write the table to FILE
    --max-extra-bytes N  the byte budget of the verdict (default 2048; queue 619 item 3)
    --filter F  the resample filter of the cut: LANCZOS (default), BICUBIC, HAMMING or BOX (queue 626 item 2)
    --quality N  test only one candidate: a lossy one at quality N (queue 617 item 3), or 'lossless'; instead of lossless, q98 and q95
    --sharpen R,P  apply an unsharp mask (radius R, percent P) after the resample, before each encode (queue 616 item 2)
    --pooled  cut the candidates from the pooled truth of the master (stage-gem.png), as machine-draws measures that copy

For each candidate (lossless, q98, q95, all written from the master at the chosen size) it swaps the copy in, measures it with
tools/playtest/machine-draws.cjs at the view, prints the reading and the size, and puts the original back, even when a run fails.
A candidate reading under 41 dB is reported as under the bar. Lossy copies with alpha read low (the logo and the tile measured 34.8 to 35.7 dB),
so measure before adopting. This script changes the copy only for the duration of the test.
"""
import importlib.util
import os
import re
import shutil
import subprocess
import sys
import tempfile

from PIL import Image

RESAMPLE = {'LANCZOS': Image.LANCZOS, 'BICUBIC': Image.BICUBIC, 'HAMMING': Image.HAMMING, 'BOX': Image.BOX}

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
MACHINE = os.path.join(ROOT, "assets", "machine")
# queue 598 item 3: the symbol copies live in assets/symbols-3d (masters) and assets/symbols-3d/webp (copies), so both are searched
SEARCH = [MACHINE, os.path.join(ROOT, "assets", "symbols-3d"), os.path.join(ROOT, "assets", "symbols-3d", "webp")]


def locate(name):
    for d in SEARCH:
        p = os.path.join(d, name)
        if os.path.exists(p):
            return p
    raise FileNotFoundError(f"{name} is in none of {', '.join(os.path.relpath(d, ROOT) for d in SEARCH)}")
TARGET = 41.0


def reading(report, name):
    vals = []
    with open(report, encoding="utf-8") as f:
        for line in f:
            if name in line and " dB" in line:
                m = re.search(r": ([0-9.]+) dB", line)
                if m:
                    vals.append(float(m.group(1)))
    return vals


RUNS = {}  # queue 634 item 3: the run that drew each copy at each view (None: not drawn after three runs)


def run(name, route, view, report):
    # queue 620 item 2: a machine-draws run spins until a win draws the copy, and a run can end without drawing it
    # (queue 619 item 6); the same view is run again, up to three times in all, before the copy is called not drawn
    env = dict(os.environ, REPORT=report, VIEWS=view, ROUTES=route)
    for attempt in range(3):
        subprocess.run(["node", os.path.join(ROOT, "tools", "playtest", "machine-draws.cjs")], env=env, cwd=ROOT,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=600)
        vals = reading(report, name)
        if vals:
            # queue 634 item 3: the run that drew the copy is named in the row (a row drawn on a later run says so)
            RUNS[(name, view)] = attempt + 1
            return vals
    RUNS[(name, view)] = None
    return vals


def main():
    args = sys.argv[1:]
    if len(args) < 4:
        print(__doc__)
        return 2
    name, master, route, view = args[:4]
    size = None
    if "--size" in args:
        w, h = args[args.index("--size") + 1].split("x")
        size = (int(w), int(h))
    src = Image.open(locate(master)).convert("RGBA")
    if "--pooled" in args:
        # queue 598 item 1: the 1x stage backdrop is measured against its pooled truth (machine-draws.cjs, queue 401 item 2), so the
        # candidates must be cut from that truth too; a plain PNG cut has no caustic pools and reads low for that reason alone.
        spec = importlib.util.spec_from_file_location("gp", os.path.join(ROOT, "tools", "assets", "stage-gem-1x-pooled.py"))
        gp = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(gp)
        src = gp.truth(locate(master), True).convert("RGBA")
    size = size or src.size
    resample = "LANCZOS"
    if "--filter" in args:
        # queue 626 item 2: the resample filter of the candidate cut (LANCZOS by default; BICUBIC, HAMMING or BOX)
        resample = args[args.index("--filter") + 1].upper()
        if resample not in ("LANCZOS", "BICUBIC", "HAMMING", "BOX"):
            print("--filter takes LANCZOS, BICUBIC, HAMMING or BOX")
            return 2
    sharpen = None
    if "--sharpen" in args:
        r, p_ = args[args.index("--sharpen") + 1].split(",")
        sharpen = (float(r), int(p_))
    copy_path = locate(name)
    backup = tempfile.mkdtemp(prefix="alt-copy-")
    shutil.copy2(copy_path, os.path.join(backup, name))
    rows = []
    views = view.split(",")
    try:
        cands = (("lossless", {"lossless": True, "method": 6}), ("q98", {"quality": 98, "method": 6}), ("q95", {"quality": 95, "method": 6}))
        if "--quality" in args:
            # queue 617 item 3: one lossy candidate at the given quality (e.g. 96 or 97), no lossless and no other rung
            qv = args[args.index("--quality") + 1]
            cands = (("lossless", {"lossless": True, "method": 6}),) if qv.lower() == "lossless" else ((f"q{int(qv)}", {"quality": int(qv), "method": 6}),)
        for label, kw in cands:
            out = os.path.join(backup, f"{label}.webp")
            cut = src.resize(size, RESAMPLE[resample])
            if sharpen:
                from PIL import ImageFilter
                cut = cut.filter(ImageFilter.UnsharpMask(radius=sharpen[0], percent=sharpen[1], threshold=0))
            cut.save(out, "WEBP", **kw)
            shutil.copy2(out, copy_path)
            for v in views:
                vals = run(name, route, v, os.path.join(backup, f"{label}-{v.replace('@', 'at').replace('x', 'by')}.txt"))
                low = min(vals) if vals else None
                rows.append((label, v, os.path.getsize(out), low))
    finally:
        shutil.copy2(os.path.join(backup, name), copy_path)
        print(f"restored {name}")
    lines = [f"{name} at {route}, candidates cut from {master} at {size[0]}x{size[1]}" + (f", unsharp {sharpen[0]}/{sharpen[1]}%" if sharpen else "") + ("" if resample == "LANCZOS" else f", {resample.lower()}") + ":"]
    for label, v, nbytes, low in rows:
        n = RUNS.get((name, v))
        verdict = ("not drawn after 3 runs" if n is None else "PASS" if low >= TARGET else "UNDER THE BAR")
        if n and n > 1:
            verdict += f" (drawn on run {n})"
        read = "-" if low is None else f"{low:.1f} dB"
        lines.append(f"  {label:9} {v:>10}  {nbytes:>8,} bytes  {read:>10}  {verdict}")
    # queue 619 item 1 and 3: one ADOPT or NO per candidate, from both rules (queue 596): 42 dB or better at every view that draws
    # it, and no more than --max-extra-bytes (default 2048) bigger than the file it replaces
    extra = int(args[args.index("--max-extra-bytes") + 1]) if "--max-extra-bytes" in args else 2048
    current = os.path.getsize(os.path.join(backup, name))
    # queue 632 item 1: a copy with transparency is composited on the page background (the BG of tools/playtest/win-psnr.py), so the dB shows its alpha
    lines.append("composited on the page background (30, 20, 40), as machine-draws.cjs measures it")
    lines.append(f"rules: adopt only at 42 dB or better at every view, and at most {extra:,} bytes more than the current {current:,} bytes")
    for label in dict.fromkeys(r[0] for r in rows):
        mine = [r for r in rows if r[0] == label]
        reasons = []
        if any(r[3] is None for r in mine):
            reasons.append("not drawn at a view")
        low_db = [r for r in mine if r[3] is not None and r[3] < 42]
        if low_db:
            reasons.append(f"{min(r[3] for r in low_db):.1f} dB is under 42 at {', '.join(r[1] for r in low_db)}")
        grow = mine[0][2] - current
        if grow > extra:
            reasons.append(f"{grow:,} bytes more than the current file")
        lines.append(f"  {label:9} verdict: " + ("ADOPT" if not reasons else "NO (" + "; ".join(reasons) + ")"))
    print("\n".join(lines))
    # queue 600 item 2: --report FILE keeps the same rows in a file, so a candidate run stays with the lane's notes
    if "--report" in args:
        with open(args[args.index("--report") + 1], "w", encoding="utf-8") as f:
            f.write("\n".join(lines) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
