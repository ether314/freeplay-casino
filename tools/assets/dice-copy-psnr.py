#!/usr/bin/env python3
"""The lobby dice's 192 px copies against the 384 px dice, at the sizes the lobby draws them on a 320 by 568 phone at 2x (art lane, round 181,
item FK). The copy is drawn at 213 and 218 device px there, a ratio of 0.88 to 0.90, which is under the 0.9 ratio. The lane's bar is the
PSNR at the drawn size (39 dB): each copy, scaled to the drawn size, against the 384 px die scaled the same way, over the lobby ground.
Measured: 40.3 to 41.5 dB, so the 192 px copies stay.

Usage: python3 tools/assets/dice-copy-psnr.py     (run from the repo root; needs Pillow)
"""
import math
import sys

from PIL import Image

DICE = "assets/dice"
GROUND = (30, 20, 40)  # the lobby's dark ground behind the dice
DRAWN = (213, 218)  # device px where the 192 px copy is drawn on a 320 by 568 phone at 2x
BAR = 39.0


def over(im):
    bg = Image.new("RGBA", im.size, GROUND + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")


def scaled(im, w):
    return im.convert("RGBa").resize((w, w), Image.LANCZOS).convert("RGBA")


def psnr(a, b):
    da, db = a.tobytes(), b.tobytes()
    mse = sum((x - y) ** 2 for x, y in zip(da, db)) / len(da)
    return float("inf") if mse == 0 else 10 * math.log10(255 * 255 / mse)


def copy_psnr(face, drawn):
    """The PSNR of the 192 px copy of one die, at a device size, against the 384 px die at that size (the lane's measure)."""
    source = Image.open(f"{DICE}/die-{face}.webp").convert("RGBA")
    copy = Image.open(f"{DICE}/die-{face}-192.webp").convert("RGBA")
    return psnr(over(scaled(source, drawn)), over(scaled(copy, drawn)))


def main():
    # --face N --size S: one reading, printed as "PSNR <dB>" (the lobby check calls this for a die under 0.9 times)
    if "--face" in sys.argv and "--size" in sys.argv:
        face = int(sys.argv[sys.argv.index("--face") + 1])
        drawn = int(sys.argv[sys.argv.index("--size") + 1])
        print(f"PSNR {copy_psnr(face, drawn):.2f}")
        return 0
    failed = []
    for face in range(1, 7):
        for drawn in DRAWN:
            p = copy_psnr(face, drawn)
            if p < BAR:
                failed.append(f"die-{face} at {drawn} px")
            print(f"die-{face}: 192 px copy at {drawn} device px, {p:.2f} dB {'ok' if p >= BAR else 'UNDER'}")
    if failed:
        print("under the bar: " + ", ".join(failed))
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
