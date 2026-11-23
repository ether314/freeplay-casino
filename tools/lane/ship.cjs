#!/usr/bin/env node
// Ship the current lane branch to main without anyone's approval and without waiting.
//
//   node tools/lane/ship.cjs                     merge origin/main into this branch, push the branch, push it to main
//   node tools/lane/ship.cjs --smoke dice,slots  run tools/playtest/smoke.cjs on these routes first (the ones you touched, plus two you did not)
//   node tools/lane/ship.cjs --tries 12          how often to retry when main moves under you (default 8)
//
// Why it exists: the games lane pushes to main every few minutes, so "merge, then push main" is rejected as a
// non-fast-forward most of the time. This script merges origin/main into your branch, pushes the branch, then pushes
// the branch tip to main (a fast-forward, because the branch now contains main) and repeats if main moved again.
//
// Run it from your lane branch with everything committed. It never force-pushes, never touches another branch and
// never checks main out, so it cannot lose another lane's work.
// Exit code: 0 shipped, 2 not ready to ship (dirty tree, on main), 3 merge conflicts (files are listed),
//            4 smoke test failed, 5 gave up after all retries.
const { spawnSync } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2);
const opt = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
const TRIES = Number(opt.tries || 8);

const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
const out = (r) => `${r.stdout || ''}${r.stderr || ''}`.trim();
const say = (m) => console.log(`ship: ${m}`);
const stop = (code, m) => { console.error(`ship: ${m}`); process.exit(code); };

const branch = git('branch', '--show-current').stdout.trim();
if (!branch) stop(2, 'detached HEAD: switch to your lane branch first');
if (branch === 'main') stop(2, 'you are on main: switch to your lane branch (git checkout <lane-branch>) and run this again');

const dirty = git('status', '--porcelain').stdout.trim();
if (dirty) stop(2, `uncommitted changes (commit them, or delete stray files, then run again):\n${dirty}`);

if (opt.smoke) {
  // The smoke test takes up to about a minute per route and prints its report only at the end, so the timeout scales
  // with the number of routes. A run of more than two routes can pass the two minute tool limit: start this script in the
  // background with its output in a file (see docs/lanes/README.md, "Never sit waiting on a test").
  const ids = String(opt.smoke).split(',').filter(Boolean);
  const progress = path.join(require('os').tmpdir(), `ship-smoke-${process.pid}.jsonl`);
  say(`smoke test: ${ids.join(', ')} (progress: ${progress})`);
  const r = spawnSync('node', ['tools/playtest/smoke.cjs'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, GAMES: ids.join(','), PROGRESS: progress }, timeout: 75000 * ids.length + 30000 });
  let report;
  try { report = JSON.parse(r.stdout.slice(r.stdout.indexOf('{'))); } catch { /* handled below */ }
  const bad = !report ? ['no report: the run timed out or crashed; try fewer routes'] : Object.entries(report).filter(([, v]) => !v || typeof v !== 'object' || v.errors !== 'none').map(([k, v]) => `${k}: ${JSON.stringify(v && v.errors !== undefined ? v.errors : v)}`);
  if (bad.length) stop(4, `smoke test failed:\n${bad.join('\n')}`);
  say('smoke test passed');
}

for (let attempt = 1; attempt <= TRIES; attempt++) {
  const f = git('fetch', 'origin');
  if (f.status !== 0) { say(`fetch failed (${out(f).split('\n')[0]}), retrying`); continue; }

  const m = git('merge', '--no-edit', 'origin/main');
  if (m.status !== 0) {
    const files = git('diff', '--name-only', '--diff-filter=U').stdout.trim();
    git('merge', '--abort');
    stop(3, `merge conflicts in:\n${files}\n` +
      'Resolve them by hand: merge origin/main yourself, keep main\'s version where main already fixed the same thing, keep both sides where\n' +
      'they differ, never drop another lane\'s work, commit, then run this again.');
  }

  const pb = git('push', 'origin', `HEAD:${branch}`);
  if (pb.status !== 0) say(`pushing ${branch} was rejected (${out(pb).split('\n').pop()}); main still ships below`);

  const pm = git('push', 'origin', 'HEAD:main');
  if (pm.status === 0) {
    git('fetch', 'origin', 'main:main'); // keeps the local main ref current; harmless if it cannot fast-forward
    const tip = git('rev-parse', '--short', 'HEAD').stdout.trim();
    say(`shipped ${tip} to main (attempt ${attempt})`);
    process.exit(0);
  }
  say(`main moved, retrying (${attempt}/${TRIES})`);
}
stop(5, `main kept moving: gave up after ${TRIES} tries. Run it again; nothing is lost.`);
