# The pictures on reward pop-ups: the progress page's own medals (pg-medals.webp) and level rank coins, and the chest, rosette, gift box and
# coin pouch already rendered for the lobby and "Your numbers", cut down to the size a pop-up shows and packed into one sprite. It is written
# inline into css/toast-art.css, which js/card-skin.js loads with a game screen, so a pop-up in the middle of a round asks the network for
# nothing (the name does not end in "skin.css": it dresses no board). js/fx.js names each pop-up's picture. Run after any of the sources:
#   python3 -I tools/assets/toast-art.py
import base64
import os
import subprocess
import tempfile

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
CELL, COLS = 80, 4  # a 36 px picture at a little over two device pixels

medals = Image.open(os.path.join(ROOT, "assets", "pieces", "pg-medals.webp")).convert("RGBA")
w = medals.width // 4  # bronze, silver, gold, locked
cells = [(name, medals.crop((i * w, 0, (i + 1) * w, medals.height))) for i, name in enumerate(("bronze", "silver", "gold"))]
pictures = [("rank-%d" % n, "rank-%d" % n) for n in (1, 3, 5, 8, 10, 15, 20, 30, 40)]
pictures += [("chest", "chest-open"), ("rosette", "rosette-rounds"), ("gift", "task-bonus"), ("pouch", "pouch")]
cells += [(name, Image.open(os.path.join(ROOT, "assets", "chest", f + ".webp")).convert("RGBA")) for name, f in pictures]

rows = (len(cells) + COLS - 1) // COLS
out = Image.new("RGBA", (CELL * COLS, CELL * rows))
places = []
for i, (name, im) in enumerate(cells):
    im = im.crop(im.getbbox())
    k = CELL / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    x, y = i % COLS, i // COLS
    out.paste(im, (x * CELL + (CELL - im.width) // 2, y * CELL + (CELL - im.height) // 2))
    places.append("html body .toast.toast-art.ta-%s::before { background-position: %.4f%% %.4f%%; }" % (name, x * 100 / (COLS - 1), y * 100 / (rows - 1)))
with tempfile.TemporaryDirectory() as d:
    out.save(os.path.join(d, "s.png"))
    subprocess.run(["cwebp", "-q", "76", "-alpha_q", "80", "-m", "6", "-quiet", os.path.join(d, "s.png"), "-o", os.path.join(d, "s.webp")], check=True)
    data = open(os.path.join(d, "s.webp"), "rb").read()

uri = "data:image/webp;base64," + base64.b64encode(data).decode()
sheet = os.path.join(ROOT, "css", "toast-art.css")
with open(sheet, "w") as f:
    f.write("/* The pictures on reward pop-ups (art lane). Written by tools/assets/toast-art.py; do not edit by hand. */\n"
            "@media (forced-colors: none) {\n"
            "  html body .toast.toast-art { position: relative; padding-left: 56px; text-wrap: balance; }\n"
            "  html body .toast.toast-art::before { content: ''; position: absolute; left: 11px; top: 50%%; width: 36px; height: 36px; margin-top: -18px; background: url('%s') no-repeat; background-size: %d%% %d%%; }\n"
            % (uri, COLS * 100, rows * 100) + "".join("  " + p + "\n" for p in places) + "}\n")
print(len(cells), "pictures,", len(data), "bytes of sprite,", os.path.getsize(sheet), "bytes of css/toast-art.css")
