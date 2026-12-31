// Regression test for tools/assets/check-all.cjs: --list runs nothing (not even with --at), an unknown --only name exits 2,
// and a partial --only run names how many of the full list it ran.
//   node tools/assets/check-all-test.cjs     (run from the repo root; about 1 s)
const { spawnSync } = require('child_process');
const path = require('path');

const script = path.join(__dirname, 'check-all.cjs');
const repo = path.resolve(__dirname, '..', '..');
let failures = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` (${detail})`}`);
  if (!ok) failures++;
};
const run = (args) => spawnSync('node', [script, ...args], { cwd: repo, encoding: 'utf8' });
const worktrees = () => spawnSync('git', ['worktree', 'list'], { cwd: repo, encoding: 'utf8' }).stdout.split('\n').filter(Boolean).length;

// 1. --list --at=HEAD: no snapshot is made, no worktree is added or removed, and the names print
const before = worktrees();
const list = run(['--quick', '--list', '--at=HEAD']);
const after = worktrees();
check('--list --at exits 0', list.status === 0, `exit ${list.status}`);
check('--list --at makes no snapshot', !/snapshot/i.test(list.stdout + list.stderr), 'snapshot line printed');
check('--list --at leaves the worktrees as they were', before === after, `${before} before, ${after} after`);
check('--list --at prints step names', list.stdout.split('\n').filter(Boolean).length > 1, 'no names');

// 2. an unknown --only name exits 2 before any guard starts
const bad = run(['--quick', '--only=no-such-step']);
check('unknown --only exits 2', bad.status === 2, `exit ${bad.status}`);

// 3. a partial --only run says "N of M" against the full list
const only = run(['--quick', '--only=assets']);
const verdict = (only.stdout || '').split('\n').filter(Boolean).pop() || '';
check('partial --only exits 0', only.status === 0, `exit ${only.status}`);
check('partial --only verdict names 1 of the full list', /^all 1 of \d+ guards \(--only\) passed /.test(verdict), verdict);

console.log(failures ? `${failures} check(s) FAILED` : 'all check-all tests passed');
process.exit(failures ? 1 : 0);
