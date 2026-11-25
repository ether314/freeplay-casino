#!/usr/bin/env bash
# Checks the usage-limit pause (see tools/lane/usage-pause.sh): the Stop hook keeps a paused lane paused until its window has
# reset, lifts a five-hour-only pause once its reset has passed, and never lifts a weekly pause. It runs the real hook against
# throwaway repos kept under .git/, so nothing here is committed. Run: bash tools/lane/usage-pause-check.sh (exits 1 on a failure).
set -u
tools="$(cd "$(dirname "$0")/.." && pwd)"
hook="$tools/lane-keepalive.sh"
pausetool="$tools/lane/usage-pause.sh"
work="$(git rev-parse --absolute-git-dir)/usage-pause-check"
rm -rf "$work"
mkdir -p "$work"
fails=0
count=0
now=$(date -u +%s)
iso() { date -u -d "@$1" +%Y-%m-%dT%H:%M:%SZ; }

repo() { # repo NAME: a fresh git repo with a .claude folder; prints its path
  local d="$work/$1"
  mkdir -p "$d/.claude"
  git -C "$d" init -q
  echo "$d"
}

run_hook() { # run_hook DIR: the hook's output for a cloud session at DIR
  CLAUDE_CODE_REMOTE=true CLAUDE_PROJECT_DIR="$1" bash "$hook" </dev/null
}

check() { # check NAME OK(yes|no) DETAIL
  count=$((count + 1))
  if [ "$2" = yes ]; then
    echo "ok    $1"
  else
    echo "FAIL  $1 ($3)"
    fails=$((fails + 1))
  fi
}

blocks() { case "$1" in *'"decision":"block"'*) return 0 ;; *) return 1 ;; esac; }

# 1. A five-hour pause whose reset has passed is lifted, and the lane keeps working.
d=$(repo past)
printf 'limit: five-hour\nstopped: %s\nreset: %s\n' "$(iso $((now - 21600)))" "$(iso $((now - 3600)))" > "$d/.claude/USAGE-PAUSE"
out=$(run_hook "$d")
if [ ! -e "$d/.claude/USAGE-PAUSE" ] && blocks "$out"; then ok=yes; else ok=no; fi
check "a five-hour pause after its reset is lifted, and the lane keeps working" "$ok" "$out"

# 2. A five-hour pause before its reset stays, and the turn may end.
d=$(repo before)
printf 'limit: five-hour\nstopped: %s\nreset: %s\n' "$(iso $((now - 3600)))" "$(iso $((now + 3600)))" > "$d/.claude/USAGE-PAUSE"
out=$(run_hook "$d")
if [ -e "$d/.claude/USAGE-PAUSE" ] && [ -z "$out" ]; then ok=yes; else ok=no; fi
check "a five-hour pause before its reset stays, and the turn may end" "$ok" "$out"

# 3. A pause that also names the weekly limit is never lifted here, even after the five-hour reset.
d=$(repo weekly-too)
printf 'limit: five-hour weekly\nstopped: %s\nreset: %s\n' "$(iso $((now - 21600)))" "$(iso $((now - 3600)))" > "$d/.claude/USAGE-PAUSE"
out=$(run_hook "$d")
if [ -e "$d/.claude/USAGE-PAUSE" ] && [ -z "$out" ]; then ok=yes; else ok=no; fi
check "a pause that names the weekly limit stays, even after the five-hour reset" "$ok" "$out"

# 4. A weekly-only pause stays.
d=$(repo weekly)
printf 'limit: weekly\nstopped: %s\nreset: %s\n' "$(iso $((now - 21600)))" "$(iso $((now - 3600)))" > "$d/.claude/USAGE-PAUSE"
out=$(run_hook "$d")
if [ -e "$d/.claude/USAGE-PAUSE" ] && [ -z "$out" ]; then ok=yes; else ok=no; fi
check "a weekly-only pause stays" "$ok" "$out"

# 5. A five-hour pause with no known reset is lifted five hours after it stopped.
d=$(repo unknown-old)
printf 'limit: five-hour\nstopped: %s\nreset: unknown\n' "$(iso $((now - 21600)))" > "$d/.claude/USAGE-PAUSE"
out=$(run_hook "$d")
if [ ! -e "$d/.claude/USAGE-PAUSE" ] && blocks "$out"; then ok=yes; else ok=no; fi
check "a five-hour pause with an unknown reset is lifted five hours after it stopped" "$ok" "$out"

