#!/usr/bin/env node
// Checks tools/lane/usage-pause.cjs: the pause file it writes, the five-hour reset, and the exit codes of `check` before and
// after the reset. It works on scratch files under .git/, so nothing here is committed. Run: node tools/lane/usage-pause-test.cjs
// (exits 1 on a failure).
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const tool = path.join(__dirname, 'usage-pause.cjs');
const gitDir = execFileSync('git', ['rev-parse', '--absolute-git-dir'], { cwd: __dirname }).toString().trim();
const work = path.join(gitDir, 'usage-pause-test');
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });

let count = 0;
let fails = 0;
function check(name, ok, detail = '') {
  count += 1;
  if (ok) console.log(`ok    ${name}`);
  else {
    fails += 1;
    console.log(`FAIL  ${name}${detail ? ` (${detail})` : ''}`);
  }
}

function run(args) {
  const r = spawnSync(process.execPath, [tool, ...args], { encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

const fileIn = (name) => path.join(work, name);
const read = (f) => fs.readFileSync(f, 'utf8');

// 1. A five-hour pause: the file has the limit, the stop time, and the reset five hours after the stop.
{
  const f = fileIn('five.txt');
  const r = run(['pause', '--limit', 'five-hour', '--stopped', '2026-11-25T01:00:00Z', '--file', f]);
  const text = fs.existsSync(f) ? read(f) : '';
  check(
    'a five-hour pause writes the limit, the stop time and the reset five hours later',
    r.code === 0 && text === 'limit: five-hour\nstopped: 2026-11-25T01:00:00.000Z\nreset: 2026-11-25T06:00:00.000Z\n',
    JSON.stringify(text),
  );
  check('the pause prints the wake-up time for the reset', r.out.includes('2026-11-25T06:00:00.000Z'), r.out.slice(0, 200));
}

// 2. check: before the reset it says to wait (exit 1); after the reset it may continue (exit 0).
{
  const f = fileIn('five.txt');
  const before = run(['check', '--now', '2026-11-25T05:59:00Z', '--file', f]);
  const after = run(['check', '--now', '2026-11-25T06:00:00Z', '--file', f]);
  check('check waits while the five-hour window is open (exit 1)', before.code === 1, `exit ${before.code}`);
  check('check lets the lane continue once the reset has passed (exit 0)', after.code === 0, `exit ${after.code}`);
}

// 3. With no pause file, check says the lane may work.
{
  const r = run(['check', '--file', fileIn('absent.txt')]);
  check('with no pause file, check exits 0', r.code === 0, `exit ${r.code}`);
}

// 4. A hand-written pause with an unknown reset waits for the usage display (exit 1), whatever the time.
{
  const f = fileIn('unknown.txt');
  fs.writeFileSync(f, 'limit: five-hour\nstopped: 2026-11-25T01:00:00Z\nreset: unknown\n');
  const r = run(['check', '--now', '2030-01-01T00:00:00Z', '--file', f]);
  check('an unknown reset makes check wait (exit 1)', r.code === 1, `exit ${r.code}`);
}

// 5. A weekly pause with an explicit reset: check passes once that time has come.
{
  const f = fileIn('weekly.txt');
  run(['pause', '--limit', 'weekly', '--stopped', '2026-11-25T01:00:00Z', '--reset', '2026-11-30T09:00:00Z', '--file', f]);
  const text = fs.existsSync(f) ? read(f) : '';
  const before = run(['check', '--now', '2026-11-29T00:00:00Z', '--file', f]);
  const after = run(['check', '--now', '2026-11-30T09:00:00Z', '--file', f]);
  check(
    'a weekly pause keeps the display reset time',
    text.includes('reset: 2026-11-30T09:00:00.000Z') && text.startsWith('limit: weekly\n'),
    JSON.stringify(text),
  );
  check('a weekly pause waits until its reset, then check passes', before.code === 1 && after.code === 0, `${before.code} then ${after.code}`);
}

// 6. Refusals: an unknown limit, a time it cannot read, and an existing pause without --force.
{
  const f = fileIn('refuse.txt');
  const badLimit = run(['pause', '--limit', 'daily', '--file', f]);
  const badReset = run(['pause', '--limit', 'five-hour', '--reset', 'tomorrow 3pm', '--file', f]);
  check('an unknown limit is refused (exit 2)', badLimit.code === 2 && !fs.existsSync(f), `exit ${badLimit.code}`);
  check('a reset time it cannot read is refused (exit 2)', badReset.code === 2 && !fs.existsSync(f), `exit ${badReset.code}`);
  run(['pause', '--limit', 'five-hour', '--stopped', '2026-11-25T01:00:00Z', '--file', f]);
  const again = run(['pause', '--limit', 'weekly', '--stopped', '2026-11-25T02:00:00Z', '--file', f]);
  check('an existing pause is not replaced without --force (exit 2)', again.code === 2 && read(f).startsWith('limit: five-hour'), `exit ${again.code}`);
  const forced = run(['pause', '--limit', 'weekly', '--stopped', '2026-11-25T02:00:00Z', '--force', '--file', f]);
  check('--force replaces a pause the session has checked', forced.code === 0 && read(f).startsWith('limit: weekly'), `exit ${forced.code}`);
}

// clear (the owner's rule, 2026-11-25): a five-hour pause ends at its reset without a figure; a weekly pause does not
{
  const f = fileIn('clear-five.txt');
  run(['pause', '--limit', 'five-hour', '--stopped', '2026-11-25T01:00:00Z', '--file', f]);
  const early = run(['clear', '--now', '2026-11-25T03:00:00Z', '--file', f]);
  check('clear waits while the five-hour window is open (exit 1)', early.code === 1 && fs.existsSync(f), `exit ${early.code}`);
  const late = run(['clear', '--now', '2026-11-25T07:00:00Z', '--file', f]);
  check('clear removes a five-hour pause after its reset (exit 0)', late.code === 0 && !fs.existsSync(f), `exit ${late.code}`);
}
{
  const f = fileIn('clear-weekly.txt');
  run(['pause', '--limit', 'weekly', '--stopped', '2026-11-18T01:00:00Z', '--reset', '2026-11-25T01:00:00Z', '--file', f]);
  const w = run(['clear', '--now', '2026-11-26T00:00:00Z', '--file', f]);
  check('clear never removes a weekly pause (exit 1)', w.code === 1 && fs.existsSync(f), `exit ${w.code}`);
}
{
  const f = fileIn('clear-none.txt');
  const none = run(['clear', '--file', f]);
  check('clear with no pause exits 0', none.code === 0, `exit ${none.code}`);
}

console.log('');
console.log(`${count - fails} of ${count} checks passed.`);
process.exitCode = fails ? 1 : 0;
