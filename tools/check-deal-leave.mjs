// A game's deal is an async sequence of sleeps (a flip, a result sound, a coin shower). When the player leaves the game mid-round, the
// deal must stop: its sleeps must be sleepHere(ms, live), where live is a mount-level flag that unmount() turns off, so the remaining
// effects never play on the next screen. The round's stake is still paid by owedRound's close(), so nothing is lost by stopping.
// The bug class is "round-animation-continues-after-leave". This reads every game under js/games/ and fails on:
//   bare-sleep   a game that uses owedRound() still calls a plain sleep(ms) (directly or through a local helper), which keeps running after the player leaves
//   no-flag      a game passes sleepHere(ms, () => name) (or () => !name) but unmount() does not set `name` to the value that stops the wait
//                (() => name needs `name = false`; () => !name needs `name = true`). Only the unmount() body is searched.
//   stale        an entry in check-deal-leave.baseline.json that no longer has the finding: remove it from the baseline
// Games that already had a bare sleep when this check was added are listed in check-deal-leave.baseline.json. The baseline can only
// shrink: a new game, or an old one that gains a bare sleep, fails. Fixing a listed game means changing its sleeps to sleepHere and
// removing its line from the baseline.
// Status: run by tools/check-lane.mjs --quick (with its self-test, tools/check-deal-leave-selftest.mjs), so the lane check fails on a
// new bare sleep. The baseline is empty: every game now uses sleepHere. The unmount() search counts braces and ignores strings and comments.
// The bug class "deal-sleep-runs-after-leave" (a deal that awaits a bare sleep or timer with no mount-level flag) is the same shape
// as "round-animation-continues-after-leave", and this check is its guard.
// Usage: node tools/check-deal-leave.mjs [root]   (root defaults to this repo; exit 1 on a finding)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.join(here, '..');
const baseline = JSON.parse(fs.readFileSync(path.join(here, 'check-deal-leave.baseline.json'), 'utf8'));

// Comment lines do not count: a sentence that quotes sleep( is not a call.
const code = (text) => text.split('\n').filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join('\n');
// A plain sleep( call: not sleepHere(, not a method (x.sleep() or a property), not part of a longer name.
const BARE = /(?<![\w$.])sleep\s*\(/;
const OWED = /\bowedRound\(\)/;
// sleepHere(ms, () => name) or sleepHere(ms, () => !name), where name may be a member path such as this.live or s.live.
const SLEEP_HERE = /\bsleepHere\([^;]*?\(\)\s*=>\s*(!?)\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)/g;
const UNMOUNT = /\bunmount\s*\([^)]*\)\s*\{/;

// The text of unmount(), from its name to its matching close brace. Empty when the game has no unmount().
function unmountBody(text) {
  const m = UNMOUNT.exec(text);
  if (!m) return '';
  let depth = 0;
  for (let i = m.index + m[0].length - 1; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return text.slice(m.index, i + 1);
  }
  return '';
}

// A waiting sleepHere(ms, () => name) stops when name is false; one with () => !name stops when name is true. unmount() must set
// that value. A declaration (let/const/var) does not count, and neither does ==, ===, or a longer name.
const esc = (s) => s.replace(/[$.]/g, '\\$&');
const stopsWith = (name, value, scope) =>
  new RegExp(`(?<!\\b(?:let|const|var)\\s+)(?<![\\w$.])${esc(name)}\\s*=\\s*${value}\\b`).test(scope);

const dir = path.join(root, 'js', 'games');
const hits = { 'bare-sleep': new Set() };
const messages = [];
let scanned = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.js')).sort()) {
  scanned++;
  const rel = `js/games/${f}`;
  const text = code(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (OWED.test(text) && BARE.test(text)) {
    hits['bare-sleep'].add(rel);
    messages.push(`${rel}: bare-sleep: an owedRound game calls a plain sleep(); use sleepHere(ms, () => <its mount-level flag>)`);
  }
  const unmount = unmountBody(text);
  for (const m of text.matchAll(SLEEP_HERE)) {
    const [, neg, name] = m;
    const stop = neg ? 'true' : 'false';
    if (!stopsWith(name, stop, unmount)) {
      messages.push(`${rel}: no-flag: sleepHere waits on "${neg}${name}"; unmount() must set "${name} = ${stop}" to stop it`);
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
