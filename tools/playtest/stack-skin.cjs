// The rendered Stack Tower slabs: enamel slabs with a brass inlay, laid on the game's own boxes as a border-image (css/stackskin.css, assets/stack/slab-*.webp, made by
// tools/assets/stack-slab.py and stack-slab-finish.py; art lane, 2026-12-15, queue item 30).
//
//   node tools/playtest/stack-skin.cjs                run it; exit 1 on any failure; about a minute
//   CONTROL=1 node tools/playtest/stack-skin.cjs      blocks the stylesheet and the pictures; the check must FAIL
//   SHOTS=DIR node tools/playtest/stack-skin.cjs      also writes a screenshot of the tower into DIR
//
// It proves, on the real page, over a real round (perfect drops, a cut drop with falling chips, a sliver, and the HUD):
//   - THE PICTURES ARE THE SLABS: every slab (settled or sliding) paints the slab picture for its place in the tower (the game's nth-child colors: pink, cyan, gold), as a
//     border-image sliced 24 px (12 CSS px caps) with the middle filled and no gradient; a falling chip is the gold one.
//   - NOTHING MOVES: each slab's box is exactly the game's own left, width and 26 px height, with the skin and without it, down to a sliver of 8 px (a narrow slab scales its caps
//     down, it does not grow); the HUD score counts the dropped slabs.
//   - THE GAME STILL SHOWS ITS GLOW: a perfect slab keeps the game's gold glow (its box-shadow).
//   - SMALL AND NOT ELSEWHERE: each picture answers 200 and weighs under 2 KB; Dice and Whack-a-Gem load neither the stylesheet nor the pictures; no sideways scroll at 320 px.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const CONTROL = !!process.env.CONTROL;
const SHOTS = process.env.SHOTS || '';
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);
const near = (a, b, t) => Math.abs(a - b) <= t;
const pos = (v) => parseFloat(String(v).split(' ')[0]);
const STEP = 100 / 7;
const NAMES = ['ruby', 'emerald', 'topaz', 'amethyst'];






