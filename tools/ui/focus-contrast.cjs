// Checks the focus indicator's contrast (WCAG 1.4.11: at least 3:1 against the colour next to it) on every route at 390 by 844 px.
// The keyboard audit checks that a focused control has an outline; this checks the outline's colour. For each control that Tab
// reaches, the outline colour is blended over the background behind the control (the nearest ancestor with a background, over
// white), and the ratio is taken against that same background. A control with no outline is left to the keyboard audit.
// Usage: node tools/ui/focus-contrast.cjs [--width N] [--height N] [--ids a,b] [--list] [--all]  (--all prints every control's ratio)
// It exits 1 on any control under 3:1, and 0 otherwise.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, dflt) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : dflt);
const WIDTH = Number(arg('--width', 390));
const HEIGHT = Number(arg('--height', 844));
const MIN = 3;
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
const ALL_IDS = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
ALL_IDS.unshift('');
const ids = process.argv.includes('--ids')
  ? arg('--ids', '').split(',').map((s) => (s.trim() === 'lobby' ? '' : s.trim()))
  : ALL_IDS;

// Page code: the focused control's outline colour and the background it sits on, as plain numbers.
const FOCUS = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return null;
  const cs = getComputedStyle(el);
  const ringOn = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
  const parse = (s) => { const m = String(s).match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const v = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  // the background next to the ring: the nearest ancestor with a visible background, composited over white
  let bg = { r: 255, g: 255, b: 255, a: 1 };
  const layers = [];
  for (let a = el.parentElement; a; a = a.parentElement) {
    const c = parse(getComputedStyle(a).backgroundColor);
    if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
  }
  for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
  const oc = parse(cs.outlineColor);
  const ring = oc ? over(oc, bg) : null;
  return { ringOn, ring, bg, text: (el.getAttribute('aria-label') || el.textContent || el.id || el.tagName).trim().replace(/\\s+/g, ' ').slice(0, 40), tag: el.tagName.toLowerCase(), raw: cs.outlineColor, rawStyle: cs.outlineStyle, rawWidth: cs.outlineWidth };
})()`;

const lum = (c) => {
  const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
};
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let next = 0;
  async function worker() {
    while (next < ids.length) {
      const id = ids[next++];
      const ctx = await b.newContext({ viewport: { width: WIDTH, height: HEIGHT } });
      const pg = await ctx.newPage();
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(900);
      const seen = new Set();
      const bad = [];
      let noRing = 0;
      for (let i = 0; i < 160; i++) {
        await pg.keyboard.press('Tab');
        const f = await pg.evaluate(FOCUS);
        if (!f) continue;
        const key = `${f.tag}|${f.text}`;
        if (seen.has(key)) { if (seen.size > 2 && i > 20) break; continue; }
        seen.add(key);
        if (!f.ringOn) { noRing++; continue; }
        if (!f.ring) continue;
        const c = ratio(f.ring, f.bg);
        if (process.argv.includes('--all')) console.log(`ALL ${(id || 'lobby').padEnd(12)} ${c.toFixed(2).padStart(5)}:1  ${f.tag} "${f.text}"  outline ${f.raw}`);
        if (c < MIN) bad.push({ text: `${f.tag} "${f.text}"`, ratio: Math.round(c * 100) / 100, outline: f.raw, bg: `rgb(${Math.round(f.bg.r)}, ${Math.round(f.bg.g)}, ${Math.round(f.bg.b)})` });
      }
      rows.push({ id, controls: seen.size, bad, noRing });
      await ctx.close();
    }
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  const controls = rows.reduce((n, r) => n + r.controls, 0);
  const failing = rows.flatMap((r) => r.bad.map((x) => ({ id: r.id || 'lobby', ...x })));
  if (process.argv.includes('--list')) for (const f of failing) console.log(`LIST ${f.id.padEnd(20)} ${f.ratio.toFixed(2)}:1  ${f.text}  outline ${f.outline}  on ${f.bg}`);
  const noRing = rows.reduce((n, r) => n + r.noRing, 0);
  console.log(`focus indicators under ${MIN}:1 at ${WIDTH} by ${HEIGHT}: ${failing.length} of ${controls} focused controls across ${ids.length} routes (${noRing} with no outline, left to the keyboard audit)`);
  process.exit(failing.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
