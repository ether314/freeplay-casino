#!/usr/bin/env python3
"""The puzzle-board texture's class list (art lane, queue 573 item 165).

About seventy game stylesheets (css/<game>.css) each paint their board as the same flat panel: `.xx-board { ... background: rgba(8, 6, 10, 0.55); border: 1px solid var(--line); ... }`.
css/scene.css ends with one rule, `body :is(.bb-board, .bds-board, ...) { background-image: ... }`, that adds a violet light from above and a faint woven slate to every one of them. The
list has to name each board class, because a wider selector would also hit boards that carry their own picture. This tool finds the classes and keeps that list in step.

  python3 tools/assets/board-panels.py --check   exit 0 when the list in css/scene.css is exactly the set of boards found (a new game's board, or a removed one, is a finding)
  python3 tools/assets/board-panels.py --write   rewrites the list in css/scene.css
"""
import glob
import os
import re
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
SCENE = os.path.join(ROOT, "css", "scene.css")
BOARD = re.compile(r"(?m)^(\.[a-z0-9-]+-board)\s*\{([^}]*)\}")
LIST = re.compile(r"(body :is\()([^)]*)(\) \{\n  background-image: radial-gradient\(ellipse 90% 65% at 50% 0%)")


def found():
    names = set()
    for f in sorted(glob.glob(os.path.join(ROOT, "css", "*.css"))):
        if os.path.basename(f) == "scene.css":
            continue
        for m in BOARD.finditer(open(f, encoding="utf-8").read()):
            sel, body = m.groups()
            if "background: rgba(8, 6, 10, 0.55)" in body and "border: 1px solid var(--line)" in body:
                names.add(sel)
    return sorted(names)


def where(selector):
    """queue 245 (1): the css/ file that paints a board with the flat panel, so the fix can be found without a search."""
    names = []
    for f in sorted(glob.glob(os.path.join(ROOT, "css", "*.css"))):
        if os.path.basename(f) == "scene.css":
            continue
        for m in BOARD.finditer(open(f, encoding="utf-8").read()):
            if m.group(1) == selector:
                names.append(os.path.basename(f))
                break
    return "css/" + ", css/".join(names) if names else "css/ (no file found)"


def listed(css):
    m = LIST.search(css)
    return [c.strip() for c in m.group(2).split(",")] if m else None


def owner_of(selector):
    """queue 237 (1): the commit that last changed the selector's count in css/ (usually the one that added it), for a cross-lane note."""
    import subprocess
    try:
        out = subprocess.run(["git", "log", "-S" + selector, "--format=%h %s", "-1", "--", "css"], capture_output=True, text=True, timeout=60)
        line = out.stdout.strip()
        if not line:
            return ""
        import re as _re
        m = _re.search(r"for the ([a-z]+) lane", line)  # queue 239 (2): a cross-lane commit names its lane
        lane = f" [{m.group(1)} lane]" if m else ""
        return f" (last changed in {line[:110]}){lane}"
    except Exception:
        return ""


def explain(selectors):
    """queue 248 (1), 249 (1): the two tests a board is judged by, with the result of each, for each selector given."""
    css = open(SCENE, encoding="utf-8").read()
    painted_all = found()
    mm = LIST.search(css)
    listed_all = [x.strip() for x in mm.group(2).split(",")] if mm else []
    for selector in selectors:
        painted = selector in painted_all
        in_list = selector in listed_all
        if "--json" in sys.argv:  # queue 250 (2): one JSON object per selector
            import json
            print(json.dumps({"selector": selector, "painted": painted, "listed": in_list, "schema": "art-gate/1"}, sort_keys=True))
            continue
        print(f"{selector}: flat-panel test {'passes (a css/ rule paints it)' if painted else 'fails (no css/ rule paints it)'}")
        print(f"{selector}: list test {'passes (it is in the list)' if in_list else 'fails (it is not in the list)'}")
    return 0


