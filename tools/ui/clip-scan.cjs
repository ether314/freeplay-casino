// Finds visible text that is clipped by its own box on every route at 320 by 568 px: an element with overflow hidden or clip
// (on either axis) whose content is larger than its box, and that carries visible text of its own. A label cut off by a
// box reads as a fault to a player; a deliberate ellipsis (text-overflow: ellipsis) is reported apart as truncated text.
// Usage: node tools/ui/clip-scan.cjs [--width N] [--height N] [--ids a,b] [--list] [--control]
// --control adds one label that is clipped on purpose to each route, and passes only if the scan finds it (a check that the tool sees clips).
// It exits 1 on any clipped text, and 0 otherwise. Truncated text (with an ellipsis) is counted but does not fail.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name, dflt) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : dflt);
const WIDTH = Number(arg('--width', 320));
const HEIGHT = Number(arg('--height', 568));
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

// Page code: the clipped and truncated text elements, each with its own visible text and how far it overflows.
const SCAN = `(() => {
  const out = [];
  const hidden = (e) => e.closest('[aria-hidden="true"]') || (e.classList && (e.classList.contains('sr') || e.classList.contains('sr-only')));
  const label = (e) => (String(e.getAttribute('class') || '').split(' ')[0] || e.tagName.toLowerCase()).slice(0, 30);
  for (const e of document.querySelectorAll('body *')) {
    if (e instanceof SVGElement) continue;
    const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (!own) continue;
    if (!e.getClientRects().length || hidden(e)) continue; // a fixed element has no offsetParent, so the client rects decide
    const r = e.getBoundingClientRect();
    // a box 2 px or less across is a visually hidden label (a 1 by 1 px box with overflow hidden, the bet line's BET on the card games): not visible text
    if (r.width <= 2 || r.height <= 2) continue;
    const cs = getComputedStyle(e);
    const clipX = /hidden|clip/.test(cs.overflowX), clipY = /hidden|clip/.test(cs.overflowY);
    if (!clipX && !clipY) continue;
    // the text itself must run past the box: a decorative pseudo-element (a bezel, a glow) can make the scroll size larger than the
    // box without any text leaving it, so the measure is the text's own rectangle, not the scroll size (SPIN's bezel at 320 by 568)
    const range = document.createRange();
    range.selectNodeContents(e);
    const tr = range.getBoundingClientRect();
    const inner = { l: r.left + parseFloat(cs.borderLeftWidth), t: r.top + parseFloat(cs.borderTopWidth), rt: r.right - parseFloat(cs.borderRightWidth), b: r.bottom - parseFloat(cs.borderBottomWidth) };
    const overX = clipX ? Math.max(0, tr.right - inner.rt, inner.l - tr.left) : 0;
    const overY = clipY ? Math.max(0, tr.bottom - inner.b, inner.t - tr.top) : 0;
    if (overX <= 1 && overY <= 1) continue;
    const truncated = cs.textOverflow === 'ellipsis' && clipX && overX > 1 && !clipY;
    out.push({ cls: label(e), text: own.slice(0, 40), overX: Math.round(overX), overY: Math.round(overY), truncated, width: Math.round(r.width) });
  }
  return out;
})()`;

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
      // the same settle wait as small-text: the 3D pictures and the roulette wheel swap in after load
      await pg.waitForTimeout(1200);
      // --control: a 40 px box with a long label, clipped on purpose; the scan must find it on each route
      if (process.argv.includes('--control')) await pg.evaluate(() => { const d = document.createElement('div'); d.id = 'clip-control'; d.textContent = 'Control label that cannot fit'; d.style.cssText = 'position:fixed;top:0;left:0;width:40px;height:20px;overflow:hidden;white-space:nowrap;z-index:99999;background:#000;color:#fff;font:13px sans-serif'; document.body.appendChild(d); });
      rows.push({ id, items: await pg.evaluate(SCAN) });
      await ctx.close();
    }
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close();
  srv.close();

  rows.sort((x, y) => (x.id < y.id ? -1 : 1));
  const clipped = rows.flatMap((r) => r.items.filter((i) => !i.truncated).map((i) => ({ id: r.id || 'lobby', ...i })));
  const truncated = rows.reduce((n, r) => n + r.items.filter((i) => i.truncated).length, 0);
  if (process.argv.includes('--list')) {
    for (const c of clipped) console.log(`LIST ${c.id.padEnd(20)} ${c.cls.padEnd(16)} over ${c.overX}x${c.overY} px  ${JSON.stringify(c.text)}`);
    for (const r of rows) for (const i of r.items.filter((x) => x.truncated)) console.log(`TRUNC ${(r.id || 'lobby').padEnd(20)} ${i.cls.padEnd(16)} ${JSON.stringify(i.text)}`);
  }
  if (process.argv.includes('--control')) {
    const found = rows.filter((r) => r.items.some((i) => i.text.startsWith('Control label'))).length;
    console.log(`control: the planted clip was found on ${found} of ${ids.length} routes`);
    process.exit(found === ids.length ? 0 : 2);
  }
  console.log(`clipped text at ${WIDTH} by ${HEIGHT}: ${clipped.length} across ${new Set(clipped.map((c) => c.id)).size} of ${ids.length} routes; ${truncated} truncated with an ellipsis (not a failure)`);
  process.exit(clipped.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
