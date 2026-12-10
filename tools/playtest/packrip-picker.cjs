// Pack Rip's set rack with more than ten sets (js/games/packrip.js `buildRack`, `openPicker`): the rack shows nine chips and an "All" chip that
// opens a sheet of every set. Usage: node tools/playtest/packrip-picker.cjs        (run from the repo root; needs Playwright with Chromium)
// A further set is a stub pushed onto `SETS` in the page (its pack pictures are the first set's, so they load); nothing is written to disk.
// N is the number of real sets in `SETS` (eleven since round 43). Checks: with the real sets alone the rack holds ten chips, nine radios and the All
// chip once N is past ten (all ten radios and no All chip before that); with a stub set on top (N + 1) it holds nine radios and the chip, no two chips
// overlap and all sit inside the stage at 390 and 320 px wide; the chip opens a dialog with N + 1 tiles, the chosen set marked; a tile chooses its set, the sheet closes, the
// chip then wears that set's code and focus is on it; Escape closes the sheet and focus returns to the chip; arrow keys on the chip do nothing;
// no page errors. It exits 1 on any failure.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../..');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok: ' : 'FAIL: ') + msg); if (!ok) failed++; };
(async () => {
  await new Promise((res) => srv.listen(0, res));
  const base = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const errs = [];
  const open = async (width, height, extra) => {
    const ctx = await browser.newContext({ viewport: { width, height } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(base, { waitUntil: 'load' });
    if (extra) await page.evaluate(async () => {
      const m = await import('/js/games/packrip-cards.js');
      const first = m.SETS[0];
      m.SETS.push({ id: 'testset', name: 'Test Set', code: 'TST', creatures: first.creatures });
    });
    await page.evaluate(() => { location.hash = '#/packrip'; });
    await page.waitForSelector('.pr-setchip');
    return { ctx, page };
  };
  const geometry = (page) => page.evaluate(() => {
    const stage = document.querySelector('.pr-stage');
    const sb = stage.getBoundingClientRect();
    const boxes = [...document.querySelectorAll('.pr-rack .pr-setchip')].map((el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, code: el.querySelector('.pr-chipcode').textContent }; });
    let overlaps = 0;
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; if (a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5) overlaps++; }
    const outside = boxes.filter((b) => b.l < sb.left - 1 || b.r > sb.right + 1 || b.t < sb.top - 1 || b.b > sb.bottom + 1).length;
    return { n: boxes.length, overlaps, outside, radios: document.querySelectorAll('.pr-rack [role="radio"]').length, more: document.querySelectorAll('.pr-rack .pr-more').length, dn: document.querySelector('.pr-rack').dataset.n };
  });

  // the real sets alone: the All chip appears once there are more than ten
  const realN = await (async () => { const { ctx, page } = await open(390, 844, false); const n = await page.evaluate(async () => (await import('/js/games/packrip-cards.js')).SETS.length); await ctx.close(); return n; })();
  const WANT_RADIOS = realN > 10 ? 9 : realN, WANT_MORE = realN > 10 ? 1 : 0;
  for (const [w, h] of [[390, 844], [320, 640]]) {
    const { ctx, page } = await open(w, h, false);
    const g = await geometry(page);
    check(g.radios === WANT_RADIOS && g.more === WANT_MORE && g.dn === String(Math.min(realN, 10)), `${w} px, ${realN} real sets: ${WANT_RADIOS} radios and ${WANT_MORE} All chip (${g.radios} radios, ${g.more} All)`);
    check(g.overlaps === 0 && g.outside === 0, `${w} px, ${realN} real sets: the chips do not overlap and sit inside the stage (${g.overlaps} overlaps, ${g.outside} outside)`);
    if (realN > 10) {
      const t = await page.locator('.pr-more .pr-chipcode').innerText();
      check(t === 'ALL', `${w} px, ${realN} real sets: the All chip reads ALL while the chosen set is on the rack (${t})`);
    }
    await ctx.close();
  }
  for (const [w, h] of [[390, 844], [320, 640]]) {
    const { ctx, page } = await open(w, h, true);
    const g = await geometry(page);
    check(g.radios === 9 && g.more === 1 && g.n === 10 && g.dn === '10', `${w} px, ${realN + 1} sets: nine radios and one All chip (${g.radios} radios, ${g.more} All)`);
    check(g.overlaps === 0 && g.outside === 0, `${w} px: the ten chips do not overlap and sit inside the stage (${g.overlaps} overlaps, ${g.outside} outside)`);
    const moreText = await page.locator('.pr-more .pr-chipcode').innerText();
    check(moreText === 'ALL', `${w} px: the All chip reads ALL while the chosen set is one of the nine (${moreText})`);
    if (w === 390) {
      // the sheet
      await page.locator('.pr-more').focus();
      await page.keyboard.press('ArrowRight');
      check(await page.locator('.pr-setchip[aria-checked="true"]').count() === 1 && (await page.locator('.pr-more').evaluate((el) => document.activeElement === el)), 'ArrowRight on the All chip does not change the set');
      await page.locator('.pr-more').click();
      await page.waitForSelector('[role="dialog"] .pr-picker');
      const tiles = await page.locator('[role="dialog"] .pr-picktile').count();
      const cur = await page.locator('[role="dialog"] .pr-picktile[aria-current="true"]').count();
      check(tiles === realN + 1 && cur === 1, `the sheet holds ${realN + 1} tiles with the chosen set marked (${tiles} tiles, ${cur} marked)`);
      const fits = await page.evaluate(() => { const d = document.querySelector('[role="dialog"]').getBoundingClientRect(); return d.left >= 0 && d.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; });
      check(fits, 'the sheet fits the width with no sideways scroll');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      check(await page.locator('[role="dialog"]').count() === 0 && (await page.locator('.pr-more').evaluate((el) => document.activeElement === el)), 'Escape closes the sheet and focus returns to the All chip');
      await page.locator('.pr-more').click();
      await page.waitForSelector('[role="dialog"] .pr-picker');
      await page.locator('[role="dialog"] .pr-picktile[data-set="testset"]').click();
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => ({ dialogs: document.querySelectorAll('[role="dialog"]').length, code: document.querySelector('.pr-more .pr-chipcode').textContent, on: document.querySelector('.pr-more').classList.contains('on'), focus: document.activeElement && document.activeElement.classList.contains('pr-more'), checked: document.querySelectorAll('.pr-rack [role="radio"][aria-checked="true"]').length, saved: localStorage.getItem('freeplay.packrip.set.v1') }));
      check(after.dialogs === 0 && after.code === 'TST' && after.on && after.focus && after.checked === 0, `a tile chooses its set: the sheet closes, the chip wears TST and has focus (${JSON.stringify(after)})`);
      const g2 = await geometry(page);
      check(g2.overlaps === 0 && g2.outside === 0 && g2.n === 10, 'with the stub set chosen the rack is still ten chips, none overlapping');
      // choosing one of the nine from the sheet
      await page.locator('.pr-more').click();
      await page.waitForSelector('[role="dialog"] .pr-picker');
      await page.locator('[role="dialog"] .pr-picktile[data-set="starfall"]').click();
      await page.waitForTimeout(300);
      const back = await page.evaluate(() => ({ code: document.querySelector('.pr-more .pr-chipcode').textContent, checked: document.querySelector('.pr-rack [role="radio"][aria-checked="true"]')?.dataset.set, focus: document.activeElement?.dataset.set }));
      check(back.code === 'ALL' && back.checked === 'starfall' && back.focus === 'starfall', `choosing a set of the nine from the sheet checks its chip and moves focus there (${JSON.stringify(back)})`);
    }
    await ctx.close();
  }
  check(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close(); srv.close();
  process.exit(failed ? 1 : 0);
})();