# 6. The same with a stop only an hour ago stays.
d=$(repo unknown-new)
printf 'limit: five-hour\nstopped: %s\nreset: unknown\n' "$(iso $((now - 3600)))" > "$d/.claude/USAGE-PAUSE"
out=$(run_hook "$d")
if [ -e "$d/.claude/USAGE-PAUSE" ] && [ -z "$out" ]; then ok=yes; else ok=no; fi
check "a five-hour pause with an unknown reset, stopped an hour ago, stays" "$ok" "$out"

# 7. The off switch still wins: with STOP present, nothing is lifted or blocked.
d=$(repo stop)
printf 'limit: five-hour\nstopped: %s\nreset: %s\n' "$(iso $((now - 21600)))" "$(iso $((now - 3600)))" > "$d/.claude/USAGE-PAUSE"
touch "$d/.claude/STOP"
out=$(run_hook "$d")
if [ -e "$d/.claude/USAGE-PAUSE" ] && [ -z "$out" ]; then ok=yes; else ok=no; fi
check "the off switch wins over a lifted pause" "$ok" "$out"

# 8. With no pause at all, the lane is kept working (unchanged behaviour).
d=$(repo none)
out=$(run_hook "$d")
if blocks "$out"; then ok=yes; else ok=no; fi
check "with no pause, the lane is kept working" "$ok" "$out"

# 9. The pause tool writes a five-hour reset from the stop time.
d=$(repo writer)
(cd "$d" && bash "$pausetool" pause five-hour >/dev/null)
stopped=$(sed -n 's/^stopped: //p' "$d/.claude/USAGE-PAUSE")
reset=$(sed -n 's/^reset: //p' "$d/.claude/USAGE-PAUSE")
gap=$(( $(date -u -d "$reset" +%s) - $(date -u -d "$stopped" +%s) ))
if [ "$gap" -eq 18000 ] && head -1 "$d/.claude/USAGE-PAUSE" | grep -q '^limit: five-hour$'; then ok=yes; else ok=no; fi
check "the pause tool sets the reset five hours after the stop" "$ok" "gap ${gap}s"

# 10. The pause tool takes an explicit reset time, and refuses a limit or a reset it cannot read.
d=$(repo explicit)
(cd "$d" && bash "$pausetool" pause weekly 2030-01-01T00:00:00Z >/dev/null)
if grep -qx 'reset: 2030-01-01T00:00:00Z' "$d/.claude/USAGE-PAUSE"; then ok=yes; else ok=no; fi
check "the pause tool keeps an explicit reset time" "$ok" ""
(cd "$d" && bash "$pausetool" pause nonsense >/dev/null 2>&1); bad_limit=$?
(cd "$d" && bash "$pausetool" pause five-hour "tomorrow 3pm" >/dev/null 2>&1); bad_reset=$?
if [ "$bad_limit" -ne 0 ] && [ "$bad_reset" -ne 0 ]; then ok=yes; else ok=no; fi
check "the pause tool refuses an unknown limit and an unreadable reset time" "$ok" "exit $bad_limit and $bad_reset"

# 11. A pause that was committed (shipped to main) is staged for removal when it is lifted, so the next commit carries it.
d=$(repo committed)
printf 'limit: five-hour\nstopped: %s\nreset: %s\n' "$(iso $((now - 21600)))" "$(iso $((now - 3600)))" > "$d/.claude/USAGE-PAUSE"
git -C "$d" add .claude/USAGE-PAUSE
git -C "$d" -c user.email=check@example.invalid -c user.name=check commit -qm pause
run_hook "$d" >/dev/null
staged=$(git -C "$d" diff --cached --name-only)
if [ ! -e "$d/.claude/USAGE-PAUSE" ] && echo "$staged" | grep -qx '.claude/USAGE-PAUSE'; then ok=yes; else ok=no; fi
check "a committed pause that is lifted has its removal staged" "$ok" "staged: $staged"

echo ""
echo "$((count - fails)) of $count checks passed."
[ "$fails" -eq 0 ]
