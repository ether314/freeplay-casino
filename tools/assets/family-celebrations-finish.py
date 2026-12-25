# Finishes the win-moment sprites of tools/assets/family-celebrations.py: WebP, lossless, at the rendered size (each piece fills it; its
# shadow is css/fx-families.css's box-shadow). Also writes DIR/sheet-light.png and DIR/sheet-dark.png, contact sheets at 4x, to look at
# before shipping.
#
#   python3 -I tools/assets/family-celebrations-finish.py DIR OUTDIR
#
# Writes OUTDIR/fx-<kind>.webp for card, die, light, bar, spark and tile (assets/family/ in the repo).
import os
import sys

from PIL import Image

KINDS = ("card", "die", "light", "bar", "spark", "tile")
def main():
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    rendered = []
    for kind in KINDS:
        im = Image.open(os.path.join(src, kind + ".png")).convert("RGBA")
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
