#!/usr/bin/env bash
# Ship the current lane branch. No prompts, bounded run time (about a minute per try).
#   1. merge the lane's own remote branch and origin/main into the working branch
#   2. syntax-check every script, then smoke-test a short list of games
#   3. push the lane branch, then fast-forward main to the same commit
# If main moves while this runs, it merges again and retries. It never force-pushes and never leaves a merge open.
#
# Usage:  tools/lane/ship.sh [ids]     ids = comma-separated ids of the games you changed, e.g. tools/lane/ship.sh whack,memory
# Env:    SHIP_SENTINELS      games that are always smoke-tested (default slots,blackjack,dice)
#         SHIP_TRIES          how many times to try when main keeps moving (default 6)
#         SHIP_MAIN=0         push the lane branch only and leave main alone
#         SHIP_SMOKE_TIMEOUT  seconds the smoke test may take (default 300)
#         SMOKE_JOBS          games played at once (default 6)
# Exit:   0 shipped
#         1 not ready: uncommitted changes, a merge already open, on main, or the fetch failed
#         2 merge conflict: the merge was aborted and the tree is clean; merge by hand, commit, run this again
#           (see "Keep up with main" in docs/lanes/README.md)
#         3 a script does not parse
#         4 the smoke test found a page error or timed out
#         5 main kept moving: the lane branch is pushed, main is not; run this again
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1

BRANCH=$(git rev-parse --abbrev-ref HEAD)
if [ "$BRANCH" = "main" ] || [ "$BRANCH" = "HEAD" ]; then echo "ship: run this on a lane branch (now on '$BRANCH')"; exit 1; fi
if git rev-parse -q --verify MERGE_HEAD >/dev/null; then echo "ship: a merge is already open; finish or abort it first"; exit 1; fi
if [ -n "$(git status --porcelain)" ]; then echo "ship: commit your work first (the working tree has changes)"; exit 1; fi

IDS=$(printf '%s,%s' "${1:-}" "${SHIP_SENTINELS:-slots,blackjack,dice}" | tr ',' '\n' | awk 'NF && !seen[$0]++' | paste -sd, -)
TRIES=${SHIP_TRIES:-6}
LOG="${TMPDIR:-/tmp}/ship-smoke.$$.json"

merge_in() { # $1 = ref to merge. On a conflict: abort, report, exit 2.
  git merge --no-edit -q "$1" >/dev/null 2>&1 && return 0
  echo "ship: merge conflict with $1 in:"
  git diff --name-only --diff-filter=U | sed 's/^/  /'
  git merge --abort
  echo "ship: the merge was aborted. Merge $1 by hand (keep main's version of shared files and reapply your lines), commit, and run this again."
  exit 2
}

for try in $(seq 1 "$TRIES"); do
  git fetch -q origin || { echo "ship: fetch failed"; exit 1; }
  git rev-parse -q --verify "origin/$BRANCH" >/dev/null && merge_in "origin/$BRANCH"
  merge_in origin/main

  if ! git ls-files 'js/*.js' | xargs -P 4 -n 1 node --check; then echo "ship: a script does not parse (see the error above)"; exit 3; fi

  if ! GAMES="$IDS" SMOKE_JOBS="${SMOKE_JOBS:-6}" SMOKE_STRICT=1 timeout "${SHIP_SMOKE_TIMEOUT:-300}" node tools/playtest/smoke.cjs > "$LOG" 2>&1; then
    echo "ship: the smoke test failed or timed out for: $IDS"
    cat "$LOG"
    exit 4
  fi
  echo "ship: try $try: merged main, scripts parse, smoke clean for $IDS"

  if ! git push -q origin "HEAD:refs/heads/$BRANCH"; then echo "ship: the lane branch moved on the remote; merging it and trying again"; continue; fi
  if [ "${SHIP_MAIN:-1}" = "0" ]; then echo "ship: pushed $BRANCH at $(git rev-parse --short HEAD) (main left alone)"; exit 0; fi
  if git push -q origin HEAD:refs/heads/main 2>/dev/null; then
    echo "ship: $BRANCH and main are both at $(git rev-parse --short HEAD)"
    exit 0
  fi
  echo "ship: main moved during the push; trying again"
done
echo "ship: main kept moving for $TRIES tries. $BRANCH is pushed; main is not. Run this again."
exit 5
