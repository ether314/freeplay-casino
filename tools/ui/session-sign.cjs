#!/usr/bin/env node
// The wallet bar's session chip shows its sign in the text, not only in colour (UI-V6-3). Plays Dice Roll rounds
// headless at 1280 by 800 px, reads the chip after each round, and checks that: a "+" comes with the "up" class, a
// "−" (U+2212) with "down", and neither with a level 0 balance. Exits 1 if the chip ever disagrees with its colour
// class (the run is repeated up to 40 rounds).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await pg.goto(`http://localhost:${srv.address().port}/#/dice`, { waitUntil: 'load' });
  await pg.waitForTimeout(600);
  const chip = () => pg.evaluate(() => { const e = document.querySelector('.net'); return e ? { text: e.textContent, cls: e.className } : null; });
  const seen = { plus: 0, minus: 0, zero: 0 }; let bad = [];
  const first = await chip();
  if (!first) { console.log('no session chip found'); process.exit(1); }
  for (let i = 0; i < 40 && seen.plus + seen.minus < 10; i++) {
    const roll = pg.getByRole('button', { name: 'Roll', exact: true }).first();
    await roll.click({ timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const c = await chip();
    const hasPlus = c.text.includes('+'), hasMinus = c.text.includes('−');
    if (hasPlus && c.cls !== 'net up') bad.push(`${c.text} class="${c.cls}"`);
    else if (hasMinus && c.cls !== 'net down') bad.push(`${c.text} class="${c.cls}"`);
    else if (!hasPlus && !hasMinus && c.cls !== 'net') bad.push(`${c.text} class="${c.cls}"`);
    if (hasPlus) seen.plus++; else if (hasMinus) seen.minus++; else seen.zero++;
  }
  console.log(`session-sign: rounds seen plus ${seen.plus}, minus ${seen.minus}, level ${seen.zero}; mismatches ${bad.length}`);
  bad.slice(0, 5).forEach((x) => console.log('  mismatch: ' + x));
  // The chip shows the session's net, so a plus needs enough wins to lift the net above zero; a run that
  // starts with losses can end with no plus. The check passes on no mismatch and at least ten rounds read
  // with a sign; a plus or a minus alone is enough to test the sign (UI-V26-3).
  const ok = bad.length === 0 && seen.plus + seen.minus >= 10;
  if (!ok) console.log('  FAIL: needs no mismatch and at least ten signed rounds');
  await b.close(); srv.close();
  process.exit(ok ? 0 : 1);
})();
