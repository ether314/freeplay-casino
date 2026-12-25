// The arcade family's playful pieces (tools/assets/family_arcade.py, css/families.css): on Bucket Pick the ball is the rendered token
// and each peg the rendered pellet (assets/family/arcade-token.webp, arcade-pellet.webp). Checks:
//   - static: both WebP files exist, are extended WebP with alpha and have the sizes the generator writes (64 x 64, 32 x 32); the
//     css/families.css rules name them under the arcade family only, and add no animation or transition;
//   - browser, on Bucket Pick at 320, 390 and 1280 px with reduced motion: every peg and the ball inside a marked game part (no data-band)
//     show the family's picture, nothing animates on them, and with the family taken off the main view none of them shows it;
//   - the pieces keep their place and size with the family on and off (the picture changes, the layout does not).
// Serves the repo on a free port under the hosted headers. Usage: node tools/playtest/family-arcade-pieces-check.cjs
// (needs Playwright with Chromium). The browser part fails if no peg or ball is found: a route that renders none proves nothing.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const HEADERS = Object.fromEntries(JSON.parse(read('firebase.json')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));
const ROUTE = 'bucketpick';
const WIDTHS = [320, 390, 1280];
const TOKEN = 'assets/family/arcade-token.webp';
const PELLET = 'assets/family/arcade-pellet.webp';

const problems = [];
const fail = (m) => { if (problems.length < 60) problems.push(m); };

// 1. the files
const webpSize = (p) => {
  const b = fs.readFileSync(path.join(ROOT, p));
  if (b.slice(0, 4).toString() !== 'RIFF' || b.slice(8, 12).toString() !== 'WEBP') { fail(`${p} is not a WebP file`); return null; }
  if (b.slice(12, 16).toString() !== 'VP8X') { fail(`${p} is not an extended WebP with an alpha channel`); return null; }
  return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
};
for (const [f, n] of [[TOKEN, 64], [PELLET, 32]]) {
  if (!fs.existsSync(path.join(ROOT, f))) { fail(`${f} is missing (run python3 tools/assets/family_arcade.py)`); continue; }
  const s = webpSize(f);
  if (s && (s.w !== n || s.h !== n)) fail(`${f} is ${s.w} x ${s.h}, not ${n} x ${n}`);
}

// 2. the rules in css/families.css: arcade scope only, picture only, no motion
const css = read('css/families.css').replace(/\/\*[\s\S]*?\*\//g, '');
const ballRule = css.match(/\[data-family='arcade'\] \[data-isle\]:not\(\[data-band\]\) \.bkt-ball \{([^}]*)\}/);
const pegRule = css.match(/\[data-family='arcade'\] \[data-isle\]:not\(\[data-band\]\) \.bkt-peg \{([^}]*)\}/);
if (!ballRule) fail('css/families.css has no arcade rule for .bkt-ball');
else if (!ballRule[1].includes(TOKEN.replace('assets/', '../assets/'))) fail('the .bkt-ball rule does not use arcade-token.webp');
if (!pegRule) fail('css/families.css has no arcade rule for .bkt-peg');
else if (!pegRule[1].includes(PELLET.replace('assets/', '../assets/'))) fail('the .bkt-peg rule does not use arcade-pellet.webp');
for (const [name, rule] of [['.bkt-ball', ballRule], ['.bkt-peg', pegRule]]) {
  if (rule && /(^|[\s;])(width|height|margin|padding|display|position|top|left|transform)\s*:/.test(rule[1].replace(/background-(position|size)\s*:[^;]*;?/g, ''))) fail(`the ${name} rule sets a size, a position or a box property; it must change the picture only`);
}
if (/(animation|transition|@keyframes)\s*[:\s]/.test(css)) fail('css/families.css gained an animation or a transition; the pieces must stay still');