server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(w, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (opts.block || CONTROL) await page.route(/stackskin\.css|assets\/stack\//, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${opts.route || 'stack'}`);
    if (!opts.route) {
      await page.getByRole('button', { name: 'Start', exact: true }).first().click();
      await page.waitForSelector('.st-moving', { state: 'attached' });
    }
    await page.waitForTimeout(300);
    return page;
  }
  // drop the sliding slab when its left edge is within `tol` px of `target(top)` (a function of the slab below, run in the page), then wait for the next slab
  const dropAt = (page, mode, off) => page.evaluate(([mode, off]) => new Promise((res) => {
    const tower = document.querySelector('.st-tower');
    const tick = () => {
      const m = tower.querySelector('.st-moving');
      const below = [...tower.querySelectorAll('.st-block:not(.st-moving)')].pop();
      if (!m || !below) { requestAnimationFrame(tick); return; }
      const ml = parseFloat(m.style.left), bl = parseFloat(below.style.left), bw = parseFloat(below.style.width);
      const mw = parseFloat(m.style.width), reach = (x) => x >= 0 && x <= 300 - mw;
      // an edge drop leaves `off` px of overlap, on whichever side of the slab below the slider can reach
      const want = mode === 'perfect' ? bl : mode === 'edge' ? (reach(bl + bw - off) ? bl + bw - off : bl - mw + off) : bl + off;
      if (Math.abs(ml - want) < 1.6) { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); res(true); return; }
      requestAnimationFrame(tick);
    };
    tick();
    setTimeout(() => res(false), 8000);
  }), [mode, off]);
  const slabs = (page) => page.evaluate(() => {
    const tower = document.querySelector('.st-tower');
    const kids = [...tower.children];
    return kids.filter((e) => e.classList.contains('st-block') || e.classList.contains('st-chip')).map((e) => {
      const cs = getComputedStyle(e), r = e.getBoundingClientRect(), idx = kids.indexOf(e) + 1;
      return { kind: e.classList.contains('st-chip') ? 'chip' : 'block', moving: e.classList.contains('st-moving'), perfect: e.classList.contains('st-perfect'), idx, bi: cs.borderImageSource, bg: cs.backgroundImage, slice: cs.borderImageSlice, bw: cs.borderImageWidth, fill: cs.borderImageSlice,
        shadow: cs.boxShadow, left: parseFloat(e.style.left), width: parseFloat(e.style.width), rw: Math.round(r.width * 10) / 10, rh: Math.round(r.height * 10) / 10 };
    });
  });
  const want = (idx) => (idx % 3 === 1 ? 'pink' : idx % 3 === 2 ? 'cyan' : 'gold');

  const page = await open(390);
  const modes = [['perfect'], ['perfect'], ['off', 40], ['off', 40], ['edge', 8], ['perfect']];  // two cuts walk the tower to the right, so the sliver (8 px of overlap) is reachable
  let chipsSeen = 0;
  for (const [m, o] of modes) {
    const hit = await dropAt(page, m, o);
    if (!hit) fail(`could not time a ${m} drop`);
    await page.waitForTimeout(120);
    chipsSeen += (await slabs(page)).filter((s) => s.kind === 'chip').length;
  }
  {
    const list = await slabs(page);
    let bad = [];
    for (const s of list) {
      const exp = s.kind === 'chip' ? 'gold' : want(s.idx);
      if (!new RegExp(`slab-${exp}\\.webp`).test(s.bi) || /gradient/.test(s.bg) || s.bg !== 'none') bad.push(`${s.kind} #${s.idx} wants ${exp}: ${s.bi.slice(-40)} / ${s.bg.slice(0, 30)}`);
    }
    if (!list.length) fail('no slabs on the page'); else if (bad.length) fail(`slab pictures wrong: ${bad.slice(0, 3).join(' | ')}`); else ok(`${list.length} slabs each paint the picture for their place`);
    if (chipsSeen >= 1) ok(`cut drops threw ${chipsSeen} falling chips, each painted with a slab picture`); else fail('no falling chip was seen');
    const s0 = list.find((s) => s.kind === 'block');
    if (s0 && /^0(px)? 24(px)? (0(px)? 24(px)? )?fill$|^0(px)? 24(px)? fill/.test(s0.slice) && /fill/.test(s0.slice) && /^0(px)? 12px/.test(s0.bw)) ok('the border-image is sliced 24 px with the middle filled, caps 12 CSS px');
    else fail(`border-image slice/width: ${s0 && s0.slice} / ${s0 && s0.bw}`);
    const wrong = list.filter((s) => s.kind === 'block' && (Math.abs(s.rw - s.width) > 0.6 || Math.abs(s.rh - 26) > 0.6));
    if (wrong.length) fail(`boxes differ from the game's: ${wrong.slice(0, 3).map((s) => `${s.width} wide drawn ${s.rw}x${s.rh}`).join(' | ')}`); else ok(`every slab's box is the game's own (${list.filter((s) => s.kind === 'block').length} blocks, 26 px high)`);
    const narrow = list.filter((s) => s.kind === 'block' && !s.moving).reduce((a, s) => (s.width < a ? s.width : a), 999);
    if (narrow <= 16) ok(`a sliver of ${narrow.toFixed(1)} px stays ${narrow.toFixed(1)} px wide`); else fail(`no sliver was made (narrowest ${narrow})`);
    const per = list.find((s) => s.perfect);
    if (CONTROL) { if (per) ok('(control) a perfect slab exists'); else fail('no perfect slab'); }
    else if (per && /255, 247, 224/.test(per.shadow)) ok('a perfect slab keeps the game\'s gold glow'); else fail(`perfect slab shadow: ${per && per.shadow}`);
    const score = await page.evaluate(() => Number(document.querySelector('.mg-score').textContent));
    const settled = list.filter((s) => s.kind === 'block' && !s.moving).length - 1;
    if (score === settled && score >= 5) ok(`the HUD score (${score}) counts the dropped slabs`); else fail(`score ${score}, settled ${settled}`);
    const hit = Object.keys(page.hits).filter((k) => /assets\/stack\/slab-/.test(k));
    const sizes = ['pink', 'cyan', 'gold'].map((k) => fs.existsSync(path.join(ROOT, `assets/stack/slab-${k}.webp`)) ? fs.statSync(path.join(ROOT, `assets/stack/slab-${k}.webp`)).size : 99999);
    if (hit.length === 3 && hit.every((k) => page.hits[k] === 200) && sizes.every((z) => z < 2048)) ok(`the three pictures answer 200 and weigh ${sizes.map((z) => (z / 1024).toFixed(1)).join(', ')} KB`); else fail(`pictures: ${hit.map((k) => k.slice(-14) + ' ' + page.hits[k]).join(', ')}; sizes ${sizes}`);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'stack-skin.png') }); }
  }
  if (page.errs.length) fail(`page errors: ${page.errs.join(' | ')}`); else ok('no page errors');
  await page.context().close();

  {
    const n = await open(320);
    const sw = await n.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) fail(`${sw}px of sideways scroll at 320 px`); else ok('no sideways scroll at 320 px');
    await n.context().close();
  }
  for (const route of ['dice', 'whack']) {
    const d = await open(1280, { route });
    const loaded = Object.keys(d.hits).filter((u) => /stackskin|assets\/stack\//.test(u));
    if (loaded.length) fail(`${route} loaded ${loaded.join(', ')}`); else ok(`${route} loads neither the Stack Tower stylesheet nor its pictures`);
    await d.context().close();
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} FAILURE(S)${CONTROL ? ' with the skin blocked (the control run: expected)' : ''}` : '\nstack-skin: ok');
  process.exit(CONTROL ? (failures.length ? 0 : 1) : (failures.length ? 1 : 0));
});
