#!/usr/bin/env bash
# A new board (any css/ rule with a `.xx-board` class that paints the flat panel) must be in the list before a push:
# run `python3 tools/assets/board-panels.py --write` and log it in docs/lanes/cross-lane.md. This is the gate's most frequent failure.
# The art lane's eight model checks (near-lossless-copies joined at queue 573 item 139) and the backdrop box verify (queue 573 item 138; queue 573 item 109; the phone logo check joined at item 114, the sideways SPIN bar check at item 129, the sideways logo check at item 128, the backdrop ladders at item 133). Run it after any change to a `srcset` ladder or band table in js/games/slots.js or
# js/lobby.js, and after any new copy under assets/symbols-3d/webp/ (every generator chooses from the copies on disk, so a new copy can change
# all of them, not only the one for the page it was made for: item 102's 304 copies left the lobby block stale for one merge).
#   bash tools/lane/art-checks.sh        # about ten minutes (run it in the background); exits 0 when all eight pass, 1 when any fails (each one's own exit code is printed)
#   bash tools/lane/art-checks.sh --blocks [FILE] # the --quick gate with a time per block (queue 232 (2)); FILE keeps the table too (queue 233 (2)), then its exit code
#   bash tools/lane/art-checks.sh --covers # only the cover blocks (queue 229 (2)), about two and a half minutes
#   bash tools/lane/art-checks.sh --quick  # the gate without the two tile sweeps (queue 204 item 2), about five minutes
#   bash tools/lane/art-checks.sh --all  # also face-bands and tablet-face-bands (queue 573 item 131: the desktop SPIN, sheen, coin and logo bands; about seven minutes each, so about twenty-five in all)
# tile-sweep-all (queue 202 item 1) runs the lobby tile sweep in all three rules at the SWEEP_FLOOR dB floor (default 38).
# Not called by ship.cjs: it needs Pillow and numpy, and the smoke test is the push gate.
set -u
# queue 253 (2): --covers --json sends the progress lines to a log file, so stdout carries only the JSON object
if [ "${1:-}" = "--covers" ] && [ "${2:-}" = "--json" ]; then ART_LOG=$(mktemp); exec 3>&1 1>"$ART_LOG"; echo "progress log: $ART_LOG" >&2; fi
# --selftest-only (queue 243 (2)): just the owner-less refusal test from queue 242 (3), about a second, for a session that edits the board list.
if [ "${1:-}" = "--selftest-only" ]; then
  # queue 247 (2): run from the repo root; anywhere else the paths below do not exist
  [ -f tools/assets/board-panels.py ] || { echo "--selftest-only must run from the repo root (no tools/assets/board-panels.py here)"; exit 1; }
  st_out=$(python3 tools/assets/board-panels.py --selftest 2>&1); st_code=$?
  st_line=$(printf '%s\n' "$st_out" | grep -E '^SELFTEST' | tail -1)
  if [ "${2:-}" = "--json" ]; then  # queue 250 (3): one JSON line, so a script reads the result without parsing the sentence
    printf '%s' "$st_line" | ST_CODE="$st_code" python3 -c 'import json, os, sys; print(json.dumps({"exit": int(os.environ["ST_CODE"]), "ok": os.environ["ST_CODE"] == "0", "line": sys.stdin.read().strip(), "schema": "art-gate/1"}, sort_keys=True))'
  else
    echo "art-checks --selftest-only (queue 248 (2)): the owner-less refusal test, run alone"
    printf '%s\n' "$st_line"
  fi
  exit "$st_code"
fi
# --blocks (queue 232 (2)): the --quick gate with a time per block (the gap since each block's line printed), then the gate's own exit code.
if [ "${1:-}" = "--blocks" ]; then
  art_dirty=$(git status --porcelain | wc -l)
  if [ "$art_dirty" -ne 0 ]; then echo "--blocks refuses a dirty tree ($art_dirty changed paths): commit or stash first, so the verdict describes committed code (queue 239 (1))"; exit 2; fi
  art_boards=$(python3 tools/assets/board-panels.py --check 2>/dev/null | grep '^RESULT board-panels' | tail -1 | sed 's/^RESULT board-panels: //' | cut -c1-120)
  # queue 251 (1): --blocks [FILE] [--json]; the verdict is one JSON object with --json (ART_JSON)
  art_file=/dev/null; art_json=""
  for a in "${@:2}"; do if [ "$a" = "--json" ]; then art_json=1; else art_file="$a"; fi; done
  # queue 252 (1): the gate's own exit reaches the filter as a GATE_EXIT line, and the filter writes it to art_exit for the shell's exit
  art_exit=$(mktemp)
  { bash "$0" --quick 2>&1; echo "GATE_EXIT $?"; } | ART_EXIT_FILE="$art_exit" ART_JSON="$art_json" ART_BOARDS="$art_boards" ART_DIRTY="$art_dirty" python3 -u -c "
