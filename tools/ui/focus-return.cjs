// Checks that focus returns to the control that opened a dialog once the dialog closes, on every route at
// 390 px. It opens "Your numbers" and, where the game has one, the Paytable by a click, closes each with
// Escape, and reads whether document.activeElement is that same control. A route where focus lands
// anywhere else is printed as a MISMATCH.
// Usage: node tools/ui/focus-return.cjs
// Exits 1 on any mismatch. A fix belongs in js/ui.js (the dialog's close code) or the game's own file.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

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
const ids = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
// --ids a,b runs exactly those routes, page routes included; without it, every game route
if (process.argv.includes('--ids')) { ids.splice(0, ids.length, ...process.argv[process.argv.indexOf('--ids') + 1].split(',').map((x) => (x.trim() === 'lobby' ? '' : x.trim()))); } // page routes (arcade, progress) and the lobby are allowed, not only game routes

// The visible control whose text is the label; written as page code so it can be used in evaluate.
const FIND = (label) => `[...document.querySelectorAll('button, a')].find((e) => e.offsetParent !== null && e.textContent.trim().toLowerCase() === '${label}')`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let next = 0;
  async function worker() {
    const WIDTH = Number((process.argv[process.argv.indexOf('--width') + 1])) || 390;
    // UI-W376-4: --height sets the viewport height (default 844), so the check can run at a phone held sideways (844 by 390)
    const hi = process.argv.indexOf('--height');
    const HEIGHT = (hi >= 0 && Number(process.argv[hi + 1])) || 844;
    const pg = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    while (next < ids.length) {
      const id = ids[next++];
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(400);
      for (const label of ['your numbers', 'paytable']) {
        const has = await pg.evaluate(`!!(${FIND(label)})`);
        if (!has) continue;
        // focus the opener first, as a click or the Enter key does; a script click() alone leaves focus on body
        await pg.evaluate(`(() => { const e = ${FIND(label)}; e.dataset.opener = '1'; e.focus(); e.click(); })()`);
        await pg.waitForTimeout(300);
        const open = await pg.evaluate(() => !!document.querySelector('[role="dialog"]'));
        await pg.keyboard.press('Escape');
        await pg.waitForTimeout(200);
        const back = await pg.evaluate(() => {
          const a = document.activeElement;
          return { ok: !!a && a.dataset.opener === '1', what: a ? `${a.tagName.toLowerCase()} "${(a.textContent || '').trim().slice(0, 30)}"` : 'nothing' };
        });
        await pg.evaluate(`(() => { const e = document.querySelector('[data-opener]'); if (e) delete e.dataset.opener; })()`);
        rows.push({ id, label, open, back });
      }
    }
    await pg.close();
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : x.label < y.label ? -1 : 1));
  let checked = 0, mismatches = 0, notOpened = 0;
  for (const r of rows) {
    if (!r.open) { notOpened++; console.log(`NOT OPENED ${r.id} ${r.label}`); continue; }
    checked++;
    if (!r.back.ok) { mismatches++; console.log(`MISMATCH ${r.id.padEnd(20)} ${r.label.padEnd(12)} focus went to ${r.back.what}`); }
  }
  console.log(`dialogs opened and closed by Escape ${checked}; not opened ${notOpened}; focus not returned to the opener ${mismatches}`);
  process.exit(mismatches ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
