// Checks that each lobby blurb's return figure agrees with its README game-table row, at the blurb's own precision.
// A blurb that says "96%" or "96.18%" is compared with the README figure rounded half-up to the same number of decimals.
// Usage: node tools/check-blurbs.mjs      (exits 1 when a figure disagrees, or when no blurb was compared at all)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const main = readFileSync(join(root, 'js', 'main.js'), 'utf8');
const readme = readFileSync(join(root, 'README.md'), 'utf8');

const entries = [...main.matchAll(/\{ id: '([a-z0-9]+)', name: '([^']+)', cat: '\w+', blurb: '([^']*)'/g)].map((m) => ({ name: m[2], blurb: m[3] }));
const rows = new Map();
for (const line of readme.split('\n')) {
  if (!line.startsWith('|')) continue;
  const cells = line.split('|').map((c) => c.trim());
  if (cells.length < 4) continue;
  if (!rows.has(cells[1])) rows.set(cells[1], cells[3]);
}
// Round half-up to d decimals, avoiding float error by working in integers of 10^-d.
const roundTo = (x, d) => Math.round(Number((x * 10 ** d).toPrecision(12))) / 10 ** d;
const figure = (s) => {
  const m = s.match(/(\d+(?:\.\d+)?)%/);
  return m ? m[1] : null;
};

let checked = 0;
const bad = [];
for (const { name, blurb } of entries) {
  const bf = figure(blurb);
  if (!bf) continue;
  const row = rows.get(name) ?? rows.get(`${name} (player-favoured)`);
  if (row === undefined) continue;
  const rf = figure(row);
  if (!rf) continue;
  checked++;
  const d = bf.includes('.') ? bf.split('.')[1].length : 0;
  if (Math.abs(roundTo(Number(rf), d) - Number(bf)) > 1e-9) bad.push(`${name}: blurb ${bf}%, README ${rf}%`);
}
// The "Your numbers" paragraph must state the usual 96% and the Player-favored 102% as a category, and must not name a fixed
// number of bonus games or list them by name (the count goes stale whenever a game is added or moved).
const honestMatch = main.match(/class: 'honest', text: '([^']*)'/);
if (!honestMatch) {
  bad.push('Your numbers paragraph (class honest) not found in js/main.js');
} else {
  const honest = honestMatch[1];
  if (!honest.includes('96%')) bad.push('Your numbers paragraph does not state the usual 96% return');
  if (!honest.includes('102%')) bad.push('Your numbers paragraph does not state the Player-favored 102% return');
  const count = /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)\s+(?:of\s+(?:the\s+)?)?(?:Player-favou?red|bonus)\b/i;
  if (count.test(honest)) bad.push('Your numbers paragraph names a fixed number of Player-favored games');
  if (/Player-favou?red[^.]*\(/i.test(honest)) bad.push('Your numbers paragraph lists Player-favored games by name');
}
console.log(`blurbs with a return figure and a README row: ${checked}`);
// Zero compared means the lobby or README format drifted and the figures are not checked at all: a failure, never a pass.
if (checked === 0) bad.push('no blurb was compared with a README row: the lobby or README format may have drifted');
if (bad.length) {
  for (const b of bad) console.log(`MISMATCH  ${b}`);
  process.exit(1);
}
console.log('every blurb agrees with its README row at the blurb precision');
