#!/usr/bin/env node
// Ship the current lane branch to main without anyone's approval and without waiting.
//
//   node tools/lane/ship.cjs                     merge origin/main into this branch, push the branch, push it to main
//   node tools/lane/ship.cjs --smoke dice,slots  also check the merged tree before pushing: every script must parse, and these
//                                                routes (the ones you touched, plus two you did not) must smoke-test clean
//   node tools/lane/ship.cjs --jobs 6            how many routes the smoke test plays at once (default 6)
//   node tools/lane/ship.cjs --tries 12          how often to retry when main moves under you (default 8)
//
// Why it exists: the games lane pushes to main every few minutes, so "merge, then push main" is rejected as a
// non-fast-forward most of the time. This script merges origin/main into your branch, pushes the branch, then pushes
// the branch tip to main (a fast-forward, because the branch now contains main) and repeats if main moved again.
//
// Order: merge first, check the merged tree once, then push. If main moved while the checks ran, the script merges the
// new commits and pushes straight away without checking again: those commits are another lane's shipped work, and
// keeping the gap between merge and push to a second or two is what wins the race. With six routes at once the checks
// take about a minute, so run this in the foreground with a time limit of a few minutes.
//
// Run it from your lane branch with everything committed. It never force-pushes, never touches another branch and
// never checks main out, so it cannot lose another lane's work.
// Exit code: 0 shipped, 2 not ready to ship (dirty tree, on main), 3 merge conflicts (files are listed; the merge is aborted),
//            4 a script does not parse or the smoke test failed, 5 gave up after all retries, 6 the lanes are stopped (.claude/STOP).
const { spawnSync, execFile } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2);
const opt = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
const TRIES = Number(opt.tries || 8);
const JOBS = Math.max(1, Number(opt.jobs || process.env.SMOKE_JOBS || 6));

const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
const out = (r) => `${r.stdout || ''}${r.stderr || ''}`.trim();
const say = (m) => console.log(`ship: ${m}`);
const stop = (code, m) => { console.error(`ship: ${m}`); process.exit(code); };

const branch = git('branch', '--show-current').stdout.trim();
if (!branch) stop(2, 'detached HEAD: switch to your lane branch first');
if (branch === 'main') stop(2, 'you are on main: switch to your lane branch (git checkout <lane-branch>) and run this again');

const dirty = git('status', '--porcelain').stdout.trim();
if (dirty) stop(2, `uncommitted changes (commit them, or delete stray files, then run again):\n${dirty}`);

// Fetch and merge origin/main. Returns false if the fetch failed. A conflict aborts the merge and exits 3.
function mergeMain() {
  const f = git('fetch', 'origin');
  if (f.status !== 0) { say(`fetch failed (${out(f).split('\n')[0]})`); return false; }
  const m = git('merge', '--no-edit', 'origin/main');
  if (m.status !== 0) {
    const files = git('diff', '--name-only', '--diff-filter=U').stdout.trim();
    git('merge', '--abort');
    stop(3, `merge conflicts in:\n${files}\n` +
      'The merge was aborted and the tree is clean. Resolve them by hand: merge origin/main yourself, keep main\'s version where main\n' +
      'already fixed the same thing, keep both sides where they differ, never drop another lane\'s work, commit, then run this again.');
  }
  return true;
}

// node --check on every script under js/, a few at a time. Resolves with the list of failures.
function checkScripts() {
  const files = git('ls-files', 'js/*.js').stdout.split('\n').filter(Boolean);
  const failures = [];
  let next = 0;
  const worker = () => new Promise((resolve) => {
    const step = () => {
      if (next >= files.length) return resolve();
      const file = files[next++];
      execFile(process.execPath, ['--check', file], { cwd: ROOT }, (err, _so, se) => {
        if (err) failures.push(`${file}: ${String(se || err.message).trim().split('\n').slice(0, 4).join(' ')}`);
        step();
      });
    };
    step();
  });
  return Promise.all(Array.from({ length: 8 }, worker)).then(() => failures);
}

