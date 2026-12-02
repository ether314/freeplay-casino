#!/usr/bin/env bash
# Adds small sparkles to the Gem Rush lobby tile with GIMP 2.10 in batch mode (tools/assets/gimp/tile-frame-glint.scm).
# Usage: tools/assets/gimp/tile-frame-glint.sh input.png output.png
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "$2")"
gimp -i -n -b "(begin (load \"$HERE/tile-frame-glint.scm\") (tile-frame-glint \"$IN\" \"$OUT\") (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "sparkled $OUT"
