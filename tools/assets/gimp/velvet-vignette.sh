#!/usr/bin/env bash
# Adds a dark vignette to the Gem Rush reel velvet with GIMP 2.10 in batch mode (tools/assets/gimp/velvet-vignette.scm).
# Usage: tools/assets/gimp/velvet-vignette.sh input.png [output.png]   (default output: <name>-vignette.png)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "${2:-${IN%.png}-vignette.png}")"
gimp -i -n -b "(begin (load \"$HERE/velvet-vignette.scm\") (velvet-vignette \"$IN\" \"$OUT\") (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "vignetted $OUT"
