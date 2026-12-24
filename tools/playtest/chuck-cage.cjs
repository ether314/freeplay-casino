// Chuck-a-luck's brass cage (css/chuckcage.css, assets/pieces/chuck-cage-{back,front}.webp, made by tools/assets/chuck-cage.py; art lane, 2026-12-23).
//
//   node tools/playtest/chuck-cage.cjs              run it; exit 1 on any failure; about 20 seconds
//   CONTROL=1 node tools/playtest/chuck-cage.cjs    blocks the stylesheet and the pictures; exit 0 only if the check then FAILS
//
// On the real page, upright (390 by 844) and sideways (844 by 390): the dice row carries the far layer behind the dice and the near layer over them, both answer 200,
// neither takes a tap, the cage stays inside the dice screen, and there is no sideways scroll. The boost screen has it too; Dice loads neither.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const CONTROL = process.env.CONTROL === '1';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('PASS ' + m);

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (err, body) => {
    if (err) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', TYPES[path.extname(p)] || 'application/octet-stream');
    res.end(body);
  });
});

async function open(browser, route, viewport) {
  const page = await browser.newPage({ viewport });
  page.hits = {};
  page.errs = [];
  page.on('response', (r) => { page.hits[new URL(r.url()).pathname] = r.status(); });
  page.on('pageerror', (e) => page.errs.push(e.message));
  if (CONTROL) await page.route(/chuckcage\.css|chuck-cage-/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/#/${route}`);
  await page.waitForSelector('.game');
  await page.waitForTimeout(1200);
  return page;
}

server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch();
  for (const [route, viewport] of [['chuckaluck', { width: 390, height: 844 }], ['chuckaluck', { width: 844, height: 390 }], ['chuckaluckboost', { width: 390, height: 844 }], ['chuckaluck', { width: 320, height: 568 }]]) {
    const at = `${route} at ${viewport.width}x${viewport.height}`;
    const page = await open(browser, route, viewport);
    const s = await page.evaluate(() => {
      const row = document.querySelector('.chuck .ck-dice'), screen = document.querySelector('.chuck .ck-screen').getBoundingClientRect(), r = row.getBoundingClientRect();
      const layer = (which) => {
        const c = getComputedStyle(row, which);
        return { img: c.backgroundImage, z: c.zIndex, pointer: c.pointerEvents, top: r.top + parseFloat(c.top), bottom: r.bottom - parseFloat(c.bottom), left: r.left + parseFloat(c.left), right: r.right - parseFloat(c.right) };
      };
      return { back: layer('::before'), front: layer('::after'), screen: { top: screen.top, bottom: screen.bottom, left: screen.left, right: screen.right }, scroll: document.documentElement.scrollWidth - innerWidth };
    });
    if (/chuck-cage-back\.webp/.test(s.back.img) && /chuck-cage-front\.webp/.test(s.front.img) && s.back.z === '-1' && s.front.z === '2') ok(`${at}: the far layer is behind the dice and the near one over them`);
    else fail(`${at}: layers are ${s.back.img.slice(-40)} (z ${s.back.z}) and ${s.front.img.slice(-40)} (z ${s.front.z})`);
    if (s.front.pointer !== 'none' || s.back.pointer !== 'none') fail(`${at}: a cage layer takes taps`);
    if (page.hits['/assets/pieces/chuck-cage-back.webp'] !== 200 || page.hits['/assets/pieces/chuck-cage-front.webp'] !== 200) fail(`${at}: the pictures did not both answer 200`);
    const out = ['top', 'left'].filter((k) => s.front[k] < s.screen[k] - 0.5).concat(['bottom', 'right'].filter((k) => s.front[k] > s.screen[k] + 0.5));
    if (out.length) fail(`${at}: the cage pokes out of the dice screen (${out.join(', ')})`); else ok(`${at}: the cage is inside the dice screen`);
    if (s.scroll > 0) fail(`${at}: ${s.scroll}px of sideways scroll`);
    if (page.errs.length) fail(`${at}: page error ${page.errs[0]}`);
    await page.close();
  }
  const dice = await open(browser, 'dice', { width: 390, height: 844 });
  const loaded = Object.keys(dice.hits).filter((u) => /chuckcage|chuck-cage/.test(u));
  if (loaded.length) fail(`Dice loaded ${loaded.join(', ')}`); else ok('Dice loads neither the cage stylesheet nor its pictures');
  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the cage blocked (the control run: expected)' : ''}` : '\nchuck-cage: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : failures.length ? 1 : 0);
});
