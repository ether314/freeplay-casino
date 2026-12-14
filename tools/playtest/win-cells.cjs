// The small slots' winning cells (js/win-cells.js, art lane 2026-12-14). Spins each of the six reel slots until it has paid a few times and checks, on every
// paying spin, that the cells which paid are marked (`win-cell`) by the games' own pay rules, that a losing spin and the next spin clear the marks, that a
// marked cell pulses in the world's glow colour (and does not pulse with reduced motion), and, as a control, that with the marking switched off no cell is marked.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/win-cells.cjs   (about a minute)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const ROUTES = ['triple', 'tripleboost', 'nudge', 'wildtriple', 'bellbonus', 'stardouble', 'tworeel'];
const fails = [];
const fail = (m) => { fails.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

// one spin: press Spin, wait for the status line to leave "Spinning…", give the next frame time to paint the marks
async function spin(page) {
  await page.evaluate(async () => { const S = await import('/js/store.js'); if (S.getState().balance < 5000) S.topUp(); document.querySelectorAll('.bw').forEach((b) => b.remove()); });
  await page.getByRole('button', { name: /^spin/i }).first().click({ timeout: 4000 });
  await page.waitForFunction(() => { const m = document.querySelector('.game .dice-message'); return m && m.textContent.trim() && m.textContent.trim() !== 'Spinning…'; }, null, { timeout: 8000 });
  await page.waitForTimeout(160);
  return page.evaluate(() => {
    const game = document.querySelector('.game');
    const cells = [...game.querySelectorAll('[class$="-reels"] > *')];
    return {
      won: !!game.querySelector('.dice-message.win'),
      keys: cells.map((c) => c.querySelector('img')?.getAttribute('alt') || null),
      marked: cells.map((c, i) => (c.classList.contains('win-cell') ? i : -1)).filter((i) => i >= 0),
    };
  });
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    await Promise.all(ROUTES.map(async (route) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => fail(`${route}: page error ${String(e).slice(0, 120)}`));
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      let wins = 0;
      let losses = 0;
      const id = route.replace(/boost$/, '');
      const need = /^(wildtriple|stardouble)$/.test(id) ? 2 : 3; // the wild slots pay on about one spin in thirty
      for (let i = 0; i < 300 && (wins < need || losses < 2); i++) {
        const r = await spin(page);
        if (!r.won) {
          losses++;
          if (r.marked.length) fail(`${route}: a spin that did not win still has marked cells ${r.marked} (${r.keys})`);
          continue;
        }
        wins++;
        const all = r.keys.map((_, k) => k);
        const sameAll = r.keys.every(Boolean) && new Set(r.keys.filter((k) => k !== 'crown' && k !== 'star')).size <= 1;
        let expect;
        if (sameAll) expect = all;
        else if (/^(triple|bellbonus)$/.test(id)) expect = r.keys[0] === 'cherry' ? [0] : null;
        else if (id === 'nudge') {
          const pair = r.keys.find((k, a) => k && r.keys.indexOf(k) !== a);
          expect = pair ? r.keys.map((k, a) => (k === pair ? a : -1)).filter((a) => a >= 0) : null;
        } else expect = null;
        if (!expect) fail(`${route}: the game paid on a row the rules do not explain (${r.keys})`);
        else if (JSON.stringify(r.marked) !== JSON.stringify(expect)) fail(`${route}: marked ${JSON.stringify(r.marked)}, expected ${JSON.stringify(expect)} for ${r.keys}`);
      }
      if (wins < need) fail(`${route}: only ${wins} paying spins in 300`);
      if (losses < 2) fail(`${route}: only ${losses} losing spins in 300`);
      else ok(`${route}: ${wins} paying spins marked by the pay rules, ${losses} losing spins left clean`);
      await ctx.close();
    }));

    // motion: a marked cell pulses in the world's glow colour; with reduced motion it keeps the ring and does not move
    for (const [reduce, expectAnim] of [['no-preference', 'sk-cellwin'], ['reduce', 'none']]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduce });
      const page = await ctx.newPage();
      await page.goto(base + '#/triple', { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      let got = null;
      for (let i = 0; i < 80 && !got; i++) {
        await page.evaluate(async () => { const S = await import('/js/store.js'); if (S.getState().balance < 5000) S.topUp(); document.querySelectorAll('.bw').forEach((b) => b.remove()); });
        await page.getByRole('button', { name: /^spin/i }).first().click({ timeout: 4000 });
        for (let k = 0; k < 40 && !got; k++) {
          await page.waitForTimeout(150);
          got = await page.evaluate(() => {
            const c = document.querySelector('.game .win-cell');
            if (!c) return null;
            const cs = getComputedStyle(c);
            return { anim: cs.animationName, shadow: cs.boxShadow, glow: getComputedStyle(document.querySelector('.game')).getPropertyValue('--win-glow').trim() };
          });
        }
        if (!got) await page.waitForTimeout(400);
      }
      if (!got) fail(`motion ${reduce}: no marked cell appeared in 80 spins`);
      else {
        if (got.anim !== expectAnim) fail(`motion ${reduce}: the marked cell's animation is ${got.anim}, expected ${expectAnim}`);
        if (!got.glow || !got.shadow.includes('rgb')) fail(`motion ${reduce}: the marked cell has no glow ring (${got.shadow}, ${got.glow})`);
        else ok(`motion ${reduce}: the marked cell has its world's glow ring and animation ${got.anim}`);
      }
      await ctx.close();
    }

    // control: with the marking switched off, a paying spin marks nothing (the check can see a missing mark)
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.goto(base + '#/tworeel', { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      await page.evaluate(async () => { (await import('/js/win-cells.js')).stopWinCells(); });
      let won = 0;
      for (let i = 0; i < 80 && won < 2; i++) {
        const r = await spin(page);
        if (r.won) { won++; if (r.marked.length) fail('control: a cell was marked with the marking switched off'); }
      }
      if (won < 2) fail('control: no paying spin in 80');
      else ok('control: with the marking switched off, paying spins mark nothing');
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (fails.length) { console.log(`\nwin-cells: FAILED (${fails.length})`); process.exitCode = 1; } else console.log('\nwin-cells: ok');
});
