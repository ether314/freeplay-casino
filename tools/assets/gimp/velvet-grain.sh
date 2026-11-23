#!/usr/bin/env bash
# Adds a fine cloth grain to the Gem Rush reel velvet with GIMP 2.10 in batch mode (tools/assets/gimp/velvet-grain.scm).
# Usage: tools/assets/gimp/velvet-grain.sh input.png [output.png]   (default output: <name>-grain.png)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "${2:-${IN%.png}-grain.png}")"
gimp -i -n -b "(begin (load \"$HERE/velvet-grain.scm\") (velvet-grain \"$IN\" \"$OUT\") (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "grained $OUT"
