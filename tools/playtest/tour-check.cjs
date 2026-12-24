// Tour check: visit every route in one page, as one long session does, then make sure nothing of the games left behind is still alive:
//   - page-wide key, resize and visibility listeners are back to what the lobby had before the tour;
//   - no interval keeps running that a game started;
//   - on the lobby, keys that play games (Space, Enter, 1 to 5, arrows) stake nothing;
//   - no page error on the way.
// Each route is also left while its first round may be running (the main button is pressed just before leaving).
// Usage: node tools/playtest/tour-check.cjs [--ids a,b] [--verbose]   (about 5 minutes for the whole lobby; exits 1 on a finding)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const verbose = process.argv.includes('--verbose');

// counts the listeners on window and document, and the intervals, with the route that added each
const TRACK = () => {
  localStorage.setItem('freeplay.v1', JSON.stringify({ balance: 100000000, realityMinutes: 60 }));
  window.__live = { listeners: [], intervals: new Map() };
  const where = () => location.hash || '#/';
  for (const [target, name] of [[window, 'window'], [document, 'document']]) {
    const add = target.addEventListener.bind(target), remove = target.removeEventListener.bind(target);
    target.addEventListener = (type, fn, opts) => {
      if (!window.__live.listeners.some((l) => l.name === name && l.type === type && l.fn === fn)) window.__live.listeners.push({ name, type, fn, at: where() });
      add(type, fn, opts);
    };
    target.removeEventListener = (type, fn, opts) => {
      window.__live.listeners = window.__live.listeners.filter((l) => !(l.name === name && l.type === type && l.fn === fn));
      remove(type, fn, opts);
    };
  }
  const set = window.setInterval.bind(window), clear = window.clearInterval.bind(window);
  window.setInterval = (fn, ms, ...rest) => { const id = set(fn, ms, ...rest); window.__live.intervals.set(id, { ms, at: where() }); return id; };
  window.clearInterval = (id) => { window.__live.intervals.delete(id); clear(id); };
};
const snapshot = () => ({
  listeners: window.__live.listeners.filter((l) => /key|resize|visibility|pointer|orientation|hashchange|popstate|pagehide|storage/.test(l.type)).map((l) => `${l.name} ${l.type} (added at ${l.at})`),
  intervals: [...window.__live.intervals.values()].map((i) => `every ${i.ms} ms (started at ${i.at})`),
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const found = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    await context.addInitScript(TRACK);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`${page.url().split('#')[1]}: ${e.message.slice(0, 160)}`));
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    const all = await page.$$eval('a.tile', (els) => [...new Set(els.map((e) => e.getAttribute('href').replace(/^#\//, '')))]);
    const ids = arg('--ids') ? arg('--ids').split(',') : all;
    await page.waitForTimeout(1500);
    const before = await page.evaluate(snapshot);
    for (const id of ids) {
      await page.evaluate((h) => { location.hash = h; }, '#/' + id);
      await page.waitForSelector('main button', { state: 'attached', timeout: 15000 }).catch(() => found.push(`${id}: no button after 15 s`));
      await page.waitForTimeout(80);
      await page.evaluate(() => {
        document.querySelectorAll('.modal-backdrop').forEach((d) => d.remove());
        [...document.querySelectorAll('main button')].find((b) => !b.disabled && b.matches('.btn-primary.big, .btn-spin, .btn-primary'))?.click();
      });
      await page.waitForTimeout(30);
    }
    await page.evaluate(() => { location.hash = '#/'; });
    await page.waitForTimeout(8000); // the last rounds and their timers end
    await page.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach((d) => d.remove()); document.activeElement?.blur(); });
    const after = await page.evaluate(snapshot);
    const wallet = () => page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).stats.wagered || 0);
    const staked = await wallet();
    for (const key of ['Space', 'Enter', '1', '2', '3', '4', '5', 'ArrowLeft', 'ArrowRight', 'a', 'd']) await page.keyboard.press(key);
    await page.waitForTimeout(1500);
    const count = (list) => list.reduce((m, x) => m.set(x.replace(/ \(.*\)$/, ''), (m.get(x.replace(/ \(.*\)$/, '')) || 0) + 1), new Map());
    for (const [kind, key] of [['listener', 'listeners'], ['interval', 'intervals']]) {
      const had = count(before[key]);
      for (const [what, n] of count(after[key])) {
        const extra = n - (had.get(what) || 0);
        if (extra > 0) found.push(`${extra} ${kind}(s) left behind: ${what}; e.g. ${after[key].filter((x) => x.startsWith(what)).slice(-3).join(', ')}`);
      }
    }
    if (verbose) console.log('before', before, 'after', after);
    if ((await wallet()) !== staked) found.push(`keys on the lobby staked ${(await wallet()) - staked}`);
    found.push(...[...new Set(errors)].slice(0, 10).map((e) => 'page error at ' + e));
    console.log(found.join('\n'));
    console.log(`toured ${ids.length} routes: ${found.length} finding(s)`);
  } catch (e) {
    found.push(e.message);
    console.log('tour failed: ' + e.message.split('\n')[0]);
  } finally { await browser.close(); server.close(); }
  process.exit(found.length ? 1 : 0);
});
