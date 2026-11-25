#!/usr/bin/env node
// The usage pause for unattended lanes (see "Usage limits: stop at 98%" in docs/lanes/README.md). Writes and clears .claude/USAGE-PAUSE.
//   node tools/lane/usage-pause.cjs pause --limit five-hour [--stopped ISO] [--reset ISO]
//       writes the pause file with its restart time and prints the arguments for the one-shot wake-up (a scheduled task at that time).
//       --limit is five-hour, weekly or "five-hour weekly". The restart is --reset when given, else five hours after --stopped (five-hour
//       only). A weekly pause has no restart time unless --reset is given.
//   node tools/lane/usage-pause.cjs status
//       exit 0: not paused. exit 1: paused, restart time not reached (or unknown). exit 2: paused, restart time reached.
//   node tools/lane/usage-pause.cjs resume
//       removes the pause when it is a five-hour pause whose restart time has come. exit 0: resumed, or not paused.
//       exit 1: still paused. A pause that names weekly is never removed here: read the weekly figure and delete the file by hand.
// The Stop hook (tools/lane-keepalive.sh) runs resume, so a lane whose window has reset carries on without a person.
const fs = require('fs');
const path = require('path');
const ROOT = process.env.CLAUDE_PROJECT_DIR || path.resolve(__dirname, '..', '..');
const FILE = path.join(ROOT, '.claude', 'USAGE-PAUSE');
const LIMITS = ['five-hour', 'weekly', 'five-hour weekly'];
const FIVE_HOURS = 5 * 60 * 60 * 1000;

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[++i];
    else out._.push(argv[i]);
  }
  return out;
}
function readPause() {
  if (!fs.existsSync(FILE)) return null;
  const pause = {};
  for (const line of fs.readFileSync(FILE, 'utf8').split('\n')) {
    const m = line.match(/^([a-z]+):\s*(.*)$/);
    if (m) pause[m[1]] = m[2].trim();
  }
  return pause;
}
const validTime = (t) => t && !Number.isNaN(Date.parse(t));
const restartAt = (pause) => (validTime(pause.restart) ? Date.parse(pause.restart) : null);

function pause(args) {
  if (!LIMITS.includes(args.limit)) {
    console.error(`--limit must be one of: ${LIMITS.join(', ')}`);
    process.exit(2);
  }
  const stopped = args.stopped || new Date().toISOString();
  if (!validTime(stopped)) { console.error('--stopped must be a time, for example 2026-11-25T10:00:00Z'); process.exit(2); }
  const reset = args.reset || 'unknown';
  if (args.reset && !validTime(args.reset)) { console.error('--reset must be a time'); process.exit(2); }
  let restart = 'unknown';
  if (args.reset) restart = new Date(args.reset).toISOString();
  else if (args.limit === 'five-hour' || args.limit === 'five-hour weekly') restart = new Date(Date.parse(stopped) + FIVE_HOURS).toISOString();
  const lines = [
    `limit: ${args.limit}`,
    `stopped: ${new Date(stopped).toISOString()}`,
    `reset: ${reset}`,
    `restart: ${restart}`,
  ];
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  if (restart !== 'unknown') {
    console.log('\nwake-up (one-shot scheduled task, at the restart time):');
    console.log(JSON.stringify({
      name: 'Lane resume after usage pause',
      run_once_at: restart,
      initiation: 'own_followup',
      prompt: 'Usage window reset: run node tools/lane/usage-pause.cjs status. If it is not paused, continue from the lane notes. If it is paused, read both usage figures; delete .claude/USAGE-PAUSE only if every limit it names is below 98% (a five-hour pause is removed by node tools/lane/usage-pause.cjs resume); then continue from the lane notes.',
    }, null, 2));
  } else {
    console.log('\nno restart time: set one with --reset, or read the weekly figure and delete the file by hand.');
  }
}

function status() {
  const p = readPause();
  if (!p) { console.log('not paused'); return 0; }
  const restart = restartAt(p);
  const reached = restart !== null && Date.now() >= restart;
  console.log(`paused: ${p.limit || 'unknown limit'}; restart ${p.restart || 'unknown'}; ${reached ? 'restart time reached' : 'restart time not reached'}`);
  return reached ? 2 : 1;
}

function resume() {
  const p = readPause();
  if (!p) { console.log('not paused'); return 0; }
  if (p.limit !== 'five-hour') {
    console.log(`still paused: the pause names ${p.limit || 'no limit'}, so it is removed by hand after the figure is below 98%`);
    return 1;
  }
  const restart = restartAt(p);
  if (restart === null || Date.now() < restart) {
    console.log(`still paused until ${p.restart || 'an unknown time'}`);
    return 1;
  }
  fs.unlinkSync(FILE);
  console.log('resumed: the five-hour restart time has come, so .claude/USAGE-PAUSE was removed (commit the deletion to main)');
  return 0;
}

const args = parseArgs(process.argv.slice(2));
const cmd = args._[0];
if (cmd === 'pause') pause(args);
else if (cmd === 'status') process.exitCode = status();
else if (cmd === 'resume') process.exitCode = resume();
else { console.error('usage: usage-pause.cjs pause|status|resume (see the top of this file)'); process.exitCode = 2; }
