// The start card of each mini-game with a rendered cover (assets/tables/cover-<id>.webp): the picture of the game sits above the title,
// the title is set in the display face with a gold finish, the picture is hidden on a short landscape stage, and nothing spills sideways
// at 320 px or 390 px. The result card is built by the same show() call in js/minigames/frame.js, but this check opens only the start
// card: it does not look at a result card. The games without a cover (dig, stack) keep their old title and show no picture.
//
//   node tools/playtest/minigame-intro.cjs            run it; exit 1 on any failure; about a minute
//   GAMES=catch,echo node tools/playtest/minigame-intro.cjs   only the listed routes
//
// It proves, on the real page, for each route opened fresh (its start card shows on load):
//   - THE PICTURE IS THE GAME'S: an img.mg-cover on the card points at assets/tables/cover-<id>.webp and has loaded (510 by 312 pixels).
//   - IT SITS ABOVE THE TITLE: the picture's bottom edge is at or above the title's top edge, on 390 by 844.
//   - THE TITLE HAS THE GOLD FINISH: the card's h3 is class mg-title, paints a gradient with background-clip: text, and its colour is transparent.
//   - SHORT LANDSCAPE HIDES IT: at 568 by 320 the picture is not rendered (display none); at 390 by 844 it is.
//   - SHORT PORTRAIT HIDES IT: at 320 by 568 the picture is not rendered, and Start ends at least 20 px above the bottom edge.
//   - START STAYS ON SCREEN: at 390 by 844 Start ends at least 20 px above the bottom edge.
//   - NOTHING SPILLS: no sideways scroll at 320 px and at 390 px, and the picture stays inside the phone's width at 320 by 740.
// The games without a cover (dig, stack) are checked on their start card at 390 by 844: no picture, and no mg-title class.
// Without the change the picture is missing, so every route FAILS on the base commit.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const GAMES = (process.env.GAMES || 'catch,echo,memory,lockpick,strike,whack,reaction').split(',').filter(Boolean);
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!p.startsWith(ROOT)) { res.writeHead(404); return res.end(); }
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

