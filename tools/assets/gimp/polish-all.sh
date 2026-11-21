#!/usr/bin/env bash
# Polishes every reel sprite in assets/symbols-3d/ in place with GIMP (polish.sh), one at a time.
# Usage: tools/assets/gimp/polish-all.sh   (needs gimp on the PATH; re-running polishes again, so re-render first)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
TMP="$(mktemp -d)"
for f in "$HERE"/../../../assets/symbols-3d/*.png; do
  n="$(basename "$f" .png)"
  "$HERE/polish.sh" "$f" "$TMP/$n.png" >/dev/null
  mv "$TMP/$n.png" "$f"
  echo "polished $n"
done
rmdir "$TMP"
