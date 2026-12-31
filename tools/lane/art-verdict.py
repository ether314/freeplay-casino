#!/usr/bin/env python3
# The verdict filter of `tools/lane/art-checks.sh --blocks` (queue 232 (2), queue 251 (1)). It reads the quick gate's output
# on stdin, with the gate's own exit as a `GATE_EXIT n` line, and prints the verdict. It is a file, not inline code, so that
# `art-checks.sh --verdict-selftest` can run it on made-up logs.
#
# A block is a line that starts with its name and then `exit N`: every block prints `%-22s exit %s`. Only that exit field
# counts. `exit 0` inside a block's result text never passes it, and a name in ART_EXPECT that printed no such line counts
# as not at exit 0. The process exit is the gate's exit, and a failed block with a gate exit of 0 makes it 1.
import json, os, re, sys, time

GATE_RE = re.compile(r'GATE_EXIT (\d+)$')
BLOCK_RE = re.compile(r'([A-Za-z0-9_.-]+) exit (\d+)(?=\s|$)')


def read_log(lines, clock=time.time):
    """Parse the gate's output into (gate_exit, table, blocks, total). A block is (name, exit, gap, line)."""
    gate_exit = None
    table, blocks = [], []
    t = prev = clock()
    for line in lines:
        now = clock()
        gap = now - prev
        text = line.rstrip()
        gm = GATE_RE.match(text)
        if gm:
            gate_exit = int(gm.group(1))
            continue
        table.append('%7.1f  %s%s' % (gap, text[:150], ' [cut at 150]' if len(text) > 150 else ''))
        bm = BLOCK_RE.match(text)
        if bm:
            blocks.append((bm.group(1), int(bm.group(2)), gap, text[:150]))
        prev = now
    return gate_exit, table, blocks, clock() - t


def judge(blocks, expect):
    """Return (bad, missing): the blocks whose exit field is not 0, and the expected names that printed no exit line."""
    seen = {b[0] for b in blocks}
    bad = [b for b in blocks if b[1] != 0]
    missing = sorted(set(n for n in expect if n not in seen))
    return bad, missing


def board_nums(text):
    # queue 253 (1): the board count and findings as integers (null when the board list was not read)
    m = re.search(r'(\d+) boards', text)
    f = re.search(r'(\d+) finding', text)
    return (int(m.group(1)) if m else None, int(f.group(1)) if f else None)


def owner_of(name):
    # queue 241 (1): the lane that owns a block, from where its script lives (tools/assets is art's, tools/playtest is shared)
    for d, who in (('tools/assets', 'art'), ('tools/playtest', 'shared'), ('tools/lane', 'shared')):
        if os.path.isdir(d) and any(f.startswith(name + '.') and f.endswith(('.py', '.cjs', '.mjs', '.js', '.sh')) for f in os.listdir(d)):
            return who
    return 'unknown'


def main():
    gate_exit, table, blocks, total = read_log(sys.stdin)
    expect = os.environ.get('ART_EXPECT', '').split()
    bad, missing = judge(blocks, expect)
    failed = len(bad) + len(missing)
    slow = sorted(((b[2], b[0]) for b in blocks), reverse=True)[:3]
    boards = os.environ.get('ART_BOARDS', '') or 'board list not read'
    # queue 243 (3): the verdict says whether the owner-less refusal still holds (the selftest-owner-less line of the gate)
    st = [b for b in blocks if b[0] == 'selftest-owner-less']
    st_state = 'ok' if st and st[0][1] == 0 else ('FAILED' if st else 'not run')
    boards += ', selftest ' + st_state
    dirty = os.environ.get('ART_DIRTY', '0')
    tree = 'clean tree' if dirty == '0' else 'dirty tree, ' + dirty + ' changed paths'
    OUT = sys.stderr if os.environ.get('ART_JSON') else sys.stdout  # queue 254 (1): with --json only the verdict object reaches stdout
    if os.environ.get('ART_JSON'):
        print(json.dumps({'blocks': len(blocks), 'not_at_exit_0': failed, 'total_s': round(total, 1), 'tree': tree, 'boards': board_nums(os.environ.get('ART_BOARDS', ''))[0], 'findings': board_nums(os.environ.get('ART_BOARDS', ''))[1], 'selftest': st_state, 'slowest': [n for g, n in slow], 'gate_exit': gate_exit, 'schema': 'art-gate/1'}, sort_keys=True), flush=True)
    else:
        print('VERDICT %d blocks, %d not at exit 0, TOTAL %.1f s, %s, %s; slowest: %s' % (len(blocks), failed, total, tree, boards, ', '.join('%s %.1f s (%s)' % (n, g, owner_of(n)) for g, n in slow)), flush=True)
    print('VERDICT LINES', flush=True, file=OUT)
    for b in blocks:
        print(b[3], flush=True, file=OUT)
    if missing:
        print('NOT PRINTED (expected, no exit line): ' + ', '.join(missing), flush=True, file=OUT)
    print('TABLE (time since the previous line, then the line; [cut at 150] marks a shortened line)', flush=True, file=OUT)
    for row in table:
        print(row, flush=True, file=OUT)
    code = gate_exit if gate_exit is not None else 1
    if failed and code == 0:
        code = 1
    open(os.environ['ART_EXIT_FILE'], 'w').write(str(code))


def selftest():
    # Made-up logs: a block whose result text says `exit 0` but whose own exit is 1 must fail; an expected block with no
    # exit line must be missing; an indented or colon-led `exit` line is not a block; a long name is read by its own field.
    log = [
        'reel-bands exit 0  RESULT ok',
        'near-lossless-copies exit 1  RESULT 3 copies, all exit 0 checks listed',
        'lobby-cover-boxes-1920-3 exit 0  RESULT long name',
        '    exit 1 indented detail',
        'fix: exit 1 later',
        'GATE_EXIT 1',
    ]
    expect = ['reel-bands', 'near-lossless-copies', 'lobby-cover-boxes-1920-3', 'tile-dupes']
    gate_exit, table, blocks, total = read_log(log, clock=lambda: 0.0)
    bad, missing = judge(blocks, expect)
    results = [
        (len(blocks) == 3, 'three block lines, the indented and colon-led lines are not blocks'),
        ([b[0] for b in bad] == ['near-lossless-copies'], 'exit 0 in result text does not pass a block'),
        (missing == ['tile-dupes'], 'an expected block with no exit line is reported missing'),
        (gate_exit == 1, 'the gate exit line is read'),
        (len(table) == 5, 'the table keeps every line but the gate exit'),
    ]
    failures = [msg for ok, msg in results if not ok]
    for ok, msg in results:
        print('SELFTEST %s: %s' % ('ok' if ok else 'FAILED', msg), flush=True)
    return 1 if failures else 0


if __name__ == '__main__':
    if '--selftest' in sys.argv[1:]:
        sys.exit(selftest())
    main()
