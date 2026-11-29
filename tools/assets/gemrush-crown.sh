#!/usr/bin/env bash
# Superseded 2026-11-29 by tools/assets/gemrush-crown-shine.py (the same glow, plus a gold shine on the crown). Kept as the record of the first halo.
# Builds the Gem Rush crown wild's halo picture from the existing crown sprite (art lane, 2026-11-24), with ImageMagick:
# a soft gold radial glow composited behind assets/symbols-3d/crown.png, then the 384 and 288 px WebP copies the reels use.
# Usage (from the repo root): tools/assets/gemrush-crown.sh
set -e
TMP="$(mktemp -d)"
convert -size 384x384 radial-gradient:"rgba(255,214,90,0.85)"-"rgba(255,214,90,0)" "$TMP/halo.png"
convert "$TMP/halo.png" assets/symbols-3d/crown.png -background none -composite "$TMP/crown-halo-384.png"
convert "$TMP/crown-halo-384.png" -resize 288x288 "$TMP/crown-halo-288.png"
convert "$TMP/crown-halo-384.png" -quality 90 assets/symbols-3d/webp/crown-halo.webp
convert "$TMP/crown-halo-288.png" -quality 90 assets/symbols-3d/webp/crown-halo-288.webp
rm -rf "$TMP"
echo "wrote assets/symbols-3d/webp/crown-halo.webp and crown-halo-288.webp"
