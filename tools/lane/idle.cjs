#!/usr/bin/env node
// Lets a lane say that every open item in its backlog is blocked, so the Stop hook (tools/lane-keepalive.sh) stops asking it to keep working.
//
//   node tools/lane/idle.cjs "<one-line reason>"   writes .git/lane-idle (never committed); the hook then lets the turn end
//   node tools/lane/idle.cjs --clear               removes it
//
// Run it after the blocked items are written in the lane notes and shipped: it refuses with uncommitted changes or commits that are not
// on origin/<branch>, because then there is still something to do. The marker is removed by the owner's next message
// (tools/lane/continue-hook.sh, a UserPromptSubmit hook), so a scheduled run or a "continue" starts the lane again.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const sh = (cmd) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const arg = process.argv.slice(2).join(' ').trim();

let gitdir;
try {
  gitdir = sh('git rev-parse --absolute-git-dir');
} catch {
  console.error('idle: not inside a git repository.');
  process.exit(2);
}
const marker = path.join(gitdir, 'lane-idle');

if (arg === '--clear') {
  fs.rmSync(marker, { force: true });
  console.log('idle: cleared. The Stop hook keeps the lane working again.');
  process.exit(0);
}

if (arg.length < 10 || arg.length > 300) {
  console.error('idle: give a one-line reason of 10 to 300 characters, naming what each blocked item waits on.');
  process.exit(2);
}

if (sh('git status --porcelain')) {
  console.error('idle: there are uncommitted changes. Commit and ship them first.');
  process.exit(2);
}
let unpushed = 0;
try {
  const branch = sh('git branch --show-current');
  if (branch) unpushed = Number(sh(`git rev-list --count origin/${branch}..HEAD`)) || 0;
} catch {
  // no remote branch to compare with: nothing to push
}
if (unpushed > 0) {
  console.error(`idle: ${unpushed} commit(s) are not on the remote branch. Ship them first (node tools/lane/ship.cjs).`);
  process.exit(2);
}

fs.writeFileSync(marker, JSON.stringify({ reason: arg, at: new Date().toISOString(), head: sh('git rev-parse HEAD') }) + '\n');
console.log(`idle: recorded (${arg}). The Stop hook lets the turn end until the owner writes again.`);
