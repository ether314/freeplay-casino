# The sunburst backdrop of the lobby covers (art lane): tools/assets/lobby_covers.py, game-covers.py and puzzle-covers.py set their pieces on it, at 680 by 416.
# The dice games' own covers are no longer composed here: tools/assets/dice-cover-scenes.py renders them as table scenes (and the coin games' are
# coin-cover-scenes.py).
import math

from PIL import Image, ImageDraw, ImageFilter

W, H = 680, 416


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def backdrop(inner, outer, ray=26, cx=0.5, cy=0.56):
    """A radial glow from `inner` to `outer`, with a sunburst of pale rays from the centre and a soft vignette."""
    g = Image.radial_gradient('L').resize((int(W * 1.5), int(H * 1.5)), Image.BICUBIC)
    ox, oy = int(W * 1.5 / 2 - W * cx), int(H * 1.5 / 2 - H * cy)
    mask = g.crop((ox, oy, ox + W, oy + H))
    im = Image.composite(Image.new('RGB', (W, H), rgb(outer)), Image.new('RGB', (W, H), rgb(inner)), mask).convert('RGBA')
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(rays)
    px, py = W * cx, H * cy
    n = 22
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 0.5) / n
        d.polygon([(px, py), (px + 1200 * math.cos(a0), py + 1200 * math.sin(a0)), (px + 1200 * math.cos(a1), py + 1200 * math.sin(a1))], fill=(255, 255, 255, ray))
    im.alpha_composite(rays.filter(ImageFilter.GaussianBlur(1.2)))
    shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shade).rectangle((0, int(H * 0.82), W, H), fill=(0, 0, 0, 70))
    im.alpha_composite(shade.filter(ImageFilter.GaussianBlur(22)))
    return im
