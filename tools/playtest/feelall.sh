#!/usr/bin/env bash
# Runs the feel lane's quick checks (each under a minute) and prints one line per check. Exits 1 if any check fails.
# The long ones are not here: tracks.cjs --all (TRACKS_PART=1 and 2, about four minutes each) and the batched runs of feelcover.cjs
# and routeloop.cjs over the whole lobby; see the Checks index in docs/lanes/feel.md.
# Usage: bash tools/playtest/feelall.sh      (run from anywhere; it changes to the repo root)
cd "$(dirname "$0")/../.." || exit 2
fail=0
TOTAL=$(grep -c '^run ' "$0")
PARTS=5
SIZE=$(( (TOTAL + PARTS - 1) / PARTS ))
# --count (item 207): the parts must cover every check exactly once, so their sizes add up to TOTAL and none is empty
if [ "${1:-}" = "--count" ]; then
  covered=0; empty=0
  for p in $(seq 1 "$PARTS"); do
    lo=$(( (p - 1) * SIZE + 1 )); hi=$(( p * SIZE )); [ "$hi" -gt "$TOTAL" ] && hi=$TOTAL
    size=$(( hi >= lo ? hi - lo + 1 : 0 )); covered=$((covered + size)); [ "$size" -eq 0 ] && empty=1
    echo "part $p: $size checks"
  done
  echo "total $TOTAL, covered $covered"
  if [ "$covered" -eq "$TOTAL" ] && [ "$empty" -eq 0 ]; then echo "the parts cover every check once"; exit 0; fi
  echo "the parts do not cover every check once"; exit 1
fi
# --index (item 208): every check in the runner is listed in the Checks index of the lane notes, by its script's name in backticks
if [ "${1:-}" = "--index" ]; then
  missing=0; checked=0
  while IFS= read -r line; do
    script=$(printf '%s\n' "$line" | grep -o 'tools/playtest/[A-Za-z0-9_.-]*\.cjs' | head -1)
    [ -z "$script" ] && continue
    checked=$((checked + 1))
    base=$(basename "$script")
    if ! grep -q "\`$base\`" docs/lanes/feel.md; then echo "not in the Checks index: $base"; missing=1; fi
  done < <(grep '^run ' "$0")
  echo "checked $checked runner checks against the Checks index"
  [ "$missing" -eq 0 ] && { echo "every runner check is in the Checks index"; exit 0; }
  exit 1
fi
N=0
run() {
  local name="$1"; shift
  # FEELALL_PART=1 to 5 runs one of five parts (item 210: each part is under five minutes); unset runs all of them
  N=$((N + 1))
  if [ -n "${FEELALL_PART:-}" ]; then
    lo=$(( (FEELALL_PART - 1) * SIZE + 1 )); hi=$(( FEELALL_PART * SIZE ))
    if [ "$N" -lt "$lo" ] || [ "$N" -gt "$hi" ]; then return; fi
  fi
  if "$@" > /tmp/feelall-"$name".log 2>&1; then
    echo "PASS  $name"
  else
    echo "FAIL  $name  (see /tmp/feelall-$name.log)"
    fail=1
  fi
}
run sfxnames   node tools/playtest/sfxnames.cjs
run tracks     node tools/playtest/tracks.cjs
run mutecues   node tools/playtest/mutecues.cjs
run sealpitch  node tools/playtest/sealpitch.cjs
run chipburst node tools/playtest/chipburst.cjs
run sealforce node tools/playtest/sealforce.cjs
run repeatrolltrack node tools/playtest/repeatrolltrack.cjs
run routetracks   node tools/playtest/routetracks.cjs
run arcadeburst  node tools/playtest/arcadeburst.cjs
run memoryburst node tools/playtest/memoryburst.cjs
run bingoline   node tools/playtest/bingoline.cjs
run memoryreduce env REDUCED_MOTION=1 node tools/playtest/memoryburst.cjs
run bingoreduce  env REDUCED_MOTION=1 node tools/playtest/bingoline.cjs
run matchsparkle node tools/playtest/matchsparkle.cjs
run matchsparklereduce env REDUCED_MOTION=1 node tools/playtest/matchsparkle.cjs
run lockpick     node tools/playtest/lockpickburst.cjs
run lockpickreduce env REDUCED_MOTION=1 node tools/playtest/lockpickburst.cjs
run rapidburst node tools/playtest/rapidburst.cjs
run bonusend   node tools/playtest/bonusend.cjs
run pulsemotion node tools/playtest/pulsemotion.cjs
run pulsesound node tools/playtest/pulsesound.cjs
run gesture    node tools/playtest/gesture.cjs
run matchpulse node tools/playtest/matchpulse.cjs
run climbtick  node tools/playtest/climbtick.cjs
run spinsound  node tools/playtest/spinsound.cjs
run stopcount  node tools/playtest/stopcount.cjs
run hovertick  node tools/playtest/hovertick.cjs
run onesong    node tools/playtest/one-song-check.cjs
run arcadesongs node tools/playtest/arcade-songs.cjs
run sfxlength  node tools/playtest/sfx-length.cjs
run roulettesfx node tools/playtest/roulette-sfx.cjs
run stackdrop  node tools/playtest/stackdrop.cjs
run bigwin     node tools/playtest/bigwin.cjs
run plinkocoins node tools/playtest/plinkocoins.cjs
run roundglow  node tools/playtest/roundglow.cjs
run dailycoins node tools/playtest/dailycoins.cjs
run quietchime node tools/playtest/quietchime.cjs
run eqbars     node tools/playtest/eqbars.cjs
run sfxlevels  node tools/playtest/sfxlevels.cjs
run controlsound node tools/playtest/controlsound.cjs
run storerounds node tools/playtest/storerounds.cjs
run showerclean node tools/playtest/showerclean.cjs
run turbospeed node tools/playtest/turbospeed.cjs
run loopfade   node tools/playtest/loopfade.cjs
run gemtunes   node tools/playtest/gemtunes.cjs
run bannerduck node tools/playtest/bannerduck.cjs
run choicestick node tools/playtest/choicestick.cjs
run duckdialog node tools/playtest/duckdialog.cjs
run showertaps node tools/playtest/showertaps.cjs
run levelchime node tools/playtest/levelchime.cjs
run idlequiet  node tools/playtest/idlequiet.cjs
run reducedsparks node tools/playtest/reducedsparks.cjs
run forcewin    node tools/playtest/forcewin.cjs
run plinkomulti node tools/playtest/plinko-multiball.cjs
exit $fail
