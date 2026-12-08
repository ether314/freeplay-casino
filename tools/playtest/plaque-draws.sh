#!/usr/bin/env bash
# Runs tools/playtest/plaque-draws.cjs on every Gem Rush plaque view (base and Boost, the phone, tablet and desktop bands) and prints one line
# per view. Exits 1 if any view has a page error, a missing plaque or a plaque under 42 dB (queue 639 item 1, art lane).
# Usage: tools/playtest/plaque-draws.sh
cd "$(dirname "$0")/../.." || exit 1
status=0
for route in slots slotsboost; do
  for view in 390x844@2 768x1024@2 1280x800@1; do
    out=$(ROUTE=$route VIEW=$view node tools/playtest/plaque-draws.cjs); code=$?
    printf '%s\n' "$out"
    [ "$code" -ne 0 ] && status=1
  done
done
exit $status
