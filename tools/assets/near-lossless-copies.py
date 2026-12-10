#!/usr/bin/env python3
"""Near-lossless re-encodes of the big lossless picture copies the lobby and the slots route load (art lane, queue 573 item 139).

Many copies were written lossless (WebP VP8L) because a lossy encode of these renders costs about 10 dB, and then read 59 to 75 dB at the
sizes they are drawn at, 17 to 33 dB above the 42 dB bar. `cwebp -lossless -near_lossless N` keeps the picture lossless in structure and
quantizes the low bits of each pixel, which costs a few dB and cuts a third to a half of the bytes, with no visible banding on these soft
renders. N maps to 1 to 5 dropped bits (80: 1, 60: 2, 40: 3, 20: 4, 0: 5).

For each lossless copy in the table in docs/lanes/art-copies.md (the boxes it is drawn at come from there, so the check covers every view
the reports read) the plan cuts the copy from its master the way the lane does (premultiplied Lanczos to the copy's own width), tries each
level, and keeps the level with the fewest bytes whose lowest reading over those boxes is at least TARGET (43.0 dB, one dB above the line
the copies table flags). A copy is written only when it saves MIN_SAVE of its bytes. Reading = the copy against its master, both resized to
the drawn box with premultiplied Lanczos and composited over the lobby's dark ground (30, 20, 40), as in the other generators.

The lossless border-image bands of the Gem Rush plaque (tools/playtest/plaque-boxes.py; frame-boxes.py has the same API but no in-page reader: one copy per density band, each read at
every box its band draws, with the checkers' own `measure`) are planned the same way (queue 573 item 141); there the pick needs BORDER_TARGET (45.0 dB, three
above the page gate's 42.0 less the 2.5 dB offset measured in the page) at every box of the band, and the checkers read the written files themselves.

The window bezel's lossless copies (tools/playtest/bezel-boxes.py, queue 573 item 145; a list BANDS, so its own adapter) are planned too: the pick keeps the checker's whole-copy reading at
BEZEL_TARGET (41.2 dB, 0.2 over the checker's gate; the copies are cut at 1.1 to 1.5 times their box, so their reading is the resample's and a level costs 0.1 to 0.5 dB) and the encoding's own error against the lossless copy at
BEZEL_ENCODE (45.0 dB over the ring's pixels). The 408 px copy (the 3x phone's) reads 41.09 and has no room.

The lossy q95 frame bands (tools/playtest/frame-boxes.py) get the other treatment: `cwebp -sharp_yuv -q N` for N from 60 to 95 (steps of 5), the lowest N whose reading is at least the shipped copy's at every box of its band and at least the checker's gate (41.0), written in place when it saves 12 percent. The frame has no in-page reader, so "at least as good as the shipped file by the same measure" is the rule, not an absolute target.

Written copies are recorded in tools/assets/near-lossless.json (level, bytes, lowest reading, boxes), and `--check` re-measures each from
the file on disk, so a script that rewrites a copy lossless or lossy again is found.

Modes:  (none)    plan: print each candidate's levels and the pick, write nothing
        --write   write the picked copies and tools/assets/near-lossless.json
        --check   re-measure the copies in the json; exit 1 when one reads under FLOOR (42.0 dB) or is missing
Names on the command line limit the plan to those copies (e.g. roulette-wheel.webp crown.webp). JOBS=N runs N at once (default 4). --no-borders leaves the plaque bands out, --no-sharp the frame bands.
Needs cwebp (apt package `webp`), Pillow and numpy. Run from the repo root.
"""
import glob
import importlib.util
import json
import math
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
COPIES_MD = os.path.join(ROOT, "docs", "lanes", "art-copies.md")
STATE = os.path.join(ROOT, "tools", "assets", "near-lossless.json")
GROUND = (30, 20, 40)
LEVELS = (80, 60, 40, 20, 0)  # cwebp -near_lossless values: 1 to 5 low bits dropped
TARGET = 43.0
FLOOR = 42.0
BORDER_TARGET = 45.0  # the band checkers' whole-copy reading runs about 2.5 dB over the page's own ring reading (tools/playtest/plaque-draws.cjs, gate 42.0: the 480 plaque copy at level 20 reads 44.2 here and 41.94 in the page, at level 40 48.2 and 45.6), so the pick keeps 3 dB over the page gate
BORDER_FLOOR = 41.5
SHARP_BORDERS = {"frame": "frame-boxes.py"}  # lossy (q95) border bands re-encoded with `cwebp -sharp_yuv` (queue 573 item 144): the frame is saturated gold on an opaque ring, where sharp-YUV colour reads 0.6 dB higher at 28 percent fewer bytes
SHARP_QS = (60, 65, 70, 75, 80, 85, 90, 95)
BORDERS = {"plaque": "plaque-boxes.py"}  # the frame bands (frame-boxes.py has the same API) are left out: no in-page reader (like plaque-draws.cjs) confirms their ring reading, and the 2.5 dB offset below was measured on the plaque only
BEZEL = "bezel-boxes.py"  # queue 573 item 145: the window bezel's lossless copies (a list BANDS, not the plaque and frame API); read with that checker's own boxes and psnr
BEZEL_TARGET = 41.2  # the checker's whole-copy reading (gate 41.0 in bezel-boxes.py) plus 0.2 dB: the copies are lossless and read 41.1 to 42.4 there, so the pick may cost 0.4 dB at most
BEZEL_FLOOR = 41.0
BEZEL_ENCODE = 45.0  # and the encoding's own error alone, over the ring's opaque pixels at the copy's size (as plaque-draws.cjs reads a plaque: the copy against its own lossless version), 3 dB over the page gate 42.0
MIN_SAVE = 0.12
MIN_BYTES = 12000
# Copies the band models (tools/assets/reel-bands.py, lobby-centre-bands.py, logo-*-bands.py, the css face and tablet blocks) read as lossless
# resamples of the master are left alone unless the copy IS the master's own size: there the reading is the same at every box (1:1 is the
# worst, since a resize only averages the noise), so the 1:1 box plus the drawn boxes cover every density a band could pick it at. The
# Gem Rush tile's srcset (js/lobby.js gemRushTile) is picked by the browser, not by a model, so its mid copies are listed here by name.
ALSO = {"tile-gem-rush-462.webp", "tile-gem-rush-384.webp"}
# The symbol copies between 128 and 336 px (queue 573 item 140): the pick is read from the file itself at every box the copy draws (the table's boxes, 1:1 and a grid
# between), so the models' lossless assumption does not matter for the copy's own reading. Most of these copies are the ones a band picked because they read 41.5 to
# 43 dB, which leaves no room: a copy is written only when its file still reads TARGET (43.0 dB) at every box, and 11 of 53 do. The halo and burst copies (win pictures) are left out.
MID = re.compile(r"[/\\]assets[/\\]symbols-3d[/\\]webp[/\\](?!.*(?:-halo|-burst))")
EXCLUDE = re.compile(r"^logo-")


