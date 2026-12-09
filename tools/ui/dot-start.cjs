// Checks that no middle dot ('·') starts a line of text at phone width. On each route, every visible '·' that has
// text before it on the same line is measured: if the dot's line box is lower than the previous letter's, the dot
// starts a line and the route is printed as a FINDING. Routes are the lobby's tile ids, as in title-check.cjs.
// Usage: node tools/ui/dot-start.cjs [--ids a,b] [--widths 320,390] [--height 844] [--control]
//   --control  adds a button that breaks its dot onto a second line on purpose, and passes only if that is reported.
// Exits 1 on any finding (or, with --control, when the control is not reported). Found in backlog item 4 (Top Die).
const http = require('http'), fs = require('fs'), path = require('path');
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
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const widths = (arg('--widths') || '390').split(',').map(Number);
const control = process.argv.includes('--control');
const height = Number(arg('--height')) || 844;
// --paytable (item 1451): each route with a Paytable control is also checked with its dialog open (a label can wrap in the dialog too)
const PAYTABLE = process.argv.includes('--paytable'); // --height 390 checks a phone held sideways (landscape)

// runs in the page: returns the text runs whose middle dot begins a line
function findDots() {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const s = n.nodeValue;
    if (!s.includes('·') || !n.parentElement || n.parentElement.closest('[aria-hidden="true"]')) continue;
    const cs = getComputedStyle(n.parentElement);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    let prevTop = null;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      const r = document.createRange();
      r.setStart(n, i); r.setEnd(n, i + 1);
      const rect = r.getClientRects()[0];
      if (!rect || rect.width === 0 || rect.height === 0) continue;
      if (ch === '·' && prevTop !== null && Math.abs(rect.top - prevTop.top) > 4) {
        out.push({ text: s.slice(Math.max(0, i - 12), i + 12).trim(), at: [Math.round(rect.left), Math.round(rect.top)] });
      }
      if (ch.trim()) prevTop = rect;
    }
  }
  return out;
}

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const lp = await b.newPage({ viewport: { width: 390, height: 844 } });
  await lp.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await lp.waitForTimeout(400);
  let ids = await lp.evaluate(() => [...document.querySelectorAll('.tile')].map((t) => (t.getAttribute('href') || '').replace(/^#\//, '')));
  if (arg('--ids')) { const want = new Set(arg('--ids').split(',').map((x) => x.trim())); ids = ids.filter((id) => want.has(id)); }
  // the lobby itself is a route ('#/'): its tile blurbs are checked too (set 448 found four dots there, which this tool had missed)
  if (!arg('--ids') || arg('--ids').split(',').map((x) => x.trim()).includes('lobby')) ids.unshift('');
  await lp.close();

  const findings = [];
  let controlSeen = false;
  let screens = 0;
  let paytables = 0;
  for (const w of widths) {
    const pg = await b.newPage({ viewport: { width: w, height } });
    for (const id of ids) {
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(200);
      screens++;
      for (const f of await pg.evaluate(findDots)) findings.push(`${id}@${w} "${f.text}" at ${f.at.join(',')}`);
      if (PAYTABLE) {
        const opened = await pg.evaluate(() => { const e = [...document.querySelectorAll('button, a')].find((x) => x.textContent.trim().toLowerCase() === 'paytable' && x.offsetParent !== null); if (e) e.click(); return !!e; });
        if (opened) {
          await pg.waitForTimeout(600);
          paytables++;
          for (const f of await pg.evaluate(findDots)) findings.push(`${id}@${w} paytable "${f.text}" at ${f.at.join(',')}`);
        }
      }
    }
    if (control) {
      await pg.goto(`http://localhost:${port}/#/topdie`, { waitUntil: 'load' });
      await pg.evaluate(() => {
        const box = document.createElement('div');
        box.id = 'dot-control';
        box.style.cssText = 'position:fixed;left:0;top:0;width:70px;z-index:9999;background:#000;color:#fff;font:16px sans-serif';
        box.textContent = 'Highest 3 · 9.91 to 1';
        document.body.appendChild(box);
      });
      await pg.waitForTimeout(100);
      const hits = (await pg.evaluate(findDots)).filter((f) => f.text.includes('9.91'));
      if (hits.length) controlSeen = true;
      console.log(`control at ${w}px: ${hits.length ? 'reported' : 'NOT reported'}`);
    }
    await pg.close();
  }
  await b.close();
  srv.close();

  for (const f of findings) console.log(`FINDING ${f}`);
  console.log(`dot-start: ${screens} screens at ${widths.join(",")} px wide, ${height} px high; findings ${findings.length}` + (PAYTABLE ? `; ${paytables} Paytable dialogs checked` : ''));
  const bad = findings.length > 0 || (control && !controlSeen);
  process.exit(bad ? 1 : 0);
})();
