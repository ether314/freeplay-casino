#!/usr/bin/env python3
"""Writes the art lane's table of machine copies and their readings from REPORT files (art lane, queue 593 item 1).

Usage (from the repo root):
  python3 tools/assets/copies-list.py OUT.md REPORT [REPORT ...] [--since REF]
  (--since REF names the copy files that git log shows changed since REF, queue 603 item 2)

Each REPORT is a file written by `REPORT=<file> node tools/playtest/machine-draws.cjs`. The table has one row per copy: the lowest reading
across the reports, the view it was read at, and how many readings there were. A copy is listed by its file name and its box. It is generated,
so edit the reports, not the table. A copy's lowest reading is the lowest across every report given, except that a report made before the copy's file last changed is ignored for that copy (queue 600 item 1; the file's modification time is the test). Exits 0; a copy under 41 dB is marked UNDER THE BAR, and one under 42 dB NEAR THE BAR (queue 595 item 2), in the table.
"""
import os
import re
import subprocess
import time
import sys

TARGET = 41.0
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
# queue 598 item 2: copies whose reading cannot be tested with alt-copy-test.py yet, with the reason; shown in the table as KNOWN GAP
KNOWN_GAPS = {
    "spin-sheen-boost-48.webp": "no PNG master in assets/machine (the reference is the lossy webp itself); blur not modelled (queue 596 item 2)",
}
LINE = re.compile(r"^\s*(\S+\.webp) at (\d+)x(\d+) px \((.*?)\): ([0-9.]+) dB")


def copy_path(name):
    """The file a copy name points at, in the asset folders (queue 600 item 1); None if it is not found."""
    for sub in (("assets", "machine"), ("assets", "symbols-3d", "webp"), ("assets", "symbols-3d"), ("assets", "symbols")):
        p = os.path.join(ROOT, *sub, name)
        if os.path.exists(p):
            return p
    return None



# queue 615 item 2 (art lane, 2026-12-08): the density and width bands in css/ that name a copy, so a second view
# can be picked from the table. A brace-tracking scan: each url(...) names the @media conditions open around it.
def bands_of(name):
    found = []
    css_dir = os.path.join(ROOT, "css")
    for fn in sorted(os.listdir(css_dir)) if os.path.isdir(css_dir) else []:
        if not fn.endswith(".css"):
            continue
        text = open(os.path.join(css_dir, fn), encoding="utf-8").read()
        text = re.sub(r"/\*.*?\*/", lambda m: " " * len(m.group(0)), text, flags=re.S)
        stack, depth, i = [], 0, 0
        while i < len(text):
            if text.startswith("@media", i):
                j = text.index("{", i)
                stack.append((depth, " ".join(text[i + 6:j].split())))
                depth += 1
                i = j + 1
                continue
            c = text[i]
            if c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
                if stack and stack[-1][0] == depth:
                    stack.pop()
            elif text.startswith("url(", i):
                end = text.index(")", i)
                if name in text[i:end]:
                    cond = " and ".join(cn for _, cn in stack) or "always"
                    if cond not in found:
                        found.append(cond)
            i += 1
    # queue 623 item 3: the lobby's CENTRE_BANDS in js/lobby.js name a copy by density range ([min, max, 'crown-288'])
    lobby = os.path.join(ROOT, "js", "lobby.js")
    if os.path.exists(lobby):
        stem = name[:-5] if name.endswith(".webp") else name
        for lo, hi, file in re.findall(r"\[\s*([\d.]+),\s*([\d.]+),\s*'([^']+)'\s*\]", open(lobby, encoding="utf-8").read()):
            if file == stem:
                found.append(f"lobby density {lo} to {hi} (js/lobby.js CENTRE_BANDS)")
    return found

# queue 617 item 4 (art lane, 2026-12-08): times come from git, not the checkout. A fresh clone gives every file the same
# checkout time, so an mtime rule let a 41.1 dB reading of spin-gem-128 (q593) count as current after the copy changed.
# A committed file is dated by its last commit; an uncommitted one falls back to its mtime.
# A report is dated by the commit that first added it (its readings were taken then); it is re-committed later when the list
# changes, so its last commit is not the time of its readings. A copy is dated by its last change.
def report_dates():
    # queue 617 item 4: docs/lanes/art-report-dates.txt gives the measurement time of each listed report
    dates = {}
    dfile = os.path.join(ROOT, "docs", "lanes", "art-report-dates.txt")
    if os.path.exists(dfile):
        for line in open(dfile, encoding="utf-8"):
            if line.strip() and not line.startswith("#"):
                name, t = line.split()[:2]
                dates[name] = float(t)
    return dates


