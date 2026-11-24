#!/usr/bin/env bash
# Builds the Gem Rush star scatter's burst picture from the existing star sprite (art lane, 2026-11-24), with ImageMagick:
# a bright gold glow and four sparkle rays behind assets/symbols-3d/star.png, then the 384 and 288 px WebP copies the reels use.
# Usage (from the repo root): tools/assets/gemrush-burst.sh
set -e
TMP="$(mktemp -d)"
convert -size 384x384 radial-gradient:"rgba(255,246,190,0.95)"-"rgba(255,246,190,0)" "$TMP/glow.png"
convert -size 384x384 xc:none -fill "rgba(255,246,190,0.75)" \
  -draw "polygon 192,14 200,192 192,370 184,192" \
  -draw "polygon 14,192 192,184 370,192 192,200" \
  -draw "polygon 64,64 192,186 320,320 198,198" \
  -draw "polygon 320,64 198,186 64,320 186,198" "$TMP/rays.png"
convert "$TMP/glow.png" "$TMP/rays.png" -composite "$TMP/burst-bg.png"
convert "$TMP/burst-bg.png" assets/symbols-3d/star.png -background none -composite "$TMP/star-burst-384.png"
convert "$TMP/star-burst-384.png" -resize 288x288 "$TMP/star-burst-288.png"
convert "$TMP/star-burst-384.png" -quality 90 assets/symbols-3d/webp/star-burst.webp
convert "$TMP/star-burst-288.png" -quality 90 assets/symbols-3d/webp/star-burst-288.webp
rm -rf "$TMP"
echo "wrote assets/symbols-3d/webp/star-burst.webp and star-burst-288.webp"
