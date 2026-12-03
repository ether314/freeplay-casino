#!/usr/bin/env bash
# Builds the Gem Rush star scatter's burst picture from the existing star sprite (art lane, 2026-11-24), with ImageMagick:
# a bright teal-white glow and four sparkle rays behind assets/symbols-3d/star.png, then the 384 and 288 px WebP copies the reels use.
# The glow and rays are teal-white (170, 246, 255), the star win's colour: its card rays and its win tag are teal (WIN_WASH star,
# js/games/slots.js). The star itself stays gold: it is composited on top. (Round one hundred and three, item V103-F: the glow was
# warm yellow, so the star's win read as two colours at once.)
# Usage (from the repo root): tools/assets/gemrush-burst.sh
set -e
TMP="$(mktemp -d)"
convert -size 384x384 radial-gradient:"rgba(170,246,255,0.95)"-"rgba(170,246,255,0)" "$TMP/glow.png"
convert -size 384x384 xc:none -fill "rgba(170,246,255,0.75)" \
  -draw "polygon 192,14 200,192 192,370 184,192" \
  -draw "polygon 14,192 192,184 370,192 192,200" \
  -draw "polygon 64,64 192,186 320,320 198,198" \
  -draw "polygon 320,64 198,186 64,320 186,198" "$TMP/rays.png"
convert "$TMP/glow.png" "$TMP/rays.png" -composite "$TMP/burst-bg.png"
convert "$TMP/burst-bg.png" assets/symbols-3d/star.png -background none -composite "$TMP/star-burst-384.png"
convert "$TMP/star-burst-384.png" -resize 288x288 "$TMP/star-burst-288.png"
convert "$TMP/star-burst-384.png" -define webp:lossless=true -define webp:method=6 assets/symbols-3d/webp/star-burst.webp  # lossless (art lane, queue 182): the lossy master read 39.95 dB against its truth at 293 px
convert "$TMP/star-burst-288.png" -define webp:lossless=true -define webp:method=6 assets/symbols-3d/webp/star-burst-288.webp  # lossless since art lane item 150.1 (the lossy copy read 40.4 and 39.6 dB at 202 and 234 px)
rm -rf "$TMP"
echo "wrote assets/symbols-3d/webp/star-burst.webp and star-burst-288.webp"
