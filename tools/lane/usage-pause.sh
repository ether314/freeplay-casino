#!/usr/bin/env bash
# Usage-limit pause for the lanes (see "Usage limits: stop at 98%" in docs/lanes/README.md).
#
#   tools/lane/usage-pause.sh pause five-hour            write .claude/USAGE-PAUSE; reset = stopped + 5 hours
#   tools/lane/usage-pause.sh pause five-hour weekly     the same, for both limits (weekly is never lifted automatically)
#   tools/lane/usage-pause.sh pause weekly 2026-11-30T09:00:00Z
#                                                        an explicit reset time (ISO 8601, UTC); the display's time, if known
#   tools/lane/usage-pause.sh lift FILE                  remove FILE when it names only the five-hour limit and its reset has
#                                                        passed (exit 0 if removed, 1 if it stays). The Stop hook calls this.
#
# The pause file has three lines:
#   limit: five-hour            (or: weekly, or: five-hour weekly)
#   stopped: 2026-11-25T01:00:00Z
#   reset: 2026-11-25T06:00:00Z (or: reset: unknown; then the reset is five hours after `stopped`)
#
# A five-hour window resets on its own, so a pause that names only the five-hour limit is lifted by the Stop hook as soon as
# its reset time has passed. A pause that names the weekly limit stays until a person or a session deletes the file after
# reading both usage figures.
set -u

WINDOW=18000 # five hours, in seconds

root_dir() {
  git rev-parse --show-toplevel 2>/dev/null || pwd
}

# Epoch seconds for an ISO 8601 UTC time such as 2026-11-30T09:00:00Z, or nothing and a failing exit for anything else.
# GNU date also reads words such as "tomorrow 3pm"; those are refused, since the reset has to be exact.
epoch_of() {
  case "$1" in
    [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z) date -u -d "$1" +%s 2>/dev/null ;;
    *) return 1 ;;
  esac
}

iso_of_epoch() {
  date -u -d "@$1" +%Y-%m-%dT%H:%M:%SZ
}

field() { # field NAME FILE: the value after "NAME: " on its line, or nothing
  sed -n "s/^$1: //p" "$2" | head -1
}

pause() {
  local limits="${1:-}"
  case "$limits" in
    five-hour | weekly | "five-hour weekly") ;;
    *)
      echo "usage: usage-pause.sh pause {five-hour|weekly|'five-hour weekly'} [reset-time]" >&2
      return 2
      ;;
  esac
  local now stopped reset
  now=$(date -u +%s)
  stopped=$(iso_of_epoch "$now")
  if [ -n "${2:-}" ]; then
    reset=$(epoch_of "$2") || {
      echo "the reset time is not ISO 8601 UTC (for example 2026-11-30T09:00:00Z): $2" >&2
      return 2
    }
    reset=$(iso_of_epoch "$reset")
  else
    reset=$(iso_of_epoch $((now + WINDOW)))
  fi
  local file
  file="$(root_dir)/.claude/USAGE-PAUSE"
  mkdir -p "$(dirname "$file")"
  printf 'limit: %s\nstopped: %s\nreset: %s\n' "$limits" "$stopped" "$reset" > "$file"
  echo "wrote $file"
  echo "schedule the restart with send_later at: $reset"
}

lift() {
  local file="${1:-}"
  [ -n "$file" ] && [ -f "$file" ] || return 1
  local limits reset stopped reset_epoch now
  limits=$(field limit "$file")
  # Only a pause that names the five-hour limit alone is lifted here; a weekly limit needs a person or a session to read it.
  [ "$limits" = "five-hour" ] || return 1
  reset=$(field reset "$file")
  if [ -z "$reset" ] || [ "$reset" = unknown ]; then
    stopped=$(field stopped "$file")
    [ -n "$stopped" ] || return 1
    reset_epoch=$(epoch_of "$stopped") || return 1
    reset_epoch=$((reset_epoch + WINDOW))
  else
    reset_epoch=$(epoch_of "$reset") || return 1
  fi
  now=$(date -u +%s)
  [ "$now" -ge "$reset_epoch" ] || return 1
  rm -f "$file"
  # If the file was committed (the pause is shipped to main), stage its removal so the lane's next commit carries it.
  git -C "$(dirname "$(dirname "$file")")" rm -q --cached --ignore-unmatch .claude/USAGE-PAUSE >/dev/null 2>&1 || true
  return 0
}

case "${1:-}" in
  pause) shift; pause "$@" ;;
  lift) shift; lift "$@" ;;
  *)
    echo "usage: usage-pause.sh pause {five-hour|weekly|'five-hour weekly'} [reset-time] | lift FILE" >&2
    exit 2
    ;;
esac
