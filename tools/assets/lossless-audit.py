#!/usr/bin/env python3
"""Lists every lossless WebP in assets/ over 100 KB, with its size, its pixel size and, when a report is given, its drawn-box readings.

Art lane, queue 586 item 3. A lossless copy is the costly choice: a lossy copy is kept only at a reading of 41 dB or better at its drawn box, so
the audit shows where a lossless copy is carried and whether a report has a reading for it. Lossless is detected by the WebP's VP8L chunk.

Usage (from the repo root):
  python3 tools/assets/lossless-audit.py                          # the list, largest first
  python3 tools/assets/lossless-audit.py --report FILE            # also joins the readings of a REPORT file from tools/playtest/machine-draws.cjs
Exits 0. It is a listing, not a gate: a copy with no reading in the report is shown as "no reading in the report".
"""
import glob
import os
import re
import sys

from PIL import Image

MIN_BYTES = 100 * 1024
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")


def lossless(path):
    with open(path, "rb") as f:
        head = f.read(16)
    return head[12:16] == b"VP8L"


def readings(report):
    out = {}
    if not report:
        return out
    if not os.path.exists(report):
        print(f"note: report {report} does not exist; no readings are joined")
        return out
    with open(report, encoding="utf-8") as f:
        for line in f:
            m = re.match(r"\s*(\S+\.webp) at (\d+)x(\d+) px .*?: ([0-9.]+) dB", line)
            if m:
                out.setdefault(m.group(1), []).append(float(m.group(4)))
    return out


def main():
    report = sys.argv[sys.argv.index("--report") + 1] if "--report" in sys.argv else ""
    seen = readings(report)
    rows = []
    for path in glob.glob(os.path.join(ROOT, "assets", "**", "*.webp"), recursive=True):
        size = os.path.getsize(path)
        if size < MIN_BYTES or not lossless(path):
            continue
        name = os.path.basename(path)
        dims = Image.open(path).size
        vals = seen.get(name, [])
        rows.append((size, os.path.relpath(path, ROOT), dims, min(vals) if vals else None))
    rows.sort(reverse=True)
    print(f"{len(rows)} lossless WebP copies over {MIN_BYTES // 1024} KB")
    for size, rel, dims, low in rows:
        read = f"lowest reading {low:.1f} dB" if low is not None else "no reading in the report"
        print(f"{size:>9,} bytes  {dims[0]}x{dims[1]}  {rel}  ({read})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
