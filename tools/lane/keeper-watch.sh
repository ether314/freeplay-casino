#!/usr/bin/env bash
# Keeper watch: a stall detector for lane sessions, run by a session whose job is to keep other lanes working (a keeper).
# It fetches the watched lane branches every few minutes and exits when one has gone too long without a commit, so the
# keeper is woken only when there is something to do. While it runs, its pid is in .git/lane-waiting, which the Stop hook
# (tools/lane-keepalive.sh) reads as "waiting for one background check" and lets the keeper's turn end.
#
# Usage:  tools/lane/keeper-watch.sh <branch>:<stall-minutes> [<branch>:<stall-minutes> ...]
#   KEEPER_POLL    seconds between fetches (default 300)
#   KEEPER_MAX     seconds to run before exiting 0 with no stall (default 6600, under the 2-hour background limit)
#   KEEPER_SINCE   epoch seconds: idle time counts from this moment when it is later than the branch tip. Set it to the
#                  time of a nudge, so a nudged lane gets a full window before it is reported again.
#   KEEPER_STATUS  file that receives one status line per poll (optional)
# Exit: 0 no stall within KEEPER_MAX; 2 usage; 3 a branch stalled (named on stdout); 5 six fetches failed in a row.
# A STOP or USAGE-PAUSE file on origin/main means the lanes are paused on purpose: no stall is reported while it is there.
set -u
[ "$#" -gt 0 ] || { echo "usage: keeper-watch.sh <branch>:<stall-minutes> ..."; exit 2; }
root="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "keeper-watch: not in a git repo"; exit 2; }
gitdir="$(git -C "$root" rev-parse --absolute-git-dir)"
waitfile="$gitdir/lane-waiting"
poll="${KEEPER_POLL:-300}"
maxrun="${KEEPER_MAX:-6600}"
since="${KEEPER_SINCE:-0}"
status="${KEEPER_STATUS:-}"
branches=()
for spec in "$@"; do
  case "$spec" in *:*[0-9]) branches+=("${spec%%:*}") ;; *) echo "keeper-watch: bad spec '$spec' (want branch:minutes)"; exit 2 ;; esac
done
echo "$$" > "$waitfile"
trap '[ "$(cat "$waitfile" 2>/dev/null)" = "$$" ] && rm -f "$waitfile"' EXIT
start="$(date +%s)"
fails=0
while :; do
  if git -C "$root" fetch --quiet origin main "${branches[@]}" 2>/dev/null; then fails=0; else fails=$((fails + 1)); fi
  if [ "$fails" -ge 6 ]; then echo "keeper-watch: FETCH-FAILED six times in a row"; exit 5; fi
  now="$(date +%s)"
  paused=""
  git -C "$root" cat-file -e origin/main:.claude/STOP 2>/dev/null && paused="STOP"
  git -C "$root" cat-file -e origin/main:.claude/USAGE-PAUSE 2>/dev/null && paused="${paused:+$paused+}USAGE-PAUSE"
  line="$(date -u +%H:%M:%SZ)${paused:+ paused=$paused}"
  stalled=""
  for spec in "$@"; do
    b="${spec%%:*}"; lim="${spec##*:}"
    ct="$(git -C "$root" log -1 --format=%ct "origin/$b" 2>/dev/null)"; ct="${ct:-0}"
    [ "$since" -gt "$ct" ] && ct="$since"
    idle=$(( (now - ct) / 60 ))
    line="$line | $b idle ${idle}/${lim} min"
    if [ -z "$paused" ] && [ "$fails" -eq 0 ] && [ "$idle" -ge "$lim" ]; then stalled="$stalled $b"; fi
  done
  [ -n "$status" ] && echo "$line" > "$status"
  if [ -n "$stalled" ]; then
    echo "keeper-watch: STALL $line"
    for b in $stalled; do git -C "$root" log -1 --format="  $b tip: %h %cd %s" --date=format:%H:%M "origin/$b" | cut -c1-200; done
    exit 3
  fi
  if [ $((now - start)) -ge "$maxrun" ]; then echo "keeper-watch: OK $line"; exit 0; fi
  sleep "$poll"
done
