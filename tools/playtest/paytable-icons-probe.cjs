// Reads the Paytable's symbol icons on the slots screen (art lane, queue 760 item 1, 2026-12-09).
// The Paytable's icons are the reel symbol files requested with a `?pt` query (js/games/slots.js, spriteImg with forPaytable). They are
// in the page only while the Paytable dialog is open, so the idle reader (machine-draws.cjs) never sees them. This opens the dialog
// (the game head's "Paytable" button), then prints for each `img[src*="?pt"]`: the file, its CSS box, the device box (box times the
// density), and the `srcset` candidates, so a reading can be taken per icon.
// Usage: node tools/playtest/paytable-icons-probe.cjs            (default views: 1280x800@2, 390x844@2)
//        VIEWS=WxH@DPR,... node tools/playtest/paytable-icons-probe.cjs
// Reads the DOM only; no PSNR here. Exit 0 always (a measurement).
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
const VIEWS = (process.env.VIEWS ?? '1280x800@2,390x844@2').split(',');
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
      await pg.waitForTimeout(1000);
      await pg.locator('button.link', { hasText: 'Paytable' }).first().click();
      await pg.waitForTimeout(800);
      const icons = await pg.evaluate(() => [...document.querySelectorAll('img[src*="?pt"]')].map((i) => {
        const r = i.getBoundingClientRect();
        return { src: i.getAttribute('src'), cur: i.currentSrc, w: r.width, h: r.height, srcset: i.getAttribute('srcset') ?? '', sizes: i.getAttribute('sizes') ?? '' };
      }));
      const seen = new Set();
      for (const ic of icons) {
        const file = ic.src.split('/').pop().replace(/\?.*$/, '');
        const key = file + ic.w.toFixed(1);
        if (seen.has(key)) continue;
        seen.add(key);
        console.log(`${v} ${file} box ${ic.w.toFixed(2)} x ${ic.h.toFixed(2)} css px (device ${(ic.w * +dpr).toFixed(1)} px); drawn: ${(ic.cur || '').split('/').pop().replace(/\?.*$/, '')}; srcset: ${ic.srcset.slice(0, 120)}`);
      }
      if (!icons.length) console.log(`${v} no ?pt icons found after opening the Paytable`);
      await ctx.close();
    }
  } finally {
    await b.close();
    srv.close();
  }
});
