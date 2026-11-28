#!/usr/bin/env node
// Lets a lane say that every open item in its backlog is blocked, so the Stop hook (tools/lane-keepalive.sh) stops asking it to keep working.
//
//   node tools/lane/idle.cjs --lane <name> "<one-line reason>"   writes .git/lane-idle (never committed); the hook then lets the turn end
//   node tools/lane/idle.cjs --clear                             removes it
//
// A lane may go idle only when it has tried to resolve each block itself (see "Blocked items: resolve them yourself" in docs/lanes/README.md).
// So this reads the "## Blocked" section of docs/lanes/<name>.md, the bullets before any "###" subheading, and refuses unless every bullet holds
// "Person-only:" (a thing only a person can do) or "Tried:" (what the lane did, and the evidence it failed). It also refuses with uncommitted
// changes or commits that are not on origin/<branch>, because then there is still something to do. The marker is removed by the owner's next
// message (tools/lane/continue-hook.sh, a UserPromptSubmit hook), so a scheduled run or a "continue" starts the lane again.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const sh = (cmd) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const fail = (msg) => { console.error(msg); process.exit(2); };

const args = process.argv.slice(2);
let lane = null;
const rest = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--lane') lane = args[++i] || null;
  else rest.push(args[i]);
}
const arg = rest.join(' ').trim();

let gitdir;
let top;
try {
  gitdir = sh('git rev-parse --absolute-git-dir');
  top = sh('git rev-parse --show-toplevel');
} catch {
  fail('idle: not inside a git repository.');
}
const marker = path.join(gitdir, 'lane-idle');

if (arg === '--clear') {
  fs.rmSync(marker, { force: true });
  console.log('idle: cleared. The Stop hook keeps the lane working again.');
  process.exit(0);
}

if (arg.length < 10 || arg.length > 300) {
  fail('idle: give a one-line reason of 10 to 300 characters, naming what each blocked item waits on.');
}
if (!lane || !/^[a-z]+$/.test(lane)) fail('idle: name your lane with --lane <games|features|feel|ui|art>.');

// The blocked items: bullets of the "## Blocked" section, before any "###" subheading, with their continuation lines.
function blockedBullets(file) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const start = lines.findIndex((l) => /^## Blocked/.test(l));
  if (start < 0) return null;
  const bullets = [];
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i];
    if (/^#{2,3} /.test(l)) break;
    if (/^- /.test(l)) bullets.push(l);
    else if (bullets.length && /^\s+\S/.test(l)) bullets[bullets.length - 1] += ' ' + l.trim();
  }
  return bullets;
}
const notes = path.join(top, 'docs', 'lanes', `${lane}.md`);
if (!fs.existsSync(notes)) fail(`idle: ${path.relative(top, notes)} does not exist.`);
const bullets = blockedBullets(notes);
if (bullets === null || bullets.length === 0) {
  fail(`idle: ${path.relative(top, notes)} has no blocked items under "## Blocked". If an item is open, take it; if one is blocked, write it there first.`);
}
const untried = bullets.filter((b) => !/Person-only:|Tried:/.test(b));
if (untried.length) {
  console.error('idle: these blocked items have neither "Tried:" nor "Person-only:". Resolve each block yourself (docs/lanes/README.md, "Blocked items: resolve them yourself"), then record what you tried:');
  for (const b of untried) console.error(`  ${b.slice(0, 110)}${b.length > 110 ? '...' : ''}`);
  process.exit(2);
}

if (sh('git status --porcelain')) fail('idle: there are uncommitted changes. Commit and ship them first.');
let unpushed = 0;
try {
  const branch = sh('git branch --show-current');
  if (branch) unpushed = Number(sh(`git rev-list --count origin/${branch}..HEAD`)) || 0;
} catch {
  // no remote branch to compare with: nothing to push
}
if (unpushed > 0) fail(`idle: ${unpushed} commit(s) are not on the remote branch. Ship them first (node tools/lane/ship.cjs).`);

fs.writeFileSync(marker, JSON.stringify({ lane, reason: arg, at: new Date().toISOString(), head: sh('git rev-parse HEAD') }) + '\n');
console.log(`idle: recorded for the ${lane} lane (${arg}). The Stop hook lets the turn end until the owner writes again.`);
