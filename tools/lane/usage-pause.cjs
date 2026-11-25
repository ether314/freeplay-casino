#!/usr/bin/env node
// The usage pause for the lanes (see "Usage limits: stop at 98%" in docs/lanes/README.md). Two commands:
//
//   node tools/lane/usage-pause.cjs pause --limit five-hour [--reset <ISO time>] [--stopped <ISO time>] [--force]
//       Writes .claude/USAGE-PAUSE for a limit at 98% and prints the time for the wake-up. When the usage display gives no
//       reset time, the reset is taken as five hours after the stop, as the README says. Prints the message to send with the
//       wake-up. The session then schedules it (send_later, at the printed time): the scheduler is not something a script can call.
//
//   node tools/lane/usage-pause.cjs check [--now <ISO time>]
//       Exit 0 when the lane may work: no pause file, or the reset time has passed (it then says to read both figures first).
//       Exit 1 while the window is still open, or when the reset time is unknown. The Stop hook has no clock, so this check
//       is run by the session, at the wake-up, not by the hook.
//
//   node tools/lane/usage-pause.cjs clear [--now ISO time]
//       Removes a five-hour pause once its reset has passed, without reading a figure (the owner's rule, 2026-11-25). Exit 0 when removed
//       or not paused; exit 1 while the window is open, or when the pause names weekly (that one waits for its figure, read by hand).
//
// Both take --file PATH (the default is .claude/USAGE-PAUSE in the repo), so the commands can be tested on a scratch file.
// The pause file keeps the format the README describes: a limit line, the stop time, and the reset time.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const LIMITS = ['five-hour', 'weekly', 'five-hour weekly'];
const WINDOW_MS = 5 * 60 * 60 * 1000;
const args = process.argv.slice(2);
const cmd = args[0];

function opt(name) {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : null;
}
const file = opt('--file') || path.join(ROOT, '.claude', 'USAGE-PAUSE');

function time(value, what) {
  const t = new Date(value);
  if (Number.isNaN(t.getTime())) {
    console.error(`${what}: "${value}" is not a time. Use an ISO time such as 2026-11-25T15:00:00Z.`);
    process.exit(2);
  }
  return t;
}

function readPause() {
  if (!fs.existsSync(file)) return null;
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const get = (key) => {
    const l = lines.find((x) => x.startsWith(key + ':'));
    return l ? l.slice(key.length + 1).trim() : null;
  };
  return { limit: (lines[0] || '').replace(/^limit:\s*/, ''), stopped: get('stopped'), reset: get('reset') };
}

function pause() {
  const limit = opt('--limit');
  if (!LIMITS.includes(limit)) {
    console.error(`--limit must be one of: ${LIMITS.join(', ')} (the limit at 98%, as the usage display names it).`);
    process.exit(2);
  }
  if (fs.existsSync(file) && !args.includes('--force')) {
    console.error(`${file} already exists. Read it; pass --force only to replace a pause you have checked.`);
    process.exit(2);
  }
  const stopped = opt('--stopped') ? time(opt('--stopped'), '--stopped') : new Date();
  const givenReset = opt('--reset');
  let reset;
  let note;
  if (givenReset && givenReset !== 'unknown') {
    reset = time(givenReset, '--reset');
    note = `the display gives the reset as ${reset.toISOString()}`;
  } else {
    reset = new Date(stopped.getTime() + WINDOW_MS);
    note = 'the display gives no reset time, so the reset is five hours after the stop';
  }
  const text = `limit: ${limit}\nstopped: ${stopped.toISOString()}\nreset: ${reset.toISOString()}\n`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  console.log(`wrote ${file}: ${note}`);
  console.log(`wake-up: schedule it for ${reset.toISOString()} (send_later with the time, or create_trigger with run_once_at).`);
  console.log('message for the wake-up:');
  console.log('Usage window reset: run node tools/lane/usage-pause.cjs check; if it exits 0 and the pause names five-hour, run node tools/lane/usage-pause.cjs clear (a five-hour pause clears at its reset without a figure: the owner asked for this on 2026-11-25); if it names weekly, read both figures and delete .claude/USAGE-PAUSE only if every limit it names is below 98%; then continue from the lane notes.');
}

function check() {
  const now = opt('--now') ? time(opt('--now'), '--now') : new Date();
  const p = readPause();
  if (!p) {
    console.log('not paused: the lane may work');
    process.exit(0);
  }
  const reset = p.reset ? new Date(p.reset) : null;
  if (!reset || Number.isNaN(reset.getTime())) {
    console.log(`paused (${p.limit}); the reset time is unknown, so the lane waits for the usage display to show it`);
    process.exit(1);
  }
  if (now < reset) {
    const mins = Math.ceil((reset.getTime() - now.getTime()) / 60000);
    console.log(`paused (${p.limit}) until ${reset.toISOString()}: ${mins} minutes to go`);
    process.exit(1);
  }
  console.log(`reset passed (${reset.toISOString()}): read both figures; delete .claude/USAGE-PAUSE only if every limit it names (${p.limit}) is below 98%; then continue from the lane notes`);
  process.exit(0);
}

// clear: a five-hour pause ends at its reset without a figure (the owner's rule, 2026-11-25); a weekly pause never does here.
function clear() {
  const now = opt('--now') ? time(opt('--now'), '--now') : new Date();
  const p = readPause();
  if (!p) {
    console.log('not paused: nothing to clear');
    process.exit(0);
  }
  if (p.limit !== 'five-hour') {
    console.log(`not cleared: the pause names "${p.limit}"; read the figure for that limit and delete ${file} by hand once it is below 98%`);
    process.exit(1);
  }
  const reset = p.reset ? new Date(p.reset) : null;
  if (!reset || Number.isNaN(reset.getTime()) || now < reset) {
    console.log('not cleared: the five-hour window has not reset yet');
    process.exit(1);
  }
  fs.unlinkSync(file);
  console.log(`cleared: the five-hour window reset at ${reset.toISOString()}, so ${file} was removed; commit the deletion to main and continue from the lane notes`);
  process.exit(0);
}

if (cmd === 'pause') pause();
else if (cmd === 'clear') clear();
else if (cmd === 'check') check();
else {
  console.error('usage: node tools/lane/usage-pause.cjs pause --limit <five-hour|weekly|five-hour weekly> [--reset ISO] [--stopped ISO] [--force]\n       node tools/lane/usage-pause.cjs clear [--now ISO]   (removes a five-hour pause after its reset; not a weekly one)\n       node tools/lane/usage-pause.cjs check [--now ISO]');
  process.exit(2);
}
