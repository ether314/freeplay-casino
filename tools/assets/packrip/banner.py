#!/usr/bin/env python3
"""Pack Rip Binder banners (art lane, 2026-12-10): one 960 by 240 panorama per set, shown at the top of the Binder dialog.

    python3 tools/assets/packrip/banner.py [--sets glowfen,starfall] [--out DIR]

It needs only ImageMagick (`convert`) and the composed card art already in the repo (assets/packrip/<set>/art/NN.webp): the set's three
pack mascots (its Common, Legend and Mythic flagships, the same creatures the foil packs show) on three overlapping panels whose edges fade
into each other, the Mythic in the middle and drawn last, over a field in the set's own colors. There is no lettering in the picture: the
dialog's title and set line already name the set, and the creatures, names and art are this project's own. Writes assets/packrip/<set>/banner.webp.
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
# set: (pack mascot ids: Common, Legend, Mythic; field edge color, field middle color)
SETS = {
    "glowfen": ([0, 73, 78], (6, 40, 38), (22, 128, 104)),
    "starfall": ([8, 49, 53], (2, 10, 40), (14, 62, 138)),
    "frostveil": ([6, 40, 43], (4, 26, 54), (24, 104, 170)),
    "tidepool": ([12, 41, 43], (2, 30, 46), (14, 116, 130)),
    "cindervale": ([12, 42, 43], (26, 4, 8), (156, 38, 24)),
    "cloudreach": ([13, 42, 43], (22, 84, 178), (112, 196, 255)),
    "gearwick": ([13, 41, 44], (40, 26, 6), (170, 120, 40)),
    "sandmere": ([14, 41, 43], (58, 24, 92), (222, 110, 96)),
    "gloomwood": ([11, 41, 43], (4, 16, 30), (24, 84, 80)),
    "dawnpetal": ([10, 40, 43], (70, 36, 104), (240, 150, 180)),
    "sweetmoor": ([6, 41, 43], (30, 84, 82), (255, 160, 190)),
    "gemhollow": ([13, 41, 43], (20, 12, 52), (112, 78, 206)),
    "stormcrest": ([3, 41, 43], (14, 20, 44), (70, 96, 150)),
    "hollowmoon": ([10, 42, 43], (22, 8, 44), (124, 58, 112)),
    "neonvale": ([4, 40, 44], (10, 8, 36), (110, 40, 130)),
    "papermere": ([4, 40, 43], (22, 28, 66), (190, 96, 70)),
    "fairgleam": ([0, 40, 44], (24, 20, 60), (200, 90, 70)),
    "glasshouse": ([14, 42, 43], (10, 40, 38), (60, 140, 100)),
    "rainshrine": ([7, 40, 43], (18, 32, 42), (96, 130, 140)),
    "archivale": ([10, 40, 44], (20, 22, 54), (120, 40, 66)),
    "rootholm": ([12, 41, 43], (34, 22, 16), (122, 84, 44)),
    "playmoor": ([2, 41, 44], (30, 48, 100), (214, 150, 72)),
    "honeyglen": ([12, 40, 43], (44, 28, 84), (232, 176, 52)),
    "sailhaven": ([7, 40, 43], (16, 54, 96), (244, 160, 90)),
    "millstead": ([9, 40, 43], (34, 70, 150), (246, 140, 150)),
    "palmshore": ([13, 42, 43], (8, 84, 110), (255, 168, 110)),
}
W, H, PW = 960, 240, 300  # banner size, panel width


def rgb(c):
    return "rgb(%d,%d,%d)" % c


def run(args):
    subprocess.run(args, check=True)


def banner(setid, out_dir, tmp):
    ids, dark, mid = SETS[setid]
    common, legend, mythic = ids
    base = os.path.join(tmp, "%s-base.png" % setid)
    run(["convert", "-size", "%dx%d" % (W, H), "radial-gradient:%s-%s" % (rgb(mid), rgb(dark)), base])
    # round 27: one shared backdrop under the three panels, the Mythic's own backdrop stretched across the whole width and blurred 16 px. The old radial gradient left dark vertical gaps where the
    # panels' edges faded out (Glowfen's green, purple and orange most); now the fades end on the same picture, so the panorama reads as one scene. (The gradient above stays as the fallback base.)
    art0 = os.path.join(ROOT, "assets", "packrip", setid, "art", "%02d.webp" % mythic)
    run(["convert", art0, "-resize", "%dx%d!" % (W, W), "-crop", "%dx%d+0+%d" % (W, H, int(W * 0.5 - H * 0.5)), "+repage", "-blur", "0x16", "-modulate", "82,110", base])
    mask = os.path.join(tmp, "mask.png")
    # a mask that is 1 across the panel and fades to 0 over its outer 110 px on both sides
    run(["convert", "-size", "%dx%d" % (PW, H), "xc:", "-fx", "min(1,min(i,w-1-i)/70)", "-colorspace", "Gray", mask])
    cur = base
    # left Common, right Legend, then the Mythic on top in the middle
    for n, (cid, cx, scale) in enumerate([(common, 170, 1.0), (legend, 790, 1.0), (mythic, 480, 1.12)]):
        art = os.path.join(ROOT, "assets", "packrip", setid, "art", "%02d.webp" % cid)
        panel = os.path.join(tmp, "panel-%d.png" % n)
        # the art is a 384 px square and the creature fills rows 50 to 320 of it: scale the whole square so the creature fits the 240 px band
        sz = int(round(PW * scale))
        y0 = int(round(sz * 0.48 - H / 2))
        run(["convert", art, "-resize", "%dx%d!" % (sz, sz), "-crop", "%dx%d+0+%d" % (sz, H, y0), "+repage", panel])
        if scale != 1.0:
            m = os.path.join(tmp, "mask-%d.png" % n)
            run(["convert", "-size", "%dx%d" % (int(round(PW * scale)), H), "xc:", "-fx", "min(1,min(i,w-1-i)/80)", "-colorspace", "Gray", m])
        else:
            m = mask
        keyed = os.path.join(tmp, "keyed-%d.png" % n)
        run(["convert", panel, "(", m, ")", "-alpha", "off", "-compose", "copy_opacity", "-composite", keyed])
        pw = int(round(PW * scale))
        nxt = os.path.join(tmp, "step-%d.png" % n)
        run(["convert", cur, keyed, "-geometry", "+%d+0" % (cx - pw // 2), "-compose", "over", "-composite", nxt])
        cur = nxt
    # a soft dark rim, so the panorama sits in the dialog like a picture
    rim = os.path.join(tmp, "%s-rim.png" % setid)
    run(["convert", cur, "(", "-size", "%dx%d" % (W, H), "radial-gradient:none-rgba(0,0,0,0.55)", ")", "-compose", "over", "-composite", rim])
    # the set's name along the bottom edge, gold Cinzel over a dark scrim that fades up from the edge (round 25)
    run(["convert", rim, "(", "-size", "%dx64" % W, "gradient:rgba(0,0,0,0.0)-rgba(0,0,0,0.66)", ")", "-gravity", "south", "-compose", "over", "-composite",
         "-font", "Cinzel-Bold", "-pointsize", "30", "-kerning", "9", "-fill", "rgba(0,0,0,0.7)", "-gravity", "south", "-annotate", "+2+13", setid.upper(),
         "-fill", "rgb(255,226,150)", "-annotate", "+0+15", setid.upper(),
         "-quality", "84", "-define", "webp:method=6", os.path.join(out_dir, "banner.webp")])


def main():
    a = sys.argv[1:]
    sets = a[a.index("--sets") + 1].split(",") if "--sets" in a else list(SETS)
    import tempfile
    for s in sets:
        out_dir = a[a.index("--out") + 1] if "--out" in a else os.path.join(ROOT, "assets", "packrip", s)
        os.makedirs(out_dir, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="prbanner-") as tmp:
            banner(s, out_dir, tmp)
        print("banner", s, os.path.getsize(os.path.join(out_dir, "banner.webp")), "bytes")


main()
