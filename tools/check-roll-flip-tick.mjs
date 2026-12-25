// A roll or flip animation plays its own effect (sfx('dice'), sfx('coin') or sfx('flip')) once per throw or per coin. A game that copies a
// tick-per-frame loop into its roll or flip plays a generic tick for each step of the animation instead. The bug class is
// "roll-or-flip-animation-plays-generic-tick". This reads every game under js/games/ and fails on:
//   roll-or-flip-tick  a game that also plays a dice, coin or flip effect calls sfx('tick') inside a counted for loop (the loop's
//                      braces, or a braceless loop body, enclose the call), so the tick plays once per step of the animation
//   stale              a baseline entry that allows more offending ticks than its game now has: lower or remove the entry in
//                      check-roll-flip-tick.baseline.json
// Comments (// and /* */) are ignored. A tick outside a counted loop (a single cue, or a for-of over events) is not a finding. Loop scope
// comes from brace matching on the code, not from a line window, so a loop that closed above a cue does not enclose it.
// Games that already had the shape when this check was added are listed in check-roll-flip-tick.baseline.json with the number of
// offending ticks they may keep, each one tracked by a backlog item. A listed game is still checked: a second offending tick in it
// fails. Fixing a listed game means giving its roll or flip the effect it owns and lowering its count to zero (remove the entry).
// Scope: this guards sfx('tick') calls in js/games/. It does not judge which effect a game should use, only that a per-step tick is
// not the roll or flip itself. A tick in js/fx.js or js/minigames/ is not checked.
// Usage: node tools/check-roll-flip-tick.mjs [root]   (root defaults to this repo; exit 1 on a finding)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(here, '..');
const baseline = JSON.parse(fs.readFileSync(path.join(here, 'check-roll-flip-tick.baseline.json'), 'utf8'));

const TICK = /sfx\(\s*'tick'\s*\)/g;
const EFFECT = /sfx\(\s*'(?:dice|coin|flip)'\s*\)/;
const COUNTED_HEADER = /^\(\s*(?:let|var)\s+[\w$]+\s*=/;

// Returns src with every comment blanked to spaces (newlines kept). String literals are kept, because the tick and effect calls
// name their effect in a string. Same length as src, so indexes match.
function stripComments(src) {
  const out = [];
  const n = src.length;
  let i = 0;
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '"' || c === "'" || c === '`') {
      out.push(c); i++;
      while (i < n && src[i] !== c) {
        if (src[i] === '\\') { out.push(src[i], src[i + 1] ?? ''); i += 2; continue; }
        out.push(src[i]); i++;
      }
      if (i < n) { out.push(c); i++; }
      continue;
    }
    if (c === '/' && d === '/') {
      while (i < n && src[i] !== '\n') { out.push(' '); i++; }
      continue;
    }
    if (c === '/' && d === '*') {
      out.push(' ', ' '); i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { out.push(src[i] === '\n' ? '\n' : ' '); i++; }
      if (i < n) { out.push(' ', ' '); i += 2; }
      continue;
    }
    out.push(c); i++;
  }
  return out.join('');
}

// Same as src with the contents of string literals blanked too (quotes kept): the brace and paren structure only.
function structure(src) {
  return src.replace(/(["'`])(?:\\[\s\S]|(?!\1)[^\\])*\1/g, (m, q) => q + ' '.repeat(Math.max(0, m.length - 2)) + q);
}

// True when the '{' at index k opens the body of a counted for loop: `for (let|var name = ...) {`.
function isCountedLoopBody(s, k) {
  let j = k - 1;
  while (j >= 0 && /\s/.test(s[j])) j--;
  if (s[j] !== ')') return false;
  let depth = 0;
  let m = j;
  for (; m >= 0; m--) {
    if (s[m] === ')') depth++;
    else if (s[m] === '(') { depth--; if (depth === 0) break; }
  }
  if (m < 0) return false;
  const before = s.slice(0, m).trimEnd();
  return /(?<![\w$.])for$/.test(before) && COUNTED_HEADER.test(s.slice(m, j + 1));
}

// True when the statement that holds index p is a braceless body of a counted for loop: `for (let t = 0; ...) sfx('tick');`.
function isBracelessCountedBody(s, p) {
  let depth = 0;
  let k = p - 1;
  for (; k >= 0; k--) {
    const c = s[k];
    if (c === ')') depth++;
    else if (c === '(') depth--;
    else if (depth === 0 && (c === ';' || c === '{' || c === '}')) break;
  }
  const stmt = s.slice(k + 1, p).trimStart();
  if (!/^for\s*\(/.test(stmt)) return false;
  const open = stmt.indexOf('(');
  return COUNTED_HEADER.test(stmt.slice(open));
}

// True when the tick at index p sits inside any counted for loop body (walks out through every enclosing block).
function insideCountedLoop(s, p) {
  if (isBracelessCountedBody(s, p)) return true;
  let depth = 0;
  for (let k = p - 1; k >= 0; k--) {
    const c = s[k];
    if (c === '}') depth++;
    else if (c === '{') {
      if (depth > 0) depth--;
      else if (isCountedLoopBody(s, k)) return true;
    }
  }
  return false;
}

// 1-based line numbers of the ticks that sit inside a counted loop in a file that also has a roll or flip effect.
function flaggedLines(src) {
  const code = stripComments(src);
  if (!EFFECT.test(code)) return [];
  const s = structure(code);
  const hits = [];
  for (const m of code.matchAll(TICK)) {
    if (!insideCountedLoop(s, m.index)) continue;
    hits.push(code.slice(0, m.index).split('\n').length);
  }
  return hits;
}

const dir = path.join(root, 'js', 'games');
const allowed = baseline['roll-or-flip-tick'] ?? {};
const findings = [];
let scanned = 0;
let withShape = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.js')).sort()) {
  scanned++;
  const rel = `js/games/${f}`;
  const lines = flaggedLines(fs.readFileSync(path.join(dir, f), 'utf8'));
  const allow = allowed[rel] ?? 0;
  if (lines.length) withShape++;
  if (lines.length > allow) {
    const note = allow ? ` (the baseline allows ${allow})` : '';
    for (const n of lines) {
      findings.push(`${rel}:${n}: roll-or-flip-tick: a loop plays sfx('tick') for each step of a roll or flip in a game that also plays its dice, coin or flip effect${note}; play that effect once for the throw or each coin, gated for reduced motion and turbo`);
    }
  } else if (lines.length < allow) {
    findings.push(`${rel}: stale: ${lines.length} roll-or-flip tick(s) left, the baseline allows ${allow}; lower the count in check-roll-flip-tick.baseline.json`);
  }
}

for (const x of findings) console.log(x);
console.log(`check-roll-flip-tick: ${scanned} game(s); ${findings.length} finding(s); ${withShape} game(s) with the shape, ${Object.keys(allowed).length} listed in the baseline`);
process.exit(findings.length ? 1 : 0);
