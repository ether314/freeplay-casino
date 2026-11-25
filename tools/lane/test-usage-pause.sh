#!/usr/bin/env bash
# Checks the usage pause (item 198): tools/lane/usage-pause.cjs (pause, status, resume) and the Stop hook's resume path in
# tools/lane-keepalive.sh. Each case runs in a new temporary repo, so the real .claude/USAGE-PAUSE is never touched.
# Usage: bash tools/lane/test-usage-pause.sh    (a few seconds; exits 1 on any failure)
cd "$(dirname "$0")/../.." || exit 2
repo="$(pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
fail=0
ok() { echo "PASS  $1"; }
bad() { echo "FAIL  $1"; fail=1; }
new_root() {
  local r="$tmp/$1"; mkdir -p "$r/.claude" "$r/tools/lane"
  cp "$repo/tools/lane/usage-pause.cjs" "$r/tools/lane/"; cp "$repo/tools/lane-keepalive.sh" "$r/tools/"
  (cd "$r" && git init -q .) >/dev/null 2>&1
  echo "$r"
}
write_pause() { printf '%s\n' "limit: $2" "stopped: $3" "reset: unknown" "restart: $4" > "$1/.claude/USAGE-PAUSE"; }
pause_cli() { CLAUDE_PROJECT_DIR="$1" node "$1/tools/lane/usage-pause.cjs" "${@:2}"; }

# script: not paused, then a five-hour pause before its restart time stays, then one after it is removed
r=$(new_root a)
pause_cli "$r" status >/dev/null && ok "status: not paused exits 0" || bad "status: not paused exits 0"
pause_cli "$r" pause --limit five-hour --stopped 2099-01-01T00:00:00Z >/dev/null && [ -f "$r/.claude/USAGE-PAUSE" ] && ok "pause writes the file" || bad "pause writes the file"
grep -q '^restart: 2099-01-01T05:00:00.000Z$' "$r/.claude/USAGE-PAUSE" && ok "restart is five hours after the stop" || bad "restart is five hours after the stop"
pause_cli "$r" resume >/dev/null; [ $? -eq 1 ] && [ -f "$r/.claude/USAGE-PAUSE" ] && ok "resume before the restart time keeps the pause" || bad "resume before the restart time keeps the pause"
write_pause "$r" five-hour 2000-01-01T00:00:00Z 2000-01-01T05:00:00Z
pause_cli "$r" resume >/dev/null && [ ! -f "$r/.claude/USAGE-PAUSE" ] && ok "resume after the restart time removes a five-hour pause" || bad "resume after the restart time removes a five-hour pause"

# script: a weekly pause is never removed by the script, even after its time
r=$(new_root b)
write_pause "$r" weekly 2000-01-01T00:00:00Z 2000-01-08T00:00:00Z
pause_cli "$r" resume >/dev/null; [ $? -eq 1 ] && [ -f "$r/.claude/USAGE-PAUSE" ] && ok "a weekly pause stays for the figure" || bad "a weekly pause stays for the figure"

# script: the owner's pause from another lane (no limit line) stays too
r=$(new_root c)
printf '%s\n' 'limit: owner request ("pause until after reset")' 'stopped: 2000-01-01T00:00:00Z' > "$r/.claude/USAGE-PAUSE"
pause_cli "$r" resume >/dev/null; [ $? -eq 1 ] && [ -f "$r/.claude/USAGE-PAUSE" ] && ok "a pause without a five-hour limit stays" || bad "a pause without a five-hour limit stays"

# script: a bad limit is refused
r=$(new_root d)
pause_cli "$r" pause --limit monthly >/dev/null 2>&1; [ $? -eq 2 ] && ok "an unknown limit is refused" || bad "an unknown limit is refused"

# hook: a five-hour pause past its restart time resumes, and the turn is told to commit the deletion
r=$(new_root e)
write_pause "$r" five-hour 2000-01-01T00:00:00Z 2000-01-01T05:00:00Z
out=$(CLAUDE_CODE_REMOTE=true CLAUDE_PROJECT_DIR="$r" bash "$r/tools/lane-keepalive.sh" < /dev/null)
case "$out" in *'"decision":"block"'*'usage window has reset'*) [ ! -f "$r/.claude/USAGE-PAUSE" ] && ok "hook resumes a five-hour pause past its restart time" || bad "hook resumes a five-hour pause past its restart time" ;; *) bad "hook resumes a five-hour pause past its restart time" ;; esac

# hook: a pause before its restart time ends the turn silently
r=$(new_root f)
write_pause "$r" five-hour 2000-01-01T00:00:00Z 2099-01-01T05:00:00Z
out=$(CLAUDE_CODE_REMOTE=true CLAUDE_PROJECT_DIR="$r" bash "$r/tools/lane-keepalive.sh" < /dev/null)
[ -z "$out" ] && [ -f "$r/.claude/USAGE-PAUSE" ] && ok "hook keeps a pause before its restart time silent" || bad "hook keeps a pause before its restart time silent"

# hook: a weekly pause past its time still ends the turn silently
r=$(new_root g)
write_pause "$r" weekly 2000-01-01T00:00:00Z 2000-01-08T00:00:00Z
out=$(CLAUDE_CODE_REMOTE=true CLAUDE_PROJECT_DIR="$r" bash "$r/tools/lane-keepalive.sh" < /dev/null)
[ -z "$out" ] && [ -f "$r/.claude/USAGE-PAUSE" ] && ok "hook keeps a weekly pause silent" || bad "hook keeps a weekly pause silent"

# hook: no pause, so the normal reason keeps the lane working
r=$(new_root h)
out=$(CLAUDE_CODE_REMOTE=true CLAUDE_PROJECT_DIR="$r" bash "$r/tools/lane-keepalive.sh" < /dev/null)
case "$out" in *'"decision":"block"'*'Keep working'*) ok "hook keeps the lane working with no pause" ;; *) bad "hook keeps the lane working with no pause" ;; esac

exit $fail
