#!/usr/bin/env bash
# Adds a glint on each corner gem of the Gem Rush plaque with GIMP 2.10 in batch mode (tools/assets/gimp/plaque-glint.scm).
# Usage: tools/assets/gimp/plaque-glint.sh input.png output.png
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "$2")"
gimp -i -n -b "(begin (load \"$HERE/plaque-glint.scm\") (plaque-glint \"$IN\" \"$OUT\") (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "sparkled $OUT"
