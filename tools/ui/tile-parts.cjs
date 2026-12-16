// Checks that a lobby tile's badge does not overlap its other parts: the decorative bubbles of the art
// (.bubble), the "Today's pick" pill (.tile-pick) and the best-score pills. overlap-check.cjs measures
// controls only, so it cannot see these; the HOLD & WIN fault (UI-1878-1) was a bubble over the badge.
//
// Usage: node tools/ui/tile-parts.cjs [--width 390] [--height 844] [--seed-best] [--filter NAME]
//   --filter NAME clicks the lobby filter chip starting with NAME first, so its tiles are measured (set 1899).
//   --seed-best stores a best score for the 18 arcade games before the run, so the best-score pills render
//   (a fresh page has none). Added in set 1880.
// Prints one row per overlapping pair and a summary. Exits 1 on any overlap, 0 otherwise. Added in set 1879 (ui lane).
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, def) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : def);
const WIDTH = Number(arg('--width', 390));
const HEIGHT = Number(arg('--height', 844));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(d);
  });
});

(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  if (process.argv.includes('--seed-best')) {
    const ids = ['gemstack','gembreaker','bingo','marbles','lottery','penalty','gemswap','pachinko','coinpusher','whack','stack','reaction','catch','echo','strike','lockpick','dig','memory'];
    const best = Object.fromEntries(ids.map((id) => [id, 100]));
    await pg.addInitScript((best) => { try { localStorage.setItem('freeplay.v1', JSON.stringify({ arcade: { best, plays: 1, counts: {}, recent: {}, xp: 0, lastPlayed: {} } })); } catch (e) {} }, best);
  }
  await pg.goto(`http://localhost:${port}/#/`, { waitUntil: 'load' });
  await pg.waitForTimeout(1200);
  // Set 1899: --filter NAME clicks the lobby filter chip whose label starts with NAME (its tiles are the ones measured)
  if (process.argv.includes('--filter')) {
    const name = process.argv[process.argv.indexOf('--filter') + 1];
    await pg.evaluate((name) => { const f = [...document.querySelectorAll('button.filter')].find((b) => b.textContent.trim().startsWith(name)); if (f) f.click(); }, name);
    await pg.waitForTimeout(400);
  }
  const res = await pg.evaluate(() => {
    const rows = [];
    let tiles = 0, badges = 0;
    for (const tile of document.querySelectorAll('.tile-frame')) {
      const badge = tile.querySelector(':scope > .badge');
      if (!badge || badge.offsetParent === null) continue;
      tiles++; badges++;
      const br = badge.getBoundingClientRect();
      const others = [...tile.querySelectorAll('.bubble, .tile-pick, .tile-best, [class*="pill"]')].filter((e) => !e.contains(badge) && e.offsetParent !== null);
      for (const o of others) {
        const r = o.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const ox = Math.min(br.right, r.right) - Math.max(br.left, r.left);
        const oy = Math.min(br.bottom, r.bottom) - Math.max(br.top, r.top);
        if (ox > 2 && oy > 2) rows.push(`${badge.textContent.trim()} badge | ${o.className} "${o.textContent.trim().slice(0, 20)}" (${Math.round(ox)} by ${Math.round(oy)} px)`);
      }
    }
    // Set 1881: the pick pill against the best-score pill on the same tile.
    let pairs = 0;
    for (const tile of document.querySelectorAll('.tile-frame')) {
      const pick = tile.querySelector(':scope > .tile-pick'), best = tile.querySelector(':scope > .tile-best');
      if (!pick || !best || pick.offsetParent === null || best.offsetParent === null) continue;
      pairs++;
      const a = pick.getBoundingClientRect(), c = best.getBoundingClientRect();
      const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
      if (ox > 2 && oy > 2) rows.push(`pick pill | best pill "${best.textContent.trim().slice(0, 20)}" (${Math.round(ox)} by ${Math.round(oy)} px)`);
    }
    // Set 1881 item 2: every part (badge, pills, bubbles) lies inside its tile's box.
    let outside = 0;
    for (const tile of document.querySelectorAll('.tile-frame')) {
      const t = tile.getBoundingClientRect();
      for (const o of tile.querySelectorAll(':scope > .badge, :scope > .tile-pick, :scope > .tile-best, .bubble')) {
        if (o.offsetParent === null) continue;
        const r = o.getBoundingClientRect();
        if (r.width === 0) continue;
        if (r.left < t.left - 1 || r.right > t.right + 1 || r.top < t.top - 1 || r.bottom > t.bottom + 1) {
          outside++;
          rows.push(`outside tile: ${o.className} "${o.textContent.trim().slice(0, 20)}" (left ${Math.round(r.left - t.left)}, right ${Math.round(t.right - r.right)} px to the edge)`);
        }
      }
    }
    return { tiles, badges, rows, bests: document.querySelectorAll('.tile-best').length, pairs, outside };
  });
  for (const r of res.rows) console.log('OVERLAP ' + r);
  console.log(`tile-parts: ${res.tiles} tiles with a badge at ${WIDTH} by ${HEIGHT} px; overlapping badge pairs ${res.rows.length}; best-score pills shown ${res.bests}; pick and best pairs checked ${res.pairs}; parts outside their tile ${res.outside}`);
  await b.close();
  srv.close();
  process.exit(res.rows.length ? 1 : 0);
})();
