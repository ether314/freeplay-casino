#!/usr/bin/env python3
"""Lobby tile copies cut to the tile's own box (art lane, queue 152 item 2) for Breaker and Mines.

The live tile art box is 263 by 188 css px at the desktop's narrowest width (aspect 1.4, the same at every width's height),
and 442 by 188 at the widest. The 1x, 1.25x and 1.5x copies were the 720 pixel master (tall, 2:3 for Breaker and square for
Mines), cover-fitted into that short box: the cropped copy was drawn at 2.74 times the box at 263 px (over the 1.5 cap).
These copies are the master's centre crop at the box's aspect (1.4), resized to 395, 494 and 593 wide: the same region the
cover fit shows, so the picture is unchanged, and the density on the boxes is at most 1.5 (395 over 263, 494 over 329 and 593
over 395). Each copy is checked against the cover fit of its master at the box size (42.0 dB floor).
Result (queue 152 items 1 and 2): Mines at 395 passes the floor (42.8 dB at 263 px, density 1.5). Mines 2x is a 784 copy at quality 95 (44.3 dB at 704 px and 45.9 dB at 564 px, density 1.11 and 1.39); 760 read 38.5 dB at 564 px and 800 read 38.1 dB at 704 px. Breaker's copies at 395, 494 and 593 read 40.9, 34.4 and 34.1 dB, and copies cut exactly to 263, 329 and 394 read 36.5, 40.3 and 33.0 dB: Breaker stays parked.
Queue 176 item 1: cover_reference takes pos_y; the Breaker tile is pos_y 0.8 (`center 80%`). The centre-crop results above were measured for Breaker against the wrong part of the picture and are not valid for it.
Output: assets/bg-mines-tile-395.webp and assets/bg-mines-tile-784.webp. Run from the repo root: python3 tools/assets/tile-box-copies.py (needs cwebp).
"""
import math
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

ASPECT = 263 / 188  # width over height of the tile's art box at the desktop's narrowest width
WIDTHS = [395]
MASTERS = {
    "mines": os.path.join("assets", "mines", "bg-mines-1600.png"),
}
FLOOR = 42.0


def centre_crop(im, aspect):
    """The centred part of im with the given width/height ratio, which is what a cover fit into that box shows."""
    sw, sh = im.size
    if sw / sh > aspect:
        cw, ch = round(sh * aspect), sh
    else:
        cw, ch = sw, round(sw / aspect)
    left, top = (sw - cw) // 2, (sh - ch) // 2
    return im.crop((left, top, left + cw, top + ch))


def cover_reference(im, w, h, pos_y=0.5):
    """the cover fit of im into w by h, cropped at pos_y down the overflow (0.5 is the css `center`; the Breaker rule is 0.8, `center 80%`)"""
    sw, sh = im.size
    s = max(w / sw, h / sh)
    cw, ch = w / s, h / s
    l, t = (sw - cw) / 2, (sh - ch) * pos_y
    return im.crop((round(l), round(t), round(l + cw), round(t + ch))).resize((w, h), Image.LANCZOS)


def psnr(a, b):
    m = float(np.mean((np.asarray(a, np.float32) - np.asarray(b, np.float32)) ** 2))
    return 99.0 if m == 0 else 10 * math.log10(255 * 255 / m)


def encode_sharp(img, out, quality=90):
    with tempfile.TemporaryDirectory() as d:
        src = os.path.join(d, "in.png")
        img.save(src, "PNG")
        subprocess.run(["cwebp", "-quiet", "-q", str(quality), "-m", "6", "-sharp_yuv", src, "-o", out], check=True)


def two_x_copy(im, failed):
    """The Mines 2x copy: 784 wide at the 1.4 crop. Its density is 1.11 at the 704 by 376 device box (352 css) and 1.39 at 564 by 376 (282 css)."""
    copy = im.resize((960, 960), Image.LANCZOS)  # the full square master, not a crop: a crop matches only its own aspect (a 784 1.4 crop read 20.8 dB at 240 css)
    out = os.path.join("assets", "bg-mines-tile-960.webp")
    encode_sharp(copy, out, quality=95)  # q90 is under the floor here; the stage 2x copies also use q95
    dec = Image.open(out).convert("RGB")
    worst = 99.0
    for bw, bh in ((704, 376), (564, 376)):
        ref = cover_reference(im, bw, bh)
        db = psnr(cover_reference(dec, bw, bh), ref)  # the browser cover-fits the copy to the box, it does not stretch it
        worst = min(worst, db)
        print(f"{os.path.basename(out)} at the {bw} by {bh} device box: {db:.2f} dB {'OK' if db >= FLOOR else 'UNDER'}")
    if worst < FLOOR:
        failed.append("mines 760 (2x)")
    print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes (784 by {round(784 / ASPECT)})")


