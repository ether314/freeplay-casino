// The wheel family's pictures (css/families/wheels.css, tools/assets/family_wheels.py). A static check, no browser:
//   - the stylesheet is linked in index.html after css/families.css and before css/theme.css;
//   - every url() in it names a file that exists, and the three pictures are WebP;
//   - every selector is scoped to the wheels family (no rule reaches another family or the lobby);
//   - the sheet moves nothing: no animation, transition or keyframes, no size or position properties;
//   - the generator names the three outputs.
// Run from the repo root: node tools/playtest/families-wheels-check.cjs   (exit 0 when every check passes)
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let failed = 0;
const fail = (msg) => { failed++; console.error('FAIL ' + msg); };
const ok = (msg) => console.log('ok   ' + msg);

const SHEET = 'css/families/wheels.css';
const sheet = fs.existsSync(path.join(ROOT, SHEET)) ? read(SHEET) : null;
if (sheet === null) fail(`${SHEET} is missing`);
else ok(`${SHEET} exists`);

// 1. linked in index.html, after families.css and before theme.css
const html = read('index.html');
const order = ['css/families.css', SHEET, 'css/theme.css'].map((h) => html.indexOf(`href="${h}"`));
if (order.some((i) => i < 0)) fail('index.html does not link css/families.css, css/families/wheels.css and css/theme.css');
else if (!(order[0] < order[1] && order[1] < order[2])) fail('css/families/wheels.css is not linked between css/families.css and css/theme.css');
else ok('linked in index.html between css/families.css and css/theme.css');

if (sheet !== null) {
  const css = sheet.replace(/\/\*[\s\S]*?\*\//g, '');

  // 2. url() targets exist, and the pictures are WebP (RIFF....WEBP)
  const urls = [...css.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]);
  if (urls.length === 0) fail('no picture is named in the sheet');
  for (const u of urls) {
    const file = path.resolve(ROOT, 'css/families', u);
    if (!fs.existsSync(file)) { fail(`${u} does not exist`); continue; }
    if (!u.startsWith('../../assets/families/wheels/')) continue; // the stage picture is the roulette stage, checked elsewhere
    const head = fs.readFileSync(file).subarray(0, 12).toString('latin1');
    if (!(head.startsWith('RIFF') && head.slice(8) === 'WEBP')) fail(`${u} is not WebP`);
  }
  if (urls.filter((u) => u.includes('/families/wheels/')).length === 3) ok('the backdrop, stand and burst are named and exist as WebP');
  else fail('the sheet must name the three wheel-family pictures');

  // 3. every selector is scoped to the wheels family
  const selectors = [...css.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter(Boolean);
  const stray = selectors.filter((s) => !s.includes("data-family='wheels'"));
  if (stray.length) fail(`selectors not scoped to the wheels family: ${stray.join(' | ')}`);
  else ok(`all ${selectors.length} selectors are scoped to data-family='wheels'`);

  // 4. the sheet moves nothing
  const moves = /(animation|transition|@keyframes|\b(width|height|margin|padding|top|left|inset)\s*:)/.test(css);
  if (moves) fail('the sheet changes motion or a box size: it must stay pictures and tokens only');
  else ok('no animation, transition or size change in the sheet');
}

// 5. the generator names its three outputs
const gen = 'tools/assets/family_wheels.py';
if (!fs.existsSync(path.join(ROOT, gen))) fail(`${gen} is missing`);
else {
  const g = read(gen);
  const names = ['backdrop', 'stand', 'burst'].filter((n) => g.includes(`'${n}'`) || g.includes(`"${n}"`));
  if (names.length === 3 && g.includes('assets/families/wheels')) ok('the generator writes the three pictures to assets/families/wheels');
  else fail('the generator does not write all three pictures');
}

if (failed) { console.error(`${failed} check(s) failed`); process.exit(1); }
console.log('families-wheels-check: all checks passed');
