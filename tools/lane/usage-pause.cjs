#!/usr/bin/env node
// Writes the usage-limit pause for a lane, and prints the wake-up the session schedules so the lane restarts by itself
// when the window resets (see "Usage limits: stop at 98%" in docs/lanes/README.md).
//
// Usage:
//   node tools/lane/usage-pause.cjs --limit five-hour [--reset "2026-11-25T18:00:00Z"]
//   node tools/lane/usage-pause.cjs --limit five-hour,weekly --reset unknown
//   node tools/lane/usage-pause.cjs --check        prints the pause and whether its reset time has come
//
// The pause file (.claude/USAGE-PAUSE) has a `limit:` line, a `stopped:` line, and a `reset:` line. Without a --reset the
// five-hour window is taken to end five hours after the stop, as the rules say. The script cannot read the usage figures,
// so it never deletes the pause: a session deletes it only after reading both figures and seeing every limit below 98%.
//
// After writing, the script prints `wake_at` (ISO time, UTC) and `wake_message`. The session then calls send_later with
// those, so the message arrives at the reset and the lane reads the figures and resumes from its notes.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = process.env.CLAUDE_PROJECT_DIR || execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const file = path.join(root, '.claude', 'USAGE-PAUSE');
const FIVE_HOURS = 5 * 60 * 60 * 1000;
const WAKE_MESSAGE =
  'Usage window reset: read both figures; delete .claude/USAGE-PAUSE only if every limit it names is below 98%; then continue from the lane notes.';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

function parse(text) {
  const get = (key) => (text.match(new RegExp('^' + key + ': (.*)$', 'm')) || [])[1];
  return { limit: get('limit'), stopped: get('stopped'), reset: get('reset') };
}

function resetTime(stoppedIso, reset) {
  if (reset && reset !== 'unknown') {
    const t = Date.parse(reset);
    if (!Number.isNaN(t)) return new Date(t);
  }
  return new Date(Date.parse(stoppedIso) + FIVE_HOURS);
}

if (args.includes('--check')) {
  if (!fs.existsSync(file)) {
    console.log('no pause: the lane is not paused');
    process.exit(0);
  }
  const p = parse(fs.readFileSync(file, 'utf8'));
  const at = resetTime(p.stopped, p.reset);
  const due = Date.now() >= at.getTime();
  console.log(JSON.stringify({ limit: p.limit, stopped: p.stopped, reset_at: at.toISOString(), reset_has_come: due }));
  console.log(due ? 'the reset time has come: read both figures before deleting the pause' : 'the reset time has not come yet: do nothing');
  process.exit(0);
}

const limit = opt('--limit');
if (!limit || !/^(five-hour|weekly)(,(five-hour|weekly))?$/.test(limit)) {
  console.error('usage: usage-pause.cjs --limit five-hour|weekly|five-hour,weekly [--reset <time>|unknown]');
  process.exit(2);
}
const stopped = new Date().toISOString();
const reset = opt('--reset') || (limit.includes('five-hour') ? '' : 'unknown');
const at = resetTime(stopped, reset);
const resetLine = reset && reset !== '' ? reset : at.toISOString();
const text = `limit: ${limit.replace(',', ' ')}\nstopped: ${stopped}\nreset: ${resetLine}\n`;
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, text);
console.log(text.trimEnd());
console.log(`wake_at: ${at.toISOString()}`);
console.log(`wake_message: ${WAKE_MESSAGE}`);
