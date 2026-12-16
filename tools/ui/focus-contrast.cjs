// Checks the focus indicator's contrast (WCAG 1.4.11: at least 3:1 against the colour next to it) on every route at 390 by 844 px.
// The keyboard audit checks that a focused control has an outline; this checks the outline's colour. For each control that Tab
// reaches, the outline colour is blended over the background behind the control (the nearest ancestor with a background, over
// white), and the ratio is taken against that same background. A control with no outline is left to the keyboard audit.
// A control over painted art (a gradient, a picture: the dark stages of the games) has no background colour to read, so that estimate falls through to the
// page's cream and reports a gold ring on cream (or passes a dark ring on dark art). A control over painted art, or one that fails the colour estimate, is therefore measured from the pixels: a band 2 px wide just
// outside the ring is read from a screenshot (the colours adjacent to the indicator, as WCAG 1.4.11 asks; a wider band reaches the neighbouring controls, and a
// green cell beside a gold ring read as 1.4:1), and the ring's contrast is taken against the median pixel. `--css-only` keeps the colour estimate alone
// (2026-12-14: 188 reports, 180 of them gold rings on dark art).
// `--control` plants a dark ring (#34346a) on every page and passes only if the tool reports it (a ring that cannot be seen on dark art).
// Usage: node tools/ui/focus-contrast.cjs [--width N] [--height N] [--ids a,b] [--list] [--all] [--css-only] [--control]  (--all prints every control's ratio)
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
  // over painted art (a dark island, or any ancestor with a gradient or a picture before the first solid colour): the colour estimate cannot be trusted either way
  let painted = !!el.closest('[data-isle]');
  for (let a = el.parentElement; a && !painted; a = a.parentElement) {
    const st = getComputedStyle(a);
    if (st.backgroundImage !== 'none') painted = true;
    const c = parse(st.backgroundColor);
    if (c && c.a >= 1) break;
  }
  const oc = parse(cs.outlineColor);
  const ring = oc ? over(oc, bg) : null;
  return { ringOn, ring, bg, text: (el.getAttribute('aria-label') || el.textContent || el.id || el.tagName).trim().replace(/\\s+/g, ' ').slice(0, 40), tag: el.tagName.toLowerCase(), raw: cs.outlineColor, rawStyle: cs.outlineStyle, rawWidth: cs.outlineWidth, painted, oc, rect: (() => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })(), off: parseFloat(cs.outlineOffset) || 0, ow: parseFloat(cs.outlineWidth) || 0 };
})()`;

// The ring's contrast against the median pixel just outside it (see the header). Returns { ratio, mean } or null when the band is too small to read.
async function fromPixels(pg, f) {
  const gap = f.off + f.ow + 1, band = 2, pad = Math.ceil(gap + band);
  const x0 = Math.max(0, Math.floor(f.rect.x - pad)), y0 = Math.max(0, Math.floor(f.rect.y - pad));
  const x1 = Math.min(WIDTH, Math.ceil(f.rect.x + f.rect.w + pad)), y1 = Math.min(HEIGHT, Math.ceil(f.rect.y + f.rect.h + pad));
  if (x1 - x0 < 4 || y1 - y0 < 4) return null;
  const png = await pg.screenshot({ clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } });
  return pg.evaluate(async ({ b64, ox, oy, rect, gap, band, oc }) => {
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = 'data:image/png;base64,' + b64; });
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, cv.width, cv.height).data;
    const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
    const L = (r, g, b) => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    const ratios = []; let sr = 0, sg = 0, sb = 0;
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) {
      const px = ox + i + 0.5, py = oy + j + 0.5;
      const dx = Math.max(rect.x - px, 0, px - (rect.x + rect.w)), dy = Math.max(rect.y - py, 0, py - (rect.y + rect.h));
      const dist = Math.hypot(dx, dy);
      if (dist < gap || dist >= gap + band) continue;
      const k = (j * cv.width + i) * 4, r = d[k], g = d[k + 1], b = d[k + 2];
      const a = oc ? oc.a : 1, rr = (oc ? oc.r : 0) * a + r * (1 - a), rg = (oc ? oc.g : 0) * a + g * (1 - a), rb = (oc ? oc.b : 0) * a + b * (1 - a);
      const l1 = L(rr, rg, rb), l2 = L(r, g, b);
      ratios.push((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)); sr += r; sg += g; sb += b;
    }
    if (ratios.length < 12) return null;
    ratios.sort((p, q) => p - q);
    const n = ratios.length;
    return { ratio: ratios[Math.floor(n * 0.5)], mean: [Math.round(sr / n), Math.round(sg / n), Math.round(sb / n)] };
  }, { b64: png.toString('base64'), ox: x0, oy: y0, rect: f.rect, gap, band, oc: f.oc });
}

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
      if (process.argv.includes('--control')) await pg.addStyleTag({ content: ':focus-visible { outline-color: #34346a !important; }' });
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
        let c = ratio(f.ring, f.bg), basis = 'css';
        let bgText = `rgb(${Math.round(f.bg.r)}, ${Math.round(f.bg.g)}, ${Math.round(f.bg.b)})`;
        if ((c < MIN || f.painted) && !process.argv.includes('--css-only')) {
          const px = await fromPixels(pg, f).catch(() => null);
          if (px) { c = px.ratio; basis = 'pixels'; bgText = `rgb(${px.mean.join(', ')}) in the pixels beside it`; }
        }
        if (process.argv.includes('--all')) console.log(`ALL ${(id || 'lobby').padEnd(12)} ${c.toFixed(2).padStart(5)}:1  ${f.tag} "${f.text}"  outline ${f.raw}`);
        if (c < MIN) bad.push({ text: `${f.tag} "${f.text}"`, ratio: Math.round(c * 100) / 100, outline: f.raw, bg: bgText, basis });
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
  if (process.argv.includes('--control')) { console.log(failing.length ? `control: the planted dark ring was reported on ${failing.length} controls` : 'control: the planted dark ring was NOT reported'); process.exit(failing.length ? 0 : 1); }
  process.exit(failing.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