// 3. the generator names both files
const gen = read('tools/assets/family_arcade.py');
for (const name of ['arcade-token', 'arcade-pellet']) if (!gen.includes(name)) fail(`tools/assets/family_arcade.py does not write ${name}`);

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><title>reset</title>'); }
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// In the page: each peg and the ball inside a marked game part, with its picture, its animation and its box
function pieces() {
  const sel = (s) => [...document.querySelectorAll(`[data-family] [data-isle]:not([data-band]) ${s}`)].map((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundImage, size: cs.backgroundSize, anim: cs.animationName, x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
  });
  const matching = [...document.querySelectorAll('[data-isle]:not([data-band]) .bkt-peg, [data-isle]:not([data-band]) .bkt-ball')].filter((el) => el.matches("[data-family='arcade'] [data-isle]:not([data-band]) .bkt-peg, [data-family='arcade'] [data-isle]:not([data-band]) .bkt-ball")).length;
  return { pegs: sel('.bkt-peg'), ball: sel('.bkt-ball'), matching };
}
// the pieces with the family taken off the main view: the cascade applies a rule only when its selector matches, so the count of
// pieces that still match the arcade selector is the check (a computed value is read too, for the record)
const ARCADE_PIECE = "[data-family='arcade'] [data-isle]:not([data-band]) .bkt-peg, [data-family='arcade'] [data-isle]:not([data-band]) .bkt-ball";
function piecesOff() {
  const v = document.querySelector('main.view');
  const saved = v.dataset.family;
  delete v.dataset.family;
  const els = [...document.querySelectorAll('[data-isle]:not([data-band]) .bkt-peg, [data-isle]:not([data-band]) .bkt-ball')];
  const matches = els.filter((el) => el.matches(ARCADE_PIECE)).length;
  const computed = els.map((el) => getComputedStyle(el).backgroundImage);
  const left = document.querySelectorAll('[data-family]').length;
  v.dataset.family = saved;
  return { matches, left, count: els.length, computed: computed.slice(0, 1) };
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' });
    let errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    let pegCount = 0;
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 844 });
      errors = [];
      try {
        // reset the play wallet from a bare page, then open the route
        await page.goto(`${base}reset-wallet`, { waitUntil: 'load' }).catch(() => {});
        await page.goto(`${base}#/${ROUTE}`, { waitUntil: 'load' });
        await page.waitForSelector('main.view[data-family]', { timeout: 15000 });
        await page.waitForTimeout(400);
        const on = await page.evaluate(pieces);
        if (!on.pegs.length) fail(`${ROUTE} at ${width}px: no peg is shown inside a marked game part`);
        if (!on.ball.length) fail(`${ROUTE} at ${width}px: no ball is shown inside a marked game part`);
        if (on.ball.length && on.ball[0].w === 0) fail(`${ROUTE} at ${width}px: the ball has no size`);
        pegCount = Math.max(pegCount, on.pegs.length);
        for (const p of on.pegs) {
          if (!p.bg.includes('arcade-pellet.webp')) fail(`${ROUTE} at ${width}px: a peg shows ${p.bg.slice(0, 70)}, not the arcade pellet`);
          if (p.anim !== 'none') fail(`${ROUTE} at ${width}px: a peg is animated (${p.anim})`);
        }
        for (const b of on.ball) {
          if (!b.bg.includes('arcade-token.webp')) fail(`${ROUTE} at ${width}px: the ball shows ${b.bg.slice(0, 70)}, not the arcade token`);
          if (b.anim !== 'none') fail(`${ROUTE} at ${width}px: the ball is animated (${b.anim})`);
        }
        if (on.matching !== on.pegs.length + on.ball.length) fail(`${ROUTE} at ${width}px: ${on.matching} of ${on.pegs.length + on.ball.length} pieces match the arcade selector with the family on`);
        const off = await page.evaluate(piecesOff);
        if (off.matches !== 0 || off.left !== 0) fail(`${ROUTE} at ${width}px: ${off.matches} piece(s) still match the arcade selector with the family off`);
        // the same boxes with the family off: the picture changes, the layout does not
        const boxes = (list) => list.map((p) => [p.x, p.y, p.w, p.h].join(','));
        const offBoxes = await page.evaluate(() => {
          const v = document.querySelector('main.view');
          const saved = v.dataset.family;
          delete v.dataset.family;
          const out = [...document.querySelectorAll('[data-isle]:not([data-band]) .bkt-peg, [data-isle]:not([data-band]) .bkt-ball')].map((el) => {
            const r = el.getBoundingClientRect();
            return [Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10].join(',');
          });
          v.dataset.family = saved;
          return out;
        });
        const onBoxes = [...boxes(on.pegs), ...boxes(on.ball)];
        if (onBoxes.length !== offBoxes.length || onBoxes.some((b, i) => b !== offBoxes[i])) fail(`${ROUTE} at ${width}px: the pieces move or change size with the family on`);
        for (const m of errors.slice(0, 2)) fail(`${ROUTE} at ${width}px: ${m}`);
      } catch (e) { fail(`${ROUTE} at ${width}px: ${String(e.message || e).split('\n')[0]}`); }
    }
    console.log(`family-arcade-pieces-check: pegs per board ${pegCount}`);
  } finally {
    await browser.close();
    server.close();
  }
  if (problems.length) {
    console.error(problems.map((p) => `FAIL ${p}`).join('\n'));
    process.exit(1);
  }
  console.log(`family-arcade-pieces-check: ok (${WIDTHS.join(', ')} px; token 64 x 64, pellet 32 x 32; the pieces change picture only)`);
});
