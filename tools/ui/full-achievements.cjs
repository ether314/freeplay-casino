// Measures the progress page with every achievement unlocked: the achievement list's height and column count at each
// width. It writes all achievement ids into the saved state (the same shape the game saves: st.achievements = {id: time})
// in a fresh browser context, so no features-lane fixture is needed.
//
//   node tools/ui/full-achievements.cjs                 320, 390 and 1280 px (the default)
//   node tools/ui/full-achievements.cjs --widths 390
//   node tools/ui/full-achievements.cjs --widows       also count one-word last lines in each achievement row
//
// Prints one line per width. Exit 0 always: this is a measurement. The phone rule in css/app.css (UI-W119) gives two
// columns at 320 and 390 px; a list of one column at those widths means that rule has been lost.

const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : dflt; };
const widths = arg('--widths', '320,390,1280').split(',').map(Number);
const WIDOWS = process.argv.includes('--widows');
const heights = { 320: 568, 390: 844, 1280: 800 };
const ids = fs.readFileSync(path.join(root, 'js/features/achievements.js'), 'utf8').match(/id: '([^']+)'/g).map((m) => m.slice(5, -1));

const srv = http.createServer((q, r) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); return r.end(); }
    const type = p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream';
    r.writeHead(200, { 'Content-Type': type });
    r.end(d);
  });
});

(async () => {
  await new Promise((res) => srv.listen(0, res));
  const base = `http://localhost:${srv.address().port}/index.html#/progress`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: heights[w] || 844 } });
    const pg = await ctx.newPage();
    await pg.goto(base, { waitUntil: 'load' });
    await pg.waitForTimeout(800);
    const all = {};
    ids.forEach((id, i) => { all[id] = 1700000000000 + i; });
    await pg.evaluate((all) => {
      const raw = localStorage.getItem('freeplay.v1');
      const st = raw ? JSON.parse(raw) : {};
      st.achievements = all;
      localStorage.setItem('freeplay.v1', JSON.stringify(st));
    }, all);
    await pg.reload({ waitUntil: 'load' });
    await pg.waitForTimeout(900);
    const r = await pg.evaluate(() => {
      const list = document.querySelector('.pg-achs');
      const items = document.querySelectorAll('.pg-ach').length;
      const box = list.getBoundingClientRect();
      const cols = getComputedStyle(list).gridTemplateColumns.split(' ').length;
      return { items, cols, listH: Math.round(box.height) };
    });
    let widows = '';
    if (WIDOWS) {
      const n = await pg.evaluate(() => {
        let bad = 0, total = 0;
        for (const p of document.querySelectorAll('.pg-ach p, .pg-ach span, .pg-ach strong, .pg-ach .muted')) {
          if (!p.textContent.trim() || p.children.length > 0) continue;
          const tops = [];
          const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            const re = /\S+/g;
            let m;
            while ((m = re.exec(node.data))) {
              const rg = document.createRange();
              rg.setStart(node, m.index);
              rg.setEnd(node, m.index + m[0].length);
              const rect = rg.getClientRects()[0];
              if (rect) tops.push(Math.round(rect.top));
            }
          }
          if (!tops.length) continue;
          total++;
          const byLine = {};
          for (const t of tops) byLine[t] = (byLine[t] || 0) + 1;
          const lines = Object.keys(byLine).map(Number).sort((a, b) => a - b);
          if (lines.length >= 2 && byLine[lines[lines.length - 1]] === 1 && byLine[lines[lines.length - 2]] >= 2) bad++;
        }
        return { bad, total };
      });
      widows = `, widows ${n.bad} of ${n.total} text blocks`;
    }
    console.log(`${w} px: ${r.items} achievements in ${r.cols} column(s), list ${r.listH} px tall${widows}`);
    await ctx.close();
  }
  await browser.close();
  srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
