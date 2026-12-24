// Checks the rendered skins of three flat boards: Fan-Tan's and Andar Bahar's bet boards (css/betboardskin.css, loaded by js/card-skin.js for
// .ftn-board, .ftn-kinds and .anb-picks) and Domino Links' dominoes (css/plaqueskin.css, loaded for .dml-row, drawn with assets/pieces/domino.webp).
// Each sheet must exist, must name the plaque and domino pictures that exist, and must reach its cells through the loader. Exit 1 on any finding.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const problems = [];

const card = read('js/card-skin.js');
const bet = read('css/betboardskin.css');
const plaque = read('css/plaqueskin.css');

const betRow = card.match(/\[\s*'([^']*)',\s*'css\/betboardskin\.css'\s*\]/);
if (!betRow) problems.push('js/card-skin.js: css/betboardskin.css is not loaded');
else {
  const sel = betRow[1].split(',').map((s) => s.trim());
  for (const need of ['.ftn-board', '.ftn-kinds', '.anb-picks']) if (!sel.includes(need)) problems.push(`css/betboardskin.css loader lacks ${need}`);
}
if (!/\.dml-row/.test(card.match(/\[\s*'([^']*)',\s*'css\/plaqueskin\.css'\s*\]/)?.[1] ?? '')) problems.push('js/card-skin.js: .dml-row is not in the plaqueskin loader row');

for (const sel of ['.ftn-board', '.ftn-kinds', '.anb-picks', '.ftn-num', '.ftn-kind', '.anb-bet']) {
  if (!bet.includes(sel)) problems.push(`css/betboardskin.css: no rule for ${sel}`);
}
for (const pic of ['plaque-ivory', 'plaque-pewter', 'plaque-gold']) {
  const path = `assets/pieces/${pic}.webp`;
  if (!bet.includes(`url(../${path})`)) problems.push(`css/betboardskin.css: ${path} is not used`);
  if (!existsSync(join(ROOT, path)) || statSync(join(ROOT, path)).size < 500) problems.push(`${path}: missing or too small`);
}

if (!/\.dml-domino:not\(\.empty\)::before[^}]*url\(\.\.\/assets\/pieces\/domino\.webp\)/.test(plaque)) problems.push('css/plaqueskin.css: no picture for .dml-domino:not(.empty)');
if (!existsSync(join(ROOT, 'assets/pieces/domino.webp'))) problems.push('assets/pieces/domino.webp: missing');
if (!/\.dml-domino:not\(\.empty\)\s*\{[^}]*height: 46px/.test(plaque)) problems.push('css/plaqueskin.css: the domino box height (46px) for the picture is missing');

if (problems.length) {
  console.log(problems.map((p) => `FAIL ${p}`).join('\n'));
  process.exit(1);
}
console.log('boardskins ok: fan-tan and andar bahar bet boards, domino links dominoes: sheets, pictures and loader rows present');
