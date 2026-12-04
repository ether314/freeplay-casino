# The Boost gem pictures' truth as PNG masters (art lane, queue 401 item 1). The shipped Boost WebP masters are a WebP encode of warm(),
# the copper shift of the gold band in tools/assets/gemrush-boost-pieces.py; no PNG held that output, so a copy could only be measured
# against the lossy WebP. This writes the warm() output at the source's full size, with the same shift and hue check as the WebP job,
# so tools/playtest/machine-draws.cjs measures each Boost copy against it (it reads a PNG beside a copy before a WebP master).
# The shipped WebP masters are not rewritten here.
#
# Run from the repo root (Pillow and numpy, as the other lane scripts):
#   python3 tools/assets/gemrush-boost-png.py
# Writes, as PNG (lossless):
#   assets/machine/spin-gem-boost.png    560 by 300, from spin-gem.png (copper, -18 degrees)
#   assets/machine/crest-gem-boost.png   384 by 384, from crest-gem.png (copper, -18 degrees)
# Each job's hue, value, saturation and alpha checks are the ones in gemrush-boost-pieces.py (warm() asserts them).
import importlib.util
import os

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("gemrush_boost_pieces", os.path.join(HERE, "gemrush-boost-pieces.py"))
pieces = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pieces)  # safe: the WebP jobs run only under __main__ in that file

WANT = ("spin-gem-boost.webp", "crest-gem-boost.webp")
for src_name, dst_name, shift, target in [j for j in pieces.JOBS if j[1] in WANT]:
    out, before, after, n = pieces.warm(os.path.join(pieces.OUT_DIR, src_name), shift, target)
    dst = os.path.join(pieces.OUT_DIR, dst_name.replace(".webp", ".png"))
    out.save(dst, "PNG", optimize=True)
    print("wrote", os.path.normpath(dst), out.size, f"gold band hue {before:.1f} -> {after:.1f}, {n} px shifted")
