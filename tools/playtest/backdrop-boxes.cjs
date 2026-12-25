// Widest drawn width of every backdrop `image-set` rule (art lane, queue 573 item 134): for each CSS rule whose background holds an `image-set(url(.../bg-<family>-N.webp) ...)`, finds the elements
// it matches on every route (and on the lobby, scrolled so the lazy tiles render) at a list of window widths, and records how wide the picture is drawn in CSS px: for a `cover` background
// max(box width, box height times the picture's aspect), otherwise the box width. The result is the box tools/assets/backdrop-ladders.py reads each rung against
// (tools/assets/backdrop-boxes.json: {family: {aspect, rules: {selectorText: {max, min, maxAt, cover}}}}).
// Usage: node tools/playtest/backdrop-boxes.cjs                    (about eight minutes for every route at nine widths, four at a time)
// Env: ROUTES (comma list; default every route of `node tools/ui/audit.cjs list` that does not end in `boost`, plus the lobby as `lobby`), WIDTHS (default 320,390,480,599,600,768,1024,1366,1920),
//      HEIGHT (default 900), JOBS (default 4), OUT (default tools/assets/backdrop-boxes.json; `-` prints to stdout only), MERGE (1 folds the result into the file OUT already holds: the larger max and
//      the smaller min of each rule, so a second run over other routes or widths adds to the first: `MERGE=1 ROUTES=lobby WIDTHS=500,520,540,560,580 node tools/playtest/backdrop-boxes.cjs`).
// Verify (queue 573 item 138): `VERIFY=1 node tools/playtest/backdrop-boxes.cjs` re-measures only the route and window where each rule of the file has its max (about a minute), and exits 1 when a rule's drawn width there is
//      more than 2 percent over the file's max, or the rule no longer matches there (the layout moved: re-run the whole probe, with MERGE=1 to keep what it already holds). It samples the places where the max was, so a box that grew
//      elsewhere is the full probe's to find. CONTROL=0.9 lowers each max by that factor before comparing, to show the check can fail.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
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
      const fam = m[1], aspect = aspects[fam] || aspects[fam.replace(/-[a-z]+$/, '')] || 0.625, cover = /cover/.test(r.style.getPropertyValue('background-size') || r.style.background || '');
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
const VERIFY = process.env.VERIFY === '1', PRUNE = process.env.PRUNE === '1', CONTROL = +(process.env.CONTROL || 1);
// route -> the widths to measure it at: every WIDTH in a full run, only where a rule has its max when verifying
const WORK = new Map();
if (VERIFY) {
  const held = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  for (const f of Object.values(held)) for (const g of Object.values(f.rules)) { const [r, w] = g.maxAt.split('@'); (WORK.get(r) ?? WORK.set(r, new Set()).get(r)).add(+w); }
} else for (const r of ROUTES) WORK.set(r, new Set(WIDTHS));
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
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  // one route at its widths; `slow` multiplies every wait (the retry below: a lazy lobby tile that had not rendered yet when the first pass read it)
  const runRoute = async (route, slow) => {
    try {
      const ctx = await b.newContext({ viewport: { width: 800, height: HEIGHT }, deviceScaleFactor: 1 });
      const pg = await ctx.newPage();
      await pg.goto(base + '#/' + (route === 'lobby' ? '' : route), { waitUntil: 'load' });
      await pg.waitForTimeout(900 * slow);
      if (route === 'lobby') {   // the lobby's categories are collapsed behind their "See all" buttons (queue 204 item 3's probe found no dice tile without them): open every section first, once per page load
        for (let k = 0; k < 60; k++) { const n = await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'See all'); if (!b) return 0; b.click(); return 1; }); if (!n) break; await pg.waitForTimeout(250 * slow); }
        await pg.waitForTimeout(400 * slow);
      }
      if (route === 'lobby') {   // the lazy tiles render once they have been scrolled past, at any window width: do it once before the widths, so a run at one width finds them
        const total = await pg.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < total; y += Math.max(300, HEIGHT - 100)) { await pg.evaluate((y) => window.scrollTo(0, y), y); await pg.waitForTimeout(150 * slow); }
        await pg.evaluate(() => window.scrollTo(0, 0));
      }
      for (const W of [...WORK.get(route)].sort((x, y) => x - y)) {
        await pg.setViewportSize({ width: W, height: HEIGHT });
        await pg.waitForTimeout(180 * slow);
        if (route === 'lobby') {
          const total = await pg.evaluate(() => document.documentElement.scrollHeight);
          for (let y = 0; y < total; y += Math.max(300, HEIGHT - 100)) { await pg.evaluate((y) => window.scrollTo(0, y), y); await pg.waitForTimeout(90 * slow); }
          await pg.waitForTimeout(150 * slow);
        }
        take(route, W, await pg.evaluate(extract, [ASPECT]));
      }
      await ctx.close();
    } catch (e) { console.error('route', route, 'failed:', String(e).slice(0, 120)); }
  };
  const runAll = async (routes, slow) => {
    const queue = [...routes];
    const worker = async () => { while (queue.length) await runRoute(queue.shift(), slow); };
    await Promise.all(Array.from({ length: JOBS }, worker));
  };
  await runAll(WORK.keys(), 1);
  if (VERIFY) {   // a rule with no element at its recorded window is read once more, three times slower, before it is called stale (a lazy lobby tile can miss the first pass on a busy machine)
    const held = JSON.parse(fs.readFileSync(OUT, 'utf8'));
    const again = new Set();
    for (const [fam, f] of Object.entries(held)) for (const [sel, g] of Object.entries(f.rules)) if (!agg[fam]?.rules[sel]) again.add(g.maxAt.split('@')[0]);
    if (again.size) await runAll(again, 3);
  }
  if (VERIFY) {
    const held = JSON.parse(fs.readFileSync(OUT, 'utf8'));
    let bad = 0, n = 0, pruned = 0;
    for (const [fam, f] of Object.entries(held)) {
      for (const [sel, g] of Object.entries(f.rules)) {
        n++;
        const m = agg[fam]?.rules[sel];
        const want = g.max * CONTROL;
        if (!m && PRUNE) { console.log(`PRUNED ${fam} ${sel}: no element matches at ${g.maxAt}`); delete f.rules[sel]; pruned++; continue; }
        if (!m) { console.log(`STALE ${fam} ${sel}: no element matches at ${g.maxAt} (the file holds max ${g.max})`); bad++; continue; }
        if (m.max > want * 1.02) { console.log(`GREW ${fam} ${sel}: ${m.max.toFixed(1)} px at ${m.maxAt}, the file holds ${want.toFixed(1)}`); bad++; }
      }
    }
    if (pruned) {   // a family another pass split or renamed leaves its old rules behind: MERGE the routes first (the new families get measured), then PRUNE=1 drops what no element matches any more
      for (const fam of Object.keys(held)) if (!Object.keys(held[fam].rules).length) delete held[fam];
      fs.writeFileSync(OUT, JSON.stringify(held, null, 1) + '\n');
    }
    if (bad) console.log('fix: MERGE=1 ROUTES=<the routes named above> node tools/playtest/backdrop-boxes.cjs, then VERIFY=1 PRUNE=1 node tools/playtest/backdrop-boxes.cjs');
    console.log(`RESULT backdrop-boxes: ${n} rules re-measured at ${[...WORK.values()].reduce((a, w) => a + w.size, 0)} route and window pairs, ${bad} findings${pruned ? `, ${pruned} dead rules pruned from the file` : ''}`);
    await b.close(); srv.close();
    process.exit(bad ? 1 : 0);
  }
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
