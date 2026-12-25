# Empty seats and hats on the idle Seating Chart and Hat Check boards must read as lit pieces, not dimmed ones.
# Checks (1) the seat's CSS does not dim an empty chair and (2) the rendered chair-empty and hat-empty pictures are
# light enough (mean luma of their opaque pixels) to read beside the coloured pieces. Run from anywhere:
#   python3 -I tools/playtest/empty-seat-check.py
import os
import re
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MIN_LUMA = 110  # the old dark velvet (#3a3444) averages about 50; a lit ivory or lilac piece averages well above this
failures = []

css = open(os.path.join(ROOT, "css", "chairskin.css"), encoding="utf8").read()
for rule in re.finditer(r"\.sch-seat\.empty\s*\{([^}]*)\}", css):
    if re.search(r"opacity\s*:\s*(0?\.\d+|0)\b", rule.group(1)) and not re.search(r"opacity\s*:\s*1\b", rule.group(1)):
        failures.append("css/chairskin.css: .sch-seat.empty still dims the seat (opacity below 1)")
if not re.search(r"\.sch-seat\.empty\s*\{", css):
    failures.append("css/chairskin.css: no .sch-seat.empty rule found")

for name in ("chair-empty", "hat-empty"):
    path = os.path.join(ROOT, "assets", "pieces", name + ".webp")
    im = Image.open(path).convert("RGBA")
    px = [p for p in im.getdata() if p[3] >= 128]
    if not px:
        failures.append("%s.webp: no opaque pixels" % name)
        continue
    luma = sum(0.299 * r + 0.587 * g + 0.114 * b for r, g, b, _ in px) / len(px)
    print("%s.webp mean luma %.1f over %d opaque pixels" % (name, luma, len(px)))
    if luma < MIN_LUMA:
        failures.append("%s.webp: mean luma %.1f below %d, still a dark piece" % (name, luma, MIN_LUMA))

for f in failures:
    print("FAIL", f)
print("empty-seat-check: %s" % ("FAILED" if failures else "passed"))
sys.exit(1 if failures else 0)
