// Lucky Wheel's glass (css/wheelstage.css `.wheel-stage::after`, assets/wheel/glass.webp, tools/assets/wheel-glass.py; art lane, 2026-12-15).
//
//   node tools/playtest/wheel-glass.cjs
//
// It proves, on the real page at 1280 and 390 px:
//   - the stage's ::after paints glass.webp (the picture came back 200), covers the whole stage box, takes no clicks (pointer-events none), and sits above the
//     wheel (z-index 1, the spin box has none) and below the pointer (z-index 5);
//   - A SPIN STILL WORKS: with a stake and a click on Spin the spin box's transform changes (the wheel turns), the glass stays where it is (it is not inside the
//     spin box), and the result line is filled in afterwards;
//   - the stage keeps its size (the glass adds no box): 340 px wide (CSS px: the page zooms it on a wide desktop) at 1280 and 252 px at 390;
//   - NEGATIVE: Plinko never loads glass.webp.
// Exit 1 on any failure. About half a minute.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, w, h) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    await page.goto(`http://localhost:${port}/#/${route}`);
    await page.waitForTimeout(1500);
    return page;
  }
  for (const [w, h, wantW] of [[1280, 900, 340], [390, 844, Math.min(252, Math.round(390 * 0.76))]]) {
    const page = await open('wheel', w, h);
    const r = await page.evaluate(() => {
      const stage = document.querySelector('.wheel-stage');
      const after = getComputedStyle(stage, '::after');
      const spin = document.querySelector('.wheel-spin');
      const ptr = document.querySelector('.wheel-pointer');
      // the page zooms the stage on a wide desktop, so the stage's own width (offsetWidth, in CSS px) is what the glass box must equal, not its zoomed rectangle
      return { img: after.backgroundImage, pe: after.pointerEvents, z: after.zIndex, pos: after.position, content: after.content, w: stage.offsetWidth, spinZ: getComputedStyle(spin).zIndex, ptrZ: getComputedStyle(ptr).zIndex, size: after.backgroundSize, aw: after.width, ah: after.height };
    });
    const bad = [];
    if (!r.img.includes('glass.webp')) bad.push(`::after paints ${r.img.slice(0, 60)}`);
    if (r.pe !== 'none') bad.push(`pointer-events ${r.pe}`);
    if (r.pos !== 'absolute' || Math.abs(parseFloat(r.aw) - r.w) > 2 || Math.abs(parseFloat(r.ah) - r.w) > 2) bad.push(`the glass box is ${r.aw} by ${r.ah} in a ${r.w}px stage`);
    if (!(Number(r.z) === 1 && Number(r.ptrZ) > Number(r.z) && (r.spinZ === 'auto' || Number(r.spinZ) < 1))) bad.push(`stacking: glass ${r.z}, spin ${r.spinZ}, pointer ${r.ptrZ}`);
    if (Math.abs(r.w - wantW) > 2) bad.push(`the stage is ${r.w}px wide, expected ${wantW}`);
    if (page.hits['/assets/wheel/glass.webp'] !== 200) bad.push(`glass.webp came back ${page.hits['/assets/wheel/glass.webp']}`);
    if (page.errs.length) bad.push('page errors: ' + page.errs.join(' | '));
    if (bad.length) fail(`wheel at ${w}px: ${bad.join('; ')}`); else ok(`wheel at ${w}px: glass over a ${r.w}px stage, under the pointer (${r.ptrZ}), no clicks taken`);

    if (w === 1280) {
      const before = await page.evaluate(() => document.querySelector('.wheel-spin').style.transform || getComputedStyle(document.querySelector('.wheel-spin')).transform);
      await page.locator('.chip.c500').first().click();
      await page.locator('button.btn-primary').filter({ hasText: /^Spin$/ }).first().click();
      await page.waitForTimeout(600);
      const mid = await page.evaluate(() => getComputedStyle(document.querySelector('.wheel-spin')).transform);
      await page.waitForTimeout(5200);
      const after = await page.evaluate(() => ({ t: getComputedStyle(document.querySelector('.wheel-spin')).transform, msg: (document.querySelector('.dice-message') || {}).textContent || '', glassInSpin: !!document.querySelector('.wheel-spin .wheel-glass'), img: getComputedStyle(document.querySelector('.wheel-stage'), '::after').backgroundImage }));
      if (mid === before) fail('wheel: the wheel did not turn after Spin'); else ok('wheel: the wheel turned after Spin');
      if (!after.img.includes('glass.webp')) fail('wheel: the glass was gone after a spin');
      if (!/\S/.test(after.msg) || /Set your stake and spin/.test(after.msg)) fail('wheel: no result line after the spin (' + JSON.stringify(after.msg) + ')'); else ok('wheel: result line "' + after.msg.trim().slice(0, 50) + '"');
    }
    await page.close();
  }
  {
    const page = await open('plinko', 1000, 900);
    if (page.hits['/assets/wheel/glass.webp']) fail('plinko loaded glass.webp'); else ok('plinko: glass.webp is never loaded');
    await page.close();
  }
  await browser.close();
  server.close();
  if (failures.length) { console.log(`\nwheel-glass: FAILED (${failures.length})`); process.exit(1); }
  console.log('\nwheel-glass: ok');
});
