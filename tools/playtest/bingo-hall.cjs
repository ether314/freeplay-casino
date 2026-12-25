// Checks the Bingo hall stage (casino-bingo-hall-stage): the score, the caller and the card sit in one framed stage, and the toggle and the
// buttons sit on one console under it, instead of loose sibling slabs. The stage's backdrop is the rendered lacquer-and-brass picture
// assets/pieces/bingo-hall.webp, and it must load. The stage, console and backdrop are checked at 390 by 844 px, where Call must also end above
// the 844 px fold. At 320 by 568 the card's squares must be at least 44 px wide. Turning the window between 390 by 844 and 844 by 390, both
// ways, must leave the score, the message and the toggle readable (contrast at least 4.5 to their backing). The game's own draw is used;
// only the score texts are then overwritten with long values, to see that the score row does not grow.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/bingo-hall.cjs   (about 20 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
// Runs in the page: the Call button's bottom edge, and the texts whose color is under 4.5 to 1 against the first opaque backing behind them.
const layout = () => {
  const game = document.querySelector('.game.bingo');
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = (c) => rgb(c).slice(0, 3).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
  const backing = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      const c = rgb(cs.backgroundColor);
      if (cs.display !== 'contents' && (c.length < 4 || c[3] >= 0.9)) return cs.backgroundColor;
    }
    return 'rgb(255, 255, 255)';
  };
  const unreadable = ['.gs-stat .label', '.gs-best', '.dice-message', '.bg-toggle'].filter((s) => {
    const el = game.querySelector(s);
    const [hi, lo] = [lum(getComputedStyle(el).color), lum(backing(el))].sort((a, b) => b - a);
    return (hi + 0.05) / (lo + 0.05) < 4.5;
  });
  const call = [...game.querySelectorAll('button')].find((b) => b.textContent === 'Call');
  return { callBottom: Math.round(call.getBoundingClientRect().bottom), cell: game.querySelector('.bg-cell').getBoundingClientRect().width, unreadable };
};
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const failures = [];
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '#/bingo', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const r = await page.evaluate(async () => {
      const box = (el) => (el ? el.getBoundingClientRect() : null);
      const inside = (outer, inner) => !!outer && !!inner && inner.left >= outer.left - 1 && inner.right <= outer.right + 1 && inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
      const stage = document.querySelector('.game.bingo > .bg-stage');
      const consoleEl = document.querySelector('.game.bingo > .bg-console');
      const out = { stage: !!stage, console: !!consoleEl };
      if (stage) {
        out.stageHasHud = !!stage.querySelector('.gs-hud');
        out.stageHasCaller = !!stage.querySelector('.bg-caller');
        out.stageHasCard = !!stage.querySelector('.bg-card');
        out.stageHasToggle = !!stage.querySelector('.bg-toggle');
        out.stageHasActions = !!stage.querySelector('.gs-actions');
        out.hudInside = inside(box(stage), box(stage.querySelector('.gs-hud')));
        out.cardInside = inside(box(stage), box(stage.querySelector('.bg-card')));
        const bg = getComputedStyle(stage).borderImageSource;
        out.bgUrl = bg;
        const m = bg.match(/url\("?([^")]+)"?\)/);
        out.bgLoads = false;
        if (m) {
          out.bgLoads = await new Promise((res) => {
            const img = new Image();
            img.onload = () => res(img.naturalWidth > 0);
            img.onerror = () => res(false);
            img.src = m[1];
          });
        }
      }
      if (consoleEl) {
        out.consoleHasToggle = !!consoleEl.querySelector('.bg-toggle');
        out.consoleHasActions = !!consoleEl.querySelector('.gs-actions');
        out.actionsInside = inside(box(consoleEl), box(consoleEl.querySelector('.gs-actions')));
      }
      return out;
    });
    const want = [
      ['stage present', r.stage], ['console present', r.console],
      ['stage holds the score', r.stageHasHud], ['stage holds the caller', r.stageHasCaller], ['stage holds the card', r.stageHasCard],
      ['score inside the stage', r.hudInside], ['card inside the stage', r.cardInside],
      ['console holds the toggle', r.consoleHasToggle], ['console holds the buttons', r.consoleHasActions],
      ['buttons inside the console', r.actionsInside], ['stage backdrop is bingo-hall.webp', /bingo-hall\.webp/.test(r.bgUrl || '')],
      ['backdrop picture loads', r.bgLoads],
    ];
    for (const [name, ok] of want) if (!ok) failures.push(name);
    const first = await page.evaluate(layout);
    if (first.callBottom > 844) failures.push(`Call ends at ${first.callBottom} px, below the 844 px fold`);
    if (first.unreadable.length) failures.push(`unreadable at 390 by 844: ${first.unreadable.join(', ')}`);
    const rows = await page.evaluate(() => {
      const hud = document.querySelector('.game.bingo .gs-hud');
      const before = hud.getBoundingClientRect().height;
      hud.querySelector('.gs-score').textContent = '75';
      const [best, wins] = hud.querySelectorAll('.gs-best');
      best.textContent = 'Quickest bingo 75';
      wins.textContent = 'Bingos 100';
      return [before, hud.getBoundingClientRect().height];
    });
    if (rows[1] > rows[0] + 1) failures.push(`score row grows from ${rows[0]} to ${rows[1]} px with long scores`);
    const tall = { width: 390, height: 844 };
    const wide = { width: 844, height: 390 };
    for (const [from, to] of [[tall, wide], [wide, tall]]) {
      const turned = await browser.newPage({ viewport: from });
      turned.on('pageerror', (e) => errors.push(e.message));
      await turned.goto(base + '#/bingo', { waitUntil: 'load' });
      await turned.waitForTimeout(800);
      for (const size of [from, to]) {
        await turned.setViewportSize(size);
        await turned.waitForTimeout(500);
        const got = await turned.evaluate(layout);
        const when = `${size.width} by ${size.height} (opened at ${from.width} by ${from.height})`;
        if (got.unreadable.length) failures.push(`unreadable at ${when}: ${got.unreadable.join(', ')}`);
        if (got.callBottom > size.height) failures.push(`Call ends at ${got.callBottom} px at ${when}`);
      }
      await turned.close();
    }
    const small = await browser.newPage({ viewport: { width: 320, height: 568 } });
    await small.goto(base + '#/bingo', { waitUntil: 'load' });
    await small.waitForTimeout(800);
    const { cell } = await small.evaluate(layout);
    if (cell < 44) failures.push(`card squares are ${cell.toFixed(1)} px wide at 320 by 568`);
    if (r.stage && r.bgUrl && !/bingo-hall\.webp/.test(r.bgUrl)) failures.push(`backdrop url ${r.bgUrl}`);
  } catch (e) {
    failures.push(`exception: ${e.message}`);
  } finally {
    await browser.close();
    server.close();
  }
  if (errors.length) failures.push(`page errors: ${errors.join('; ')}`);
  if (failures.length) {
    console.log(`bingo-hall: FAIL ${failures.join(' | ')}`);
    process.exitCode = 1;
  } else {
    console.log('bingo-hall: ok (stage, console, backdrop, fold, turned window, 320 px squares)');
  }
});
