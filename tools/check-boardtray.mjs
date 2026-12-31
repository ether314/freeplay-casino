// Checks the puzzle boards' walnut-and-brass tray (css/boardtrayskin.css): the picture exists, the sheet names exactly the boards that
// css/scene.css names for its violet light, and js/card-skin.js loads the sheet for exactly those boards. Exit 1 on any finding.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const problems = [];

const boardList = (css) => {
  const m = css.match(/^body :is\(([^)]*)\) \{/m);
  return m ? m[1].split(',').map((s) => s.trim()).filter(Boolean) : null;
};

const sceneList = boardList(read('css/scene.css'));
const trayList = boardList(read('css/boardtrayskin.css'));
if (!sceneList) problems.push('css/scene.css: the board list is not found');
if (!trayList) problems.push('css/boardtrayskin.css: the board list is not found');
if (sceneList && trayList) {
  const a = new Set(sceneList);
  const b = new Set(trayList);
  const missing = [...a].filter((x) => !b.has(x));
  const extra = [...b].filter((x) => !a.has(x));
  if (missing.length || extra.length) problems.push(`board list differs: missing ${missing.join(' ') || '-'}; extra ${extra.join(' ') || '-'}`);
}

const pic = 'assets/pieces/board-tray.webp';
if (!existsSync(join(ROOT, pic)) || statSync(join(ROOT, pic)).size < 500) problems.push(`${pic}: missing or too small`);
if (!/url\('\.\.\/assets\/pieces\/board-tray\.webp'\)/.test(read('css/boardtrayskin.css'))) problems.push('css/boardtrayskin.css: the picture is not referenced');

// the five boards whose pieces reach the rim take a slimmer tray that stands outside the box: its band (11 px at 20 px wide, scaled) must end
// outside the box edge, so the outset is at least the band's thickness
const RIM = ['bb-board', 'frg-board', 'rdl-board', 'wsc-board', 'zz-board'];
const slim = read('css/boardtrayskin.css').match(/^html body :is\(([^)]*)\) \{ border-image: url\('\.\.\/assets\/pieces\/board-tray\.webp'\) 40 \/ ([\d.]+)px \/ ([\d.]+)px round; \}/m);
if (!slim) problems.push('css/boardtrayskin.css: the slim tray for the five rim boards is missing');
else {
  const list = slim[1].split(',').map((s) => s.trim().slice(1)).sort();
  if (list.join(' ') !== [...RIM].sort().join(' ')) problems.push(`slim tray list differs: ${list.join(' ')}`);
  const band = (11 * parseFloat(slim[2])) / 20;
  const outset = parseFloat(slim[3]);
  if (!(outset >= band)) problems.push(`slim tray reaches into the box: outset ${outset} px, band ${band.toFixed(2)} px`);
}

// the flat stages (Domino Chain's row, Gap Fill's line) are not -board classes: the sheet frames them in its own rule, and the loader must name them too
const FLAT = ['.dm-row', '.gf-line'];
const flat = read('css/boardtrayskin.css').match(/^html body :is\(([^)]*)\) \{ border-image: url\('\.\.\/assets\/pieces\/board-tray\.webp'\) 40 \/ 20px \/ 4px round; \}/m);
if (!flat) problems.push('css/boardtrayskin.css: the flat tray rule for the Domino Chain row and the Gap Fill line is missing');
else {
  const list = flat[1].split(',').map((s) => s.trim()).filter(Boolean).sort();
  if (list.join(' ') !== [...FLAT].sort().join(' ')) problems.push(`flat tray list differs: ${list.join(' ') || '-'}`);
}

// every css/boardtrayskin.css loader entry counts, not only the first: the union must name the board list and the flat stages, exactly
const loaderSelectors = [];
for (const m of read('js/card-skin.js').matchAll(/\[\s*'([^']*)',\s*'css\/boardtrayskin\.css'\s*\]/g)) {
  loaderSelectors.push(...m[1].split(',').map((s) => s.trim()).filter(Boolean));
}
if (!loaderSelectors.length) problems.push('js/card-skin.js: css/boardtrayskin.css is not loaded');
else if (sceneList) {
  const a = new Set([...sceneList, ...FLAT]);
  const b = new Set(loaderSelectors);
  const missing = [...a].filter((x) => !b.has(x));
  const extra = [...b].filter((x) => !a.has(x));
  if (missing.length || extra.length) problems.push(`js/card-skin.js list differs: missing ${missing.join(' ') || '-'}; extra ${extra.join(' ') || '-'}`);
}

if (problems.length) {
  console.log(problems.map((p) => `FAIL ${p}`).join('\n'));
  process.exit(1);
}
console.log(`boardtray ok: ${trayList.length} boards, picture present, loader list matches`);