def chunks(path):
    with open(path, "rb") as f:
        d = f.read()
    i = 12
    while i + 8 <= len(d):
        tag = d[i:i + 4]
        n = int.from_bytes(d[i + 4:i + 8], "little")
        yield tag, d[i + 8:i + 8 + n]
        i += 8 + n + (n & 1)


def is_lossless(path):
    return any(tag == b"VP8L" for tag, _ in chunks(path))


def table():
    """{copy file name: (set of (box width, master name))} from the copies table (top-level and per-view rows)."""
    out, cur = {}, None
    for line in open(COPIES_MD, encoding="utf-8"):
        m = re.match(r"\| `([^`]+\.webp)` \|", line)
        if m:
            cur = m.group(1)
            out.setdefault(cur, set())
        elif not line.startswith("| &nbsp;"):
            cur = None if not line.startswith("|") else cur
        if cur is None:
            continue
        b = re.search(r"(\d+)x(\d+) px, [^|]*?, ref ([\w.-]+\.png)", line)
        if b and "tiled" not in line and "100% 100%" not in line:
            out[cur].add((int(b.group(1)), b.group(3)))
    return out


def find_copy(name):
    hits = glob.glob(os.path.join(ROOT, "assets", "**", name), recursive=True)
    return hits[0] if len(hits) == 1 else None


