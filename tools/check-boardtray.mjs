// Checks the puzzle boards' walnut-and-brass tray (css/boardtrayskin.css): the picture exists, the five rim boards have their slim outset tray, the sheet names exactly the boards that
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

// the five boards whose pieces reach the rim get the slimmer, outset tray (a separate rule, the last one in the sheet)
const slimMatch = read('css/boardtrayskin.css').match(/^html body :is\(([^)]*)\) \{ border-image: url\('\.\.\/assets\/pieces\/board-tray\.webp'\) 40 \/ 12px \/ 8px round; \}$/m);
const SLIM = ['.bb-board', '.frg-board', '.rdl-board', '.wsc-board', '.zz-board'];
if (!slimMatch) problems.push('css/boardtrayskin.css: the slim tray rule (40 / 12px / 8px) for the five rim boards is missing');
else {
  const got = slimMatch[1].split(',').map((s) => s.trim()).sort().join(' ');
  if (got !== [...SLIM].sort().join(' ')) problems.push(`slim tray list differs: ${got}`);
}
if (trayList && SLIM.some((b) => !trayList.includes(b))) problems.push('css/boardtrayskin.css: a slim board is not in the tray list');
if (/^html body :is\([^)]*\) \{ border-image: none; \}$/m.test(read('css/boardtrayskin.css'))) problems.push('css/boardtrayskin.css: a board is left without a tray (border-image: none)');

const entry = read('js/card-skin.js').match(/\[\s*'([^']*)',\s*'css\/boardtrayskin\.css'\s*\]/);
if (!entry) problems.push('js/card-skin.js: css/boardtrayskin.css is not loaded');
else if (sceneList) {
  const a = new Set(sceneList);
  const b = new Set(entry[1].split(',').map((s) => s.trim()).filter(Boolean));
  const missing = [...a].filter((x) => !b.has(x));
  const extra = [...b].filter((x) => !a.has(x));
  if (missing.length || extra.length) problems.push(`js/card-skin.js list differs: missing ${missing.join(' ') || '-'}; extra ${extra.join(' ') || '-'}`);
}

if (problems.length) {
  console.log(problems.map((p) => `FAIL ${p}`).join('\n'));
  process.exit(1);
}
console.log(`boardtray ok: ${trayList.length} boards, ${SLIM.length} slim, picture present, loader list matches`);
