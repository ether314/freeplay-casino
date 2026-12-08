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
# the lossy guard (queue 640 item 1): a q80 webp of a band copy must read under 42 dB, so the reading can still tell a lossy copy from a lossless one
guard_dir=$(mktemp -d)
python3 -I -c "
from PIL import Image
Image.open('assets/machine/gemrush-plaque-band-304-lossless.webp').convert('RGBA').save('$guard_dir/lossy-304-q80.webp', quality=80, method=6)" || status=1
guard=$(COPY="$guard_dir/lossy-304-q80.webp" node tools/playtest/plaque-draws.cjs); gcode=$?
rm -rf "$guard_dir"
printf '%s\n' "$guard"
if [ "$gcode" -eq 1 ] && printf '%s' "$guard" | grep -q 'UNDER 42'; then echo "guard: the q80 copy is UNDER 42, as it must be"; else echo "guard: FAILED, the q80 copy was not caught"; status=1; fi
exit $status
