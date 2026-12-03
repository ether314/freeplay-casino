#!/usr/bin/env bash
# Builds a win halo for each Seven Deadly Sins symbol (art lane, 2026-11-24): the sin's own SVG is rendered in Chromium (ImageMagick
# here has no SVG renderer), then a soft glow in the sin's colour is composited behind it. Writes assets/sins/win/<sin>-win.webp
# (384 px) and <sin>-win-288.webp (288 px), the pictures the sin machines show on a win.
# Usage (from the repo root, with Playwright installed): tools/assets/sins-halos.sh
set -e
TMP="$(mktemp -d)"
SINS="sloth:120,200,120 gluttony:255,160,60 envy:90,220,160 greed:255,215,90 wrath:255,90,70 pride:200,140,255 lust:255,110,170"
FILES=""
for item in $SINS; do FILES="$FILES assets/sins/${item%%:*}.svg"; done
node tools/assets/render-svg.cjs 384 384 "$TMP/svg" $FILES >/dev/null
mkdir -p assets/sins/win
for item in $SINS; do
  name="${item%%:*}"
  rgb="${item#*:}"
  convert -size 384x384 radial-gradient:"rgba($rgb,0.8)"-"rgba($rgb,0)" "$TMP/$name-glow.png"
  convert "$TMP/$name-glow.png" "$TMP/svg/$name.png" -background none -composite "$TMP/$name-win-384.png"
  convert "$TMP/$name-win-384.png" -resize 288x288 "$TMP/$name-win-288.png"
  convert "$TMP/$name-win-384.png" -define webp:lossless=true -define webp:method=6 "assets/sins/win/$name-win.webp"  # lossless (art lane, queue 185)
  convert "$TMP/$name-win-288.png" -define webp:lossless=true -define webp:method=6 "assets/sins/win/$name-win-288.webp"
done
rm -rf "$TMP"
echo "wrote the sin win pictures in assets/sins/win/"