def find_master(name):
    hits = [p for p in glob.glob(os.path.join(ROOT, "assets", "**", name), recursive=True) if "/webp/" not in p]
    return hits[0] if len(hits) == 1 else None


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return np.asarray(Image.alpha_composite(bg, im).convert("RGB"), dtype=np.float64)


def psnr(a, b):
    mse = float(((a - b) ** 2).mean())
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def reading(master, copy, boxes, ref_cache):
    worst = 99.0
    for w in boxes:
        if w not in ref_cache:
            ref_cache[w] = over(scaled(master, w))
        worst = min(worst, psnr(ref_cache[w], over(scaled(copy, w))))
    return worst


def encode(src_img, level):
    with tempfile.TemporaryDirectory() as td:
        a, b = os.path.join(td, "a.png"), os.path.join(td, "b.webp")
        src_img.save(a)
        subprocess.run(["cwebp", "-quiet", "-lossless", "-near_lossless", str(level), "-m", "6", a, "-o", b], check=True)
        return open(b, "rb").read()


def plan_one(job):
    name, boxes_m = job
    path = find_copy(name)
    if not path:
        return name, None, "no unique file under assets/"
    if not is_lossless(path):
        return name, None, "lossy copy (not touched)"
    cur = os.path.getsize(path)
    if cur < MIN_BYTES:
        return name, None, f"under {MIN_BYTES} bytes"
    masters = {m for _, m in boxes_m}
    if len(masters) != 1:
        return name, None, f"masters {sorted(masters)}"
    mpath = find_master(next(iter(masters)))
    if not mpath:
        return name, None, "master PNG not found"
    master = Image.open(mpath).convert("RGBA")
    copy_now = Image.open(path).convert("RGBA")
    boxes = sorted({w for w, _ in boxes_m})
    if not boxes:
        return name, None, "no boxes in the table"
    if EXCLUDE.match(name):
        return name, None, "logo copies are band-modelled (left alone)"
    if master.width != copy_now.width and name not in ALSO and not MID.search(path):
        return name, None, f"copy {copy_now.width} px is not the master's {master.width} px and is not in ALSO (band-modelled)"
    # the 1:1 box and a grid across the range the copy is drawn at, so a density between two probed views is covered
    lo, hi = boxes[0], max(copy_now.width, boxes[-1])
    boxes = sorted(set(boxes) | {copy_now.width} | {round(lo + (hi - lo) * i / 8) for i in range(9)})
    src = scaled(master, copy_now.width) if master.width != copy_now.width else master
    cache = {}
    now = reading(master, copy_now, boxes, cache)
    rows, best = [], None
    for lv in LEVELS:
        data = encode(src, lv)
        r = reading(master, Image.open(__import__("io").BytesIO(data)).convert("RGBA"), boxes, cache)
        rows.append((lv, len(data), r))
        if r >= TARGET and (best is None or len(data) < best[1]):
            best = (lv, len(data), r, data)
    info = {"name": name, "bytes": cur, "now": now, "boxes": boxes, "rows": rows, "master": os.path.relpath(mpath, ROOT), "path": os.path.relpath(path, ROOT)}
    if best and best[1] <= cur * (1 - MIN_SAVE):
        info["pick"] = {"level": best[0], "bytes": best[1], "reading": best[2]}
        info["data"] = best[3]
    return name, info, None


def load_border(kind):
    spec = importlib.util.spec_from_file_location(kind + "_boxes", os.path.join(ROOT, "tools", "playtest", {**BORDERS, **SHARP_BORDERS}[kind]))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def border_jobs():
    """One job per file: a copy can serve a band of the zoom-1 group and another of the short-window group, and one pick must hold at the boxes of both."""
    for kind in BORDERS:
        mod = load_border(kind)
        for family, rows in mod.BANDS.items():
            files = {}
            for width, mode, group, lo, hi in rows:
                if mode == "lossless":
                    files.setdefault((width, mode), []).append([group, lo, hi])
            for (width, mode), bands in files.items():
                yield ("border", kind, family, width, mode, bands)


