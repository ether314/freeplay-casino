#!/usr/bin/env bash
# Builds a win halo for each paying Gem Rush symbol from its existing sprite (art lane, 2026-11-24), with ImageMagick:
# a soft radial glow tinted to the stone, composited behind assets/symbols-3d/<sprite>.png, then the 384 and 288 px WebP copies.
# It covers the four gems, the diamond and the gold bars; the crown, star and seven have their own recipes (gemrush-crown.sh,
# gemrush-burst.sh, gemrush-seven.sh). Usage (from the repo root): tools/assets/gemrush-halos.sh
set -e
TMP="$(mktemp -d)"
# sprite name, glow colour (rgb)
HALOS="ruby:255,80,110 topaz:255,200,90 amethyst:200,140,255 emerald:120,255,170 diamond:230,245,255 bars:255,214,90"
for item in $HALOS; do
  name="${item%%:*}"
  rgb="${item#*:}"
  convert -size 384x384 radial-gradient:"rgba($rgb,0.85)"-"rgba($rgb,0)" "$TMP/$name-glow.png"
  convert "$TMP/$name-glow.png" "assets/symbols-3d/$name.png" -background none -composite "$TMP/$name-halo-384.png"
  convert "$TMP/$name-halo-384.png" -resize 288x288 "$TMP/$name-halo-288.png"
  convert "$TMP/$name-halo-384.png" -define webp:lossless=true -define webp:method=6 "assets/symbols-3d/webp/$name-halo.webp"  # lossless (art lane, queue 174): the lossy masters read 33 to 40 dB against their truth
  convert "$TMP/$name-halo-288.png" -define webp:lossless=true -define webp:method=6 "assets/symbols-3d/webp/$name-halo-288.webp"  # lossless (art lane, queue 164): the diamond takes its 288 in the chooser
done
rm -rf "$TMP"
echo "wrote the halo pictures for: ruby topaz amethyst emerald diamond bars"
