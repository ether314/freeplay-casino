// Vault Rush's Hold & Win board (art lane, 2026-11-25). The Hold & Win board only appears after enough bonus coins land on a spin, so the layout audit's
// screenshots of the base game never show it. This check presses SPIN again and again (up to MAX_SPINS, default 120) until the Hold & Win board (`.hw-wrap`)
// shows, then waits for its first respin, and screenshots the board, the respin count and the running total at 390 px (2x). If the feature does not start
// within the spins, it says so and exits 1, with the spin count, so the miss is recorded rather than hidden.
//
// Usage: [MAX_SPINS=200] [WIDTH=320] node tools/playtest/vaultrush-bonus.cjs [outFile]     (run from the repo root; needs Playwright with Chromium; several minutes at most)
//        the screenshot goes to outFile, default <tmp>/vaultrush-bonus-390.png. Exit 0 when the board shows and is read.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const out = process.argv[2] || path.join(os.tmpdir(), 'vaultrush-bonus-390.png');
  const maxSpins = Number(process.env.MAX_SPINS) || 120;
  const browser = await chromium.launch();
  let ok = false;
  try {
    // WIDTH sets the phone width (default 390); the page must not scroll sideways at any width
    const width = Number(process.env.WIDTH) || 390;
    // HEIGHT sets the viewport height (default 844); the Vault Rush board is measured at 720 for the landscape check (UI-L246)
    const height = Number(process.env.HEIGHT) || 844;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    // the play money starts at 10000 coins (₿100.00): at the ₿5.00 bet the balance is gone in about 20 spins, so the Hold & Win board (about 1 spin in 125) never came in MAX_SPINS.
    // The check raises the balance in the store's own saved state (freeplay.v1) before the page loads, only when no save exists (round-sixty-seven item RN).
    await page.addInitScript(() => { try { if (!localStorage.getItem('freeplay.v1')) localStorage.setItem('freeplay.v1', JSON.stringify({ balance: 1000000000 })); } catch {} });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/vaultrush', { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const spin = page.locator('button.btn-spin').first();
    await spin.waitFor({ state: 'visible' });
    let spins = 0;
    let found = false;
    // the game's reality check (js/main.js reality()) asks after a set time of play: a player answers "Keep playing", and so does the check. It is
    // counted and printed, so the prompt is on the record; it is not switched off. A long spin run reaches it (a break offer would stop the run)
    let realityAnswers = 0;
    const answerReality = async () => {
      const keep = page.locator('.modal-backdrop button', { hasText: 'Keep playing' }).first();
      if ((await keep.count()) === 0) return;
      await page.waitForTimeout(700); // the check ignores clicks for its first 600 ms (js/ui.js noDefault)
      await keep.click();
      realityAnswers++;
      await page.waitForTimeout(300);
    };
    while (spins < maxSpins && !found) {
      await answerReality();
      await spin.click();
      spins++;
      // the board replaces the reels while the bonus runs, and the spin button is off until it ends: poll for the board while the spin plays
      const t0 = Date.now();
      while (Date.now() - t0 < 8000) {
        found = await page.evaluate(() => {
          const w = document.querySelector('.hw-wrap');
          return !!w && w.offsetParent !== null;
        });
        if (found) break;
        const enabled = await page.evaluate(() => {
          const b = document.querySelector('button.btn-spin');
          return !!b && !b.disabled;
        });
        if (enabled) break;
        await page.waitForTimeout(120);
      }
      if (!found) {
        await page.waitForFunction(() => {
          const b = document.querySelector('button.btn-spin');
          return b && !b.disabled;
        }, null, { timeout: 60000 });
      }
    }
    console.log(`spins: ${spins}; Hold & Win board shown: ${found}; reality check answered "Keep playing" ${realityAnswers} time(s)`);
    if (!found) throw new Error(`the Hold & Win board did not show in ${spins} spins`);
    // let the first respin land, then read the board
    await page.waitForTimeout(800);
    const respins = ((await page.locator('.hw-respins').first().textContent()) || '').replace(/\s+/g, ' ').trim();
    const total = ((await page.locator('.hw-total').first().textContent()) || '').trim();
    console.log(`respins: "${respins}"; total: "${total}"`);
    // the Hold & Win cells: the smallest cell (px) at this viewport, so a board too small to tap shows here
    const cells = await page.evaluate(() => [...document.querySelectorAll('.hw-cell')].map((e) => { const b = e.getBoundingClientRect(); return [b.width, b.height]; }));
    if (cells.length) console.log(`hold & win cells at ${width}x${height}: ${cells.length}; smallest ${Math.min(...cells.map((c) => c[0])).toFixed(0)} x ${Math.min(...cells.map((c) => c[1])).toFixed(0)} px`);
    await page.evaluate(() => {
      const w = document.querySelector('.hw-wrap');
      if (w) w.scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(250);
    // No coin value may be wider than its coin. A clone of one real coin carries each tier's value at the default bet (₿5.00: the base top
    // is 10 times the bet, the tiers are 20, 50 and 150 times it), so every tier is measured whether or not the board shows it. Values at
    // a higher bet are printed but not failed: at 320 px a 37 px coin cannot show ₿1500.00 or more legibly (art lane, round-sixty-seven RP).
    // the coin fit (js/coin-fit.js) runs on the page's own mutations, so each clone waits two frames before its value is read: a read taken
    // straight after the append would measure the clone before the fit had sized it (and the clone copies a real cell's fitted size, so
    // that is cleared first)
    const measure = (values) => page.evaluate(async (list) => {
      const real = document.querySelector('.hw-cell:has(.amt)'); // a cell with a coin (an empty cell has no value)
      if (!real) return [];
      const out = [];
      for (const [cls, txt] of list) {
        const cell = real.cloneNode(true);
        cell.className = 'hw-cell ' + cls;
        cell.querySelector('.jp')?.remove();
        const amt = cell.querySelector('.amt'); amt.textContent = txt; amt.style.fontSize = '';
        real.parentNode.appendChild(cell);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const r = document.createRange(); r.selectNodeContents(amt);
        out.push({ text: txt, tier: cls || 'base', text_w: Math.round(r.getBoundingClientRect().width), coin_w: Math.round(cell.querySelector('.hw-coin').getBoundingClientRect().width) });
        cell.remove();
      }
      return out;
    }, values);
    const fit = await measure([['', '₿50.00'], ['jp-mini', '₿100.00'], ['jp-minor', '₿250.00'], ['jp-major', '₿750.00']]);
    const higher = await measure([['jp-mini', '₿1000.00'], ['jp-minor', '₿2500.00'], ['jp-major', '₿1500.00'], ['jp-major', '₿7500.00']]);
    if (!fit.length) throw new Error('no coin cell to measure');
    const clipped = fit.filter((f) => f.text_w > f.coin_w);
    console.log(`coin values at the default bet, ${width}px: ${fit.map((f) => `${f.tier} ${f.text} ${f.text_w}/${f.coin_w}`).join('; ')}`);
    console.log(`higher bets (known limit, not failed) at ${width}px: ${higher.map((f) => `${f.tier} ${f.text} ${f.text_w}/${f.coin_w}`).join('; ')}`);
    if (clipped.length) throw new Error(`coin values wider than their coins at ${width}px: ${clipped.map((f) => f.text).join(', ')}`);
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    console.log(`width ${width}: sideways scroll ${sideways}px`);
    if (sideways > 1) throw new Error(`the page scrolls sideways by ${sideways}px at ${width}px`);
    // every element on the board that runs past the board's own edges (a clip such as the Grand jackpot plaque at 320 px, round one hundred and
    // twelve): measured and printed, not failed, so a known clip is recorded rather than hidden
    const spill = await page.evaluate(() => {
      const wrap = document.querySelector('.hw-wrap');
      if (!wrap) return [];
      const wb = wrap.getBoundingClientRect();
      const found = [];
      for (const el of wrap.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const over = Math.max(r.right - wb.right, wb.left - r.left);
        if (over > 1) found.push({ cls: String(el.className).slice(0, 40), over: Math.round(over), text: (el.textContent || '').trim().slice(0, 24) });
      }
      return found.slice(0, 12);
    });
    console.log(`elements past the board's edges at ${width}px: ${spill.length ? spill.map((s) => `${s.cls} (${s.over}px, "${s.text}")`).join('; ') : 'none'}`);
    await page.screenshot({ path: out, fullPage: false });
    console.log(`screenshot: ${out}`);
    if (errors.length) throw new Error(`page errors: ${errors.slice(0, 2).join('; ')}`);
    ok = true;
  } catch (e) {
    console.log(`FAIL: ${e.message}`);
  } finally {
    await browser.close();
    server.close();
    process.exit(ok ? 0 : 1);
  }
});
