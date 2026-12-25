// A game's deal is an async sequence of sleeps (a flip, a result sound, a coin shower). When the player leaves the game mid-round, the
// deal must stop: its sleeps must be sleepHere(ms, live), where live is a mount-level flag that unmount() turns off, so the remaining
// effects never play on the next screen. The round's stake is still paid by owedRound's close(), so nothing is lost by stopping.
// The bug class is "round-animation-continues-after-leave". This reads every game under js/games/ and fails on:
//   bare-sleep   a game that uses owedRound() still awaits a plain sleep(ms), which keeps running after the player leaves
//   no-flag      a game passes sleepHere(ms, () => name) but nothing sets `name` to true or false, so unmount() cannot stop it
//   stale        an entry in check-deal-leave.baseline.json that no longer has the finding: remove it from the baseline
// Games that already had a bare sleep when this check was added are listed in check-deal-leave.baseline.json. The baseline can only
// shrink: a new game, or an old one that gains a bare sleep, fails. Fixing a listed game means changing its sleeps to sleepHere and
// removing its line from the baseline.
// Usage: node tools/check-deal-leave.mjs [root]   (root defaults to this repo; exit 1 on a finding)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.join(here, '..');
const baseline = JSON.parse(fs.readFileSync(path.join(here, 'check-deal-leave.baseline.json'), 'utf8'));

// Comment lines do not count: a sentence that quotes await sleep( is not a call.
const code = (text) => text.split('\n').filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join('\n');
const BARE = /\bawait\s+sleep\(/;
const OWED = /\bowedRound\(\)/;
const SLEEP_HERE = /\bsleepHere\([^;]*?\(\)\s*=>\s*!?\s*([A-Za-z_$][\w$]*)/g;

const dir = path.join(root, 'js', 'games');
const hits = { 'bare-sleep': new Set(), 'no-flag': new Set() };
const messages = [];
let scanned = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.js')).sort()) {
  scanned++;
  const rel = `js/games/${f}`;
  const text = code(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (OWED.test(text) && BARE.test(text)) {
    hits['bare-sleep'].add(rel);
    messages.push(`${rel}: bare-sleep: an owedRound game awaits a plain sleep(); use sleepHere(ms, () => <its mount-level flag>)`);
  }
  for (const m of text.matchAll(SLEEP_HERE)) {
    const name = m[1];
    const assigned = new RegExp(`(?<!let\\s|const\\s)\\b${name}\\s*=\\s*(true|false)\\b`);
    if (!assigned.test(text)) {
      hits['no-flag'].add(rel);
      messages.push(`${rel}: no-flag: sleepHere waits on "${name}", which nothing sets to true or false (unmount must turn it off)`);
      break;
    }
  }
}

// The baseline tolerates only the listed bare-sleep games. Every other hit is a finding, and a listed game that is clean is stale.
const listed = baseline['bare-sleep'] ?? [];
const findings = messages.filter((m) => !m.includes(': bare-sleep: ') || !listed.includes(m.split(':')[0]));
for (const rel of listed) {
  if (!hits['bare-sleep'].has(rel)) findings.push(`${rel}: stale: no bare sleep left; remove it from check-deal-leave.baseline.json`);
}

for (const x of findings) console.log(x);
console.log(`check-deal-leave: ${scanned} game(s); ${findings.length} finding(s); ${hits['bare-sleep'].size} bare-sleep game(s), ${listed.length} listed in the baseline`);
process.exit(findings.length ? 1 : 0);
