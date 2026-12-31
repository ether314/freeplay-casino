// The arcade family's playful pieces on the canvas games (js/families.js pieceUrl and familyPicture): on Plinko the pegs are the
// rendered pellet and the ball the rendered token, on Coin Pusher the coins are the token, on Pachinko the pins are the pellet and
// the balls the token, on Gem Breaker the ball is the token, and on Gem Stack the token sits on each block's slab (assets/family/
// arcade-token.webp, arcade-pellet.webp). Checks:
//   - static: both WebP files exist, js/families.js exports pieceUrl and familyPicture, and the four games import them;
//   - browser, on each of the four routes at 320, 390 and 1280 px with reduced motion: the game draws the family's picture
//     (a drawImage call with a loaded arcade-token or arcade-pellet image), and does not draw the picture it replaces
//     (plk-ball, plk-peg-brass, pk-pin, coin.webp, chrome.webp) once the family pictures have loaded, nor a family picture cropped.
// Serves the repo on a free port under the hosted headers. Usage: node tools/playtest/family-arcade-canvas-pieces-check.cjs
// (needs Playwright with Chromium). The browser part fails if a route draws nothing: a route that draws no pieces proves nothing.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const HEADERS = Object.fromEntries(JSON.parse(read('firebase.json')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));
const ROUTES = ['plinko', 'coinpusher', 'pachinko', 'gembreaker', 'gemstack'];
const WIDTHS = [320, 390, 1280];
const TOKEN = 'assets/family/arcade-token.webp';
const PELLET = 'assets/family/arcade-pellet.webp';
// the game pictures an arcade route must not draw in place of the family's
const REPLACED = ['assets/pieces/plk-peg-brass.webp', 'assets/pieces/plk-ball.webp', 'assets/pieces/pk-pin.webp', 'assets/coinpusher/coin.webp', 'assets/balls/chrome.webp'];
const EXPECT = {
  plinko: [PELLET, TOKEN],
  coinpusher: [TOKEN],
  pachinko: [PELLET, TOKEN],
  gembreaker: [TOKEN],
  gemstack: [TOKEN],
};

const problems = [];
const fail = (m) => { if (problems.length < 60) problems.push(m); };

