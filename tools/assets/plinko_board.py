# Plinko's board as rendered pictures (art lane, 2026-12-24): a felt backdrop with a brass rim, a brass peg stud and a bucket plate. The
# pictures replace the flat navy board and the white dots; the ball, the paths and every payout stay as js/games/plinko.js draws them.
# The bucket plate is grey: css/plinko.css multiplies it by each bucket's own colour, so the yellow-to-red row keeps its colours.
#
#   python3 -I tools/assets/plinko_board.py [--out DIR]     (writes plk-felt.webp, plk-peg-brass.webp and plk-bucket.webp; default assets/pieces)
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
SS = 4  # supersampling for the anti-aliased edges


def opt(flag, default):
    if flag in sys.argv:
        return sys.argv[sys.argv.index(flag) + 1]
    return default


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(len(a)))


def felt(size=512):
    """The board's felt: deep blue-green, lit a little from the top, darker at the edges, with a fine weave and a brass rim."""
    rnd = random.Random(20261224)
    img = Image.new("RGB", (size, size))
    px = img.load()
    c = size / 2
    for y in range(size):
        for x in range(size):
            d = math.hypot((x - c) / c, (y - c * 0.7) / c)  # 0 at the light, about 1.4 at the corners
            t = min(1.0, d / 1.3)
            base = lerp((24, 66, 84), (9, 26, 36), t)
            glow = max(0.0, 1.0 - math.hypot((x - c) / c, (y - c * 0.25) / c) * 1.6) * 14
            weave = rnd.uniform(-2.2, 2.2)
            px[x, y] = tuple(max(0, min(255, int(base[i] + glow + weave))) for i in range(3))
    # the brass rim: a rounded frame of three tones, stroked (not filled) so the felt shows inside it
    big = Image.new("RGBA", (size * SS, size * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    r = 40 * SS
    m = 6 * SS
    d.rounded_rectangle((0, 0, size * SS - 1, size * SS - 1), radius=r, outline=(150, 104, 36, 255), width=m)
    d.rounded_rectangle((m // 2, m // 2, size * SS - 1 - m // 2, size * SS - 1 - m // 2), radius=r, outline=(255, 219, 120, 255), width=m // 2)
    d.rounded_rectangle((m, m, size * SS - 1 - m, size * SS - 1 - m), radius=r - m, outline=(196, 140, 48, 255), width=m // 3)
    rim = big.resize((size, size), Image.LANCZOS)
    out = img.convert("RGBA")
    out.alpha_composite(rim)
    # the board's corners stay round over the page
    mask = Image.new("L", (size * SS, size * SS), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * SS - 1, size * SS - 1), radius=r, fill=255)
    out.putalpha(mask.resize((size, size), Image.LANCZOS))
    return out


def peg(size=48):
    """A brass stud: a gold sphere with a warm shadow at its foot and a white glint high on its left."""
    s = size * SS
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    px = img.load()
    cx = cy = s / 2
    R = s / 2 - SS * 2
    for y in range(s):
        for x in range(s):
            dx, dy = (x - cx) / R, (y - cy) / R
            q = dx * dx + dy * dy
            if q > 1:
                continue
            z = math.sqrt(1 - q)
            # light from the upper left
            lit = max(0.0, -0.55 * dx - 0.7 * dy + 0.5 * z)
            hue = (196, 138, 44)
            hi = (255, 236, 150)
            lo = (92, 52, 12)
            col = lerp(lo, hue, min(1.0, lit * 1.1)) if lit < 0.6 else lerp(hue, hi, min(1.0, (lit - 0.6) * 2.4))
            edge = 1.0 if q < 0.86 else max(0.0, (1 - q) / 0.14) ** 0.5 * 0.9 + 0.1
            px[x, y] = (col[0], col[1], col[2], int(255 * min(1.0, edge)))
    glint = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(glint).ellipse((s * 0.26, s * 0.2, s * 0.44, s * 0.36), fill=(255, 255, 255, 190))
    glint = glint.filter(ImageFilter.GaussianBlur(SS * 1.2))
    img.alpha_composite(glint)
    return img.resize((size, size), Image.LANCZOS)


def bucket(w=160, h=120):
    """A grey slot plate with a lit lip, a rounded body and a shadowed floor. The page multiplies it by the bucket's colour."""
    s_w, s_h = w * SS, h * SS
    img = Image.new("RGBA", (s_w, s_h), (0, 0, 0, 0))
    px = img.load()
    rad = 26 * SS
    body = Image.new("L", (s_w, s_h), 0)
    ImageDraw.Draw(body).rounded_rectangle((0, 0, s_w - 1, s_h - 1), radius=rad, fill=255)
    for y in range(s_h):
        t = y / (s_h - 1)
        g = int(round(255 - 70 * t ** 1.4))  # lit at the top, shaded toward the floor
        for x in range(s_w):
            px[x, y] = (g, g, g, 255)
    img.putalpha(body)
    # the glint and the floor are drawn on their own layer and cut to the body, so nothing spills past the rounded plate
    lay = Image.new("RGBA", (s_w, s_h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lay)
    ld.rounded_rectangle((SS * 3, SS * 3, s_w - 1 - SS * 3, SS * 8), radius=rad // 2, fill=(255, 255, 255, 255))  # a glint along the lip
    ld.rectangle((SS * 10, s_h - SS * 14, s_w - 1 - SS * 10, s_h - SS * 9), fill=(150, 150, 150, 255))  # the shaded floor under the lip
    lay.putalpha(Image.composite(lay.getchannel("A"), Image.new("L", (s_w, s_h), 0), body))
    img.alpha_composite(lay)
    out = img.resize((w, h), Image.LANCZOS)
    return out


def main():
    out_dir = opt("--out", os.path.join(ROOT, "assets", "pieces"))
    os.makedirs(out_dir, exist_ok=True)
    felt().save(os.path.join(out_dir, "plk-felt.webp"), "WEBP", quality=82, method=6)
    peg().save(os.path.join(out_dir, "plk-peg-brass.webp"), "WEBP", lossless=True, method=6)
    bucket().save(os.path.join(out_dir, "plk-bucket.webp"), "WEBP", lossless=True, method=6)
    print("wrote", out_dir)


if __name__ == "__main__":
    main()
