#!/usr/bin/env python3
# Same-resampler copy check (art lane, queue 209 item 1). tile-render-check.cjs draws the copy and the master through Chromium's own
# downscale, and the two resamplers differ by about 38 dB at a box (queue 173), so that check cannot read a faithful copy above it.
# This check resizes BOTH pictures with the same filter (Lanczos) to the box's device size, cover-cropped at the same position,
# and reports the PSNR between them. It measures the copy against the master as a box at one device size, not as Chromium draws it.
#
# Usage: python3 -I tools/playtest/lanczos-render-check.py <copy> <master> <cssWidth> <cssHeight> <dpr> [--pos "center 80%"]
# Prints: "<copy> at WxH css @dpr: PSNR dB". Exit 0 always (a measurement); use the printed number.
import sys
import numpy as np
from PIL import Image

def cover(im, w, h, pos):
    # the CSS `background-size: cover` crop: scale so the picture covers the box, then offset by the position
    sw, sh = im.size
    s = max(w / sw, h / sh)
    nw, nh = max(w, round(sw * s)), max(h, round(sh * s))
    im = im.resize((nw, nh), Image.LANCZOS)
    kw = {'left': 0.0, 'top': 0.0, 'center': 0.5, 'right': 1.0, 'bottom': 1.0}
    def frac(v):
        return kw[v] if v in kw else float(v.rstrip('%')) / 100
    px, py = (frac(v) for v in pos.split()[:2])
    x = round((nw - w) * px)
    y = round((nh - h) * py)
    return im.crop((x, y, x + w, y + h))

def main():
    args = sys.argv[1:]
    pos = 'center 80%'
    if '--pos' in args:
        i = args.index('--pos'); pos = args[i + 1]; del args[i:i + 2]
    if len(args) != 5:
        print('usage: lanczos-render-check.py <copy> <master> <cssWidth> <cssHeight> <dpr> [--pos "center 80%"]', file=sys.stderr)
        sys.exit(2)
    copy, master, cw, ch, dpr = args[0], args[1], float(args[2]), float(args[3]), float(args[4])
    w, h = round(cw * dpr), round(ch * dpr)
    a = np.asarray(cover(Image.open(copy).convert('RGB'), w, h, pos), dtype=np.float64)
    m = np.asarray(cover(Image.open(master).convert('RGB'), w, h, pos), dtype=np.float64)
    mse = np.mean((a - m) ** 2)
    db = 99.0 if mse == 0 else 10 * np.log10(255 * 255 / mse)
    import os
    print(f'{os.path.basename(copy)} at {int(cw)}x{int(ch)} css @{dpr:g} ({w}x{h} device, Lanczos both sides): {db:.2f} dB')

if __name__ == '__main__':
    main()
