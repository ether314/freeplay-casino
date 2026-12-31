// The flat boards' rendered skins must load and paint, and move nothing. On Fan-Tan and Andar Bahar every bet cell is a lacquer plaque (css/betboardskin.css
// loaded by js/card-skin.js); after one deal on Domino Links, each dealt domino takes the ivory render (css/plaqueskin.css). On each of those routes, at a
// phone width and a desktop width, every element of the game is measured with its sheet on and off: none may move.
// Usage: node tools/playtest/flatboards.cjs     (needs Playwright with Chromium; GAMES=a,b limits the routes)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp' };
const SIZES = [[390, 844], [1280, 900]];
// route, the sheet that dresses it, the cells to check, the picture they must show, and a deal first
const CASES = [
  { id: 'fantan', sheet: 'betboardskin', cells: '.ftn-num, .ftn-kind', picture: 'plaque-', deal: false },
  { id: 'andarbahar', sheet: 'betboardskin', cells: '.anb-bet', picture: 'plaque-', deal: false },
  { id: 'dominolinks', sheet: 'plaqueskin', cells: '.dml-domino:not(.empty)', picture: 'domino.webp', deal: true },
];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// one synchronous pass: the rectangles of everything in the game, with one sheet off
function rects(sheetName) {
  const sheet = [...document.styleSheets].find((s) => (s.href || '').includes(sheetName));
  const all = () => [...document.querySelectorAll('.game *')].filter((n) => n.getClientRects().length).map((n) => { const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => v.toFixed(1)).join(' '); });
  const on = all();
  if (sheet) sheet.disabled = true;
  const off = all();
  if (sheet) sheet.disabled = false;
  return { on, off };
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const only = (process.env.GAMES || '').split(',').filter(Boolean);
  const fails = [];
  let checks = 0;
  for (const c of CASES.filter((x) => !only.length || only.includes(x.id))) {
    for (const [width, height] of SIZES) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
      page.on('pageerror', (e) => fails.push(`${c.id}: pageerror ${e.message}`));
      await page.goto(base + '#/' + c.id, { waitUntil: 'load' });
      await page.locator('.game').first().waitFor({ state: 'attached', timeout: 5000 }).catch(() => {});
      if (c.deal) {
        await page.locator('.game .chips button').nth(1).click({ timeout: 500 }).catch(() => {});
        await page.locator('.game button.btn-primary').first().click({ timeout: 500 }).catch(() => {});
        await page.waitForTimeout(1500);
      }
      await page.waitForFunction((s) => [...document.styleSheets].some((x) => (x.href || '').includes(s)), c.sheet, { timeout: 5000 })
        .catch(() => fails.push(`${c.id}: css/${c.sheet}.css never loaded`));
      await page.waitForTimeout(250);
      const paint = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((n) => n.getClientRects().length)
        .map((n) => getComputedStyle(n).backgroundImage), c.cells);
      checks++;
      if (!paint.length) fails.push(`${c.id} ${width}x${height}: no cells matched ${c.cells}`);
      const plain = paint.filter((bg) => !bg.includes(c.picture));
      if (plain.length) fails.push(`${c.id} ${width}x${height}: ${plain.length} of ${paint.length} cells are not painted with ${c.picture}`);
      const { on, off } = await page.evaluate(rects, `${c.sheet}.css`);
      const moved = on.filter((r, i) => r !== off[i]).length;
      if (moved) fails.push(`${c.id} ${width}x${height}: ${moved} boxes moved with css/${c.sheet}.css off`);
      // the states that share a cell must each show their own plaque (after the measure, so the DOM edits move nothing checked)
      if (c.id === 'fantan') {
        // the cells have a transition on every property, so a read right after a change can still show the old picture: wait for it
        const st = await page.evaluate(async () => {
          const cell = document.querySelector('.ftn-num');
          const settle = () => Promise.all(cell.getAnimations().map((a) => a.finished.catch(() => {})));
          const bg = async () => { await settle(); return getComputedStyle(cell).backgroundImage; };
          cell.setAttribute('aria-checked', 'false');
          cell.classList.add('hit');
          const hit = await bg();
          cell.setAttribute('aria-checked', 'true');
          const hitChecked = await bg();
          cell.classList.remove('hit');
          const checked = await bg();
          return { hit, hitChecked, checked };
        });
        for (const [name, got, pic] of [['hit', st.hit, 'plaque-rose'], ['hit and checked', st.hitChecked, 'plaque-rose'], ['checked', st.checked, 'plaque-gold']]) {
          if (!got.includes(pic)) fails.push(`${c.id} ${width}x${height}: ${name} cell shows ${got.slice(0, 80)}, not ${pic}`);
        }
      }
      console.log(`${c.id} ${width}x${height}: ${paint.length} cells, ${on.length} boxes, moved ${moved}`);
      await page.close();
    }
  }
  await browser.close();
  server.close();
  for (const f of fails) console.log('FAIL ' + f);
  console.log(`flatboards: ${checks} measurements, ${fails.length} failures`);
  process.exit(fails.length || !checks ? 1 : 0);
});
