// Vault Key stage (art lane, 2026-12-25): the cards and the doors sit on one framed vault stage (.vk-stage) that paints the
// vault art once, so the picture runs unbroken from the cards down to the doors. The two rows (.vk-cards, .vk-doors) keep no
// background of their own. This fails on any base where the rows are separate and each one paints the vault art (a cropped
// strip with a page-coloured gap between them), and where a row sticks out of the stage. Checked for Vault Key and its Boost
// at a phone size and two landscape sizes. Run from the repo root.
//
// Usage: node tools/playtest/vaultkey-stage.cjs     (needs Playwright with Chromium; well under a minute)
const http = require('http'); const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const root = process.cwd();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});
const views = [
  { name: 'phone-390x844', width: 390, height: 844 },
  { name: 'landscape-568x320', width: 568, height: 320 },
  { name: 'landscape-844x390', width: 844, height: 390 },
];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const failures = [];
  for (const view of views) {
    for (const id of ['vaultkey', 'vaultkeyboost']) {
      const page = await browser.newPage({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${base}#/${id}`, { waitUntil: 'load' });
      await page.waitForTimeout(800);
      const r = await page.evaluate(() => {
        const stage = document.querySelector('.game.vaultkey > .vk-stage');
        if (!stage) return { missing: true };
        const cards = stage.querySelector(':scope > .vk-cards');
        const doors = stage.querySelector(':scope > .vk-doors');
        if (!cards || !doors) return { missing: true, rows: false };
        const bg = (e) => getComputedStyle(e).backgroundImage;
        const sb = stage.getBoundingClientRect();
        const inside = (e) => {
          const b = e.getBoundingClientRect();
          return b.left >= sb.left - 0.5 && b.right <= sb.right + 0.5 && b.top >= sb.top - 0.5 && b.bottom <= sb.bottom + 0.5;
        };
        return {
          missing: false,
          stageBg: bg(stage),
          cardsBg: bg(cards),
          doorsBg: bg(doors),
          cardsInside: inside(cards),
          doorsInside: inside(doors),
          stageW: sb.width,
          stageH: sb.height,
          cardsW: cards.getBoundingClientRect().width,
          doorsW: doors.getBoundingClientRect().width,
          cardsL: cards.getBoundingClientRect().left - sb.left,
          doorsL: doors.getBoundingClientRect().left - sb.left,
        };
      });
      const tag = `${id} @ ${view.name}`;
      if (errors.length) failures.push(`${tag}: page errors: ${errors.slice(0, 2).join(' | ')}`);
      if (r.missing) failures.push(`${tag}: no .vk-stage holding .vk-cards and .vk-doors`);
      else {
        if (!/bg-vault/.test(r.stageBg)) failures.push(`${tag}: the stage does not paint the vault art (${r.stageBg.slice(0, 80)})`);
        if (r.cardsBg !== 'none') failures.push(`${tag}: the cards row still paints its own background`);
        if (r.doorsBg !== 'none') failures.push(`${tag}: the doors row still paints its own background`);
        if (!r.cardsInside || !r.doorsInside) failures.push(`${tag}: a row sticks out of the stage`);
        if (!(r.stageW > 0 && r.stageH > 0)) failures.push(`${tag}: the stage has no size`);
        console.log(`${tag}: stage ${Math.round(r.stageW)}x${Math.round(r.stageH)}, rows inside ${r.cardsInside && r.doorsInside}, cards ${Math.round(r.cardsW)} at +${Math.round(r.cardsL)}, doors ${Math.round(r.doorsW)} at +${Math.round(r.doorsL)}`);
      }
      await page.close();
    }
  }
  await browser.close();
  server.close();
  if (failures.length) {
    console.log(`FAILED ${failures.length} check(s)`);
    for (const f of failures) console.log(`  - ${f}`);
    process.exit(1);
  }
  console.log('vaultkey-stage: all checks pass');
});