def border_path(mod, family, width, mode):
    return os.path.join(ROOT, mod.MACHINE, mod.file_name(family, width, mode))


def plan_border(job):
    _, kind, family, width, mode, bands = job
    mod = load_border(kind)
    path = border_path(mod, family, width, mode)
    name = os.path.basename(path)
    if not os.path.exists(path) or not is_lossless(path):
        return name, None, "missing or not lossless"
    cur = os.path.getsize(path)
    if cur < MIN_BYTES:
        return name, None, f"under {MIN_BYTES} bytes"
    master = Image.open(os.path.join(ROOT, mod.MASTERS[family])).convert("RGBA")
    src = mod.prem(master, (width, width))  # cut as the band generator cuts it, so a second run never quantizes an already quantized file
    bx = sorted({d for group, lo, hi in bands for d in mod.boxes(group, mod.grid_points(lo, hi))})
    now = mod.measure(master, Image.open(path).convert("RGBA"), bx)[1]
    rows, best = [], None
    for lv in LEVELS:
        data = encode(src, lv)
        r = mod.measure(master, Image.open(__import__("io").BytesIO(data)).convert("RGBA"), bx)[1]
        rows.append((lv, len(data), r))
        if r >= BORDER_TARGET and (best is None or len(data) < best[1]):
            best = (lv, len(data), r, data)
    info = {"name": name, "bytes": cur, "now": now, "boxes": bx, "rows": rows, "path": os.path.relpath(path, ROOT),
            "border": {"kind": kind, "family": family, "width": width, "mode": mode, "bands": bands}}
    if best and best[1] <= cur * (1 - MIN_SAVE):
        info["pick"] = {"level": best[0], "bytes": best[1], "reading": best[2]}
        info["data"] = best[3]
    return name, info, None


def sharp_jobs():
    for kind in SHARP_BORDERS:
        mod = load_border(kind)
        for family, rows in mod.BANDS.items():
            files = {}
            for width, mode, group, lo, hi in rows:
                if mode == "q95":
                    files.setdefault((width, mode), []).append([group, lo, hi])
            for (width, mode), bands in files.items():
                yield ("sharp", kind, family, width, mode, bands)


def encode_sharp(src_img, q):
    with tempfile.TemporaryDirectory() as td:
        a, b = os.path.join(td, "a.png"), os.path.join(td, "b.webp")
        src_img.save(a)
        subprocess.run(["cwebp", "-quiet", "-q", str(q), "-sharp_yuv", "-m", "6", a, "-o", b], check=True)
        return open(b, "rb").read()


def plan_sharp(job):
    _, kind, family, width, mode, bands = job
    mod = load_border(kind)
    path = os.path.join(ROOT, mod.MACHINE, mod.file_name(family, width, mode))
    name = os.path.basename(path)
    if not os.path.exists(path):
        return name, None, "missing"
    cur_bytes = os.path.getsize(path)
    if cur_bytes < MIN_BYTES:
        return name, None, f"under {MIN_BYTES} bytes"
    master = Image.open(os.path.join(ROOT, mod.MASTERS[family])).convert("RGBA")
    src = mod.prem(master, (width, width))
    bx = sorted({d for group, lo, hi in bands for d in mod.boxes(group, mod.grid_points(lo, hi))})
    cur_vals, now = mod.measure(master, Image.open(path).convert("RGBA"), bx)
    rows, best = [], None
    for q in SHARP_QS:
        data = encode_sharp(src, q)
        vals, worst = mod.measure(master, Image.open(__import__("io").BytesIO(data)).convert("RGBA"), bx)
        ok = worst >= mod.TARGET and all(vals[d] >= cur_vals[d] for d in bx)
        rows.append((q, len(data), worst))
        if ok and (best is None or len(data) < best[1]):
            best = (q, len(data), worst, data)
    info = {"name": name, "bytes": cur_bytes, "now": now, "boxes": bx, "rows": rows, "path": os.path.relpath(path, ROOT), "sharp_rows": True,
            "border": {"kind": kind, "family": family, "width": width, "mode": mode, "bands": bands, "sharp": True}}
    if best and best[1] <= cur_bytes * (1 - MIN_SAVE):
        info["pick"] = {"level": best[0], "bytes": best[1], "reading": best[2]}
        info["data"] = best[3]
    return name, info, None


