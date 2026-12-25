// The lobby's shortcut pictures and shelf emblems (js/lobby.js, css/theme.css): every Jump back in chip and Today's feature show the game's cover in a
// small fixed box, and every shelf title shows its own rendered emblem, at 320, 390 and 1280 px with nothing spilling. About half a minute.
// Usage: node tools/playtest/lobby-shortcut-art.cjs     (needs Playwright with Chromium: npm i -g playwright; exits 1 on a failure)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp' };
// the hosted site's headers (firebase.json), so a picture its security policy refuses fails here too
const HEADERS = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const SHELVES = ['new', 'picks', 'slots', 'table', 'dice', 'bonus', 'arcade'];
// the longest names a chip has to hold among them
const RECENT = ['roulette', 'gumdropfallsboost', 'penalty', 'slots'];
let failed = 0;
const check = (ok, what, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok || !detail ? '' : ' ' + detail}`);
};

// What one shortcut draws: its thumbnail's box, the cover inside it, and whether any of its text leaves it or runs under the picture.
const measure = (el) => {
  const box = (n) => n.getBoundingClientRect();
  const thumb = el.querySelector(':scope > .art-thumb');
  const art = thumb?.querySelector('.art');
  const t = thumb && box(thumb);
  const a = art && box(art);
  const own = box(el);
  const texts = [...el.children].filter((n) => n !== thumb).map((n) => ({ r: box(n), cut: n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline' }));
  return {
    name: [...el.children].filter((n) => n !== thumb).map((n) => n.textContent).join(' | '),
    hidden: thumb?.getAttribute('aria-hidden') === 'true',
    size: t ? [Math.round(t.width), Math.round(t.height)] : null,
    fills: !!a && Math.abs(a.left - t.left) <= 1 && Math.abs(a.width - t.width) <= 2 && a.height >= t.height - 1,
    spills: texts.filter((x) => x.cut || x.r.right > own.right + 0.5 || x.r.left < own.left - 0.5).length,
    covered: !!t && texts.some((x) => x.r.left < t.right - 0.5 && x.r.right > t.left + 0.5 && x.r.top < t.bottom - 0.5 && x.r.bottom > t.top + 0.5),
    moving: thumb ? thumb.getAnimations({ subtree: true }).filter((an) => an.playState === 'running').length : -1,
    height: Math.round(own.height),
    // the chip's category stays on one line ("PLAYER-FAVORED" must not break at its hyphen, UI-1687)
    catLines: (() => {
      const cat = el.querySelector('.jump-cat');
      if (!cat) return 0;
      const range = document.createRange();
      range.selectNodeContents(cat);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    })(),
  };
};

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  for (const width of [320, 390, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 844 } });
    await context.addInitScript((ids) => localStorage.setItem('freeplay.recent', JSON.stringify(ids)), RECENT);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('.jump-chip');
    await page.evaluate(() => document.fonts.ready);

    const chips = await page.$$('.jump-chip');
    check(chips.length === RECENT.length, `${width}: four recent chips`, `got ${chips.length}`);
    for (const chip of chips) {
      const m = await chip.evaluate(measure);
      check(m.hidden && m.fills && m.size[0] >= 36 && m.size[0] <= 60 && m.size[1] >= 22 && m.size[1] <= 36, `${width}: chip "${m.name}" shows its cover in a small box`, JSON.stringify(m));
      check(!m.spills && !m.covered && m.moving === 0, `${width}: chip "${m.name}" keeps its text clear and its picture still`, JSON.stringify(m));
      check(m.catLines === 1, `${width}: chip "${m.name}" keeps its category on one line`, JSON.stringify(m));
    }

    const f = await page.$eval('.featured', measure);
    check(f.hidden && f.fills && f.size[0] === 68 && f.size[1] === 42, `${width}: Today's feature shows its cover`, JSON.stringify(f));
    check(!f.spills && !f.covered && f.moving === 0, `${width}: Today's feature keeps its text clear and its picture still`, JSON.stringify(f));

    for (const id of SHELVES) {
      const title = await page.$(`.shelf-${id} .shelf-title`);
      if (!title) { check(false, `${width}: the ${id} shelf is there`); continue; }
      const got = await title.evaluate(async (el) => {
        const s = getComputedStyle(el, '::before');
        const url = /url\("(.*)"\)/.exec(s.backgroundImage)?.[1];
        let bytes = 0, natural = 0;
        if (url) {
          const res = await fetch(url).catch(() => null);
          if (res?.ok) bytes = (await res.arrayBuffer()).byteLength;
          const img = new Image();
          img.src = url;
          natural = await img.decode().then(() => img.naturalWidth, () => 0);
        }
        const r = el.getBoundingClientRect();
        return { url, bytes, natural, w: parseFloat(s.width), h: parseFloat(s.height), right: r.right, lines: Math.round(r.height) };
      });
      check(!!got.url && got.url.endsWith(`/assets/ui/shelf-${id}.webp`) && got.natural === 96 && got.bytes > 0 && got.bytes <= 6000 && got.w >= 28 && got.w === got.h,
        `${width}: the ${id} shelf has its emblem`, JSON.stringify(got));
      check(got.right <= width && got.lines <= 40, `${width}: the ${id} title stays on one line`, JSON.stringify(got));
    }

    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(over <= 0, `${width}: no sideways scroll`, `by ${over} px`);
    check(!errors.length, `${width}: no page errors`, errors.slice(0, 3).join(' / '));

    // SHOTS=1 prints a JPEG of the parts this checks, for a person to look at (base64 between markers)
    if (process.env.SHOTS) {
      for (const [label, sel] of [['claim', '.claim'], ['jump', '.jump'], ['new', '.shelf-new .shelf-head'], ['picks', '.shelf-picks'], ['dice', '.shelf-dice .shelf-head']]) {
        const shot = await (await page.$(sel)).screenshot({ type: 'jpeg', quality: 80 });
        console.log(`SHOT ${width}-${label} ${shot.toString('base64')}`);
      }
    }
    await context.close();
  }
  await browser.close();
  server.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
