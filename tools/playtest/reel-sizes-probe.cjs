// Reads the `sizes` attribute the browser holds on the slots reel pictures at given viewports (art lane, queue 746 item 1, 2026-12-09).
// The desktop reel's `sizes` is built in js/games/slots.js (REEL_SIZES, the class-ordered REEL_BANDS clauses, then the tablet, phone and
// density clauses). This prints, per view and per reel group (crown, diamond, sharp gems), the first `sizes` clause that matches the view, so a
// measured draw can be traced to the clause that asked for it.
// Usage: node tools/playtest/reel-sizes-probe.cjs            (default views: 1920x780@1.33, 1920x780@1.347, 1920x780@1.54)
//        VIEWS=WxH@DPR,... node tools/playtest/reel-sizes-probe.cjs
// Exit 0 always (a measurement). Reads the DOM only; no screenshots.
const http = require('http'), fs = require('fs'), path = require('path');
const { execSync } = require('child_process');
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
const VIEWS = (process.env.VIEWS ?? '1920x780@1.33,1920x780@1.347,1920x780@1.54').split(',');
// The first clause of a `sizes` list whose media condition matches the view, read with matchMedia in the page.
function firstMatch(sizes, media) {
  // a clause is "(...) and (...) <length>" or a bare length; split on top-level commas
  const clauses = []; let depth = 0, cur = '';
  for (const ch of sizes) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { clauses.push(cur.trim()); cur = ''; } else cur += ch; }
  if (cur.trim()) clauses.push(cur.trim());
  for (const c of clauses) {
    const m = c.match(/^(\(.*\))\s+(.+)$/);
    if (!m) return { clause: c, match: true };
    if (window.matchMedia(m[1]).matches) return { clause: c, match: true };
  }
  return { clause: null, match: false };
}
srv.listen(0, '127.0.0.1', async () => {
  const port = srv.address().port;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  try {
    for (const v of VIEWS) {
      const [wh, dpr] = v.split('@');
      const [W, H] = wh.split('x');
      const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +dpr });
      const pg = await ctx.newPage();
      await pg.goto(`http://127.0.0.1:${port}/#/slots`, { waitUntil: 'load' });
      await pg.waitForTimeout(1200);
      const imgs = await pg.evaluate(() => [...document.querySelectorAll('img[sizes]')].map((i) => ({
        sym: i.dataset.sym ?? '', src: i.getAttribute('src') ?? '', sizes: i.getAttribute('sizes') ?? '', w: i.getBoundingClientRect().width,
      })));
      const seen = new Set();
      for (const im of imgs) {
        const base = im.src.split('/').pop().replace(/\?.*$/, '');
        const group = /^crown/.test(base) ? 'crown' : /^diamond/.test(base) ? 'diamond' : /^(gem|ruby|emerald|topaz|amethyst)/.test(base) ? 'gems' : '';
        if (!group || seen.has(group + im.sizes)) continue;
        seen.add(group + im.sizes);
        const res = await pg.evaluate(({ sizes }) => {
          const parts = []; let depth = 0, cur = '';
          for (const ch of sizes) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; }
          if (cur.trim()) parts.push(cur.trim());
          for (const c of parts) {
            const m = c.match(/^(\(.*\))\s+(.+)$/);
            if (!m) return { clause: c, dppx: window.devicePixelRatio };
            if (window.matchMedia(m[1]).matches) return { clause: c, dppx: window.devicePixelRatio };
          }
          return { clause: null, dppx: window.devicePixelRatio };
        }, { sizes: im.sizes });
        console.log(`${v} ${group} box ${im.w.toFixed(2)} css px; first matching sizes clause: ${res.clause ?? 'NONE'}`);
      }
      await ctx.close();
    }
  } finally {
    await b.close();
    srv.close();
  }
});
