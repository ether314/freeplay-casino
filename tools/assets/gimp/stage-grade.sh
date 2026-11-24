#!/usr/bin/env bash
# Grades the Gem Rush stage backdrop with GIMP 2.10 in batch mode (tools/assets/gimp/stage-grade.scm).
# Usage: tools/assets/gimp/stage-grade.sh input.png [output.png]   (default output: <name>-grade.png)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "${2:-${IN%.png}-grade.png}")"
gimp -i -n -b "(begin (load \"$HERE/stage-grade.scm\") (stage-grade \"$IN\" \"$OUT\") (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "graded $OUT"
