// Checks that Blackjack Boost states its naturals pay in one notation, "2.20 to 1", on the table header (subtitle),
// the rules line (note), the lobby blurb and the README game table row, and never "2.2:1" or "2.2 to 1" there.
// Usage: node tools/check-boost-notation.mjs      (exits 1 when a copy string disagrees)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const boost = readFileSync(join(root, 'js', 'games', 'blackjack-boost.js'), 'utf8');
const main = readFileSync(join(root, 'js', 'main.js'), 'utf8');
const readme = readFileSync(join(root, 'README.md'), 'utf8');

const subtitle = boost.match(/subtitle: '([^']*)'/)?.[1] ?? '';
const note = boost.match(/note: '([^']*)'/)?.[1] ?? '';
const blurb = main.match(/id: 'blackjackboost'[^\n]*?blurb: '([^']*)'/)?.[1] ?? '';
const readmeRow = readme.match(/^\| Blackjack Boost \(player-favored\) \|([^\n]*)$/m)?.[1] ?? '';

const bad = [];
if (!subtitle.includes('naturals pay 2.20 to 1')) bad.push(`table header says "${subtitle}", expected "naturals pay 2.20 to 1"`);
if (!note.includes('a natural 2.20 to 1')) bad.push(`rules line says "${note}", expected "a natural 2.20 to 1"`);
if (!blurb.includes('naturals pay 2.20 to 1')) bad.push(`lobby blurb says "${blurb}", expected "naturals pay 2.20 to 1"`);
if (!readmeRow.includes('naturals paying 2.20 to 1')) bad.push(`README game table row says "${readmeRow.trim()}", expected "naturals paying 2.20 to 1"`);
for (const [where, text] of [['table header', subtitle], ['rules line', note], ['lobby blurb', blurb], ['README game table row', readmeRow]]) {
  if (/2\.2(:1| to 1)/.test(text.replace(/2\.20 to 1/g, ''))) bad.push(`${where} uses a one-decimal pay ("2.2"): "${text}"`);
}
if (bad.length) {
  for (const b of bad) console.log(`MISMATCH  ${b}`);
  process.exit(1);
}
console.log('Blackjack Boost states its naturals pay as 2.20 to 1 on the header, the rules line and the lobby blurb');
