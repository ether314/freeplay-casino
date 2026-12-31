// Checks the flat boards' rendered skins: css/betboardskin.css dresses Fan-Tan's number board and bets and Andar Bahar's picks, and css/plaqueskin.css
// dresses Domino Links' dealt dominoes. Each sheet's picture exists, js/card-skin.js loads the sheet for the classes the game draws, and each class is
// in that game's script. Exit 1 on any finding.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const problems = [];

const pictureOk = (rel) => {
  const p = join(ROOT, rel);
  if (!existsSync(p) || statSync(p).size < 500) problems.push(`${rel}: missing or too small`);
};

// the loader row for a sheet: its class list, as js/card-skin.js writes it
const loaderRow = (sheet) => {
  const m = read('js/card-skin.js').match(new RegExp(`\\[\\s*'([^']*)',\\s*'css/${sheet}'\\s*\\]`));
  return m ? m[1].split(',').map((s) => s.trim()) : null;
};

// Fan-Tan and Andar Bahar: the bet boards' sheet
const bet = read('css/betboardskin.css');
for (const rel of ['assets/pieces/plaque-ivory.webp', 'assets/pieces/plaque-silver.webp', 'assets/pieces/plaque-pewter.webp', 'assets/pieces/plaque-rose.webp', 'assets/pieces/plaque-gold.webp']) {
  pictureOk(rel);
  if (!bet.includes(rel.replace('assets/pieces/', '../assets/pieces/'))) problems.push(`css/betboardskin.css: ${rel} is not used`);
}
const betRow = loaderRow('betboardskin.css');
if (!betRow) problems.push('js/card-skin.js: css/betboardskin.css is not loaded');
else {
  for (const sel of ['.ftn-board', '.ftn-kinds', '.anb-picks']) if (!betRow.includes(sel)) problems.push(`js/card-skin.js: the betboardskin row lacks ${sel}`);
}
const fanJs = read('js/games/fantan.js');
const andJs = read('js/games/andarbahar.js');
if (!/'ftn-board'/.test(fanJs) || !/'ftn-kinds'/.test(fanJs)) problems.push('js/games/fantan.js: no ftn-board / ftn-kinds to dress');
if (!/'anb-picks'/.test(andJs)) problems.push('js/games/andarbahar.js: no anb-picks to dress');
for (const sel of ['ftn-num', 'ftn-kind', 'anb-bet']) if (!bet.includes(`.${sel}`)) problems.push(`css/betboardskin.css: .${sel} is not dressed`);

// Domino Links: the dealt domino takes the ivory render, and the row loads the plaque sheet
const plaque = read('css/plaqueskin.css');
pictureOk('assets/pieces/domino.webp');
if (!/\.dml-domino:not\(\.empty\) \{ background: url\(\.\.\/assets\/pieces\/domino\.webp\)/.test(plaque)) problems.push('css/plaqueskin.css: a dealt Domino Links domino does not take the ivory render');
const plaqueRow = loaderRow('plaqueskin.css');
if (!plaqueRow || !plaqueRow.includes('.dml-row')) problems.push('js/card-skin.js: the plaqueskin row does not load for .dml-row');
if (!/'dml-row'/.test(read('js/games/dominolinks.js'))) problems.push('js/games/dominolinks.js: no dml-row to dress');

if (problems.length) {
  console.log(problems.map((p) => `FAIL ${p}`).join('\n'));
  process.exit(1);
}
console.log('flatskins ok: bet boards and Domino Links dressed, loader rows and pictures present');
