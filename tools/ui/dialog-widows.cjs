// Counts the paragraphs in the dialogs at 390 px whose last line holds a single word (a widow). It
// opens "Your numbers" and, where the game has one, the Paytable, on every route, and reads each
// paragraph's lines from the position of its words (Range.getClientRects). A paragraph with two or
// more lines whose last line holds one word is reported.
// Usage: node tools/ui/dialog-widows.cjs
// Exits 1 when any widow is found. A fix is a CSS rule in css/app.css (text-wrap: pretty on the dialog
// paragraphs), then the script is run again and its count written in the lane notes.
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
let ids = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
// --ids a,b limits the routes (route ids as audit.cjs lists them); without it, every route
const idsFilter = process.argv.includes('--ids') ? new Set(process.argv[process.argv.indexOf('--ids') + 1].split(',').map((x) => x.trim())) : null;
if (idsFilter) ids = [...idsFilter].map((x) => (x === 'lobby' ? '' : x)); // the named routes, page routes included

// Page code: the widows in every paragraph of the open dialog.
const WIDOWS = `(() => {
  const dialog = document.querySelector('[role="dialog"]');
  if (!dialog) return null;
  const out = [];
  let paragraphs = 0;
  for (const p of dialog.querySelectorAll('p')) {
    const tops = [];
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const re = /\\S+/g;
      let m;
      while ((m = re.exec(node.data))) {
        const rg = document.createRange();
        rg.setStart(node, m.index);
        rg.setEnd(node, m.index + m[0].length);
        const rect = rg.getClientRects()[0];
        if (rect) tops.push(Math.round(rect.top));
      }
    }
    if (tops.length === 0) continue;
    paragraphs++;
    const lastTop = Math.max(...tops);
    const firstTop = Math.min(...tops);
    if (lastTop === firstTop) continue;
    if (tops.filter((t) => t === lastTop).length === 1) out.push(p.textContent.trim().slice(0, 70));
  }
  const title = (dialog.getAttribute('aria-label') || '').slice(0, 40);
  return { title, paragraphs, widows: out };
})()`;

const FIND = (label) => `[...document.querySelectorAll('button, a')].find((e) => e.textContent.trim().toLowerCase() === '${label}' && e.offsetParent !== null)`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const WIDTH = Number((process.argv.includes('--width') && process.argv[process.argv.indexOf('--width') + 1]) || 390);
  const b = await chromium.launch();
  const rows = [];
  let next = 0;
  async function worker() {
    const pg = await b.newPage({ viewport: { width: WIDTH, height: 844 } });
    while (next < ids.length) {
      const id = ids[next++];
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(400);
      for (const label of ['your numbers', 'paytable']) {
        const has = await pg.evaluate(`!!(${FIND(label)})`);
        if (!has) continue;
        await pg.evaluate(`${FIND(label)}.click()`);
        await pg.waitForTimeout(300);
        const res = await pg.evaluate(WIDOWS);
        await pg.keyboard.press('Escape');
        await pg.waitForTimeout(150);
        if (res) rows.push({ id, label, ...res });
      }
    }
    await pg.close();
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : x.label < y.label ? -1 : 1));
  let dialogs = 0, paragraphs = 0, widows = 0;
  for (const r of rows) {
    dialogs++;
    paragraphs += r.paragraphs;
    for (const w of r.widows) {
      widows++;
      console.log(`WIDOW ${r.id.padEnd(20)} ${r.label.padEnd(12)} ${JSON.stringify(w)}`);
    }
  }
  console.log(`dialogs measured ${dialogs} (routes ${ids.length}) at ${WIDTH} px; paragraphs ${paragraphs}; one-word last lines ${widows}`);
  process.exit(widows ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
