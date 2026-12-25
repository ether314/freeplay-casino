// Checks the big-win confetti: each piece is drawn as curled foil (filled quads with a light and a dark face), not a
// plain rectangle; the piece count (4 segments per piece, every frame) and the 3.2 s length are unchanged; both faces
// show while the pieces turn; reduced motion draws nothing. Serves the repo on a free port for the run only.
// Usage: node tools/playtest/confetti-foil.cjs   (about 15 seconds)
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
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const report = { cases: {}, errors: [] };
  const open = async (reduce) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(base + '#/lobby', { waitUntil: 'load' });
    await page.waitForTimeout(600);
    return { context, page };
  };
  // Spies only on the confetti canvas's own 2D context, so the ambient gold dust and the rest of the page are not counted.
  const run = (page) => page.evaluate(async () => {
    const F = await import('/js/fx.js');
    const stats = { clearRect: 0, beginPath: 0, fill: 0, fillRect: 0, styles: new Set(), canvases: 0 };
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      const c = getContext.call(this, type, ...rest);
      if (type === '2d' && this.classList.contains('fx-canvas') && c) {
        stats.canvases += 1;
        for (const m of ['clearRect', 'beginPath', 'fill', 'fillRect']) {
          const orig = c[m];
          c[m] = function (...a) { stats[m] += 1; if (m === 'fill' || m === 'fillRect') stats.styles.add(String(c.fillStyle)); return orig.apply(this, a); };
        }
      }
      return c;
    };
    const t0 = performance.now();
    F.confetti(120);
    const removedAt = await new Promise((resolve) => {
      const iv = setInterval(() => {
        if (!document.querySelector('.fx-canvas')) { clearInterval(iv); resolve(performance.now() - t0); }
      }, 10);
      setTimeout(() => { clearInterval(iv); resolve(-1); }, 8000);
    });
    HTMLCanvasElement.prototype.getContext = getContext;
    return {
      frames: stats.clearRect,
      beginPaths: stats.beginPath,
      fills: stats.fill,
      fillRects: stats.fillRect,
      styles: [...stats.styles],
      canvases: stats.canvases,
      durationMs: Math.round(removedAt),
    };
  });
  try {
    let { context, page } = await open(false);
    report.cases.foil = await run(page);
    await context.close();

    ({ context, page } = await open(true));
    report.cases.reduced = await page.evaluate(async () => {
      const F = await import('/js/fx.js');
      F.confetti(120);
      return document.querySelectorAll('.fx-canvas').length;
    });
    await context.close();

    const f = report.cases.foil;
    // 120 pieces, four quads each, on every frame: the count is the same as the old rectangles, one per piece
    const perFrame = f.frames > 0 ? f.beginPaths / f.frames : 0;
    const faces = f.styles.filter((s) => s.startsWith('rgb(')).length;
    report.ok = report.errors.length === 0
      && f.canvases === 1
      && f.fillRects === 0
      && f.fills === f.beginPaths
      && perFrame === 4 * 120
      && f.styles.length === faces && faces >= 4
      && f.durationMs >= 3100 && f.durationMs <= 3500
      && report.cases.reduced === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
  } catch (e) {
    console.error(e.message.split('\n')[0]);
    console.log(JSON.stringify(report, null, 1));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
