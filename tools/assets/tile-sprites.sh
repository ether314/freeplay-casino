#!/usr/bin/env bash
# Writes lossless WebP copies of the reel sprites: assets/symbols-3d/webp/<name>.webp (and <name>-288.webp, a 288 px copy for 1x and 2x screens), the same 384 px image as assets/symbols-3d/<name>.png at about a third of the bytes.
# The lobby shows the sprites on its tiles, and its first load used to fetch six 150 to 260 KB PNGs (1.3 MB of 2.5 MB). Lossless keeps every pixel at every screen density, which an
# earlier 256 px resize did not (it softened the largest sprite at 3x): the 288 px copy is only chosen by the browser where the screen needs no more than 288 px, and 3x phones keep the 384 px file. The source PNGs are 16-bit and WebP is 8-bit, so the copies are not bit-identical: shown as 8-bit (as a browser does) they
# differ by an RMSE of about 0.1%, and at most 0.17% of pixels by even half a percent, which is not visible. Lossy WebP is smaller still but softens the facets the GIMP polish sharpened, and ImageMagick (libwebp) honours
# -quality only at 100, so the lossless flag is what is used. Every browser that can run this app (ES modules, WebGL 2) decodes WebP.
# Re-run this after re-rendering or re-polishing a sprite (symbols-studio.py, gimp/polish-all.sh); the PNGs stay the source and the 3D reels still use them.
# Usage: tools/assets/tile-sprites.sh        (needs ImageMagick's `convert` with WebP support; run from the repo root)
set -euo pipefail
src=assets/symbols-3d
out=$src/webp
mkdir -p "$out"
for f in "$src"/*.png; do
  name=$(basename "$f" .png)
  convert "$f" -strip -define webp:lossless=true -define webp:method=6 -define webp:alpha-quality=100 "$out/$name.webp"
  # a 288 px copy for screens that need no more: the lobby draws the sprites at up to 130 CSS px, so a 2x screen needs 260 px and gets this; a 3x phone needs 390 and keeps the 384 px file (js/lobby.js, srcset)
  convert "$f" -strip -filter Lanczos -resize 288x288 -define webp:lossless=true -define webp:method=6 -define webp:alpha-quality=100 "$out/$name-288.webp"
  # a 192 px copy for the Gem Rush reels on a 3x phone (a 57 CSS px symbol needs 171 device px; 288 would be 1.69 sprite pixels per device pixel). A 2x reduction of the 384 px file, so no resize softens it.
  convert "$f" -strip -filter Lanczos -resize 192x192 -define webp:lossless=true -define webp:method=6 -define webp:alpha-quality=100 "$out/$name-192.webp"
  printf '%-10s %7d -> %6d bytes (384 px), %6d bytes (288 px), %6d bytes (192 px)\n' "$name" "$(stat -c%s "$f")" "$(stat -c%s "$out/$name.webp")" "$(stat -c%s "$out/$name-288.webp")" "$(stat -c%s "$out/$name-192.webp")"
done
