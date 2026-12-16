// Pack Rip's name bar: every creature's name must fit beside its set's two name-plate ornaments (css/packrip.css `.pr-face .pr-name`, `nameSize` in js/games/packrip.js).
// Usage: node tools/playtest/packrip-names.cjs        (run from the repo root; needs Playwright with Chromium)
// For every creature of every set it builds an off-screen big face with the real CSS (a 300 px wide card, the size class `nameSize` picks) and compares the name bar's
// text width plus the two ornaments with the bar's clientWidth (and its scrollWidth, since the bar is `white-space: nowrap`). It plants one name too long to fit as a control, prints the three
// tightest names and exits 1 if any name runs out. Added in round 62 (Rootholm), after rounds 56 to 59 ran the same measure as a one-off probe.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../..');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok: ' : 'FAIL: ') + msg); if (!ok) failed++; };
(async () => {
  await new Promise((res) => srv.listen(0, res));
  const base = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const errs = [];
  for (const W of [300, 220]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(base, { waitUntil: 'load' });
    await page.evaluate(() => { location.hash = '#/packrip'; });
    await page.waitForSelector('.pr-setchip');
    const res = await page.evaluate(async (W) => {
      const m = await import('/js/games/packrip-cards.js');
      const nameSize = (n) => (n.length > 19 ? ' xl' : n.length > 14 ? ' long' : ''); // the same rule as js/games/packrip.js
      const out = [];
      const host = document.createElement('div');
      host.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${Math.round(W * 1.5)}px;visibility:hidden;pointer-events:none;container-type:inline-size;`;
      document.body.appendChild(host);
      const control = { id: m.SETS[0].id, creatures: [{ name: 'The Wwwwwwwwwwwwwwwwwwwww Queen', rarity: 5 }] }; // must be reported as over
      for (const s of m.SETS.concat([control])) {
        for (const c of s.creatures) {
          const rid = m.RARITY_IDS[c.rarity];
          const face = document.createElement('div');
          face.className = `pr-face big r-${rid}`;
          face.dataset.set = s.id;
          face.style.cssText = 'position:absolute;inset:0;';
          const nm = document.createElement('span');
          nm.className = 'pr-name' + nameSize(c.name);
          nm.textContent = c.name;
          face.appendChild(nm);
          host.appendChild(face);
          const rg = document.createRange();
          rg.selectNodeContents(nm);
          const em = parseFloat(getComputedStyle(nm).fontSize);
          // the bar holds the text and two ornaments of 0.82 em with 0.42 em beside the text: the room left over is the bar less all of that
          out.push({ set: s.id, name: c.name, spare: Math.round((nm.clientWidth - rg.getBoundingClientRect().width - 2.48 * em) * 10) / 10, over: nm.scrollWidth - nm.clientWidth });
          host.removeChild(face);
        }
      }
      return out;
    }, W);
    const ctl = res.pop(); // the control name
    check(ctl.spare < 0, `${W} px card: the control name is reported as over (${ctl.spare} px)`);
    const bad = res.filter((r) => r.spare < 0 || r.over > 0);
    const tight = res.slice().sort((a, b) => a.spare - b.spare).slice(0, 3).map((r) => `${r.name} (${r.set}) ${r.spare}px`).join(', ');
    check(res.length > 0 && bad.length === 0, `${W} px card: ${res.length} names fit beside their ornaments (${bad.length} over${bad.length ? ': ' + bad.slice(0, 3).map((r) => r.name).join(', ') : ''}); tightest ${tight}`);
    await ctx.close();
  }
  check(errs.length === 0, 'no page errors');
  await browser.close();
  srv.close();
  process.exit(failed ? 1 : 0);
})();
