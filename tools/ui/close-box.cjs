// Checks that each dialog's Close control sits inside the dialog's own box and inside the viewport, at 320 and
// 390 px by default. It opens "Your numbers" and, where the game has one, the Paytable by a click, then reads the
// bounding box of the visible Close control (a button whose text is "Close") against the dialog's box.
// The dialog scrolls inside its own box, so Close is first brought into view inside that box (scrollIntoView, nearest),
// as a player scrolling would; the check then reads whether it sits inside the box and inside the viewport width.
// A Close that cannot be brought inside its box, or that is past the viewport edge, is printed as OUTSIDE and the check exits 1.
// Usage: node tools/ui/close-box.cjs [--widths 320,390] [--ids a,b]
// The shape follows tools/ui/focus-return.cjs (same route list and labels).
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');

const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});
const argv = process.argv;
const ids = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
if (argv.includes('--ids')) ids.splice(0, ids.length, ...argv[argv.indexOf('--ids') + 1].split(',').map((x) => (x.trim() === 'lobby' ? '' : x.trim())));
const WIDTHS = argv.includes('--widths') ? argv[argv.indexOf('--widths') + 1].split(',').map(Number) : [320, 390];

const FIND = (label) => `[...document.querySelectorAll('button, a')].find((e) => e.offsetParent !== null && e.textContent.trim().toLowerCase() === '${label}')`;
// the visible Close control inside the open dialog
const CLOSE = `(() => { const d = document.querySelector('[role="dialog"]'); if (!d) return null; return [...d.querySelectorAll('button')].find((e) => e.offsetParent !== null && e.textContent.trim().toLowerCase() === 'close') || null; })()`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch({ ...chromiumOptions({ headlessShell: true }) });
  const rows = [];
  for (const width of WIDTHS) {
    const pg = await b.newPage({ viewport: { width, height: 844 } });
    for (const id of ids) {
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(400);
      for (const label of ['your numbers', 'paytable']) {
        if (!(await pg.evaluate(`!!(${FIND(label)})`))) continue;
        await pg.evaluate(`(() => { const e = ${FIND(label)}; e.focus(); e.click(); })()`);
        await pg.waitForTimeout(300);
        const m = await pg.evaluate(`(() => {
          const d = document.querySelector('[role="dialog"]');
          const c = ${CLOSE};
          if (!d) return { open: false };
          const db = d.getBoundingClientRect();
          if (!c) return { open: true, close: false, db: [db.left, db.top, db.right, db.bottom] };
          c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          const cb = c.getBoundingClientRect();
          const inside = cb.left >= db.left - 1 && cb.right <= db.right + 1 && cb.top >= db.top - 1 && cb.bottom <= db.bottom + 1;
          const inView = cb.left >= 0 && cb.right <= innerWidth + 1;
          return { open: true, close: true, inside, inView, cb: [cb.left, cb.top, cb.right, cb.bottom].map(Math.round), db: [db.left, db.top, db.right, db.bottom].map(Math.round) };
        })()`);
        await pg.keyboard.press('Escape');
        await pg.waitForTimeout(200);
        rows.push({ width, id, label, ...m });
      }
    }
    await pg.close();
  }
  await b.close();
  srv.close();

  let checked = 0, outside = 0, noClose = 0;
  for (const r of rows) {
    if (!r.open) continue;
    if (!r.close) { noClose++; console.log(`NO CLOSE   ${r.width}px ${r.id} ${r.label}`); continue; }
    checked++;
    if (!r.inside || !r.inView) { outside++; console.log(`OUTSIDE    ${r.width}px ${r.id.padEnd(16)} ${r.label.padEnd(12)} close ${r.cb} dialog ${r.db}`); }
  }
  console.log(`dialogs checked ${checked} at ${WIDTHS.join(', ')} px; Close outside its dialog box or the viewport ${outside}; no Close control ${noClose}`);
  process.exit(outside ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
