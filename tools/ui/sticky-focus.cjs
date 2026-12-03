#!/usr/bin/env node
// Focus under the sticky top bar (WCAG 2.4.11). For the lobby and each route, at 390 and 1280 px, focuses each visible
// control in turn (the first 60 per screen, skipping controls inside the bar) and reports any focused box that sits under
// the bottom edge of a top-anchored sticky or fixed bar (under 200 px tall). The skip link is excluded: it has z-index 100,
// above the bar's 20, so it shows over the bar on purpose. Usage: node tools/ui/sticky-focus.cjs [ids...]
// (default: the lobby and the first 20 routes). Exits 1 on any covered control.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const { execSync } = require('child_process');
const all = execSync('node tools/ui/audit.cjs list', { cwd: ROOT }).toString().split('\n').filter(Boolean);
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['lobby', ...all.slice(0, 20)];
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  let total = 0, covered = 0; const rows = [];
  for (const w of [390, 1280]) {
    for (const id of ids) {
      const pg = await b.newPage({ viewport: { width: w, height: w < 700 ? 844 : 800 } });
      await pg.goto(`http://localhost:${srv.address().port}/#/${id === 'lobby' ? '' : id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(400);
      const res = await pg.evaluate(() => {
        const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
        let barBottom = 0; const bars = [];
        for (const e of document.querySelectorAll('body *')) {
          const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
          if ((cs.position === 'sticky' || cs.position === 'fixed') && vis(e) && r.top <= 1 && r.height < 200) { barBottom = Math.max(barBottom, r.bottom); bars.push(e); }
        }
        const ctrls = [...document.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]')]
          .filter((e) => !e.disabled && vis(e) && !e.closest('[aria-hidden="true"]') && !e.closest('dialog, [role="dialog"]') && !e.classList.contains('skip-link'));
        let n = 0, cov = 0; const names = [];
        for (const e of ctrls.slice(0, 60)) {
          if (bars.some((b) => b.contains(e))) continue;
          n++;
          e.scrollIntoView({ block: 'center', behavior: 'instant' });
          e.focus({ preventScroll: true });
          const r = e.getBoundingClientRect();
          if (barBottom > 0 && document.activeElement === e && r.top < barBottom - 1 && r.bottom > 1) { cov++; names.push(`${e.tagName.toLowerCase()}.${e.className} ${(e.textContent || '').trim().slice(0, 24)}`); }
        }
        return { n, cov, barBottom: Math.round(barBottom), names };
      });
      total += res.n; covered += res.cov;
      if (res.cov) rows.push(`${id}@${w} covered=${res.cov} bar=${res.barBottom} ${res.names.slice(0, 3).join(' | ')}`);
      await pg.close();
    }
  }
  console.log(`sticky-focus: ${total} focused controls checked over ${ids.length} screens at 390 and 1280 px, ${covered} under the top bar`);
  rows.forEach((r) => console.log(r));
  await b.close(); srv.close();
  process.exit(covered ? 1 : 0);
})();
