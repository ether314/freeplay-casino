# Gem Pairs' stage as a jeweler's tray (art lane, 2026-12-24): the bare velvet of tools/assets/pairs-backdrop.py with the floor's own rendered coins, bar
# and cut gems laid on it, each with a soft shadow. The stage is a `cover` picture behind a card grid, so the pieces sit only where it shows: a strip
# under the grid (a phone sees the middle half of the picture) and a column each side of it (a wide screen).
#
#   python3 -I tools/assets/pairs-stage-tray.py          (writes assets/pairs/bg-pairs-stage-2400.png)
#   python3 tools/assets/backdrop-ladders.py pairs-stage --write      (cuts assets/bg-pairs-stage-<width>.webp from it)
import os

from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
W, H = 2400, 1600
# a little out of focus, as a backdrop behind cards should be; sharp weave and facets cost three times the bytes at the ladder's fidelity floor
SOFT_CLOTH = float(os.environ.get('SOFT_CLOTH', '2.0'))
SOFT_PIECES = float(os.environ.get('SOFT_PIECES', '1.6'))

# picture, centre x and y as fractions, width in master pixels, turn in degrees
PIECES = [
    # under the grid
    ("assets/bullion/coin-gold.webp", 0.318, 0.944, 130, 8),
    ("assets/symbols-3d/ruby.png", 0.385, 0.950, 160, -8),
    ("assets/bullion/coin-silver.webp", 0.452, 0.941, 118, -12),
    ("assets/symbols-3d/diamond-512.png", 0.520, 0.950, 180, 4),
    ("assets/bullion/coin-gold.webp", 0.588, 0.934, 128, -20),
    ("assets/bullion/coin-gold.webp", 0.618, 0.958, 112, 15),
    ("assets/symbols-3d/emerald.png", 0.688, 0.948, 160, 10),
    # the columns: between 16% and 26% (and 74% to 84%) of the width, so a wide screen sees each piece whole and a phone none of them cut
    ("assets/machine/coin-stack-3.webp", 0.210, 0.215, 228, 0),
    ("assets/symbols-3d/amethyst.png", 0.212, 0.420, 185, -14),
    ("assets/bullion/coin-silver.webp", 0.200, 0.570, 128, 10),
    ("assets/symbols-3d/topaz.png", 0.214, 0.730, 165, 12),
    ("assets/bullion/coin-gold.webp", 0.204, 0.868, 122, -6),
    ("assets/bullion/bar.webp", 0.789, 0.180, 205, -16),
    ("assets/symbols-3d/emerald.png", 0.788, 0.350, 175, 16),
    ("assets/bullion/stacks.webp", 0.790, 0.545, 232, 0),
    ("assets/symbols-3d/ruby.png", 0.786, 0.740, 170, -18),
    ("assets/bullion/coin-silver.webp", 0.797, 0.866, 124, 18),
]


def main():
    base = Image.open(os.path.join(ROOT, "assets", "pairs", "bg-pairs-2400.png")).convert("RGBA").filter(ImageFilter.GaussianBlur(SOFT_CLOTH))
    for path, cx, cy, width, turn in PIECES:
        art = Image.open(os.path.join(ROOT, path)).convert("RGBA").convert("RGBa")
        art = art.resize((width, round(art.height * width / art.width)), Image.LANCZOS)
        art = art.rotate(turn, Image.BICUBIC, expand=True).convert("RGBA")
        x, y = round(cx * W - art.width / 2), round(cy * H - art.height / 2)
        pad = 60
        shade = Image.new("L", (art.width + 2 * pad, art.height + 2 * pad), 0)
        shade.paste(art.getchannel("A").point(lambda v: v * 0.62), (pad, pad))
        for blur, dx, dy, strength in ((7, 6, 10, 0.75), (26, 14, 26, 0.7)):  # a contact shadow and a wider one
            soft = shade.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: v * strength)
            dark = Image.new("RGBA", shade.size, (12, 0, 6, 0))
            dark.putalpha(soft)
            base.alpha_composite(dark, (x - pad + dx, y - pad + dy))
        base.alpha_composite(art.convert("RGBa").filter(ImageFilter.GaussianBlur(SOFT_PIECES)).convert("RGBA"), (x, y))
    dst = os.path.join(ROOT, "assets", "pairs", "bg-pairs-stage-2400.png")
    base.convert("RGB").save(dst, optimize=True)
    print("wrote", os.path.relpath(dst, ROOT), os.path.getsize(dst), "bytes")


if __name__ == "__main__":
    main()
