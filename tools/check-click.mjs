// Looks for the button click on a lost round (the loss-plays-click bug: a template game reused the click where a lose effect belongs).
// The rule: a sfx call that names 'click' (also inside an expression, such as ret === 0 ? 'lose' : 'click') within two lines of,
// and in the same branch as, a className line that can set 'lose' (literal or built by an expression). The click on a push
// (className 'dice-message', a return equal to the stake) and a click guarded to a push alone
// (if (payout === stake) sfx('click')) are correct and are not flagged. A click farther from the result line (Balloon Pump's pop) is not seen.
// Usage: node tools/check-click.mjs
// Exits 1 on a click on a loss that is not listed in KNOWN_OPEN, and on a KNOWN_OPEN entry that no longer matches (remove it
// once the game is fixed). Also self-tests the rule on samples.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOSE = /className\s*=[^;]*['"` ]lose['"`]/;
const CLICK = /sfx\([^;]*['"`]click['"`]/;
const PUSH_ONLY = /if \([^()]*===\s*(stake\w*|'push')\)\s*sfx\(\s*'click'\s*\)/; // a click for a push alone is not a loss
const LOSE_ELSE_CLICK = /sfx\([^;]*<\s*stake\w*\s*\?\s*'lose'\s*:\s*'click'\s*\)/; // 'lose' below the stake, else 'click': that click is a push or a win
const WINDOW = 2; // lines either side of the click in which a loss result line counts
const BLOCK_EDGE = /^\s*\}/; // a line that closes or changes a block, such as '} else if': a neighboring branch does not count

// Games that still click on a lost round, by file with the number of such clicks (a count, so that moved lines do not matter).
// tightrope.js is another session's file. Tide Pools, Pack Rip and Cluster Pop now play 'lose' below the stake and click only on a push or a win.
const KNOWN_OPEN = { 'tightrope.js': 1 };

// Returns the 1-based line numbers of the clicks that the rule above flags.
export function clickOnLoss(src) {
  const lines = src.split('\n');
  const bad = [];
  lines.forEach((line, i) => {
    if (!CLICK.test(line) || PUSH_ONLY.test(line) || LOSE_ELSE_CLICK.test(line)) return;
    if (LOSE.test(line)) bad.push(i + 1);
    for (const dir of [-1, 1]) {
      for (let k = 1; k <= WINDOW; k++) {
        const j = i + dir * k;
        if (j < 0 || j >= lines.length || BLOCK_EDGE.test(lines[j])) break;
        if (LOSE.test(lines[j])) { bad.push(i + 1); break; }
      }
    }
  });
  return [...new Set(bad)];
}

// The rule must flag each form of click on a lost round and pass a quiet-win click, or the check is not checking anything.
const SAMPLES_BAD = [
  "if (ret === 0) {\n  sfx('click');\n  message.className = 'dice-message lose';\n}",
  "} else if (isQuietWin(ret, stake) || ret < stake) {\n  sfx('click');\n  message.className = 'dice-message' + (ret < stake ? ' lose' : '');\n}",
  "if (ret < stake) {\n  sfx(ret === 0 ? 'lose' : 'click');\n  message.className = 'dice-message lose';\n}",
  "sfx('click');\nmessage.className = 'dice-message ' + (won ? 'win' : 'lose');",
  "if (!win) { sfx('click'); message.className = 'dice-message plk-msg lose'; }",
];
const SAMPLES_OK = [
  "if (ret < stake) {\n  sfx('lose');\n  message.className = 'dice-message lose';\n} else if (quiet) {\n  sfx('click');\n  message.className = 'dice-message';\n}",
  "if (ret <= stake) {\n  sfx(ret < stake ? 'lose' : 'click');\n  message.className = 'dice-message' + (ret < stake ? ' lose' : '');\n}",
  "else if (totalPayout === stakeSpent) sfx('click');\nelse sfx('lose');\nmessage.className = 'dice-message ' + (totalPayout < stakeSpent ? 'lose' : '');",
];
if (SAMPLES_BAD.some((s) => clickOnLoss(s).length !== 1) || SAMPLES_OK.some((s) => clickOnLoss(s).length !== 0)) {
  console.log('self-test failed: the loss rule does not flag a sample it must, or flags one it must not');
  process.exit(1);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'js', 'games');
const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
const fresh = [];
const known = [];
const stale = [];
for (const f of files) {
  const hits = clickOnLoss(readFileSync(join(dir, f), 'utf8')).map((line) => `js/games/${f}:${line}`);
  const allowed = KNOWN_OPEN[f] || 0;
  if (hits.length > allowed) fresh.push(...hits);
  else known.push(...hits);
}
for (const [f, n] of Object.entries(KNOWN_OPEN)) {
  const got = files.includes(f) ? clickOnLoss(readFileSync(join(dir, f), 'utf8')).length : 0;
  if (got < n) stale.push(`js/games/${f}: ${n} listed, ${got} found`);
}
console.log(`game files read: ${files.length}; new clicks on a lost round: ${fresh.length}; known and still open: ${known.length}`);
for (const hit of known) console.log(`KNOWN OPEN     ${hit}`);
for (const hit of fresh) console.log(`CLICK ON LOSS  ${hit}`);
for (const entry of stale) console.log(`STALE ENTRY    ${entry}: lower or remove it in KNOWN_OPEN`);
if (fresh.length || stale.length) process.exit(1);
console.log('no new click on a lost round found by this rule; the known open ones above are not fixed');
