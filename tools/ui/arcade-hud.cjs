// Checks the arcade mini-games' stat boxes (Score, the middle stat, Best) at 390 px. The text of each label and each value
// must sit inside its own box: a value too long for its box runs into the next one. Gem Dig's "12 digs left", Gem Echo's
// "Round 1 of 8", Gem Pairs' "0 attempts", High Striker's "Swing 1 of 5" and Quick Draw's "Round 1 of 5" all did before
// their labels and values were shortened. The start card must not print the word "null" (frame.js once passed null into
// the overlay). The text is measured with a Range, not the element's box: the value is stretched to the box, so its box
// never shows the overflow.
// Usage: node tools/ui/arcade-hud.cjs                    (390 px; exit 1 on any overflow or null text)
//        node tools/ui/arcade-hud.cjs --widths 320,360,390,480  (the phone widths where the value is nowrap, 480 px and below)
//        node tools/ui/arcade-hud.cjs --control          (first makes one value too wide on purpose; exit 0 only if that is reported)
// A fix belongs in the game's own file (its label and value strings), or in css/minigames.css and css/app.css (the stat box).
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const CONTROL = process.argv.includes('--control');
// set 1757: --height H sets the viewport height (default 844), so the landscape band can be checked
const HEIGHT = process.argv.includes('--height') ? Number(process.argv[process.argv.indexOf('--height') + 1]) || 844 : 844;
const WIDTHS = process.argv.includes('--widths')
  ? process.argv[process.argv.indexOf('--widths') + 1].split(',').map(Number)
  : [390];
// The nine mini-games that use the shared arcade frame (js/minigames/frame.js).
const IDS = ['catch', 'dig', 'echo', 'lockpick', 'memory', 'reaction', 'stack', 'strike', 'whack'];
const CONTROL_ID = 'reaction';
const CONTROL_TEXT = '99 of 99 rounds left here';

const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});

// Page code: for each stat box, how far each label's and value's text runs outside the box (px), and whether the overlay says "null".
const MEASURE = `(() => {
  const out = [];
  for (const st of document.querySelectorAll('.mg-stat')) {
    const box = st.getBoundingClientRect();
    for (const el of st.children) {
      if (!el.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      const t = range.getBoundingClientRect();
      if (t.width === 0) continue;
      const over = Math.max(box.left - t.left, t.right - box.right, 0);
      out.push({ text: el.textContent.trim(), over: Math.round(over) });
    }
  }
  const ov = document.querySelector('.mg-overlay');
  return { stats: out, nullText: !!ov && ov.textContent.includes('null') };
})()`;

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 390, height: HEIGHT } });
  const problems = [];
  for (const width of WIDTHS) {
    await pg.setViewportSize({ width, height: HEIGHT });
    for (const id of IDS) {
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(500);
      if (CONTROL && id === CONTROL_ID) {
        await pg.evaluate((t) => { document.querySelector('.mg-time').textContent = t; }, CONTROL_TEXT);
        await pg.waitForTimeout(100);
      }
      const r = await pg.evaluate(MEASURE);
      const worst = r.stats.reduce((m, s) => (s.over > m.over ? s : m), { over: 0, text: '' });
      const flag = worst.over > 0 || r.nullText;
      if (worst.over > 0) problems.push(`${width} px ${id}: "${worst.text}" runs ${worst.over}px out of its stat box`);
      if (r.nullText) problems.push(`${width} px ${id}: the start card prints "null"`);
      console.log(`${String(width).padEnd(4)} ${id.padEnd(9)} ${flag ? 'PROBLEM' : 'ok     '} ${r.stats.map((s) => s.text).join(' | ')}`);
    }
  }
  await b.close();
  srv.close();
  if (CONTROL) {
    const caught = problems.some((p) => p.includes(` ${CONTROL_ID}:`));
    console.log(caught ? 'POSITIVE CONTROL: the deliberately long value was reported' : 'POSITIVE CONTROL FAILED: the long value was not reported');
    process.exit(caught ? 0 : 1);
  }
  console.log(problems.length ? `problems: ${problems.length}\n  ${problems.join('\n  ')}` : `no overflow or null text on ${IDS.length} arcade routes at ${WIDTHS.join(', ')} px`);
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
