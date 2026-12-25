# Finishes the win-moment sprites of tools/assets/family-celebrations.py: a soft contact shadow under each card, die, bar, spark and tile
# (the light keeps none: its glow is the stylesheet's box-shadow), then WebP, lossless, at the rendered size. Also writes
# DIR/sheet.png, a contact sheet at 4x on a light and a dark ground, to look at before shipping.
#
#   python3 -I tools/assets/family-celebrations-finish.py DIR OUTDIR
#
# Writes OUTDIR/fx-<kind>.webp for card, die, light, bar, spark and tile (assets/family/ in the repo).
import os
import sys

from PIL import Image, ImageFilter

KINDS = ("card", "die", "light", "bar", "spark", "tile")
SHADOW_ALPHA = 0.35   # the shadow's strength, at most this share of the piece's own alpha
SHADOW_BLUR = 2       # px at the rendered size, which is twice the CSS box
SHADOW_DROP = 2       # px down


def finish(src_png):
    im = Image.open(src_png).convert("RGBA")
    return im


def with_shadow(im):
    alpha = im.getchannel("A")
    soft = alpha.filter(ImageFilter.GaussianBlur(SHADOW_BLUR)).point(lambda v: int(v * SHADOW_ALPHA))
    shade = Image.new("RGBA", im.size, (20, 12, 4, 0))
    shade.putalpha(soft)
    base = Image.new("RGBA", im.size, (0, 0, 0, 0))
    base.alpha_composite(shade, (0, SHADOW_DROP))
    base.alpha_composite(im)
    return base


def main():
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    rendered = []
    for kind in KINDS:
        im = finish(os.path.join(src, kind + ".png"))
        if kind != "light":
            im = with_shadow(im)
        im.save(os.path.join(dst, "fx-" + kind + ".webp"), "WEBP", lossless=True, method=6)
        rendered.append((kind, im))
        print("wrote", os.path.join(dst, "fx-" + kind + ".webp"), im.size)
    # contact sheet at 4x, on a light and a dark ground
    scale = 4
    width = sum(im.width * scale + 24 for _, im in rendered) + 24
    height = max(im.height for _, im in rendered) * scale + 48
    for name, ground in (("light", (255, 248, 230, 255)), ("dark", (42, 26, 16, 255))):
        sheet = Image.new("RGBA", (width, height), ground)
        x = 24
        for _, im in rendered:
            big = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
            sheet.alpha_composite(big, (x, 24))
            x += big.width + 24
        sheet.save(os.path.join(src, "sheet-" + name + ".png"))
    print("sheets", os.path.join(src, "sheet-light.png"), os.path.join(src, "sheet-dark.png"))


if __name__ == "__main__":
    main()