import json, os, re, sys, time
gate_exit = None
OUT = sys.stderr if os.environ.get('ART_JSON') else sys.stdout  # queue 254 (1): with --json only the verdict object reaches stdout
def board_nums(text):
    # queue 253 (1): the board count and findings as integers (null when the board list was not read)
    m = re.search(r'(\d+) boards', text)
    f = re.search(r'(\d+) finding', text)
    return (int(m.group(1)) if m else None, int(f.group(1)) if f else None)
t = prev = time.time()
rows = []
verdicts = []
table = []
for line in sys.stdin:
    now = time.time()
    gap = now - prev
    text = line.rstrip()
    gm = re.match(r'GATE_EXIT (\d+)$', text)
    if gm:
        gate_exit = int(gm.group(1))
        continue
    table.append('%7.1f  %s%s' % (gap, text[:150], ' [cut at 150]' if len(text) > 150 else ''))
    if re.search(r'\\bexit \\d+\\b', text):
        verdicts.append(text[:150])
        rows.append((gap, text.split()[0]))
    prev = now
total = time.time() - t
bad = [v for v in verdicts if not re.search(r'\\bexit 0\\b', v)]
def owner_of(name):
    # queue 241 (1): the lane that owns a block, from where its script lives (tools/assets is art's, tools/playtest is shared)
    for d, who in (('tools/assets', 'art'), ('tools/playtest', 'shared'), ('tools/lane', 'shared')):
        if os.path.isdir(d) and any(f.startswith(name + '.') and f.endswith(('.py', '.cjs', '.mjs', '.js', '.sh')) for f in os.listdir(d)):
            return who
    return 'unknown'

slow = sorted(rows, reverse=True)[:3]
boards = os.environ.get('ART_BOARDS', '') or 'board list not read'
# queue 243 (3): the verdict says whether the owner-less refusal still holds (the selftest-owner-less line of the gate)
st = [v for v in verdicts if v.startswith('selftest-owner-less')]
st_state = 'ok' if st and re.search(r'\\bexit 0\\b', st[0]) else ('FAILED' if st else 'not run')
boards += ', selftest ' + st_state
tree ='clean tree' if os.environ.get('ART_DIRTY', '0') == '0' else 'dirty tree, ' + os.environ.get('ART_DIRTY', '?') + ' changed paths'
if os.environ.get('ART_JSON'):
    print(json.dumps({'blocks': len(verdicts), 'not_at_exit_0': len(bad), 'total_s': round(total, 1), 'tree': tree, 'boards': board_nums(os.environ.get('ART_BOARDS', ''))[0], 'findings': board_nums(os.environ.get('ART_BOARDS', ''))[1], 'selftest': st_state, 'slowest': [n for g, n in slow], 'gate_exit': gate_exit, 'schema': 'art-gate/1'}, sort_keys=True), flush=True)
else:
    print('VERDICT %d blocks, %d not at exit 0, TOTAL %.1f s, %s, %s; slowest: %s' % (len(verdicts), len(bad), total, tree, boards, ', '.join('%s %.1f s (%s)' % (n, g, owner_of(n)) for g, n in slow)), flush=True)
print('VERDICT LINES', flush=True, file=OUT)
for v in verdicts:
    print(v, flush=True, file=OUT)
print('TABLE (time since the previous line, then the line; [cut at 150] marks a shortened line)', flush=True, file=OUT)
for row in table:
    print(row, flush=True, file=OUT)
open(os.environ['ART_EXIT_FILE'], 'w').write(str(gate_exit if gate_exit is not None else 1))
" | tee "$art_file"
  art_code=$(cat "$art_exit"); rm -f "$art_exit"
  exit "$art_code"
