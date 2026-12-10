// Pack Rip's set-flavored reveal particles (js/games/packrip-fx.js, `fx.flavor`): every set throws its own shapes, and with reduced
// motion on nothing is drawn. Usage: node tools/playtest/packrip-flavor.cjs        (run from the repo root; needs Playwright with Chromium)
// Checks: SET_FLAVOR names exactly the sets in packrip-cards.js; each flavor draws pixels on a blank canvas; an unknown id draws none;
// reduced motion draws none; no page errors. It exits 1 on any failure.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../..');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok: ' : 'FAIL: ') + msg); if (!ok) failed++; };
(async () => {
  await new Promise((res) => srv.listen(0, res));
  const base = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 600 } })).newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(base, { waitUntil: 'load' });
  const paint = (setId) => page.evaluate(async (id) => {
    const m = await import('/js/games/packrip-fx.js');
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:400px';
    document.body.append(host);
    const fx = m.makeFx(host);
    fx.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    fx.flavor(195, 200, id, 30);
    const c = fx.canvas, count = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) k++; return k; };
    // poll up to 2.5 s for the first frames (the first animation frame after a page load can be late); a set that paints nothing waits it out
    let n = 0;
    for (let t = 0; t < 50 && n === 0; t++) { await new Promise((r) => setTimeout(r, 50)); n = count(); }
    fx.destroy(); host.remove();
    return n;
  }, setId);
  const names = await page.evaluate(async () => {
    const fx = await import('/js/games/packrip-fx.js'), cards = await import('/js/games/packrip-cards.js');
    return { flavor: Object.keys(fx.SET_FLAVOR).sort(), sets: cards.SETS.map((s) => s.id).sort() };
  });
  check(JSON.stringify(names.flavor) === JSON.stringify(names.sets), `SET_FLAVOR names the ${names.sets.length} sets (${names.flavor.join(', ')})`);
  for (const id of names.flavor) { const n = await paint(id); check(n > 300, `${id}: its particles paint pixels (${n})`); }
  check((await paint('nosuchset')) === 0, 'an unknown set id paints nothing and throws nothing');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  check((await paint('dawnpetal')) === 0, 'with reduced motion on, nothing is drawn');
  // past ten sets a set may sit behind the rack's All chip (round 42): choose it from the sheet when it has no chip of its own
  const pickSet = async (pg, id) => {
    const chip = pg.locator(`.pr-setchip[data-set="${id}"]`);
    if (await chip.count()) { await chip.click(); return; }
    await pg.locator('.pr-more').click();
    await pg.waitForSelector('[role="dialog"] .pr-picker');
    await pg.locator(`[role="dialog"] .pr-picktile[data-set="${id}"]`).click();
    await pg.waitForTimeout(300);
  };
  // end to end: tearing a Dawnpetal pack paints petals (the only shape drawn with ellipse), tearing a Glowfen pack (fireflies) paints none
  const tear = async (setId) => {
    const pg = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.addInitScript(() => { window.__n = 0; const o = CanvasRenderingContext2D.prototype.ellipse; CanvasRenderingContext2D.prototype.ellipse = function (...a) { window.__n++; return o.apply(this, a); }; });
    await pg.goto(base + '#/packrip', { waitUntil: 'load' });
    await pg.waitForSelector('.pr-setchip');
    await pickSet(pg, setId);
    await pg.waitForTimeout(400);
    await pg.locator('.btn-primary.big').first().click();
    await pg.waitForTimeout(2200);
    const n = await pg.evaluate(() => window.__n);
    await pg.context().close();
    return n;
  };
  check((await tear('dawnpetal')) > 0, 'tearing a Dawnpetal pack throws petals');
  check((await tear('glowfen')) === 0, 'tearing a Glowfen pack throws fireflies, not petals');
  // end to end: with the draw stubbed to the top of every slot's weights (a Prism pack: three Epics, a Legend, a Mythic), the first card shakes, and while it shakes the set's shapes are painted
  {
    const pg = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.addInitScript(() => {
      crypto.getRandomValues = (b) => { b[0] = 4294959999; return b; }; // % 10000 = 9999: the last weight of every slot
      window.__n = 0; const o = CanvasRenderingContext2D.prototype.ellipse; CanvasRenderingContext2D.prototype.ellipse = function (...a) { window.__n++; return o.apply(this, a); };
    });
    await pg.goto(base + '#/packrip', { waitUntil: 'load' });
    await pg.waitForSelector('.pr-setchip');
    await pickSet(pg, 'dawnpetal');
    await pg.getByRole('radio', { name: /Prism/ }).click();
    await pg.waitForTimeout(300);
    await pg.locator('.btn-primary.big').first().click(); // Rip pack
    await pg.waitForSelector('.pr-card', { timeout: 8000 });
    let idle = -1; // wait for the tear's petals to finish (the ellipse count stops growing)
    for (let t = 0; t < 40; t++) { const n = await pg.evaluate(() => window.__n); if (n === idle) break; idle = n; await pg.waitForTimeout(400); }
    await pg.locator('.btn-primary.big').first().click(); // Flip
    await pg.waitForSelector('.pr-card.charging', { timeout: 3000 }).then(() => check(true, 'a stubbed top-rarity card shakes before it turns'), () => check(false, 'a stubbed top-rarity card shakes before it turns'));
    await pg.waitForTimeout(700);
    const during = (await pg.evaluate(() => window.__n)) - idle;
    check(during > 0, `while the card shakes the set's shapes are painted (${during} petal draws)`);
    await pg.context().close();
  }
  check(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  process.exit(failed ? 1 : 0);
})();
