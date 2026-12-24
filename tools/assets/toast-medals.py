# The medal on an "Achievement unlocked" pop-up: the progress page's own bronze, silver and gold (assets/pieces/pg-medals.webp, pg-medals.py),
# cut down to the size a pop-up shows and written into css/chestskin.css as one small inline sprite. That sheet is linked in index.html, so a
# pop-up in the middle of a round asks the network for nothing. Run after pg-medals.py:
#   python3 -I tools/assets/toast-medals.py
import base64
import os
import re
import subprocess
import tempfile

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
SIZE = 88  # a 34 px medal at a little over two and a half device pixels

src = Image.open(os.path.join(ROOT, "assets", "pieces", "pg-medals.webp")).convert("RGBA")
w = src.width // 4  # bronze, silver, gold, locked
out = Image.new("RGBA", (SIZE * 3, SIZE))
for i in range(3):
    out.paste(src.crop((i * w, 0, (i + 1) * w, src.height)).resize((SIZE, SIZE), Image.LANCZOS), (i * SIZE, 0))
with tempfile.TemporaryDirectory() as d:
    out.save(os.path.join(d, "m.png"))
    subprocess.run(["cwebp", "-q", "82", "-alpha_q", "90", "-m", "6", "-quiet", os.path.join(d, "m.png"), "-o", os.path.join(d, "m.webp")], check=True)
    data = open(os.path.join(d, "m.webp"), "rb").read()

uri = "data:image/webp;base64," + base64.b64encode(data).decode()
block = ("/* toast-medals:start  An achievement pop-up carries that achievement's medal (js/fx.js marks it .toast-medal and, by its XP, .silver or\n"
         "   .gold). Written by tools/assets/toast-medals.py; do not edit between the markers by hand. */\n"
         "@media (forced-colors: none) {\n"
         "  html body .toast.toast-medal { position: relative; padding-left: 52px; text-wrap: balance; }\n"
         "  html body .toast.toast-medal::before { content: ''; position: absolute; left: 10px; top: 50%; width: 34px; height: 34px; margin-top: -17px; border-radius: 50%; background: url('" + uri + "') 0 0 / 300% 100% no-repeat; }\n"
         "  html body .toast.toast-medal.silver::before { background-position: 50% 0; }\n"
         "  html body .toast.toast-medal.gold::before { background-position: 100% 0; }\n"
         "}\n/* toast-medals:end */\n")
sheet = os.path.join(ROOT, "css", "chestskin.css")
text = open(sheet).read()
if "/* toast-medals:start" in text:
    text = re.sub(r"/\* toast-medals:start.*?/\* toast-medals:end \*/\n", lambda _: block, text, flags=re.S)
else:
    text = text.rstrip("\n") + "\n" + block
open(sheet, "w").write(text)
print(len(data), "bytes of medals,", os.path.getsize(sheet), "bytes of css/chestskin.css")