fi
cd "$(git rev-parse --show-toplevel)" || exit 2
rc=0
checks="reel-bands lobby-centre-bands tablet-reel-bands logo-phone-bands spin-side-bar-copies logo-side-bands backdrop-ladders near-lossless-copies packrip-thumbs hosting-png-ignore track-turf-light pitch-backdrop table-pool-green board-panels"
# board-panels joined at queue 573 item 165 (the puzzle-board texture list in css/scene.css equals the boards the game stylesheets paint; about a second)
# table-pool-green joined at queue 573 item 163 (the table masters keep their green light pool; about a second)
# pitch-backdrop joined at queue 573 item 161 as pitch-turf-lift, and replaced it at queue item 17 (2026-12-15: the Penalty pitch is drawn by tools/assets/pitch-backdrop.py; --check says the masters equal the script's output and the two webp copies read 41.5 dB or better; about five seconds)
# track-turf-light joined at queue 573 item 159 (the Horse Race turf masters carry their mown bands and the two webp copies match them; about a second)
# hosting-png-ignore joined at queue 573 item 154 (firebase.json ignores the master PNGs under assets/*/ and no page code names one; about a second)
# packrip-thumbs joined at queue 573 item 150 (the set rack chips' 24, 48 and 72 px copies, about 10 seconds); rerun `python3 tools/assets/packrip-thumbs.py --write` after a new set or pack picture
[ "${1:-}" = "--all" ] && checks="$checks face-bands tablet-face-bands"
[ "${1:-}" = "--covers" ] && checks=""
if [ "${1:-}" = "--covers" ]; then  # queue 240 (3): a cover-only change still sees a missing board (the full gate runs it in the check list)
out=$(python3 tools/assets/board-panels.py --check 2>&1); code=$?
printf '%-22s exit %s  %s\n' "board-panels" "$code" "$(printf '%s\n' "$out" | grep -E '^RESULT' | tail -1 | cut -c1-150)"
[ "$code" -eq 0 ] || { rc=1; printf '%s\n' "$out" | grep -vE '^    |^#' | head -6; }
fi
if [ "${1:-}" != "--covers" ]; then  # --covers (queue 229 (2)): only the cover blocks below run
# the measured boxes the backdrop ladders are read against must still be what the pages draw (queue 573 item 138; about 35 seconds)
out=$(VERIFY=1 node tools/playtest/backdrop-boxes.cjs 2>&1); code=$?
printf '%-22s exit %s  %s\n' "backdrop-boxes" "$code" "$(printf '%s\n' "$out" | grep -E '^RESULT' | tail -1 | cut -c1-150)"
[ "$code" -eq 0 ] || { rc=1; printf '%s\n' "$out" | grep -E '^(STALE|GREW|fix:)' | head -8; }
# no two different games draw the same lobby picture (queue 573 item 170; about 10 seconds)
out=$(node tools/playtest/tile-dupes.cjs 2>&1); code=$?
printf '%-22s exit %s  %s\n' "tile-dupes" "$code" "$(printf '%s\n' "$out" | grep -E '^RESULT' | tail -1 | cut -c1-150)"
[ "$code" -eq 0 ] || { rc=1; printf '%s\n' "$out" | grep -E '^(SHARED|page errors|only)' | head -8; }
# the Horse Race lane is no wider than the 528 px its backdrop ladder is read at (queue 573 item 172; about 15 seconds)
out=$(node tools/playtest/track-lane-width.cjs 2>&1); code=$?
printf '%-22s exit %s  %s\n' "track-lane-width" "$code" "$(printf '%s\n' "$out" | grep -E '^RESULT' | tail -1 | cut -c1-150)"
[ "$code" -eq 0 ] || { rc=1; printf '%s\n' "$out" | head -6; }
# --quick skips the two tile sweeps (queue 204 item 2): the rest of the gate runs in about five minutes
if [ "${1:-}" = "--quick" ] || [ "${1:-}" = "--covers" ]; then echo "tile-sweep-all skipped (--quick)"; echo "tile-sweep-full skipped (--quick)"; else
# the live lobby tiles against their masters, every rule (queue 202 item 1; about eighteen minutes: run it in the background). SWEEP_FLOOR sets the dB floor (default 38);
# a floor of 42 is the control that must exit 1.
out=$(node tools/playtest/tile-sweep.cjs --all --strict --floor "${SWEEP_FLOOR:-38}" 2>&1); code=$?
printf '%-22s exit %s  %s\n' "tile-sweep-all" "$code" "$(printf '%s\n' "$out" | grep -E '^(base|phone|band)' | tr '\n' ' ' | cut -c1-150)"
# one line of row totals per rule, so the family table can be checked by eye (queue 203 item 1)
printf '%s\n' "$out" | awk -F'\t' '$1=="base"||$1=="phone"||$1=="band"{t[$1]=$3} END{printf "sweep rows: base %s, phone %s, band %s\n", t["base"]+0, t["phone"]+0, t["band"]+0}'
[ "$code" -eq 0 ] || { rc=1; printf '%s\n' "$out" | head -8; }
# the wide families (pusher, pegs, marbles, stadium, gem stack, lucky): the full picture cut to 600 px against its master (queue 204 item 1; about three minutes)
out=$(node tools/playtest/tile-sweep.cjs --full --strict --floor "${SWEEP_FLOOR:-38}" 2>&1); code=$?
printf '%-22s exit %s  %s\n' "tile-sweep-full" "$code" "$(printf '%s\n' "$out" | tail -1 | cut -c1-150)"
[ "$code" -eq 0 ] || { rc=1; printf '%s\n' "$out" | grep -E '^full' | head -4; }
fi
fi  # end of the non-cover blocks (--covers runs only the cover blocks below)
# dice-covers (queue 211 item 3, informational): the shipped Dice Roll cover against its own 680 by 416 master, built in a temp directory (never written into the repo), read with the same-resampler check at 138 by 84 css at DPR 2 and 3. It exits 0 and does not gate until the floor (42 dB) is met (docs/lanes/art.md, queue 209 and 210).
dice_tmp=$(mktemp -d)
out=$(python3 -I - "$dice_tmp" <<'PYEOF' 2>&1
import importlib.util, subprocess, sys, os
tmp = sys.argv[1]
spec = importlib.util.spec_from_file_location('dc', 'tools/assets/dice-covers.py')
dc = importlib.util.module_from_spec(spec); spec.loader.exec_module(dc)
dc.MASTER_DIR = tmp
dc.build('dice')
master = os.path.join(tmp, 'master-dice.png')
vals = []
for d in ('2', '3'):
    o = subprocess.run([sys.executable, '-I', 'tools/playtest/lanczos-render-check.py', 'assets/dice/cover-dice.webp', master, '138', '84', d], capture_output=True, text=True).stdout
    vals.append(o.rsplit(': ', 1)[-1].strip())
print('RESULT dice-covers (informational, floor 42 dB): Dice Roll at 138 by 84 css, DPR 2 ' + vals[0] + ', DPR 3 ' + vals[1])
PYEOF
)
code=$?
rm -rf "$dice_tmp"
printf '%-22s exit %s  %s\n' "dice-covers" "$code" "$(printf '%s\n' "$out" | grep -E '^RESULT' | tail -1 | cut -c1-150)"
[ "$code" -eq 0 ] || { printf '%s\n' "$out" | tail -4; }
# table-covers (queue 214 item 1, informational): the shipped Mines table cover against a rebuild of its committed capture (tools/assets/captures/mines.png), built in a temp directory and read with the same-resampler check at 170 by 104 css at DPR 2 and 3. It exits 0 and gates nothing.
mines_tmp=$(mktemp -d)
out=$(python3 -I - "$mines_tmp" <<'PYEOF' 2>&1
import importlib.util, subprocess, sys, os
from PIL import Image
tmp = sys.argv[1]
spec = importlib.util.spec_from_file_location('tc', 'tools/assets/table-covers.py')
tc = importlib.util.module_from_spec(spec); spec.loader.exec_module(tc)
ref = os.path.join(tmp, 'mines-ref.png')
tc.build('mines', Image.open('tools/assets/captures/mines.png').convert('RGB')).save(ref)
vals = []
for d in ('2', '3'):
    o = subprocess.run([sys.executable, '-I', 'tools/playtest/lanczos-render-check.py', 'assets/tables/cover-mines.webp', ref, '170', '104', d], capture_output=True, text=True).stdout
    vals.append(o.rsplit(': ', 1)[-1].strip())
print('RESULT table-covers (informational): Mines at 170 by 104 css, DPR 2 ' + vals[0] + ', DPR 3 ' + vals[1])
PYEOF
)
code=$?
rm -rf "$mines_tmp"
printf '%-22s exit %s  %s\n' "table-covers" "$code" "$(printf '%s\n' "$out" | grep -E '^RESULT' | tail -1 | cut -c1-150)"
[ "$code" -eq 0 ] || { printf '%s\n' "$out" | tail -4; }
# first-paint-covers (queue 218 item 1, informational): each first-paint table cover (Roulette, Plinko, Walk) read against its own decoded file after a sharp-YUV re-encode (the round trip). The floor is 40 dB; it gates nothing.
fp_tmp=$(mktemp -d)
out=$(python3 -I - "$fp_tmp" <<'PYEOF' 2>&1
import subprocess, sys, os
from PIL import Image
tmp = sys.argv[1]
res = []
for g in ('roulette', 'plinko', 'walk'):
    dec = os.path.join(tmp, g + '.png'); enc = os.path.join(tmp, g + '.webp')
    Image.open('assets/tables/cover-%s.webp' % g).convert('RGB').save(dec)
    subprocess.run(['cwebp', '-q', '92', '-sharp_yuv', '-m', '6', '-quiet', dec, '-o', enc], check=True)
    vals = []
    for d in ('2', '3'):
        o = subprocess.run([sys.executable, '-I', 'tools/playtest/lanczos-render-check.py', enc, dec, '170', '104', d], capture_output=True, text=True).stdout
        vals.append(o.rsplit(': ', 1)[-1].strip().replace(' dB', ''))
    res.append('%s %s/%s' % (g, vals[0], vals[1]))
print('RESULT first-paint-covers (informational, round-trip floor 40 dB, DPR 2/3): ' + ', '.join(res))
PYEOF
)
code=$?
rm -rf "$fp_tmp"
printf '%-22s exit %s  %s\n' "first-paint-covers" "$code" "$(printf '%s\n' "$out" | grep -E '^RESULT' | tail -1 | cut -c1-150)"
[ "$code" -eq 0 ] || { printf '%s\n' "$out" | tail -4; }
# lobby-cover-boxes (queue 222 item 2, informational): the lobby's covers drawn wider than their image at 390 px, at device scale 2 and 3 (about a minute each). It gates nothing; the owner's decision is in REVIEW.md.
for dpr in 2 3; do
  out=$(WIDTHS=390 DPR=$dpr NODE_PATH=$(npm root -g) timeout 300 node tools/playtest/lobby-cover-boxes.cjs 2>&1); code=$?
  line=$(printf '%s\n' "$out" | tail -1 | python3 -c "import json,sys; d=json.loads(sys.stdin.read())['390']; print('390 px at DPR $dpr: table %d of %d upscaled, dice %d of %d' % (d['byFamily'].get('table',{}).get('upscaled',0), d['byFamily'].get('table',{}).get('n',0), d['byFamily'].get('dice',{}).get('upscaled',0), d['byFamily'].get('dice',{}).get('n',0)))" 2>/dev/null)
  printf '%-22s exit %s  RESULT %s\n' "lobby-cover-boxes" "$code" "${line:-probe output not read}"
  # floor (queue 223 (2)): at 2x no phone cover may upscale; a rise above 0 fails the gate (a control: LCB_MOCK_UPSCALED=1 must fail)
  if [ "$dpr" = "2" ]; then
    n2=$(printf '%s\n' "$out" | tail -1 | python3 -c "import json,sys; d=json.loads(sys.stdin.read())['390']['byFamily']; print(d.get('table',{}).get('upscaled',0)+d.get('dice',{}).get('upscaled',0))" 2>/dev/null)
    [ -n "${LCB_MOCK_UPSCALED:-}" ] && n2=$LCB_MOCK_UPSCALED
    if [ -z "$n2" ] || [ "$n2" -gt 0 ]; then echo "lobby-cover-boxes FLOOR: $n2 phone covers upscale at 2x (floor 0)"; rc=1; fi
  fi
  [ "$code" -eq 0 ] || { rc=1; printf '%s\n' "$out" | tail -3; }
