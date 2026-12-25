// Checks the Bingo hall stage (casino-bingo-hall-stage): the score, the caller and the card sit in one framed stage, and the toggle and the
// buttons sit on one console under it, instead of loose sibling slabs. The stage's backdrop is the rendered lacquer-and-brass picture
// assets/pieces/bingo-hall.webp, and it must load. Checks at 390 by 844 px only; the game's own draw is used, nothing is forced.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/bingo-hall.cjs   (about 20 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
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
    console.log('bingo-hall: ok (stage, console, backdrop at 390 by 844)');
  }
});
