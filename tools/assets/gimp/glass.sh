#!/usr/bin/env bash
# Paints the Gem Rush reel-glass overlay with GIMP 2.10 in batch mode (tools/assets/gimp/glass.scm).
# Usage: tools/assets/gimp/glass.sh [output.png]   (default: assets/machine/reel-glass.png)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$(realpath -m "${1:-$HERE/../../../assets/machine/reel-glass.png}")"
mkdir -p "$(dirname "$OUT")"
gimp -i -n -b "(begin (load \"$HERE/glass.scm\") (paint-glass \"$OUT\") (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "painted $OUT"