// The start card's facts, read from the page: the picture, the title and the scroll widths.
const read = (page) => page.evaluate(() => {
  const card = document.querySelector('.mg-overlay:not([hidden])');
  if (!card) return null;
  const img = card.querySelector('img.mg-cover');
  const h3 = card.querySelector('h3');
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height }; };
  const start = [...card.querySelectorAll('button')].find((e) => e.offsetParent);
  const hs = h3 ? getComputedStyle(h3) : null;
  return {
    src: img ? img.getAttribute('src') : null,
    loaded: !!img && img.complete && img.naturalWidth === 510 && img.naturalHeight === 312,
    imgRect: r(img),
    imgDisplay: img ? getComputedStyle(img).display : null,
    h3Class: h3 ? h3.className : null,
    h3Text: h3 ? h3.textContent : null,
    h3Rect: r(h3),
    gold: !!hs && /gradient/.test(hs.backgroundImage) && (hs.backgroundClip === 'text' || hs.webkitBackgroundClip === 'text') && hs.color === 'rgba(0, 0, 0, 0)',
    startBottom: start ? start.getBoundingClientRect().bottom : null,
    viewportH: window.innerHeight,
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  };
});

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  const open = async (id, w, h) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    await page.goto(`http://localhost:${port}/#/${id}`);
    await page.waitForSelector('.mg-overlay:not([hidden])', { timeout: 15000 });
    await page.waitForTimeout(500);
    return { page, ctx, errs };
  };

  for (const id of GAMES) {
    const want = `assets/tables/cover-${id}.webp`;
    // 390 by 844: the picture, its place above the title, and the gold finish
    let s = await open(id, 390, 844);
    const a = await read(s.page);
    if (!a) fail(`${id}: no start card is showing`);
    else {
      if (a.src && a.src.endsWith(want) && a.loaded) ok(`${id}: the start card shows ${want} (510 by 312)`);
      else fail(`${id}: the start card has no loaded ${want} (src ${a.src}, loaded ${a.loaded})`);
      if (a.imgRect && a.h3Rect && a.imgRect.bottom <= a.h3Rect.top + 0.5) ok(`${id}: the picture sits above the title`);
      else fail(`${id}: the picture is not above the title (${JSON.stringify([a.imgRect && a.imgRect.bottom, a.h3Rect && a.h3Rect.top])})`);
      if (a.startBottom !== null && a.startBottom <= a.viewportH - 20) ok(`${id}: Start ends ${Math.round(a.viewportH - a.startBottom)} px above the bottom edge at 390 by 844`);
      else fail(`${id}: Start ends at ${a.startBottom} on a ${a.viewportH} px stage at 390 by 844 (needs 20 px clear)`);
      if (a.h3Class && a.h3Class.split(' ').includes('mg-title') && a.gold) ok(`${id}: the title "${a.h3Text}" has the gold finish`);
      else fail(`${id}: the title lacks the gold finish (class "${a.h3Class}", gold ${a.gold})`);
      if (a.imgDisplay && a.imgDisplay !== 'none') ok(`${id}: the picture shows on a phone in portrait`);
      else fail(`${id}: the picture is hidden on a phone in portrait`);
      if (a.scrollW <= a.clientW) ok(`${id}: no sideways scroll at 390 px`);
      else fail(`${id}: sideways scroll at 390 px (${a.scrollW} > ${a.clientW})`);
    }
    if (s.errs.length) fail(`${id}: page errors at 390 px: ${s.errs.slice(0, 2).join(' | ')}`);
    await s.ctx.close();

    // 568 by 320 landscape: the picture is hidden, the title is still there
    s = await open(id, 568, 320);
    const l = await read(s.page);
    if (!l) fail(`${id}: no start card at 568 by 320`);
    else if (l.imgDisplay === 'none') ok(`${id}: the picture is hidden on a short landscape stage`);
    else fail(`${id}: the picture still shows on a short landscape stage (display ${l.imgDisplay})`);
    await s.ctx.close();

    // 320 by 568: the picture is hidden on this short portrait stage, Start stays clear of the bottom edge, nothing spills sideways
    s = await open(id, 320, 568);
    const n = await read(s.page);
    if (!n) fail(`${id}: no start card at 320 by 568`);
    else {
      if (n.imgDisplay === 'none') ok(`${id}: the picture is hidden on a short portrait stage`);
      else fail(`${id}: the picture still shows on a 320 by 568 stage (display ${n.imgDisplay})`);
      if (n.startBottom !== null && n.startBottom <= n.viewportH - 20) ok(`${id}: Start ends ${Math.round(n.viewportH - n.startBottom)} px above the bottom edge at 320 by 568`);
      else fail(`${id}: Start ends at ${n.startBottom} on a ${n.viewportH} px stage (needs 20 px clear)`);
      if (n.scrollW <= n.clientW) ok(`${id}: no sideways scroll at 320 px`);
      else fail(`${id}: sideways scroll at 320 px (${n.scrollW} > ${n.clientW})`);
    }
    await s.ctx.close();

    // 320 by 740: the picture fits the 320 px width (shown here, a taller stage than the hidden case above)
    s = await open(id, 320, 740);
    const w = await read(s.page);
    if (!w) fail(`${id}: no start card at 320 by 740`);
    else if (w.imgRect && w.imgRect.left >= 0 && w.imgRect.right <= 320) ok(`${id}: the picture fits the 320 px width`);
    else fail(`${id}: the picture spills past the 320 px width (${JSON.stringify(w.imgRect)})`);
    await s.ctx.close();
  }

  // The games without a cover keep their old card: no picture, and no mg-title class on the title (the gold finish and display face stay with the covered games)
  if (!process.env.GAMES) {
    for (const id of ['dig', 'stack']) {
      const s = await open(id, 390, 844);
      const u = await read(s.page);
      if (!u) fail(`${id}: no start card at 390 px`);
      else if (!u.src && !(u.h3Class || '').split(' ').includes('mg-title')) ok(`${id}: no picture and no gold title (the card keeps its old look)`);
      else fail(`${id}: an uncovered game's card changed (picture ${u.src}, title class "${u.h3Class}")`);
      if (s.errs.length) fail(`${id}: page errors at 390 px: ${s.errs.slice(0, 2).join(' | ')}`);
      await s.ctx.close();
    }
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `${failures.length} failure(s)` : 'all checks passed');
  process.exit(failures.length ? 1 : 0);
});
