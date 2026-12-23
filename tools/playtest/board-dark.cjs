// After a round, is every dark part still backed? js/theme.js marks a see-through board data-isle="glass" and darkens the page behind it. A part
// judged "solid" while its own background lets light through sits washed out on the cream page (Gear Train and Hailstone did: they stored a result
// band in data-band, the theme's own marker). The contrast audit measures before any deal, so it cannot see this.
//
//   node tools/playtest/board-dark.cjs [--ids a,b]      (every lobby route that is not a Boost; exits 1 on a finding)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const only = process.argv.includes('--ids') ? process.argv[process.argv.indexOf('--ids') + 1].split(',') : null;

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (err, body) => {
    if (err) { res.statusCode = 404; res.end(); return; }
    res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream');
    res.end(body);
  });
});

const faded = () => {
  const out = [];
  for (const el of document.querySelectorAll('.game [data-isle="solid"]')) {
    // a sticky control bar is meant to be a solid part (theme.js tintKit), whatever its alpha
    if (el.matches('.bj-panel, .bet-line, .game-head, .hint, .dice-message')) continue;
    const cs = getComputedStyle(el);
    const m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor);
    const parts = m ? m[1].split(/[,/ ]+/).filter(Boolean) : [];
    const alpha = cs.backgroundColor === 'transparent' ? 0 : parts.length > 3 ? Number(parts[3]) : 1;
    const image = cs.backgroundImage;
    const seeThrough = image === 'none' || [...image.matchAll(/rgba\(([^)]+)\)/g)].some((x) => Number(x[1].split(',')[3]) < 0.9);
    if (alpha < 0.9 && !/url\(/.test(image) && seeThrough) out.push(`${el.className} (alpha ${alpha})`);
  }
  return out;
};

server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch();
  const base = `http://127.0.0.1:${server.address().port}`;
  const lobby = await browser.newPage();
  await lobby.goto(base + '/');
  await lobby.waitForSelector('a.tile');
  const all = await lobby.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
  await lobby.close();
  const ids = only || all.filter((id) => !/boost$/.test(id));
  let next = 0;
  const findings = [];
  const worker = async () => {
    while (next < ids.length) {
      const id = ids[next++];
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      try {
        await page.goto(`${base}/#/${id}`);
        await page.waitForSelector('.game, .mg-game, section', { timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(500);
        await page.locator('.game button.btn-primary.big').first().click({ timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(3500);
        const bad = await page.evaluate(faded);
        if (bad.length) { findings.push(`${id}: ${bad.join(', ')}`); console.log('FAIL', findings[findings.length - 1]); }
      } catch (e) {
        findings.push(`${id}: ${String(e).slice(0, 100)}`);
        console.log('FAIL', findings[findings.length - 1]);
      } finally {
        await page.close().catch(() => {});
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  console.log(`board-dark: ${ids.length} routes, ${findings.length} findings`);
  await browser.close();
  server.close();
  process.exit(findings.length ? 1 : 0);
});
