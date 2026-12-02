#!/usr/bin/env bash
# Adds a soft bloom to the Gem Rush desktop stage with GIMP 2.10 in batch mode (tools/assets/gimp/stage-bloom.scm).
# Usage: tools/assets/gimp/stage-bloom.sh input.png [output.png] [radius]   (default output: <name>-bloom.png; radius 24 for 1280 px, 48 for 2560)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "${2:-${IN%.png}-bloom.png}")"
RADIUS="${3:-24}"
gimp -i -n -b "(begin (load \"$HERE/stage-bloom.scm\") (stage-bloom \"$IN\" \"$OUT\" $RADIUS) (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "bloomed $OUT"
