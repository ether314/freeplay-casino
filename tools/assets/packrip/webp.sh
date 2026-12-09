#!/usr/bin/env bash
# Pack Rip art, last step: composed PNGs (compose.py) to the WebP files the game loads.
#   tools/assets/packrip/webp.sh COMPOSED_DIR [OUT_DIR=assets/packrip/glowfen]
# NN.png becomes OUT/art/NN.webp (as composed, 512 px) and OUT/thumb/NN.webp (160 px, for the Binder and the row of revealed cards).
set -euo pipefail
src="$1"; out="${2:-assets/packrip/glowfen}"
mkdir -p "$out/art" "$out/thumb"
for f in "$src"/*.png; do
  n=$(basename "$f" .png)
  convert "$f" -quality 82 -define webp:method=6 "$out/art/$n.webp"
  convert "$f" -resize 160x160 -quality 80 -define webp:method=6 "$out/thumb/$n.webp"
done
echo "wrote $(ls "$out/art" | wc -l) pictures"
