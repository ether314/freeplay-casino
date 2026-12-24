#!/usr/bin/env node
// One tab, every lobby route in turn, as a long visit goes. On each: press the main button and move on without waiting. Then:
// no page error, a Space or Enter on the lobby stakes nothing, and one Space on Dice stakes exactly once (no handler of an earlier
// game still listening). Prints how many window/document listeners and running intervals the hop left behind. Exit 1 on a fault.
//   node tools/playtest/hop-check.cjs [--ids a,b,c]
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage();
  await page.addInitScript(() => {
    localStorage.setItem('freeplay.v1', JSON.stringify({ balance: 100000000 }));
    // count what is still listening on window and document, and which intervals still run
    window.__listen = new Map();
    for (const [target, name] of [[window, 'window'], [document, 'document']]) {
      const add = target.addEventListener.bind(target);
      const remove = target.removeEventListener.bind(target);
      target.addEventListener = (type, fn, o) => { window.__listen.set(fn, `${name} ${type}`); add(type, fn, o); };
      target.removeEventListener = (type, fn, o) => { window.__listen.delete(fn); remove(type, fn, o); };
    }
    window.__intervals = new Set();
    const si = window.setInterval.bind(window);
    const ci = window.clearInterval.bind(window);
    window.setInterval = (...a) => { const id = si(...a); window.__intervals.add(id); return id; };
    window.clearInterval = (id) => { window.__intervals.delete(id); ci(id); };
  });
  const errors = [];
  let at = '';
  page.on('pageerror', (e) => errors.push(`${at}: ${e.message}`));
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForSelector('a.tile', { timeout: 15000 });
  const arg = process.argv.indexOf('--ids');
  const ids = arg > 0 ? process.argv[arg + 1].split(',') : await page.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
  const count = () => page.evaluate(() => ({ listeners: window.__listen.size, intervals: window.__intervals.size }));
  const start = await count();
  for (const id of ids) {
    at = id;
    await page.evaluate((r) => { location.hash = '#/' + r; }, id);
    await page.waitForSelector('main .game, main .mg, main section', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(60);
    await page.evaluate(() => {
      document.querySelector('.modal-backdrop button')?.click();
      const root = document.querySelector('main .game');
      root?.querySelector('.chip:not([disabled])')?.click();
      root?.querySelector('.btn-primary.big:not([disabled]), .btn-spin:not([disabled])')?.click();
    });
    await page.waitForTimeout(40);
  }
  at = 'lobby';
  await page.evaluate(() => { location.hash = '#/'; });
  await page.waitForTimeout(6000); // rounds in flight settle
  const end = await count();
  const stats = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('freeplay.v1')).stats; return { wagered: s.wagered || 0, rounds: s.rounds || 0 }; });
  const faults = [];
  const before = await stats();
  for (const key of ['Space', 'Enter', 'r', '1']) { await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press(key); await page.waitForTimeout(300); }
  await page.waitForTimeout(2000);
  const lobby = await stats();
  if (lobby.wagered !== before.wagered) faults.push(`a key on the lobby staked ${lobby.wagered - before.wagered}`);
  at = 'dice after the hop';
  await page.evaluate(() => { location.hash = '#/dice'; });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { document.querySelector('.modal-backdrop button')?.click(); document.querySelector('main .game .chip.c500')?.click(); document.activeElement?.blur(); });
  const b2 = await stats();
  await page.keyboard.press('Space');
  await page.waitForTimeout(3000);
  const a2 = await stats();
  if (a2.rounds - b2.rounds !== 1) faults.push(`one Space on Dice played ${a2.rounds - b2.rounds} rounds`);
  const left = await page.evaluate(() => { const t = {}; for (const v of window.__listen.values()) t[v] = (t[v] || 0) + 1; return t; });
  console.log(`routes hopped: ${ids.length}; listeners ${start.listeners} -> ${end.listeners}; intervals ${start.intervals} -> ${end.intervals}`);
  console.log('listeners now:', Object.entries(left).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  for (const e of errors.slice(0, 10)) console.log('page error at', e.slice(0, 200));
  for (const f of faults) console.log('FAULT', f);
  console.log(errors.length || faults.length ? 'HOP FAILED' : 'HOP OK');
  await browser.close();
  server.close();
  process.exitCode = errors.length || faults.length ? 1 : 0;
});
