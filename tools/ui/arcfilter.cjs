// Proves the arcade's "Only games I have not played yet" filter.
// Seeds one played mini-game in this browser's saved state, reloads the arcade,
// then ticks and unticks the checkbox at 1280 and 390 px. The filter hides rows
// (row.hidden), so the check counts visible rows and reads the page's own count line.
// Exit 0 when the visible rows and the count line agree at every step; exit 1 otherwise.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const SEED = 'whack';
const TOTAL = 9;
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const base = `http://localhost:${srv.address().port}`;
  const failures = [];
  const fail = (msg) => failures.push(msg);
  for (const width of [1280, 390]) {
    const pg = await b.newPage({ viewport: { width, height: 800 } });
    await pg.goto(`${base}/#/arcade`, { waitUntil: 'load' });
    await pg.waitForTimeout(500);
    // Seed one play through the store's own recordArcade, so the saved state is complete.
    await pg.evaluate(async (id) => {
      const store = await import('/js/store.js');
      store.recordArcade(id, 10, 0);
    }, SEED);
    await pg.reload({ waitUntil: 'load' });
    await pg.waitForTimeout(500);
    if (await pg.locator('.arcade-fold').isVisible()) await pg.locator('.arcade-fold').click(); // a phone folds the table
    const box = pg.locator('input.arcade-unplayed');
    const visible = () => pg.locator('.pg-page tr[data-id]').evaluateAll((rs) => rs.filter((r) => !r.hidden && r.offsetParent !== null).length);
    const countLine = () => pg.locator('.arcade-count').innerText();
    const seededHidden = () => pg.locator(`.pg-page tr[data-id="${SEED}"]`).evaluate((r) => r.hidden);
    const steps = [];
    steps.push(['unticked', await visible(), await countLine()]);
    await box.check(); await pg.waitForTimeout(150);
    steps.push(['ticked', await visible(), await countLine()]);
    const hidden = await seededHidden();
    await box.uncheck(); await pg.waitForTimeout(150);
    steps.push(['unticked again', await visible(), await countLine()]);
    console.log(`${width}px`, JSON.stringify(steps), 'seeded row hidden when ticked:', hidden);
    if (steps[0][1] !== TOTAL || steps[0][2] !== `${TOTAL} mini-games`) fail(`${width}px: unticked should show ${TOTAL} rows and "${TOTAL} mini-games", got ${steps[0][1]} / "${steps[0][2]}"`);
    if (steps[1][1] !== TOTAL - 1 || steps[1][2] !== `${TOTAL - 1} of ${TOTAL} mini-games`) fail(`${width}px: ticked should show ${TOTAL - 1} rows and "${TOTAL - 1} of ${TOTAL} mini-games", got ${steps[1][1]} / "${steps[1][2]}"`);
    if (!hidden) fail(`${width}px: the played row (${SEED}) should be hidden when ticked`);
    if (steps[2][1] !== TOTAL || steps[2][2] !== `${TOTAL} mini-games`) fail(`${width}px: unticking should restore ${TOTAL} rows, got ${steps[2][1]}`);
    // The filter is a per-visit choice: a reload is expected to show it unticked again (UI-V22-2).
    await box.check(); await pg.waitForTimeout(100);
    await pg.reload({ waitUntil: 'load' }); await pg.waitForTimeout(500);
    if (await pg.locator('.arcade-fold').isVisible()) await pg.locator('.arcade-fold').click();
    const afterReload = await pg.locator('input.arcade-unplayed').isChecked();
    console.log(`${width}px after reload, checkbox ticked:`, afterReload);
    if (afterReload) fail(`${width}px: the checkbox should not survive a reload (decision: per-visit filter)`);
    await pg.close();
  }
  await b.close(); srv.close();
  if (failures.length) { console.log('FAIL'); failures.forEach((f) => console.log(' - ' + f)); process.exit(1); }
  console.log('PASS: the filter hides the played row and restores all nine at 1280 and 390 px');
})().catch((e) => { console.error(e); process.exit(1); });
