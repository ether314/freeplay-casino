#!/usr/bin/env bash
# Polish one sprite PNG with GIMP 2.10 in batch mode (no window needed).
# Usage: tools/assets/gimp/polish.sh input.png [output.png]   (default output: <name>-polished.png)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "${2:-${IN%.png}-polished.png}")"
gimp -i -n -b "(begin (load \"$HERE/polish.scm\") (polish-sprite \"$IN\" \"$OUT\") (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "polished $OUT"
