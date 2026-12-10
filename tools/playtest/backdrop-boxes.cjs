// Widest drawn width of every backdrop `image-set` rule (art lane, queue 573 item 134): for each CSS rule whose background holds an `image-set(url(.../bg-<family>-N.webp) ...)`, finds the elements
// it matches on every route (and on the lobby, scrolled so the lazy tiles render) at a list of window widths, and records how wide the picture is drawn in CSS px: for a `cover` background
// max(box width, box height times the picture's aspect), otherwise the box width. The result is the box tools/assets/backdrop-ladders.py reads each rung against
// (tools/assets/backdrop-boxes.json: {family: {aspect, rules: {selectorText: {max, min, maxAt, cover}}}}).
// Usage: node tools/playtest/backdrop-boxes.cjs                    (about eight minutes for every route at nine widths, four at a time)
// Env: ROUTES (comma list; default every route of `node tools/ui/audit.cjs list` that does not end in `boost`, plus the lobby as `lobby`), WIDTHS (default 320,390,480,599,600,768,1024,1366,1920),
//      HEIGHT (default 900), JOBS (default 4), OUT (default tools/assets/backdrop-boxes.json; `-` prints to stdout only), MERGE (1 folds the result into the file OUT already holds: the larger max and
//      the smaller min of each rule, so a second run over other routes or widths adds to the first: `MERGE=1 ROUTES=lobby WIDTHS=500,520,540,560,580 node tools/playtest/backdrop-boxes.cjs`).
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
});
const WIDTHS = (process.env.WIDTHS || '320,390,480,599,600,768,1024,1366,1920').split(',').map(Number);
const HEIGHT = +(process.env.HEIGHT || 900), JOBS = +(process.env.JOBS || 4), OUT = process.env.OUT || path.join(ROOT, 'tools', 'assets', 'backdrop-boxes.json');
const ROUTES = process.env.ROUTES ? process.env.ROUTES.split(',') : ['lobby'].concat(execFileSync('node', [path.join(ROOT, 'tools', 'ui', 'audit.cjs'), 'list'], { cwd: ROOT }).toString().split('\n').map((s) => s.trim()).filter((s) => s && !/boost$/.test(s)));
// the aspect (height over width) of each family's picture, from its PNG master
const ASPECT = {};
for (const f of fs.readdirSync(path.join(ROOT, 'assets'), { recursive: true })) {
  const m = /(?:^|\/)(bg-[a-z0-9-]+?)-(\d+)\.png$/.exec(f.replace(/\\/g, '/'));
  if (m && !ASPECT[m[1]]) { const b = fs.readFileSync(path.join(ROOT, 'assets', f)); ASPECT[m[1]] = b.readUInt32BE(20) / b.readUInt32BE(16); }
}
const extract = ([aspects]) => {
  const out = [];
  const walk = (rs) => {
    for (const r of rs) {
      if (r.media) { try { if (!window.matchMedia(r.media.mediaText).matches) continue; } catch (e) { continue; } walk(r.cssRules); continue; }
      if (r.conditionText !== undefined && r.cssRules) { try { if (r.conditionText && !CSS.supports(r.conditionText)) continue; } catch (e) {} walk(r.cssRules); continue; }
      if (!r.selectorText || !r.style) continue;
      const bi = r.style.getPropertyValue('background-image') || r.style.background || '';
      const m = /image-set\([^)]*?\/(bg-[a-z0-9-]+?)-\d+\.webp/.exec(bi);
      if (!m) continue;
      const fam = m[1], aspect = aspects[fam] || 0.625, cover = /cover/.test(r.style.getPropertyValue('background-size') || r.style.background || '');
      let els = [];
      try { els = document.querySelectorAll(r.selectorText); } catch (e) { continue; }
      for (const e of els) {
        const rc = e.getBoundingClientRect();
        if (rc.width <= 0 || rc.height <= 0) continue;
        out.push([r.selectorText, fam, cover ? Math.max(rc.width, rc.height / aspect) : rc.width, cover ? 1 : 0, +aspect.toFixed(4)]);
      }
    }
  };
  for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } walk(rs); }
  return out;
};
const agg = {};
const take = (route, W, rows) => {
  for (const [sel, fam, d, cover, aspect] of rows) {
    const f = (agg[fam] ??= { aspect, rules: {} });
    const g = (f.rules[sel] ??= { max: 0, min: 1e9, maxAt: '', cover });
    if (d > g.max) { g.max = d; g.maxAt = `${route}@${W}`; }
    g.min = Math.min(g.min, d);
  }
};
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const queue = ROUTES.slice();
  const worker = async () => {
    while (queue.length) {
      const route = queue.shift();
      try {
        const ctx = await b.newContext({ viewport: { width: 800, height: HEIGHT }, deviceScaleFactor: 1 });
        const pg = await ctx.newPage();
        await pg.goto(base + '#/' + (route === 'lobby' ? '' : route), { waitUntil: 'load' });
        await pg.waitForTimeout(900);
        for (const W of WIDTHS) {
          await pg.setViewportSize({ width: W, height: HEIGHT });
          await pg.waitForTimeout(180);
          if (route === 'lobby') {
            const total = await pg.evaluate(() => document.documentElement.scrollHeight);
            for (let y = 0; y < total; y += Math.max(300, HEIGHT - 100)) { await pg.evaluate((y) => window.scrollTo(0, y), y); await pg.waitForTimeout(90); }
          }
          take(route, W, await pg.evaluate(extract, [ASPECT]));
        }
        await ctx.close();
      } catch (e) { console.error('route', route, 'failed:', String(e).slice(0, 120)); }
    }
  };
  await Promise.all(Array.from({ length: JOBS }, worker));
  const res = {};
  for (const [fam, f] of Object.entries(agg)) {
    res[fam] = { aspect: f.aspect, rules: Object.fromEntries(Object.entries(f.rules).map(([s, g]) => [s, { max: +g.max.toFixed(1), min: +g.min.toFixed(1), maxAt: g.maxAt, cover: !!g.cover }])) };
  }
  if (process.env.MERGE === '1' && OUT !== '-' && fs.existsSync(OUT)) {
    const old = JSON.parse(fs.readFileSync(OUT, 'utf8'));
    for (const [fam, f] of Object.entries(old)) {
      const n = (res[fam] ??= { aspect: f.aspect, rules: {} });
      for (const [sel, g] of Object.entries(f.rules)) {
        const h = n.rules[sel];
        if (!h) n.rules[sel] = g;
        else { if (g.max > h.max) { h.max = g.max; h.maxAt = g.maxAt; } h.min = Math.min(h.min, g.min); }
      }
    }
  }
  const text = JSON.stringify(res, null, 1) + '\n';
  if (OUT !== '-') fs.writeFileSync(OUT, text); else process.stdout.write(text);
  console.error(`${Object.keys(res).length} families, ${Object.values(res).reduce((n, f) => n + Object.keys(f.rules).length, 0)} rules, ${ROUTES.length} routes at ${WIDTHS.length} widths`);
  await b.close(); srv.close();
});