def load_bezel():
    spec = importlib.util.spec_from_file_location("bezel_boxes", os.path.join(ROOT, "tools", "playtest", BEZEL))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def bezel_jobs():
    mod = load_bezel()
    for width, group, lo, hi in mod.BANDS:
        yield ("bezel", None, None, width, "lossless", [[group, lo, hi]])


def bezel_reading(mod, master, copy, boxes):
    return min(mod.psnr(mod.over_ground(mod.prem(master, (d, d))), mod.over_ground(mod.prem(copy, (d, d)))) for d in boxes)


def ring_reading(a, b):
    """The error of one encoding against its own lossless copy, over the pixels either one draws (alpha above 0), composited over the ground."""
    pa, pb = over(a), over(b)
    keep = (np.asarray(a)[..., 3] > 0) | (np.asarray(b)[..., 3] > 0)
    d = pa[keep] - pb[keep]
    mse = float((d ** 2).mean())
    return 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)


def plan_bezel(job):
    _, _, _, width, mode, bands = job
    mod = load_bezel()
    path = os.path.join(ROOT, mod.MACHINE, f"window-bezel-{width}.webp")
    name = os.path.basename(path)
    if not os.path.exists(path) or not is_lossless(path):
        return name, None, "missing or not lossless"
    cur = os.path.getsize(path)
    if cur < MIN_BYTES:
        return name, None, f"under {MIN_BYTES} bytes"
    master = Image.open(os.path.join(ROOT, mod.MACHINE, "window-bezel.png")).convert("RGBA")
    group, lo, hi = bands[0]
    bx = mod.boxes(group, lo, hi)
    src = mod.prem(master, (width, width))  # cut as window-bezel-sizes.py cuts it
    lossless_copy = Image.open(path).convert("RGBA")
    now = bezel_reading(mod, master, lossless_copy, bx)
    rows, best = [], None
    for lv in LEVELS:
        data = encode(src, lv)
        enc = Image.open(__import__("io").BytesIO(data)).convert("RGBA")
        r = bezel_reading(mod, master, enc, bx)
        e = ring_reading(lossless_copy, enc)
        rows.append((lv, len(data), r))
        if r >= BEZEL_TARGET and e >= BEZEL_ENCODE and (best is None or len(data) < best[1]):
            best = (lv, len(data), r, data)
    info = {"name": name, "bytes": cur, "now": now, "boxes": bx, "rows": rows, "path": os.path.relpath(path, ROOT),
            "border": {"kind": "bezel", "family": None, "width": width, "mode": mode, "bands": bands}}
    if best and best[1] <= cur * (1 - MIN_SAVE):
        info["pick"] = {"level": best[0], "bytes": best[1], "reading": best[2]}
        info["data"] = best[3]
    return name, info, None


def plan_job(job):
    if job[0] == "bezel":
        return plan_bezel(job)
    if job[0] == "sharp":
        return plan_sharp(job)
    return plan_border(job) if job[0] == "border" else plan_one(job)


