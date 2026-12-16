// Compares every element's computed style between two builds of the site, to prove a stylesheet change moved nothing (art lane, 2026-12-14).
// Made for moving a game's stylesheet out of index.html (js/style-on-demand.js): the cascade's order changes, and this shows whether any
// element's style did.
//
//   node tools/ui/style-diff.cjs dump OUT.json "route@WIDTH[:dlg]" ...     one hash per element of 75 layout and paint properties
//   node tools/ui/style-diff.cjs compare A.json B.json [NOISE.json]         exit 1 when an element differs between A and B
//
// A route is a route id, or - for the lobby; :dlg also opens the Paytable. Random draws are seeded and motion is reduced, so two loads of
// one build agree except where a screen keeps moving (drifting clouds, 3D tiles that draw late). Dump one build twice and give the second
// dump as NOISE: an element that differs between A and NOISE is noise and is not counted. Run each dump from the checkout to measure
// (the baseline from a `git worktree` of the older commit). About 5 seconds a screen.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); });
const [mode, ...rest] = process.argv.slice(2);
if (mode === 'compare') {
  const [a, b, noise] = rest.map((f) => (f ? JSON.parse(fs.readFileSync(f, 'utf8')) : null));
  let bad = 0;
  for (const spec of Object.keys(a)) {
    if (!b[spec]) { console.log(spec + ': not in the second dump'); bad++; continue; }
    const ra = a[spec].res; const rb = b[spec].res; const rn = noise && noise[spec] ? noise[spec].res : null;
    const differs = [...new Set([...Object.keys(ra), ...Object.keys(rb)])].filter((k) => ra[k] !== rb[k]);
    const real = differs.filter((k) => !rn || rn[k] === ra[k]);
    console.log(`${spec}: ${real.length} of ${Object.keys(ra).length} elements differ` + (differs.length > real.length ? ` (${differs.length - real.length} more differ between two loads of one build)` : '') + (b[spec].errs.length ? '; page error: ' + b[spec].errs[0] : ''));
    for (const k of real.slice(0, 8)) console.log('    ' + k.slice(-150));
    if (real.length || b[spec].errs.length) bad++;
  }
  console.log(bad ? `STYLE DIFF: ${bad} screen(s) differ` : `STYLE DIFF: clean (${Object.keys(a).length} screens)`);
  process.exit(bad ? 1 : 0);
}
if (mode !== 'dump' || rest.length < 2) { console.log('usage: style-diff.cjs dump OUT.json "route@WIDTH[:dlg]" ... | compare A.json B.json [NOISE.json]'); process.exit(2); }
server.listen(0, async () => {
  const browser = await chromium.launch(); const out = {};
  for (const spec of rest.slice(1)) {
    const [route, size] = spec.split('@'); const [w, how] = size.split(':');
    const ctx = await browser.newContext({ viewport: { width: +w, height: +w < 600 ? 844 : 900 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { let x = 123456789; const next = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return x >>> 0; }; crypto.getRandomValues = (b) => { for (let i = 0; i < b.length; i++) b[i] = next(); return b; }; Math.random = () => next() / 4294967296; });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    await page.goto(`http://localhost:${server.address().port}/#/${route === '-' ? '' : route}`); await page.waitForTimeout(4500);
    if (how === 'dlg') { const b = page.locator('button', { hasText: /paytable/i }).first(); if (await b.count()) { await b.click(); await page.waitForTimeout(900); } }
    out[spec] = await page.evaluate(() => {
      const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; };
      const res = {}; const seen = {};
      const PROPS = ['display', 'position', 'top', 'left', 'right', 'bottom', 'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'font-size', 'font-family', 'font-weight', 'font-style', 'line-height', 'color', 'background-color', 'background-image', 'background-size', 'background-position', 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-color', 'border-left-color', 'border-top-style', 'border-top-left-radius', 'border-bottom-right-radius', 'opacity', 'transform', 'translate', 'rotate', 'scale', 'z-index', 'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'align-items', 'justify-content', 'grid-template-columns', 'grid-template-rows', 'grid-column-start', 'grid-row-start', 'column-gap', 'row-gap', 'overflow-x', 'overflow-y', 'box-shadow', 'filter', 'text-align', 'letter-spacing', 'text-transform', 'white-space', 'animation-name', 'animation-duration', 'transition-property', 'visibility', 'aspect-ratio', 'object-fit', 'text-shadow', 'outline-width', 'cursor', 'pointer-events', 'content'];
      const sheets = [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.getAttribute('href'));
      for (const el of document.querySelectorAll('main *, .modal, .modal *, header *, footer *')) {
        let p = ''; for (let n = el; n && n !== document.body; n = n.parentElement) p = n.tagName.toLowerCase() + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).slice(0, 3).join('.') : '') + '>' + p;
        seen[p] = (seen[p] || 0) + 1; const key = p + '#' + seen[p];
        const cs = getComputedStyle(el); let s = ''; for (const k of PROPS) s += cs.getPropertyValue(k) + ';';
        res[key] = hash(s);
      }
      return { n: Object.keys(res).length, sheets: sheets.length, res };
    });
    out[spec].errs = errs; console.log(spec, out[spec].n, 'elements,', out[spec].sheets, 'stylesheets', errs.length ? 'ERRORS ' + errs[0] : ''); await ctx.close();
  }
  fs.writeFileSync(rest[0], JSON.stringify(out)); await browser.close(); server.close();
});
