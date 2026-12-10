#!/usr/bin/env bash
# The art lane's four model checks (queue 573 item 109; the phone logo check joined at item 114). Run it after any change to a `srcset` ladder or band table in js/games/slots.js or
# js/lobby.js, and after any new copy under assets/symbols-3d/webp/ (every generator chooses from the copies on disk, so a new copy can change
# all of them, not only the one for the page it was made for: item 102's 304 copies left the lobby block stale for one merge).
#   bash tools/lane/art-checks.sh        # about four minutes; exits 0 when all four pass, 1 when any fails (each one's own exit code is printed)
# Not called by ship.cjs: it needs Pillow and numpy, and the smoke test is the push gate.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 2
rc=0
for c in reel-bands lobby-centre-bands tablet-reel-bands logo-phone-bands; do
  out=$(python3 "tools/assets/$c.py" --check 2>&1); code=$?
  printf '%-22s exit %s  %s\n' "$c" "$code" "$(printf '%s\n' "$out" | grep -E '^RESULT' | tail -1 | cut -c1-150)"
  [ "$code" -eq 0 ] || { rc=1; printf '%s\n' "$out" | grep -vE '^    |^#' | head -6; }
done
exit $rc
