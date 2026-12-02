#!/usr/bin/env bash
# Adds small sparkles to the big-win coin pile with GIMP 2.10 in batch mode (tools/assets/gimp/pile-sparkle-s.scm).
# Usage: tools/assets/gimp/pile-sparkle-s.sh input.png output.png
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "$2")"
gimp -i -n -b "(begin (load \"$HERE/pile-sparkle-s.scm\") (pile-sparkle-s \"$IN\" \"$OUT\") (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "sparkled $OUT"
