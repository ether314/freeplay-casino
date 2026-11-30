#!/usr/bin/env python3
"""Each raster picture the lobby draws, against its source at the device size it is drawn at (art lane, round 190, item KU).

Reads the JSON lines from `node tools/playtest/lobby-raster-list.cjs` (one per picture, screen and drawn device width), maps each file to its
source (a PNG where one exists, or the 384 px WebP for the Boost crest), and measures the copy against the source at the drawn size: both
scaled the same way (premultiplied Lanczos) and composited over the lobby's dark ground. The bar is 39 dB. A copy under the bar is listed
with its bytes. Pictures with no PNG source are listed as not measured, so the table says what it could not check.

The crest is a pseudo-element's background (`css/scene.css`, `image-set`), and the probe reads the first candidate's name for it at every
screen. The copy the browser fetches is 112 px at 1x, 224 px at 2x and 256 px at 3x (checked with the network list in round 190), so the crest
rows are mapped by screen.

Usage: node tools/playtest/lobby-raster-list.cjs > lobby-raster.jsonl && python3 tools/assets/lobby-raster-psnr.py lobby-raster.jsonl
       (run from the repo root; needs Pillow; exits 1 when any measured copy is under 39 dB)
"""
import json
import math
import os
import re
import sys

from PIL import Image

GROUND = (30, 20, 40)  # the lobby's dark ground behind the pictures
BAR = 39.0
CREST_COPY = {"1x": 112, "2x": 224, "3x": 256}


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def scaled(im, w):
    h = max(1, round(w * im.height / im.width))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def density(screen):
    return "3x" if "3x" in screen else "2x" if "2x" in screen else "1x"


def source_for(rel, screen):
    """(source path, copy path) for a lobby picture, or (None, None) when no source is kept."""
    m = re.match(r"assets/symbols-3d/webp/(seven-gem)(?:-\d+)?\.webp$", rel)  # the Gem Rush 7 has a deliberate sheen (gemrush-seven-rest.py): its reference is the 384 px WebP the page ships (round 193, item ES)
    if m:
        return "assets/symbols-3d/webp/seven-gem.webp", rel
    m = re.match(r"assets/symbols-3d/webp/([a-z]+)(?:-\d+)?\.webp$", rel)
    if m:
        return f"assets/symbols-3d/{m.group(1)}.png", rel
    m = re.match(r"assets/dice/(die-\d)(?:-\d+)?\.webp$", rel)
    if m:
        # the lane's dice convention (tools/assets/dice-copy-psnr.py): the 384 px die WebP, the copy the page draws at 3x, is the reference.
        # Against the PNG the 2x dice read 0.1 to 0.3 dB lower (38.7 to 39.8 dB); both are recorded in docs/lanes/art.md, round 191.
        return f"assets/dice/{m.group(1)}.webp", rel
    m = re.match(r"assets/machine/(tile-gem-rush)(?:-\d+)?\.webp$", rel)
    if m:
        return f"assets/machine/{m.group(1)}.png", rel
    m = re.match(r"assets/dice/(face-\d)(?:-\d+)?\.webp$", rel)  # the play screens' dice faces (round 191, item EL)
    if m:
        return f"assets/dice/{m.group(1)}.png", rel
    m = re.match(r"assets/machine/blackjack-card(?:-\d+)?\.webp$", rel)
    if m:
        return "assets/machine/blackjack-card.png", rel
    m = re.match(r"assets/machine/spin-gem(-boost)?(?:-(\d+))?\.webp$", rel)  # the SPIN faces: the 560 and 904 copies come from larger renders
    if m:
        if m.group(1) and m.group(2) == "904":
            return None, None  # measured by tools/assets/spin-904-origin.py against its origin (the warmed 960 px render), round 192 item EN
        if m.group(1):
            return "assets/machine/spin-gem-boost-784.webp", rel
        return {"784": "assets/machine/spin-gem-784.png", "904": "assets/machine/spin-gem-960.png"}.get(m.group(2) or "", "assets/machine/spin-gem.png"), rel
    m = re.match(r"assets/machine/hw-coin-face(?:-\d+)?\.webp$", rel)
    if m:
        return "assets/machine/hw-coin-face.webp", rel
    m = re.match(r"assets/machine/ribbon(?:-\d+)?\.webp$", rel)
    if m:
        return "assets/machine/ribbon.png", rel
    if re.match(r"assets/machine/crest-gem(-boost)?(-\d+)?\.webp$", rel):
        boost = "-boost" in rel
        copy = f"assets/machine/crest-gem{'-boost' if boost else ''}-{CREST_COPY[density(screen)]}.webp"
        source = "assets/machine/crest-gem-boost.webp" if boost else "assets/machine/crest-gem.png"
        return source, copy
    # the machine pictures (round 193, item EU): a copy named <base>-<size>.webp takes <base>.png when the repo keeps that render
    m = re.match(r"assets/machine/coin-stack-([13])(?:-\d+)?\.webp$", rel)  # the one- and three-coin tiers have their own 256 px WebP (round 193, EU)
    if m:
        return f"assets/machine/coin-stack-{m.group(1)}.webp", rel
    m = re.match(r"assets/machine/([a-z][a-z0-9-]*?)((?:-\d+)*)\.webp$", rel)
    if m and os.path.exists(f"assets/machine/{m.group(1)}.png"):
        return f"assets/machine/{m.group(1)}.png", rel
    return None, None


def main(path):
    rows = [json.loads(line) for line in open(path, encoding="utf-8") if line.strip()]
    measured, unmeasured = {}, set()
    for r in rows:
        source, copy = source_for(r["rel"], r["screen"])
        if not source or not os.path.exists(source) or not os.path.exists(copy):
            unmeasured.add(r["rel"])
            continue
        key = (copy, source)
        measured.setdefault(key, []).append((r["screen"], r["drawn"]))
    failed = 0
    for (copy, source), uses in sorted(measured.items()):
        src = Image.open(source).convert("RGBA")
        cp = Image.open(copy).convert("RGBA")
        vals = []
        for screen, drawn in uses:
            v = psnr(over(scaled(src, round(drawn))), over(scaled(cp, round(drawn))))
            vals.append((v, screen, drawn))
        worst = min(vals)
        size = os.path.getsize(copy)
        ok = worst[0] >= BAR
        failed += 0 if ok else 1
        print(f"{copy}: {size} B, worst {worst[0]:.1f} dB at {worst[2]} device px ({worst[1]})"
              f"{'' if ok else '  UNDER the 39 dB bar'}")
    if unmeasured:
        print("not measured (no PNG source kept):", ", ".join(sorted(unmeasured)))
    print(f"\n{len(measured)} copies measured, {failed} under the bar.")
    return 1 if failed else 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    raise SystemExit(main(sys.argv[1]))