done
# desktop floor (queue 224 (1)): at 1280 px and DPR 2, no more covers may upscale than the current 3 (Roulette, Plinko, Blackjack). A rise above 3 fails the gate; LCB_MOCK_DESKTOP=4 is the control.
dt_out=$(WIDTHS=1280 DPR=2 NODE_PATH=$(npm root -g) timeout 300 node tools/playtest/lobby-cover-boxes.cjs 2>&1); dt_code=$?
dt_n=$(printf '%s\n' "$dt_out" | tail -1 | python3 -c "import json,sys; d=json.loads(sys.stdin.read())['1280']; print(d['upscaledAt3x'])" 2>/dev/null)
[ -n "${LCB_MOCK_DESKTOP:-}" ] && dt_n=$LCB_MOCK_DESKTOP
printf '%-22s exit %s  RESULT 1280 px at DPR 2: %s upscaled (floor 3)\n' "lobby-desktop-floor" "$dt_code" "${dt_n:-unread}"
if [ "$dt_code" -ne 0 ] || [ -z "$dt_n" ] || [ "$dt_n" -gt 3 ]; then echo "lobby-desktop-floor FLOOR: ${dt_n:-unread} covers upscale at 1280 px, DPR 2 (floor 3)"; rc=1; fi
# 1920 px per family at DPR 2 (queue 226 (1), informational): the wide-desktop count by family, for the record. It gates nothing.
w19_out=$(WIDTHS=1920 DPR=2 NODE_PATH=$(npm root -g) timeout 300 node tools/playtest/lobby-cover-boxes.cjs 2>&1); w19_code=$?
w19_line=$(printf '%s\n' "$w19_out" | tail -1 | python3 -c "import json,sys; d=json.loads(sys.stdin.read())['1920']['byFamily']; print('1920 px at DPR 2: ' + ', '.join('%s %d of %d upscaled' % (k, d[k]['upscaled'], d[k]['n']) for k in ('table', 'dice', 'other') if k in d))" 2>/dev/null)
printf '%-22s exit %s  RESULT %s\n' "lobby-cover-boxes-1920" "$w19_code" "${w19_line:-probe output not read}"
# 320 px per family at DPR 2 (queue 227 (1), informational): the narrowest phone, for the record. It gates nothing.
w32_out=$(WIDTHS=320 DPR=2 NODE_PATH=$(npm root -g) timeout 300 node tools/playtest/lobby-cover-boxes.cjs 2>&1); w32_code=$?
w32_line=$(printf '%s\n' "$w32_out" | tail -1 | python3 -c "import json,sys; d=json.loads(sys.stdin.read())['320']['byFamily']; print('320 px at DPR 2: ' + ', '.join('%s %d of %d upscaled' % (k, d[k]['upscaled'], d[k]['n']) for k in ('table', 'dice', 'other') if k in d))" 2>/dev/null)
printf '%-22s exit %s  RESULT %s\n' "lobby-cover-boxes-320" "$w32_code" "${w32_line:-probe output not read}"
# 1920 px per family at DPR 3 (queue 228 (1), informational): the wide desktop at the denser density, for the record. It gates nothing.
w193_out=$(WIDTHS=1920 DPR=3 NODE_PATH=$(npm root -g) timeout 300 node tools/playtest/lobby-cover-boxes.cjs 2>&1); w193_code=$?
w193_line=$(printf '%s\n' "$w193_out" | tail -1 | python3 -c "import json,sys; d=json.loads(sys.stdin.read())['1920']['byFamily']; print('1920 px at DPR 3: ' + ', '.join('%s %d of %d upscaled' % (k, d[k]['upscaled'], d[k]['n']) for k in ('table', 'dice', 'other') if k in d))" 2>/dev/null)
printf '%-22s exit %s  RESULT %s\n' "lobby-cover-boxes-1920-3" "$w193_code" "${w193_line:-probe output not read}"
# 1280 px per family at DPR 3 (queue 229 (3), informational): the laptop-width desktop at the denser density, for the record. It gates nothing.
w123_out=$(WIDTHS=1280 DPR=3 NODE_PATH=$(npm root -g) timeout 300 node tools/playtest/lobby-cover-boxes.cjs 2>&1); w123_code=$?
w123_line=$(printf '%s\n' "$w123_out" | tail -1 | python3 -c "import json,sys; d=json.loads(sys.stdin.read())['1280']['byFamily']; print('1280 px at DPR 3: ' + ', '.join('%s %d of %d upscaled' % (k, d[k]['upscaled'], d[k]['n']) for k in ('table', 'dice', 'other') if k in d))" 2>/dev/null)
printf '%-22s exit %s  RESULT %s\n' "lobby-cover-boxes-1280-3" "$w123_code" "${w123_line:-probe output not read}"
# queue 242 (3): the board list must refuse to drop an owner-less board. A planted extra is put in a temporary copy and --write must refuse it.
st_out=$(python3 tools/assets/board-panels.py --selftest 2>&1); st_code=$?
printf '%-22s exit %s  %s\n' "selftest-owner-less" "$st_code" "$(printf '%s\n' "$st_out" | grep -E '^SELFTEST' | tail -1 | cut -c1-150)"
[ "$st_code" -eq 0 ] || { rc=1; printf '%s\n' "$st_out" | tail -4; }
# queue 256 (3): the cheap JSON modes parse and carry the schema marker (tools/lane/json-shapes.sh, about three seconds)
# queue 257 (1): the gate's --covers run also checks the covers shape (about 2.5 minutes more, so it is opt-in by the mode)
js_flag=""; [ "${1:-}" = "--covers" ] && [ -z "${ART_IN_SHAPES:-}" ] && js_flag="--covers"
js_out=$(bash tools/lane/json-shapes.sh $js_flag 2>&1); js_code=$?
printf '%-22s exit %s  %s\n' "json-shapes" "$js_code" "$(printf '%s\n' "$js_out" | tail -1)"
[ "$js_code" -eq 0 ] || { rc=1; printf '%s\n' "$js_out" | head -5; }
for c in $checks; do
  out=$(python3 "tools/assets/$c.py" --check 2>&1); code=$?
  printf '%-22s exit %s  %s\n' "$c" "$code" "$(printf '%s\n' "$out" | grep -E '^RESULT' | tail -1 | cut -c1-150)"
  [ "$code" -eq 0 ] || { rc=1; printf '%s\n' "$out" | grep -vE '^    |^#' | head -6; }