def check():
    if not os.path.exists(STATE):
        print("no near-lossless.json: nothing to check")
        return 0
    st = json.load(open(STATE))
    bad = 0
    for name, e in sorted(st.items()):
        p = os.path.join(ROOT, e["path"])
        if not os.path.exists(p):
            print(f"MISSING {name}")
            bad += 1
            continue
        if "border" in e:
            b = e["border"]
            if b["kind"] == "bezel":
                mod = load_bezel()
                master = Image.open(os.path.join(ROOT, mod.MACHINE, "window-bezel.png")).convert("RGBA")
                r = bezel_reading(mod, master, Image.open(p).convert("RGBA"), e["boxes"])
                floor = BEZEL_FLOOR
            else:
                mod = load_border(b["kind"])
                master = Image.open(os.path.join(ROOT, mod.MASTERS[b["family"]])).convert("RGBA")
                r = mod.measure(master, Image.open(p).convert("RGBA"), e["boxes"])[1]
                floor = mod.TARGET if b.get("sharp") else BORDER_FLOOR
        else:
            master = Image.open(os.path.join(ROOT, e["master"])).convert("RGBA")
            r = reading(master, Image.open(p).convert("RGBA"), e["boxes"], {})
            floor = FLOOR
        ok = r >= floor
        bad += not ok
        print(f"{'ok  ' if ok else 'LOW '} {name}: {r:.1f} dB over {len(e['boxes'])} boxes, {os.path.getsize(p)} B (written {e['bytes']} B at level {e['level']})")
    print(f"RESULT near-lossless: {len(st)} copies re-measured, {bad} under their floor ({FLOOR} dB, {BORDER_FLOOR} for border bands)")
    return 1 if bad else 0


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--check" in sys.argv:
        return check()
    tb = table()
    names = args or sorted(tb)
    jobs = [(n, tb[n]) for n in names if n in tb and tb[n]]
    if "--no-borders" not in sys.argv:
        for j in border_jobs():
            if not args or os.path.basename(border_path(load_border(j[1]), j[2], j[3], j[4])) in args:
                jobs.append(j)
    if "--no-bezel" not in sys.argv and "--no-borders" not in sys.argv:
        for j in bezel_jobs():
            if not args or f"window-bezel-{j[3]}.webp" in args:
                jobs.append(j)
    if "--no-sharp" not in sys.argv:
        for j in sharp_jobs():
            if not args or os.path.basename(os.path.join(ROOT, load_border(j[1]).MACHINE, load_border(j[1]).file_name(j[2], j[3], j[4]))) in args:
                jobs.append(j)
    n_jobs = int(os.environ.get("JOBS", "4"))
    with ProcessPoolExecutor(n_jobs) as ex:
        results = list(ex.map(plan_job, jobs))
    state = json.load(open(STATE)) if os.path.exists(STATE) else {}
    saved = total = 0
    for name, info, why in results:
        if info is None:
            if args:
                print(f"skip {name}: {why}")
            continue
        total += info["bytes"]
        line = " ".join(f"{'q' if info.get('sharp_rows') else 'nl'}{lv}:{b}B/{r:.1f}" for lv, b, r in info["rows"])
        pick = info.get("pick")
        print(f"{name} {info['bytes']} B now {info['now']:.1f} dB, {len(info['boxes'])} boxes {info['boxes'][0]}-{info['boxes'][-1]}: {line} -> " + (f"PICK {'sharp q' if info.get('sharp_rows') else 'nl'}{pick['level']} {pick['bytes']} B {pick['reading']:.1f} dB" if pick else "no change"))
        if pick:
            saved += info["bytes"] - pick["bytes"]
            if "--write" in sys.argv:
                with open(os.path.join(ROOT, info["path"]), "wb") as f:
                    f.write(info["data"])
                state[name] = {"path": info["path"], "level": pick["level"], "bytes": pick["bytes"], "reading": round(pick["reading"], 1), "boxes": info["boxes"]}
                if "border" in info:
                    state[name]["border"] = info["border"]
                else:
                    state[name]["master"] = info["master"]
    if "--write" in sys.argv:
        with open(STATE, "w") as f:
            json.dump(state, f, indent=1, sort_keys=True)
            f.write("\n")
    print(f"RESULT near-lossless: {len([r for r in results if r[1] and r[1].get('pick')])} copies of {len([r for r in results if r[1]])} lossless candidates would shrink, {saved} B saved of {total} B" + (" (written)" if "--write" in sys.argv else " (plan only, nothing written)"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
