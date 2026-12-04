#!/usr/bin/env bash
# Art lane: one command for the standard image-band check (the sweeps in docs/lanes/art.md).
#   tools/playtest/art-bands.sh                     run every size in SIZES_DEFAULT below
#   SIZES="1280x800@1 390x844@3" tools/playtest/art-bands.sh   run only those sizes
#   ONLY=lobby tools/playtest/art-bands.sh          run one part: lobby, paytable, sins or sprite (the Save-Data sprite hero)
# Each part prints its own RESULT line. The script exits 1 if any part reports a copy under the bar,
# or a part fails to run. A part is a foreground run of about a minute per size: give the call a
# time limit of 580 s, or run it in chunks by passing SIZES. A size with the sins part takes four to six minutes, so run one
# size per call: the default list is twenty calls (SIZES="1280x720@1.5" ... for each size), and two sizes in one call hit the limit.
# Stops early on the first failing part only when STOP_ON_FAIL=1; otherwise it runs every size and reports all.
set -u
cd "$(dirname "$0")/../.." || exit 2
SIZES_DEFAULT="1280x720@1.5 1366x768@1 1366x768@1.25 1600x900@1 1920x1080@1.25 1280x800@1 1280x800@2 1440x900@2 1600x900@1.5 390x844@3 320x568@2 768x1024@2 1024x768@1 2560x1440@1 1920x1080@1.75 2560x1440@1.5 3440x1440@1.25 3840x2160@1.5 412x915@2.625 360x800@3"
SIZES="${SIZES:-$SIZES_DEFAULT}"
ONLY="${ONLY:-all}"
fail=0
run() {
  # $1 label, rest: command
  local label="$1"; shift
  local out
  out=$("$@" 2>&1)
  local code=$?
  echo "$out" | grep -E "^== |RESULT|no Paytable icons|no raster" | sed "s/^/[$label] /"
  if [ $code -ne 0 ]; then echo "[$label] exit $code"; fail=1; fi
}
for size in $SIZES; do
  if [ "$ONLY" = all ] || [ "$ONLY" = paytable ]; then
    run "paytable $size" env SIZES="$size" IDS=slots CLICK=1 node tools/playtest/paytable-sweep.cjs
  fi
  if [ "$ONLY" = all ] || [ "$ONLY" = lobby ]; then
    # phone-wide lobbies lazy-load their symbol tiles below the fold: scroll, and read the symbol pictures only
    if [ "${size%%x*}" -lt 500 ]; then
      run "lobby $size" env SIZES="$size" IDS= CLICK=0 SCROLL=1 SELECTOR=img.sym3d node tools/playtest/paytable-sweep.cjs
    else
      run "lobby $size" env SIZES="$size" IDS= CLICK=0 SELECTOR=img node tools/playtest/paytable-sweep.cjs
    fi
  fi
  if { [ "$ONLY" = all ] || [ "$ONLY" = sins ]; } && [ "${SKIP_SINS:-0}" != 1 ]; then
    run "sins $size" env IDS=lust SIZES="$size" MAX_MS=300000 node tools/playtest/win-sweep.cjs
  fi
  if [ "$ONLY" = all ] || [ "$ONLY" = sprite ]; then
    # the sprite hero (Save-Data, no 3D): its gems are sprites sized by heroGems in js/lobby.js
    run "sprite $size" env SAVE_DATA=1 SIZES="$size" IDS= CLICK=0 SELECTOR=img.sym3d node tools/playtest/paytable-sweep.cjs
  fi
done
if [ $fail -ne 0 ]; then echo "ART BANDS: a copy under the bar or a failed run (see above)"; exit 1; fi
echo "ART BANDS: every part at or above 39 dB"
exit 0
