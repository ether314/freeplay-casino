// The big-win amount against the ribbon's lower gold rule (art lane, round forty-eight item 1, 2026-12-03).
// The rule is part of the ribbon picture: a gold band across the ribbon. When it runs through the amount's own digits, the amount
// is cut across by the rule (recorded as a ui handoff in docs/lanes/cross-lane.md, four notes so far). This measures it in device pixels
// at 2x and exits 1 while the rule crosses the amount, so it can be checked after a ui change.
// Usage: [ROUTE=slotsboost] [STYLE=scratch.css] node tools/playtest/bigwin-rule.cjs [width ...]   (default 320 390 1280; height 844; route dice, or ROUTE; 2x)
// The default route is dice: a slot's win card shows the plaque of css/slotwin.css and hides the ribbon, so a slot route never tests the ribbon's rule.
// STYLE is a stylesheet injected into the page before the measure (a proposed fix, tried outside the repo).
// It drives the same win as bigwin-shot.cjs (a 30 times payout), waits 1.2 s, then reads the screenshot's pixels in the browser.
// Also checks the title: the top gold trim must end above the .bw-title box at every width (geometry read from the browser).
// Exit 0 when no rule row lies inside the amount's digits and the title clears the top trim at any width; exit 1 and name each failure.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const WIDTHS = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [320, 390, 1280];
const HEIGHT = 844, DPR = 2;
const ROUTE = process.env.ROUTE || 'dice';
// routes where css/slotwin.css draws the plaque instead of the ribbon (the title geometry does not apply there)
const PLAQUE_ROUTES = ['slots', 'slotsboost'];

// the pixel reader is Python (Pillow, as the asset tools use): the screenshot and the amount's device box go to it as files
function measure(pngPath, box) {
  const out = execFileSync('python3', [path.join(ROOT, 'tools', 'playtest', 'bigwin-rule.py'), pngPath, String(box.x), String(box.y), String(box.w), String(box.h)], { encoding: 'utf8' });
  return JSON.parse(out);
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const failed = [];
  for (const VW of WIDTHS) {
    const context = await browser.newContext({ viewport: { width: VW, height: HEIGHT }, deviceScaleFactor: DPR });
    const page = await context.newPage();
    await page.goto(base + '#/' + ROUTE, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    await page.evaluate(async () => {
      const S = await import('/js/store.js');
      S.placeBet(500); S.payout(500 * 30); S.finishRound();
    });
    if (process.env.STYLE) await page.addStyleTag({ content: fs.readFileSync(process.env.STYLE, 'utf8') });
    await page.waitForTimeout(1200);
    const box = await page.evaluate(() => {
      const el = document.querySelector('.bw-amount');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
    });
    if (!box || box.w < 4) { failed.push(`${VW}px (no banner: the amount is not in the DOM)`); await context.close(); continue; }
    const dev = { x: box.x * DPR, y: box.y * DPR, w: box.w * DPR, h: box.h * DPR };
    const pngPath = path.join(os.tmpdir(), `bigwin-rule-${VW}.png`);
    const shot = await page.screenshot({ fullPage: false });
    fs.writeFileSync(pngPath, shot);
    const imgW = shot.readUInt32BE(16) / DPR, imgH = shot.readUInt32BE(20) / DPR;
    console.log(`${ROUTE} ${VW}px screenshot ${imgW}x${imgH} css px, amount box top ${box.y} bottom ${box.y + box.h}`);
    // the top trim against the title: the ribbon picture's box is read from the browser (the ::before's computed top, height and
    // translateY), and its top trim ends at 0.055 of the picture's height. The title's box must start below that line at every width.
    const tb = await page.evaluate(() => {
      const inner = document.querySelector('.bw-inner'), t = document.querySelector('.bw-title');
      if (!inner || !t) return null;
      const ir = inner.getBoundingClientRect(), tr = t.getBoundingClientRect();
      const cs = getComputedStyle(inner, '::before');
      const m = cs.transform.match(/matrix\(([^)]+)\)/);
      const ty = m ? parseFloat(m[1].split(',')[5]) : 0;
      const picTop = ir.top + parseFloat(cs.top) + ty, picH = parseFloat(cs.height);
      return { trimBottom: picTop + picH * 0.055, titleTop: tr.top, picTop, picH, w: tr.width, shown: cs.display !== 'none' };
    });
    if ((!tb || tb.w < 4) && PLAQUE_ROUTES.includes(ROUTE)) { console.log(`${ROUTE} ${VW}px: no ribbon title on this route (the slot plaque replaces the ribbon), title geometry not applicable`); }
    else if (!tb || tb.w < 4) { const msg = `${ROUTE} ${VW}px (no title: .bw-title or .bw-inner is not in the DOM)`; console.log(msg); failed.push(msg); await context.close(); continue; }
    if (!tb || !tb.shown) { console.log(`${ROUTE} ${VW}px: the ribbon is not drawn on this route (the slot plaque replaces it), so the title geometry does not apply here`); }
    else {
    const clear = tb.titleTop - tb.trimBottom;
    const titleLine = `${ROUTE} ${VW}px ribbon picture y ${tb.picTop.toFixed(1)} h ${tb.picH.toFixed(1)}: top trim ends ${tb.trimBottom.toFixed(1)}, title starts ${tb.titleTop.toFixed(1)}, clearance ${clear.toFixed(1)} css px`;
    console.log(titleLine);
    if (!(clear > 0)) failed.push(titleLine);
    }
    const { gold, cream } = measure(pngPath, dev);
    const creamRows = cream.map((c, y) => (c > dev.w * 0.02 ? y : -1)).filter(y => y >= 0);
    // the digits' fill is cream; their brown 2 px stroke and dark shadow sit below the last cream row. Calibrated 2026-12-03 against a
    // hand-drawn overlay at 320 by 844 (the last cream row is 81, the visible foot of the figures is near 95): 12 device px is added.
    const top = creamRows[0], bot = creamRows[creamRows.length - 1] + 12;
    const rule = gold.map((f, y) => (f > 0.5 ? y : -1)).filter(y => y >= 0);
    const inside = rule.filter(y => top !== undefined && y > top + 4 && y < bot - 4);
    if (process.env.KEEP_PNG) fs.copyFileSync(pngPath, path.join(process.env.KEEP_PNG, `rule-${VW}.png`));
    const line = `${ROUTE} ${VW}px box y ${dev.y} h ${dev.h}: digits rows ${top}-${bot}, rule rows ${rule.length ? rule[0] + '-' + rule[rule.length - 1] : 'none'}, rule inside the digits: ${inside.length} rows`;
    console.log(line);
    if (inside.length) failed.push(line);
    await context.close();
  }
  await browser.close(); server.close();
  if (failed.length) { console.log(`FAILED: ${failed.length} check(s), the ribbon's gold rule runs through the amount or the title is not clear of the top trim`); process.exit(1); }
  console.log('ok: the rule does not cross the amount, and the title clears the top trim, at every width');
})().catch(e => { console.error(e); process.exit(1); });