function smoke(ids) {
  const progress = path.join(require('os').tmpdir(), `ship-smoke-${process.pid}.jsonl`);
  say(`smoke test, ${JOBS} at once: ${ids.join(', ')} (progress: ${progress})`);
  // About a minute per route, JOBS routes at a time. The report prints only at the end, so the timeout must outlast the run.
  const r = spawnSync('node', ['tools/playtest/smoke.cjs'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, GAMES: ids.join(','), PROGRESS: progress, SMOKE_JOBS: String(JOBS) }, timeout: 75000 * Math.ceil(ids.length / JOBS) + 30000 });
  let report;
  try { report = JSON.parse(r.stdout.slice(r.stdout.indexOf('{'))); } catch { /* handled below */ }
  return !report ? ['no report: the run timed out or crashed; try fewer routes'] : Object.entries(report).filter(([, v]) => !v || typeof v !== 'object' || v.errors !== 'none').map(([k, v]) => `${k}: ${JSON.stringify(v && v.errors !== undefined ? v.errors : v)}`);
}

(async () => {
  // 1. Bring the branch up to date, so the checks below run on what will actually land on main.
  let merged = false;
  for (let i = 0; i < 3 && !merged; i++) merged = mergeMain();
  if (!merged) stop(5, 'could not fetch origin after three tries. Run it again; nothing is lost.');

  // 2. Check the merged tree once. The uniqueness check runs on every ship: it also refuses a new game (owner, 2026-12-23).
  const uniq = spawnSync(process.execPath, ['tools/check-unique.mjs'], { cwd: ROOT, encoding: 'utf8' });
  if (uniq.status !== 0) stop(4, `tools/check-unique.mjs failed:\n${(uniq.stdout + uniq.stderr).trim().split('\n').slice(0, 12).join('\n')}`);
  // a Boost that pays the base table throws no error, so it is read for on every ship (about a second)
  const args = spawnSync(process.execPath, ['tools/check-args.mjs'], { cwd: ROOT, encoding: 'utf8' });
  if (args.status !== 0) stop(4, `tools/check-args.mjs failed:\n${(args.stdout + args.stderr).trim().split('\n').slice(0, 12).join('\n')}`);
  if (opt.smoke) {
    const broken = await checkScripts();
    if (broken.length) stop(4, `these scripts do not parse:\n${broken.join('\n')}`);
    const bad = smoke(String(opt.smoke).split(',').filter(Boolean));
    if (bad.length) stop(4, `smoke test failed:\n${bad.join('\n')}`);
    say('scripts parse and the smoke test passed on the merged tree');
  }

  // 3. Push. If main moved during the checks, merge again and push straight away.
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    const pb = git('push', 'origin', `HEAD:${branch}`);
    if (pb.status !== 0) say(`pushing ${branch} was rejected (${out(pb).split('\n').pop()}); main still ships below`);

    // The owner's off switch also closes main: a lane in the middle of a long turn does not meet the Stop hook for hours.
    if (require('fs').existsSync(path.join(ROOT, '.claude', 'STOP'))) {
      stop(6, `the owner stopped the lanes (.claude/STOP). ${branch} is pushed and main was not updated. Do not push main by hand: write nothing more and end your turn now.`);
    }

    const pm = git('push', 'origin', 'HEAD:main');
    if (pm.status === 0) {
      git('fetch', 'origin', 'main:main'); // keeps the local main ref current; harmless if it cannot fast-forward
      const tip = git('rev-parse', '--short', 'HEAD').stdout.trim();
      say(`shipped ${tip} to main (attempt ${attempt})`);
      process.exit(0);
    }
    say(`main moved, merging and retrying (${attempt}/${TRIES})`);
    mergeMain();
  }
  stop(5, `main kept moving: gave up after ${TRIES} tries. Your branch is pushed. Run it again; nothing is lost.`);
})();