DATES = report_dates()


def when(path, first=False):
    if first and os.path.basename(path) in DATES:
        return DATES[os.path.basename(path)]
    rel = os.path.relpath(path, ROOT)
    # queue 619 item 4: a copy changed in the working tree and not yet committed is dated by its file time (it is newer than any commit)
    if not first and subprocess.run(["git", "diff", "--quiet", "--", rel], cwd=ROOT, check=False).returncode != 0:
        return os.path.getmtime(path)
    args = ["git", "log", "--format=%ct", "--diff-filter=A", "--", rel] if first else ["git", "log", "-1", "--format=%ct", "--", rel]
    out = subprocess.run(args, cwd=ROOT, capture_output=True, text=True, check=False).stdout.strip().split("\n")
    out = [x for x in out if x]
    if not out:
        return os.path.getmtime(path)
    return float(out[-1] if first else out[0])


def main():
    if len(sys.argv) < 3 or sys.argv[1:] in (["--since"],):
        print(__doc__)
        return 2
    args = sys.argv[1:]
    if "--since" in args:
        i = args.index("--since")
        del args[i:i + 2]
    check = "--check" in args  # queue 610 item 1: regenerate into a temporary folder and compare the sidecar with the committed one
    args = [a for a in args if a != "--check"]
    out, reports = args[0], args[1:]
    committed = os.path.splitext(out)[0] + ".json"
    if check:
        import tempfile
        tmp = tempfile.mkdtemp(prefix="copies-check-")
        out = os.path.join(tmp, os.path.basename(out))
    best = {}
    count = {}
    stale = set()  # queue 610 item 2
    reports_of = {}  # queue 612 item 2
    served_by_route = {}  # queue 608 item 3
    served = {}  # queue 604 item 2: the copies served at each density class
    per_view = {}  # queue 594 item 2: the lowest reading at each view a copy was read at
    for rep in reports:
        rep_time = when(rep, first=True)
        with open(rep, encoding="utf-8") as f:
            for line in f:
                m = LINE.match(line)
                if not m:
                    continue
                name, w, h, where, db = m.group(1), m.group(2), m.group(3), m.group(4), float(m.group(5))
                # queue 600 item 1: a reading made before the copy's file last changed says nothing about the file now
                path = copy_path(name)
                if path and when(path) > rep_time:
                    stale.add(name)  # queue 610 item 2: named in the table, so an older reading is never taken for the current one
                    continue
                count[name] = count.get(name, 0) + 1
                reports_of.setdefault(name, set()).add(rep)  # queue 612 item 2: how many reports read each copy
                label = f"{w}x{h} px, {where}"
                view = where.split(",")[0]  # the view is the first part: "slots 390x844@4"
                per_view.setdefault(name, {})
                if view not in per_view[name] or db < per_view[name][view][0]:
                    per_view[name][view] = (db, label)
                if name not in best or db < best[name][0]:
                    best[name] = (db, label)
                # queue 604 item 2: the copies served at each density class, for the byte budget (one entry per copy and class)
                dm = re.search(r"@([0-9.]+)", where)
                if dm and path:
                    dpr = float(dm.group(1))
                    cls = "1x" if dpr < 1.25 else "1.5x" if dpr < 1.75 else "2x" if dpr < 2.5 else "3x and up"
                    served.setdefault(cls, {})[name] = os.path.getsize(path)
                    # queue 608 item 3: the same copies, grouped by the route that draws them
                    served_by_route.setdefault(where.split(" ")[0] or "lobby", {})[name] = os.path.getsize(path)
    rows = ["| Copy | Lowest reading | Where | Readings | Bands in css |", "|---|---|---|---|---|"]
    for name in sorted(best):
        db, where = best[name]
        flag = " UNDER THE BAR" if db < TARGET else (" NEAR THE BAR" if db < TARGET + 1 else "")
        gap = f" KNOWN GAP: {KNOWN_GAPS[name]}" if name in KNOWN_GAPS else ""
        gap += " STALE: an older report read this copy before its file changed; that reading is ignored" if name in stale else ""
        gap += " THIN: one report reads this copy" if len(reports_of.get(name, ())) == 1 else ""
        bands = bands_of(name)
        btxt = "; ".join(bands[:4]) + (f" (+{len(bands) - 4} more)" if len(bands) > 4 else "") if bands else "none in css/ (see js/)"
        # queue 632 item 3: the newest reading's date (the measurement date of the newest listed report that reads it)
        newest = max((when(r, first=True) for r in reports_of.get(name, ())), default=None)
        date = time.strftime("%Y-%m-%d", time.gmtime(newest)) if newest else "?"
        rows.append(f"| `{name}` | {db:.1f} dB{flag}{gap} | {where} | {count[name]}, newest {date} | {btxt} |")
        if len(per_view[name]) > 1:
            for view in sorted(per_view[name]):
                vdb, vwhere = per_view[name][view]
                vflag = " UNDER THE BAR" if vdb < TARGET else (" NEAR THE BAR" if vdb < TARGET + 1 else "")
                rows.append(f"| &nbsp;&nbsp;at {view} | {vdb:.1f} dB{vflag} | {vwhere} | | |")
    # queue 603 item 2: the copies whose files changed since a git ref (--since REF), named in the summary
    changed = []
    changes = []
    if "--since" in sys.argv:
        ref = sys.argv[sys.argv.index("--since") + 1]
        log = subprocess.run(["git", "log", "--name-only", "--format=", f"{ref}..HEAD", "--", "assets"], cwd=ROOT,
                             capture_output=True, text=True, check=False).stdout
        changed = sorted({os.path.basename(x) for x in log.split("\n") if x.endswith(".webp")})
        # queue 603 item 3: one line per commit that touched a copy file, with its short hash and the copies it changed
        commits = subprocess.run(["git", "log", "--name-only", "--format=COMMIT %h %s", f"{ref}..HEAD", "--", "assets"], cwd=ROOT,
                                 capture_output=True, text=True, check=False).stdout
        head, files = None, []
        for line in commits.split("\n") + ["COMMIT end"]:
            if line.startswith("COMMIT "):
                if head and files:
                    changes.append(f"- `{head[0]}` {', '.join(f'`{f}`' for f in sorted(set(files)))}: {head[1][:90]}")
                parts = line[len("COMMIT "):].split(" ", 1)
                head, files = (parts[0], parts[1] if len(parts) > 1 else ""), []
            elif line.endswith(".webp") and head:
                files.append(os.path.basename(line))
    under = sum(1 for n in best if best[n][0] < TARGET)
    near = sum(1 for n in best if TARGET <= best[n][0] < TARGET + 1)
    low = min((best[n][0] for n in best), default=0.0)
    summary = (f"Summary: {len(best)} copies, lowest reading {low:.1f} dB, {near} NEAR THE BAR, {under} UNDER THE BAR "
               f"(queue 601 item 3; the flags are per copy, the per-view rows are indented).")
    # queue 629 item 3: the copies that code names (css/, js/, index.html) with no reading in any listed report
    code_text = ""
    for root_dir in ("css", "js"):
        for dp, _, fns in os.walk(os.path.join(ROOT, root_dir)):
            for fn in fns:
                if fn.endswith((".css", ".js")):
                    code_text += open(os.path.join(dp, fn), encoding="utf-8", errors="ignore").read()
    code_text += open(os.path.join(ROOT, "index.html"), encoding="utf-8", errors="ignore").read()
    named = set(re.findall(r"[A-Za-z0-9_.-]+\.webp", code_text))
    unread = sorted(n for n in named if n not in best and n in {os.path.basename(p) for p in __import__("glob").glob(os.path.join(ROOT, "assets", "**", "*.webp"), recursive=True)})
    summary += f"\n\nNamed by code but unread by the listed reports: {len(unread)}" + (f": {', '.join(unread)}." if unread else ".")
    # queue 636 item 2: copies read at two or more views (the second-view progress)
    two_views = sum(1 for n in best if len(per_view.get(n, {})) > 1)
    summary += f"\n\nRead at two or more views: {two_views} of {len(best)} copies."
    # queue 628 item 2: the THIN copies (read by one report only) are counted and named in the summary
    # queue 635 item 2: the THIN copies are named largest first, so the top name is the next one to read again
    thin_names = sorted((n for n in best if len(reports_of.get(n, ())) == 1), key=lambda n: -(os.path.getsize(copy_path(n)) if copy_path(n) else 0))
    summary += f"\n\nTHIN (one report reads them): {len(thin_names)}" + (f": {', '.join(thin_names)}." if thin_names else ".")
    # queue 619 item 2: the NEAR copies are named in the summary, not only counted
    near_names = sorted(n for n in best if TARGET <= best[n][0] < TARGET + 1)
    if near_names:
        # queue 622 item 2: each NEAR copy is named with the view that gives its lowest reading
        summary += f"\n\nTHIN count beside the NEAR flags: {len(thin_names)} copies read by one report only." + "\n\nNEAR THE BAR (under 42 dB), lowest view of each: " + "; ".join(f"{n} at {(re.search(r'[a-z0-9]+ \d+x\d+@[\d.]+', best[n][1]) or re.search(r'.*', '')).group(0)}" for n in near_names) + "."
    if changed:
        summary += f"\n\nCopies whose files changed since the reference: {', '.join(changed)}."
    if served:
        lines_b = [f"{cls}: {len(served[cls])} copies, {sum(served[cls].values()) / 1024:,.0f} KB" for cls in ("1x", "1.5x", "2x", "3x and up") if cls in served]
        summary += "\n\nByte budget, the copies read at each density (one file per copy, the sizes on disk): " + "; ".join(lines_b) + "."
    if served_by_route:
        routes = [f"{r or 'lobby'}: {len(served_by_route[r])} copies, {sum(served_by_route[r].values()) / 1024:,.0f} KB" for r in sorted(served_by_route)]
        summary += "\n\nByte budget by route (one file per copy): " + "; ".join(routes) + "."
    text = ("# Machine copies and their readings\n\n"
            "Generated by `tools/assets/copies-list.py` from the REPORT files named in the commit. Do not edit by hand.\n\n"
            + summary + "\n\n" + "\n".join(rows) + "\n")
    if changes:
        text += "\n## Changes log\n\n" + "\n".join(changes) + "\n"
    # queue 604 item 3: every lossless copy over 100 KB, with its lowest reading in these reports where one exists
    big = []
    for path in sorted(__import__("glob").glob(os.path.join(ROOT, "assets", "**", "*.webp"), recursive=True)):
        size = os.path.getsize(path)
        with open(path, "rb") as f:
            head = f.read(16)
        if size >= 100 * 1024 and head[12:16] == b"VP8L":
            name = os.path.basename(path)
            read = f"lowest reading {best[name][0]:.1f} dB" if name in best else "no reading in these reports"
            # queue 607 item 2: a copy that nothing in the code names is marked UNREFERENCED (a candidate for removal, not removed here)
            refs = subprocess.run(["grep", "-rlF", "--include=*.css", "--include=*.js", "--include=*.html", "--include=*.cjs",
                                   "--include=*.mjs", name, "css", "js", "index.html", os.path.join("tools", "playtest")],
                                  cwd=ROOT, capture_output=True, text=True, check=False).stdout.strip()
            tag = "" if refs else " UNREFERENCED"
            big.append(f"- `{name}` ({size:,} bytes, {os.path.relpath(os.path.dirname(path), ROOT)}): {read}{tag}")
    text += f"\n## Lossless copies over 100 KB ({len(big)})\n\n" + "\n".join(big) + "\n"
    with open(out, "w", encoding="utf-8") as f:
        f.write(text)
    # queue 609 item 3: the same budget as a JSON sidecar, so a later check can compare totals without parsing the table
    import json
    sidecar = {
        "copies": len(best),
        "under_bar": under,
        "near_bar": sum(1 for n in best if TARGET <= best[n][0] < TARGET + 1),
        "lowest_db": round(min((best[n][0] for n in best), default=0.0), 2),
        "budget_by_density_kb": {cls: round(sum(v.values()) / 1024, 1) for cls, v in served.items()},
        "budget_by_route_kb": {r: round(sum(v.values()) / 1024, 1) for r, v in served_by_route.items()},
        # queue 611 item 1: copies whose older reading was ignored; a table that still names one is not checked as clean
        "stale_copies": sorted(stale),
    }
    with open(os.path.splitext(out)[0] + ".json", "w", encoding="utf-8") as f:
        json.dump(sidecar, f, indent=2)
        f.write("\n")
    if check:
        fresh = open(os.path.splitext(out)[0] + ".json", encoding="utf-8").read()
        # a STALE reading is ignored, so it is not a failure by itself; a copy whose only readings are stale has no current value at all
        gaps = sorted(n for n in stale if n not in best)
        if gaps:
            print(f"CHECK FAILED: {', '.join(gaps)} has no current reading (only older reports read it); measure it again")
            return 1
        old_text = open(committed, encoding="utf-8").read() if os.path.exists(committed) else ""
        if fresh != old_text:
            print(f"CHECK FAILED: {os.path.relpath(committed, ROOT)} does not match the regenerated totals")
            return 1
        print(f"check ok: {os.path.relpath(committed, ROOT)} matches the regenerated totals")
        return 0
    print(f"wrote {os.path.normpath(out)}: {len(best)} copies from {len(reports)} reports")
    return 0


if __name__ == "__main__":
    sys.exit(main())