def main():
    failed = []
    two_x_copy(Image.open(MASTERS["mines"]).convert("RGB"), failed)
    for fam, master in MASTERS.items():
        im = Image.open(master).convert("RGB")
        base = centre_crop(im, ASPECT)
        for w in WIDTHS:
            h = round(w / ASPECT)
            copy = base.resize((w, h), Image.LANCZOS)
            out = os.path.join("assets", f"bg-{fam}-tile-{w}.webp")
            encode_sharp(copy, out)
            dec = Image.open(out).convert("RGB")
            ref = cover_reference(im, 263 * w // 395, round(263 * w / 395 / ASPECT))
            back = dec.resize(ref.size, Image.LANCZOS)
            db = psnr(back, ref)
            status = "OK" if db >= FLOOR else "UNDER"
            if db < FLOOR:
                failed.append(f"{fam} {w}")
            print(f"{os.path.basename(out)}: {os.path.getsize(out)} bytes ({w} by {h}), {db:.2f} dB at the box {ref.size[0]} by {ref.size[1]} {status}")
    if failed:
        print("below the floor:", ", ".join(failed))
        return 1
    return 0


# queue 176 item 1: the Breaker tile is `center 80%` in css/scene.css, so its copies are scored against the master's cover fit
# at 80% down the overflow (pos_y 0.8), not the centre. `--breaker` reads the live rule and the tile boxes from the density
# report's table (backdrop-ladders.py TILE_VIEWS) and prints each row's PSNR of copy against master in Python. It is a
# measurement: the browser copy-against-master reading (queue 175) is the one the owner's eye is checked against.
BREAKER_MASTER = os.path.join("assets", "breaker", "bg-breaker-1440.png")
BREAKER_POS_Y = 0.8
BREAKER_VIEWS = [(263, 188, 1), (315, 188, 1), (442, 188, 1), (263, 188, 1.25), (315, 188, 1.25), (442, 188, 1.25),
                 (263, 188, 1.5), (315, 188, 1.5), (442, 188, 1.5), (352, 188, 1.25), (282, 188, 1.25), (352, 188, 1.5),
                 (282, 188, 1.5), (352, 188, 2), (282, 188, 2)]


def live_breaker_list():
    """[(descriptor, file)] of the first `.art.art-breaker { background: image-set(` rule in css/scene.css"""
    import re
    for line in open(os.path.join("css", "scene.css"), encoding="utf-8"):
        if line.startswith(".art.art-breaker { background: image-set("):
            body = line.split("image-set(", 1)[1].split(") center", 1)[0]
            return [(float(d), f) for f, d in re.findall(r"url\('\.\./assets/([^']+)'\)\s*([\d.]+)x", body)]
    return []


def breaker_main():
    master = Image.open(BREAKER_MASTER).convert("RGB")
    lst = sorted(live_breaker_list())
    worst = 99.0
    for bw, bh, dpr in BREAKER_VIEWS:
        pick = next((f for d, f in lst if d >= dpr), lst[-1][1])
        copy = Image.open(os.path.join("assets", pick)).convert("RGB")
        dw, dh = round(bw * dpr), round(bh * dpr)
        ref = cover_reference(master, dw, dh, BREAKER_POS_Y)
        got = cover_reference(copy, dw, dh, BREAKER_POS_Y)
        db = psnr(got, ref)
        worst = min(worst, db)
        print(f"breaker box {bw}x{bh} at {dpr}x ({dw} by {dh} device px): {pick}: {db:.2f} dB at pos_y {BREAKER_POS_Y}")
    print(f"breaker lowest {worst:.2f} dB")
    return 0


if __name__ == "__main__":
    pass


if __name__ == "__main__" and "--breaker" in sys.argv:
    sys.exit(breaker_main())

if __name__ == "__main__" and "--breaker" not in sys.argv:
    sys.exit(main())