def main():
    if "--explain" in sys.argv:
        i = sys.argv.index("--explain")
        selectors = [a for a in sys.argv[i + 1:] if a.startswith(".")]  # queue 249 (1): every selector after the flag
        if not selectors:
            print("board-panels: --explain needs a selector, for example --explain .bb-board")
            return 1
        return explain(selectors)
    css = open(SCENE, encoding="utf-8").read()
    want = found()
    have = listed(css)
    if "--write" in sys.argv:
        if have is None:
            print("RESULT board-panels: no list in css/scene.css to rewrite")
            return 1
        if "--dry-run" in sys.argv:  # queue 237 (2): print what --write would change, and write nothing
            added = [c for c in want if c not in have]
            removed = [c for c in have if c not in want]
            print(f"board-panels: added {len(added)}, removed {len(removed)}")  # queue 246 (1): the same line as the write
            print(f"board-panels dry run: would add {len(added)} and remove {len(removed)}; css/scene.css unchanged")
            for c in added + removed:
                print(("add " if c in added else "remove ") + c + owner_of(c))
            return 0
        # queue 241 (3): a removal with no owner commit is a board a human should read first; refuse rather than drop it
        unowned = [c for c in have if c not in want and not owner_of(c)]
        if unowned:
            print("board-panels: refusing to write, these listed boards no longer paint the flat panel and have no owner commit: " + ", ".join(unowned))
            print("board-panels: read them, then remove them by hand or with a commit that names the owner")
            return 1
        css = LIST.sub(lambda m: m.group(1) + ", ".join(want) + m.group(3), css, count=1)
        css = re.sub(r"the \d+ boards that each game stylesheet", f"the {len(want)} boards that each game stylesheet", css, count=1)
        open(SCENE, "w", encoding="utf-8").write(css)
        added = [c for c in want if c not in have]
        removed = [c for c in have if c not in want]
        print(f"board-panels: added {len(added)}, removed {len(removed)}")  # queue 245 (3)
        print(f"board-panels: wrote {len(want)} boards to css/scene.css")
        return 0
    if "--json" in sys.argv:  # queue 249 (2): the same check, as one JSON object for a script
        import json
        missing = [c for c in want if c not in (have or [])]
        extra = [c for c in (have or []) if c not in want]
        if have is None:
            missing, extra = [], []
        out = {"boards": len(want), "findings": len(missing) + len(extra) + (0 if have is not None else 1),
               "missing": missing, "extra": extra, "listed": have is not None, "schema": "art-gate/1"}
        print(json.dumps(out, sort_keys=True))
        return 0 if out["findings"] == 0 else 1
    if have is None:
        print("RESULT board-panels: 1 finding (no list in css/scene.css)")
        return 1
    missing = [c for c in want if c not in have]
    extra = [c for c in have if c not in want]
    for c in missing:
        print(f"{c}: a board in {where(c)} with the flat panel, not in the list{owner_of(c)}")
    for c in extra:
        print(f"{c}: in the list, but no stylesheet paints it as the flat panel any more{owner_of(c)}")
    n = len(missing) + len(extra)
    print(f"RESULT board-panels: {len(want)} boards, {'0 findings' if not n else str(n) + ' finding(s) (python3 tools/assets/board-panels.py --write)'}")
    return 1 if n else 0


def selftest():
    """queue 242 (3): plant an owner-less extra in a temporary copy of the list, and check that --write refuses and leaves the copy alone."""
    import hashlib, shutil, tempfile
    global SCENE
    real_before = hashlib.sha256(open(SCENE, "rb").read()).hexdigest()  # queue 246 (3)
    src = open(SCENE, encoding="utf-8").read()
    planted = LIST.sub(lambda mm: mm.group(1) + ", ".join(found()) + ", .zzz-selftest-owner-less" + mm.group(3), src, count=1)
    tmp = tempfile.mkdtemp()
    path = os.path.join(tmp, "scene.css")
    open(path, "w", encoding="utf-8").write(planted)
    old_scene, old_argv = SCENE, sys.argv
    SCENE, sys.argv = path, ["board-panels.py", "--write"]
    try:
        rc = main()
    finally:
        SCENE, sys.argv = old_scene, old_argv
    after = open(path, encoding="utf-8").read()
    shutil.rmtree(tmp)
    ok = rc == 1 and after == planted
    # queue 244 (1): an extra that has an owner commit is removed by --write. owner_of is stubbed for the copy only, so no commit is needed.
    global owner_of
    real_owner = owner_of
    owned = ".zzz-selftest-owned"
    planted2 = LIST.sub(lambda mm: mm.group(1) + ", ".join(found()) + ", " + owned + mm.group(3), src, count=1)
    tmp2 = tempfile.mkdtemp()
    path2 = os.path.join(tmp2, "scene.css")
    open(path2, "w", encoding="utf-8").write(planted2)
    old_scene, old_argv = SCENE, sys.argv
    SCENE, sys.argv = path2, ["board-panels.py", "--write"]
    owner_of = lambda sel: " (selftest owner)" if sel == owned else real_owner(sel)
    try:
        rc2 = main()
    finally:
        SCENE, sys.argv, owner_of = old_scene, old_argv, real_owner
    after2 = open(path2, encoding="utf-8").read()
    shutil.rmtree(tmp2)
    def boards_in(text):  # queue 247 (1): the listed boards of a copy
        mm = LIST.search(text)
        return [x.strip() for x in mm.group(2).split(",")] if mm else []
    kept = boards_in(after2) == [b for b in boards_in(planted2) if b != owned]
    ok2 = rc2 == 0 and owned not in after2 and after2 != planted2 and kept
    real_after = hashlib.sha256(open(SCENE, "rb").read()).hexdigest()
    real_ok = real_before == real_after
    if ok and ok2 and real_ok:
        print(f"SELFTEST owner-less removal refused, copy unchanged; owned extra removed by --write; other boards kept; real list unchanged; copy of {len(found())} boards")  # queue 246 (2), 247 (1)
    else:
        print(f"SELFTEST FAILED: owner-less refused={ok}, owned removed={ok2}, real list unchanged={real_ok}")
    return 0 if (ok and ok2 and real_ok) else 1


if __name__ == "__main__":
    sys.exit(selftest() if "--selftest" in sys.argv else main())