// 1. the files and the code
for (const f of [TOKEN, PELLET]) if (!fs.existsSync(path.join(ROOT, f))) fail(`${f} is missing`);
const fam = read('js/families.js');
if (!/export function pieceUrl\b/.test(fam)) fail('js/families.js does not export pieceUrl');
if (!/export function familyPicture\b/.test(fam)) fail('js/families.js does not export familyPicture');
const gameFiles = { plinko: 'js/games/plinko.js', coinpusher: 'js/games/coinpusher.js', pachinko: 'js/games/pachinko.js', gembreaker: 'js/games/gembreaker.js', gemstack: 'js/games/gemstack.js' };
for (const [id, f] of Object.entries(gameFiles)) {
  if (!/from ['"]\.\.\/families\.js['"]/.test(read(f))) fail(`${f} (${id}) does not import the family pictures from ../families.js`);
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/reset-wallet')) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><title>reset</title>'); }
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// Before the page's scripts run: record the source of every picture a canvas draws (a loaded image, or a sprite canvas made from
// one, js/ball-sprite.js spriteCanvas), and every family picture drawn cropped: the token and pellet are single pictures, never
// sheets, so a source rectangle smaller than the image is a wrong drawing path
const RECORD = () => {
  window.__drawn = [];
  window.__cropped = [];
  const orig = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (img, ...rest) {
    if (img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0) {
      const src = img.getAttribute('src') || '';
      if (src) window.__drawn.push(src);
      if (src.includes('assets/family/') && rest.length === 8) {
        const [sx, sy, sw, sh] = rest;
        if (sx !== 0 || sy !== 0 || sw !== img.naturalWidth || sh !== img.naturalHeight) window.__cropped.push(src);
      }
    } else if (img && img.spriteUrl) window.__drawn.push(img.spriteUrl);
    return orig.call(this, img, ...rest);
  };
};

// The pictures a route draws still (reduced motion, nothing in the air) and in motion (a round dropped with motion on: the balls
// are in the air only then, since a reduced-motion round lands at once)
const STILL = { plinko: [PELLET], coinpusher: [TOKEN], pachinko: [PELLET], gembreaker: [TOKEN], gemstack: [TOKEN] };
const MOTION = { plinko: [TOKEN], pachinko: [TOKEN] };

// Waits until every picture in list has been drawn since the last reset; a picture that does not draw in time throws, so the route
// fails with a named picture instead of reading a canvas that has not drawn yet
async function awaitDrawn(p, list, what) {
  const ok = await p.waitForFunction((l) => l.every((w) => (window.__drawn || []).some((s) => s.endsWith(w))), list, { timeout: 10000 })
    .then(() => true, () => false);
  if (!ok) throw new Error(`${what}: the family picture(s) ${list.join(', ')} did not draw within 10 s`);
  // two animation frames after the wait, so a stray draw in the same frame is recorded too
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

// A game draws its own picture until the family's has loaded (the fallback the item asks for), so the first visit only loads the
// pictures: the route is left for the lobby and mounted again, and only the draws of that second mount are read. playWants, when
// given, are the pictures that must be drawn in motion after a round is dropped
async function readDrawn(p, base, route, wants, playWants) {
  await p.goto(`${base}reset-wallet`, { waitUntil: 'load' }).catch(() => {});
  await p.goto(`${base}#/${route}`, { waitUntil: 'load' });
  // warm-up: a timeout here is not a failure, the second mount below fails if the pictures still have not drawn
  await p.waitForFunction((list) => list.every((w) => (window.__drawn || []).some((s) => s.endsWith(w))), wants, { timeout: 10000 }).catch(() => {});
  await p.evaluate(() => { location.hash = '#/'; });
  await p.waitForTimeout(300);
  await p.evaluate((id) => { window.__drawn = []; window.__cropped = []; location.hash = `#/${id}`; }, route);
  await awaitDrawn(p, wants, `${route} at ${p.viewportSize().width}px`);
  if (playWants) {
    await p.mouse.move(160, 300).catch(() => {});
    await p.mouse.click(160, 300).catch(() => {});
    await p.locator('button.btn-primary.big:not([disabled])').first().click({ timeout: 1500 }).catch(() => {});
    await awaitDrawn(p, playWants, `${route} at ${p.viewportSize().width}px in motion`);
  }
  const { drawn, cropped } = await p.evaluate(() => ({ drawn: window.__drawn, cropped: window.__cropped }));
  for (const src of new Set(cropped)) fail(`${route} at ${p.viewportSize().width}px: ${src} is drawn cropped, not as a whole picture`);
  return [...new Set(drawn)].map((s) => s.replace(/^.*?(assets\/)/, '$1'));
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const still = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' });
    const moving = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'no-preference' });
    await still.addInitScript(RECORD);
    await moving.addInitScript(RECORD);
    for (const width of WIDTHS) {
      await still.setViewportSize({ width, height: 844 });
      await moving.setViewportSize({ width, height: 844 });
      for (const route of ROUTES) {
        try {
          const drawnStill = await readDrawn(still, base, route, STILL[route], null);
          if (!drawnStill.length) fail(`${route} at ${width}px: the canvas drew no loaded picture`);
          for (const want of STILL[route]) if (!drawnStill.some((s) => s.endsWith(want))) fail(`${route} at ${width}px: the family picture ${want} is not drawn`);
          for (const bad of REPLACED) if (drawnStill.some((s) => s.endsWith(bad))) fail(`${route} at ${width}px: ${bad} is still drawn on the arcade route`);
          if (MOTION[route]) {
            const drawnMoving = await readDrawn(moving, base, route, STILL[route], MOTION[route]);
            for (const want of MOTION[route]) if (!drawnMoving.some((s) => s.endsWith(want))) fail(`${route} at ${width}px: the family ball ${want} is not drawn in motion`);
            for (const bad of REPLACED) if (drawnMoving.some((s) => s.endsWith(bad))) fail(`${route} at ${width}px: ${bad} is still drawn in motion on the arcade route`);
          }
        } catch (e) {
          fail(`${route} at ${width}px: ${e.message.split('\n')[0]}`);
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (problems.length) {
    console.error(problems.map((p) => `FAIL ${p}`).join('\n'));
    process.exit(1);
  }
  console.log(`family-arcade-canvas-pieces-check: ok (${ROUTES.join(', ')} at ${WIDTHS.join(', ')} px; the family's token and pellet are drawn)`);
});
