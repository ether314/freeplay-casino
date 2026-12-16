// Keno's drawn balls roll in (css/kenoballs.css `kn-roll-in`; art lane, 2026-12-15).
//
//   node tools/playtest/keno-roll.cjs
//
// It plays a real round of Keno and Keno Boost (Quick Pick, a stake, Play) and proves:
//   - ROLL: the first ball that appears is running the `kn-roll-in` animation, is not at rest (a transform, partly transparent) when it is added, and is at rest
//     (no transform, fully opaque) half a second later; every one of the twenty balls ends at rest, in its own place in the row.
//   - REDUCED MOTION: with `prefers-reduced-motion: reduce` no ball runs any animation, and all twenty are in the row at rest.
//   - THE LOOK IS KEPT: a ball still paints the rendered sphere (assets/keno/balls.webp) and still shows its number as text.
// Exit 1 on any failure. About half a minute.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  for (const route of ['keno', 'kenoboost']) {
    for (const reduce of [false, true]) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
      const errs = [];
      page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
      await page.goto(`http://localhost:${port}/#/${route}`);
      await page.waitForTimeout(1500);
      // watch the first ball the moment it is added (before the next paint), so its first frame is seen
      await page.evaluate(() => {
        window.__first = null;
        new MutationObserver((list) => {
          for (const m of list) for (const n of m.addedNodes) {
            if (n.nodeType === 1 && n.classList.contains('kn-ball') && !window.__first) {
              const cs = getComputedStyle(n);
              window.__first = { name: cs.animationName, transform: cs.transform, opacity: cs.opacity, t: performance.now() };
            }
          }
        }).observe(document.querySelector('.kn-drawn') || document.body, { childList: true, subtree: true });
      });
      const quick = page.locator('button:has-text("Quick")').first();
      await quick.click();
      await page.locator('.chip.c500').first().click();
      await page.locator('button.btn-primary.big').first().click();
      await page.waitForFunction(() => document.querySelectorAll('.kn-ball').length >= 20, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(700);
      const r = await page.evaluate(() => {
        const balls = [...document.querySelectorAll('.kn-drawn .kn-ball')];
        return {
          first: window.__first,
          n: balls.length,
          rest: balls.map((b) => { const cs = getComputedStyle(b); return { tf: cs.transform, op: cs.opacity, an: cs.animationName, img: cs.backgroundImage, text: (b.textContent || '').trim() }; }),
        };
      });
      const label = `${route}${reduce ? ' (reduced motion)' : ''}`;
      const bad = [];
      if (r.n !== 20) bad.push(`${r.n} balls in the row, not 20`);
      const atRest = (b) => (b.tf === 'none' || b.tf === 'matrix(1, 0, 0, 1, 0, 0)') && b.op === '1';
      if (r.rest.some((b) => !atRest(b))) bad.push('a ball is not at rest half a second after the draw');
      if (r.rest.some((b) => !/balls\.webp/.test(b.img))) bad.push('a ball lost the rendered sphere');
      if (r.rest.some((b) => !/^\d+/.test(b.text))) bad.push('a ball lost its number');
      if (!r.first) bad.push('no ball was seen being added');
      else if (!reduce) {
        if (!/kn-roll-in/.test(r.first.name)) bad.push(`the first ball runs ${r.first.name}, not kn-roll-in`);
        if (r.first.opacity === '1' && (r.first.transform === 'none')) bad.push('the first ball was already at rest when added');
      } else if (r.rest.some((b) => b.an !== 'none')) bad.push('a ball runs an animation with reduced motion');
      if (errs.length) bad.push('page errors: ' + errs.join(' | '));
      if (bad.length) fail(`${label}: ${bad.join('; ')}`); else ok(`${label}: ${r.n} balls, ${reduce ? 'no animation' : 'the first one rolled in (' + r.first.name + ')'}, all at rest after`);
      await page.close();
    }
  }
  await browser.close();
  server.close();
  if (failures.length) { console.log(`\nkeno-roll: FAILED (${failures.length})`); process.exit(1); }
  console.log('\nkeno-roll: ok');
});
