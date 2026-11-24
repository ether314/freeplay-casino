#!/usr/bin/env bash
# Builds the Gem Rush Lucky Seven's halo picture from the existing seven sprite (art lane, 2026-11-24), with ImageMagick:
# a warm gold radial glow composited behind assets/symbols-3d/seven.png, then the 384 and 288 px WebP copies the reels use.
# Usage (from the repo root): tools/assets/gemrush-seven.sh
set -e
TMP="$(mktemp -d)"
convert -size 384x384 radial-gradient:"rgba(255,190,90,0.85)"-"rgba(255,190,90,0)" "$TMP/halo.png"
convert "$TMP/halo.png" assets/symbols-3d/seven.png -background none -composite "$TMP/seven-halo-384.png"
convert "$TMP/seven-halo-384.png" -resize 288x288 "$TMP/seven-halo-288.png"
convert "$TMP/seven-halo-384.png" -quality 90 assets/symbols-3d/webp/seven-halo.webp
convert "$TMP/seven-halo-288.png" -quality 90 assets/symbols-3d/webp/seven-halo-288.webp
rm -rf "$TMP"
echo "wrote assets/symbols-3d/webp/seven-halo.webp and seven-halo-288.webp"