done
# the Pack Rip pack mascots (queue item 58, 2026-12-16; about two seconds): the id tables in pack_art.py and banner.py agree for every set, and no set's Sprout, Ember and Prism mascots share a hue
# unless the pair is accepted in row_hues.py's KNOWN list with its reason. A new set or a changed mascot must pass both before a push.
if [ "${1:-}" != "--covers" ]; then
  for c in check_mascots row_hues; do
    out=$(python3 "tools/assets/packrip/$c.py" 2>&1); code=$?
    printf '%-22s exit %s  %s\n' "packrip-$c" "$code" "$(printf '%s\n' "$out" | tail -1 | cut -c1-150)"
    [ "$code" -eq 0 ] || { rc=1; printf '%s\n' "$out" | tail -5; }
  done
fi
# queue 241 (2): --covers ends with a verdict line in the same shape as --blocks (tree and board count), so a cover change reads like a full run
if [ "${1:-}" = "--covers" ]; then
  art_tree=$(git status --porcelain | wc -l)
  art_bl=$(python3 tools/assets/board-panels.py --check 2>/dev/null | grep '^RESULT board-panels' | tail -1 | sed 's/^RESULT board-panels: //')
  if [ "$art_tree" -eq 0 ]; then art_t="clean tree"; else art_t="dirty tree, $art_tree changed paths"; fi
  # queue 245 (2): the covers verdict carries the selftest result, as the blocks verdict does (queue 243 (3))
  if [ "${2:-}" = "--json" ]; then  # queue 252 (2): the covers verdict as one JSON object, the same fields as the blocks verdict where they overlap
    ART_RC="$rc" ART_T="$art_t" ART_B="${art_bl:-}" ART_ST="$([ "$st_code" -eq 0 ] && echo ok || echo FAILED)" python3 -c 'import json, os, re; t = os.environ["ART_B"]; m = re.search(r"(\d+) boards", t); f = re.search(r"(\d+) finding", t); print(json.dumps({"exit": int(os.environ["ART_RC"]), "tree": os.environ["ART_T"], "boards": int(m.group(1)) if m else None, "findings": int(f.group(1)) if f else None, "selftest": os.environ["ART_ST"], "schema": "art-gate/1"}, sort_keys=True))' >&3
  else
    echo "COVERS VERDICT: exit $rc, $art_t, boards ${art_bl:-not read}, selftest $([ "$st_code" -eq 0 ] && echo ok || echo FAILED)"
  fi
fi
exit $rc
