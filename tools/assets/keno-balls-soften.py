#!/usr/bin/env python3
"""Softens the lottery balls of the keno backdrop (art lane, queue 573 item 153).

tools/assets/keno-backdrop.py renders the Keno backdrop in Blender: a faceted glass globe holding lottery balls, on a dark floor. The emission and the view transform turn the balls into flat
pastel discs (80 to 87 percent grey against a 10 percent globe), and the globe's triangular facets bite their edges into saw teeth, so on the board (and on the lobby tile, under the dark
overlay) they read as a pale, jagged smear behind numbers 19 to 26 rather than as balls in a glass cage. This is the step after the render: it finds the balls, fills the teeth with each
ball's own colour, puts the balls back dimmer and shaded like spheres (lighter at the centre, darker at the rim) with a soft edge, and leaves the globe, its facets, the floor and the shadow alone.

How: the pixels brighter than THRESHOLD (mean of the channels; the balls sit at 0.72 to 0.87 and everything else is under 0.3) are the balls. A closing of CLOSE px at 2000 px wide (scaled with the
width; by blur and threshold, so it is round: a Pillow max or min filter is square and left box steps) joins the facet bites back into the ball. Each ball's colour is the blurred colour of its own bright
pixels (a normalised blur of SIGMA px, so two balls keep their own edge; WIDE px fills a tooth from the colour next to it), dimmed to DIM, with a sphere shading from the distance to the edge, and mixed in
by the mask blurred EDGE px. The output PNG carries a text chunk (`keno-balls-soften`) and a
file that has it is left as it is, because a second run would find the dimmed balls again and dim them twice. The Blender metadata chunks are kept.

Usage (from the repo root; needs Pillow and numpy):
    python3 tools/assets/keno-balls-soften.py                     # assets/keno/bg-keno-1000.png and bg-keno-2000.png, in place
    python3 tools/assets/keno-balls-soften.py in.png out.png      # one file
Then rewrite the copies (the board and the lobby tile take them from the ladders): JOBS=4 python3 tools/assets/backdrop-ladders.py keno keno-wide keno-phone --write
"""
import os
import sys

import numpy as np
from PIL import Image
from PIL.PngImagePlugin import PngInfo

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
MASTERS = [os.path.join(ROOT, "assets", "keno", "bg-keno-1000.png"), os.path.join(ROOT, "assets", "keno", "bg-keno-2000.png")]
THRESHOLD = 0.50
CLOSE = 12      # px at 2000 wide: joins the facet bites into the ball
SIGMA = 3       # px at 2000 wide: the colour of a ball is the blur of its own bright pixels (narrow, so two balls keep their own edge)
EDGE = 3.0      # px at 2000 wide: the softness of the ball's edge
DIM = 0.78      # the ball's brightness against the render's (flat, over-exposed) pastel
SHADE = 0.22    # how much darker the rim is than the centre of a ball
WIDE = 9        # px at 2000 wide: the wider blur that fills a tooth with the colour next to it
SAT = 1.25      # a little more colour than the pastel the view transform left
MARK = "keno-balls-soften"


def blur(a, sigma):
    """Gaussian blur of a float image (one or three channels) by a product in the frequency domain: full precision, and no 8-bit rounding in the weighted colour blur."""
    if a.ndim == 3:
        return np.stack([blur(a[..., c], sigma) for c in range(a.shape[2])], axis=2)
    h, w = a.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    gauss = np.exp(-2 * (np.pi * sigma) ** 2 * (fx * fx + fy * fy))
    return np.fft.irfft2(np.fft.rfft2(a) * gauss, s=a.shape)


def soften_array(img, s):
    """img: float RGB in [0, 1], s = width / 2000. Returns the softened RGB and the share of the picture that was ball."""
    bright = img.mean(2) > THRESHOLD
    if not bright.any():
        return img, 0.0
    # a closing by blur and threshold (round, where a Pillow max/min filter is square): grow by CLOSE px, shrink by CLOSE px, then round the outline
    grown = blur(bright.astype(np.float64), CLOSE * s * 0.7) > 0.10
    ball = blur(grown.astype(np.float64), CLOSE * s * 0.7) > 0.90
    ball = blur((ball | bright).astype(np.float64), 4 * s) > 0.5
    ball |= bright
    w = bright.astype(np.float64)
    num = blur(img * w[..., None], SIGMA * s)
    den = blur(w, SIGMA * s)[..., None]
    field = np.where(den > 1e-4, num / np.maximum(den, 1e-4), img)
    # spread the colour into the filled teeth (where there were no bright pixels to average): a wider blur of the same field, used only where the narrow one has little weight
    num2 = blur(img * w[..., None], WIDE * s)
    den2 = blur(w, WIDE * s)[..., None]
    wide = np.where(den2 > 1e-4, num2 / np.maximum(den2, 1e-4), field)
    k = np.clip(den / 0.35, 0, 1)
    field = field * k + wide * (1 - k)
    mean = field.mean(2, keepdims=True)
    vivid = np.clip(mean + (field - mean) * SAT, 0, 1)
    depth = np.clip(blur(ball.astype(np.float64), 10 * s) * 2.0, 0, 1)[..., None]   # 0 at the edge, 1 well inside
    shade = 1 - SHADE * (1 - depth)
    lamp = np.clip(vivid * DIM * shade, 0, 1)
    soft = blur(ball.astype(np.float64), EDGE * s)[..., None]
    return img * (1 - soft) + lamp * soft, float(ball.mean())


def soften(src, dst):
    raw = Image.open(src)
    text = dict(getattr(raw, "text", {}))
    if MARK in text:
        if os.path.abspath(src) != os.path.abspath(dst):
            raw.save(dst)
        print(f"{os.path.basename(src)}: already softened, left as it is")
        return
    alpha = raw.getchannel("A") if raw.mode == "RGBA" else None
    img = np.asarray(raw.convert("RGB")).astype(np.float64) / 255
    out, share = soften_array(img, raw.width / 2000.0)
    res = Image.fromarray(np.clip(out * 255 + 0.5, 0, 255).astype(np.uint8))
    if alpha is not None:
        res.putalpha(alpha)
    info = PngInfo()
    for k, v in text.items():
        info.add_text(k, v)
    info.add_text(MARK, f"THRESHOLD={THRESHOLD} CLOSE={CLOSE} SIGMA={SIGMA} EDGE={EDGE} DIM={DIM} SHADE={SHADE} SAT={SAT}")
    res.save(dst, pnginfo=info)
    print(f"{os.path.basename(src)}: {share * 100:.1f} percent of the picture was ball, softened -> {os.path.relpath(dst, ROOT)}")


def main():
    args = sys.argv[1:]
    if len(args) == 2:
        soften(args[0], args[1])
    else:
        for m in MASTERS:
            soften(m, m)
    return 0


if __name__ == "__main__":
    sys.exit(main())
