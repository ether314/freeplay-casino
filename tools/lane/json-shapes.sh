#!/usr/bin/env bash
# queue 255 (2): run each cheap JSON mode of the art gate once, parse its output and check the schema marker (art-gate/1).
# Exit 1 if any output is not JSON or carries no schema. A mode's own exit code (a board finding is exit 1) is reported, not judged.
# With --covers it also runs the covers verdict (about 2.5 minutes: run it in the background). queue 256 (1)
set -u
cd "$(dirname "$0")/../.." || exit 1
fail=0
n=0
shape() {
  n=$((n + 1))
  name=$1; shift
  out=$("$@" 2>/dev/null); code=$?
  # queue 257 (3): a tree field, when present, is "clean tree" or a dirty-tree line, so a dirty verdict is never read as clean
  if printf '%s' "$out" | python3 -c 'import json, re, sys; d = json.loads(sys.stdin.read()); assert d.get("schema") == "art-gate/1"; t = d.get("tree"); assert t is None or re.match(r"^(clean tree|dirty tree, [0-9]+ changed paths)$", t)' 2>/dev/null; then
    echo "$name  exit $code  ok (schema art-gate/1)"
  else
    echo "$name  exit $code  BAD shape (not JSON, or no schema)"; fail=1
  fi
}
shape selftest-only bash tools/lane/art-checks.sh --selftest-only --json
shape board-check python3 tools/assets/board-panels.py --check --json
shape board-explain python3 tools/assets/board-panels.py --explain .bb-board --json
# the covers shape runs the covers gate, which runs this script again: ART_IN_SHAPES stops that from nesting (queue 257 (1) fix)
if [ "${1:-}" = "--covers" ] && [ -z "${ART_IN_SHAPES:-}" ]; then ART_IN_SHAPES=1 shape covers-json bash tools/lane/art-checks.sh --covers --json; fi
echo "json-shapes: $([ "$fail" -eq 0 ] && echo "$n shapes ok" || echo FAILED)"
exit "$fail"
