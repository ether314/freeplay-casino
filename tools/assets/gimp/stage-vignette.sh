#!/usr/bin/env bash
# Adds a soft dark vignette to the Gem Rush desktop stage with GIMP 2.10 in batch mode (tools/assets/gimp/stage-vignette.scm).
# Usage: tools/assets/gimp/stage-vignette.sh input.png output.png [opacity]   (default opacity 22)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
IN="$(realpath "$1")"
OUT="$(realpath -m "$2")"
OPACITY="${3:-22}"
gimp -i -n -b "(begin (load \"$HERE/stage-vignette.scm\") (stage-vignette \"$IN\" \"$OUT\" $OPACITY) (gimp-quit 0))" >/dev/null 2>&1
test -s "$OUT" && echo "vignetted $OUT"
