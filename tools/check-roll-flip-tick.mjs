// A roll or flip animation plays its own effect (sfx('dice'), sfx('coin') or sfx('flip')) once per throw or per coin. A game that copies a
// tick-per-frame loop into its roll or flip plays a generic tick for each step of the animation instead. The bug class is
// "roll-or-flip-animation-plays-generic-tick". This reads every game under js/games/ and fails on:
//   roll-or-flip-tick  a game that also plays a dice, coin or flip effect calls sfx('tick') inside a counted for loop (within the
//                      four lines above the call), so the tick plays once per step of the animation
//   stale              an entry in check-roll-flip-tick.baseline.json whose game no longer has the finding: remove it from the baseline
// Calls in comments are ignored. A tick outside a counted loop (a single cue, or a for-of over events) is not a finding.
// Games that already had the shape when this check was added are listed in check-roll-flip-tick.baseline.json, each one tracked by a
// backlog item. The baseline can only shrink: a new game with the shape fails. Fixing a listed game means giving its roll or flip the
// effect it owns and removing its line from the baseline.
// Scope: this guards sfx('tick') calls in js/games/. It does not judge which effect a game should use, only that a per-step tick is
// not the roll or flip itself. A tick in js/fx.js or js/minigames/ is not checked.
// Usage: node tools/check-roll-flip-tick.mjs [root]   (root defaults to this repo; exit 1 on a finding)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(here, '..');
const baseline = JSON.parse(fs.readFileSync(path.join(here, 'check-roll-flip-tick.baseline.json'), 'utf8'));

const TICK = /sfx\(\s*'tick'\s*\)/;
const EFFECT = /sfx\(\s*'(?:dice|coin|flip)'\s*\)/;
const LOOP = /(?<![\w$.])for\s*\(\s*(?:let|var)\s+[\w$]+\s*=/;
const LOOKBACK = 4;

// The line without its // comment. A string that holds // is rare in these games, and a leftover piece only adds a search line.
const code = (line) => line.replace(/\/\/.*$/, '');

// Line numbers (1-based) of the ticks that sit inside a loop in a file that also has a roll or flip effect.
function flaggedLines(src) {
  if (!EFFECT.test(src)) return [];
  const lines = src.split('\n');
  const hits = [];
  lines.forEach((line, i) => {
    if (!TICK.test(code(line))) return;
    for (let j = i - 1; j >= Math.max(0, i - LOOKBACK); j--) {
      if (LOOP.test(code(lines[j]))) { hits.push(i + 1); return; }
    }
  });
  return hits;
}

const dir = path.join(root, 'js', 'games');
const listed = new Set(baseline['roll-or-flip-tick'] ?? []);
const flagged = new Set();
const findings = [];
let scanned = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.js')).sort()) {
  scanned++;
  const rel = `js/games/${f}`;
  const lines = flaggedLines(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (!lines.length) continue;
  flagged.add(rel);
  if (listed.has(rel)) continue;
  for (const n of lines) findings.push(`${rel}:${n}: roll-or-flip-tick: a loop plays sfx('tick') for each step of a roll or flip in a game that also plays its dice, coin or flip effect; play that effect once for the throw or each coin, gated for reduced motion and turbo`);
}
for (const rel of listed) {
  if (fs.existsSync(path.join(root, rel)) && !flagged.has(rel)) findings.push(`${rel}: stale: no roll-or-flip tick left; remove it from check-roll-flip-tick.baseline.json`);
}

for (const x of findings) console.log(x);
console.log(`check-roll-flip-tick: ${scanned} game(s); ${findings.length} finding(s); ${flagged.size} game(s) with the shape, ${listed.size} listed in the baseline`);
process.exit(findings.length ? 1 : 0);
