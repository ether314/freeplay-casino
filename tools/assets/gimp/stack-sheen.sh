#!/usr/bin/env bash
# Adds a soft sheen to the top coin of the TOTAL BET coin stack with GIMP 2.10 in batch mode (tools/assets/gimp/stack-sheen.scm).
# Usage: tools/assets/gimp/stack-sheen.sh input.png output.png
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "$2")"
gimp -i -n -b "(begin (load \"$HERE/stack-sheen.scm\") (stack-sheen \"$IN\" \"$OUT\") (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "sheened $OUT"
