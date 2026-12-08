#!/usr/bin/env bash
# Runs copies-list.py --check on the reports named in docs/lanes/art-reports.txt (queue 613 item 2). Exits 0 when the committed
# docs/lanes/art-copies.json matches a fresh regeneration and no copy lacks a current reading; 1 otherwise. Run it from anywhere.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
mapfile -t REPORTS < <(grep -v '^#' docs/lanes/art-reports.txt | grep -v '^[[:space:]]*$')
python3 tools/assets/copies-list.py docs/lanes/art-copies.md "${REPORTS[@]}" --since f37133765 --check
