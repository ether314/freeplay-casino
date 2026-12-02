#!/usr/bin/env bash
# Adds a soft drop shadow under the Gem Rush logo letters with GIMP 2.10 in batch mode (tools/assets/gimp/logo-shadow.scm).
# Usage: tools/assets/gimp/logo-shadow.sh input.png output.png
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "$2")"
gimp -i -n -b "(begin (load \"$HERE/logo-shadow.scm\") (logo-shadow \"$IN\" \"$OUT\") (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "sparkled $OUT"
