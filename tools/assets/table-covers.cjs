// Captures the felt or board of nine table and card games in play (and Plinko, Crash, Mines and Keno, which need scripted play), for their lobby cards (art lane, 2026-12-14). Each game is played once with a seeded random
// stream (every crypto.getRandomValues draw comes from one fixed generator), so a capture is the same hand every time. The cards are composed into
// covers by tools/assets/table-covers.py.
//   node tools/assets/table-covers.cjs <out dir> [--only baccarat,roulette]     (needs Playwright with Chromium; about a minute)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
// the sin machines' seeds: one spin each, so every cover shows its own board (a seed that raised a win overlay over the reels is replaced)
const SIN_SEEDS = [1, 2, 3, 4, 5, 6, 7];
// id: [the element to capture, the seed, whether to press the primary button once first]
const GAMES = {
  baccarat: ['.bac-felt', 11, true],
  dragontiger: ['.dt-felt', 5, true],
  threecard: ['.tcp-felt', 4, true],
  roulette: ['.rl-top', 1, false],
  bridgehands: ['.bhd-board', 7, true],
  // the four that need scripted play (SCRIPTS below)
  plinko: ['.plk-board', 3, false],
  crash: ['.crash-screen', 4, false],
  mines: ['.mn-grid', 6, false],
  keno: ['.kn-board', 5, false],
  wheel: ['.wheel-screen', 8, false],
  // the seven sin machines: the stage as it first opens (title plate, reel frame, the sin's own scenery), no spin
  ...Object.fromEntries(['pride', 'greed', 'wrath', 'envy', 'sloth', 'gluttony', 'lust'].map((id, i) => [id, ['.stage', SIN_SEEDS[i], false]])),
};
// What to do on the page before the capture, for the games that are not one press of the primary button. Each ends in the state the cover shows.
// one spin, read to its end: the seven sin machines
const sinSpin = async (page) => {
  await page.getByRole('button', { name: /^spin$/i }).first().click();
  await page.waitForTimeout(5200);
};
const SCRIPTS = {
  pride: sinSpin, greed: sinSpin, wrath: sinSpin, envy: sinSpin, sloth: sinSpin, gluttony: sinSpin, lust: sinSpin,
  // six balls dropped 260 ms apart, captured while they are still falling and have lit the pegs they struck
  plinko: async (page) => {
    const b = page.locator('.game button.btn-primary').first();
    for (let i = 0; i < 6; i++) { await b.click().catch(() => {}); await page.waitForTimeout(260); }
    await page.waitForTimeout(500);
  },
  // the climb, captured at 2.6x and before it crashes (seed 4 climbs past 3x)
  crash: async (page) => {
    await page.locator('.game button.btn-primary:has-text("Bet")').first().click();
    for (let k = 0; k < 200; k++) { if (parseFloat(await page.locator('.crash-mult').innerText()) >= 2.6) break; await page.waitForTimeout(40); }
  },
  // six safe cells opened in a spread (seed 6 hides no mine under them); the round is left open, never cashed out
  mines: async (page) => {
    await page.locator('.game button.btn-primary:has-text("Start")').first().click();
    await page.waitForTimeout(400);
    for (const c of [6, 8, 12, 16, 18, 2]) { await page.locator('.mn-cell').nth(c).click(); await page.waitForTimeout(450); }
    await page.waitForTimeout(500);
  },
  // a quick pick of ten, played, and the draw read to its end: seed 5 draws five of them, a payout small enough to raise no win banner over the board (seed 7's six hits did)
  // Lucky Wheel: the walnut stage with the wheel and its brass pointer, idle. The pointer pokes 12 px above the panel and an element capture would cut it, so the panel
  // gets a little top padding for the shot (a capture only: the game's layout is untouched).
  wheel: async (page) => {
    await page.addStyleTag({ content: '.wheel-game .wheel-screen { padding-top: 18px !important; }' });
    await page.waitForTimeout(400);
  },
  keno: async (page) => {
    await page.locator('.game button:has-text("Quick pick")').first().click();
    await page.waitForTimeout(300);
    await page.locator('.game button.btn-primary:has-text("Play")').first().click();
    for (let k = 0; k < 80; k++) { if (/matched/i.test(await page.locator('.dice-message').innerText())) break; await page.waitForTimeout(150); }
    await page.waitForTimeout(1800); // the burst of particles after the draw has faded
  },
};
const out = process.argv[2];
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : Object.keys(GAMES);
if (!out) { console.log('usage: node tools/assets/table-covers.cjs <out dir>'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, b) => {
    if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); res.end(b); }
  });
});
server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  for (const id of only) {
    const [sel, seed, press] = GAMES[id];
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
    await ctx.addInitScript((s) => {
      let a = s >>> 0; // mulberry32: the same stream every time
      const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0); };
      crypto.getRandomValues = (b) => { for (let i = 0; i < b.length; i++) b[i] = next(); return b; };
    }, seed);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log(id, 'pageerror', String(e).slice(0, 100)));
    await page.goto(`http://127.0.0.1:${port}/#/${id}`);
    await page.waitForTimeout(2500);
    if (SCRIPTS[id]) await SCRIPTS[id](page);
    else {
      if (press) await page.locator('.game button.btn-primary').first().click({ timeout: 4000 }).catch((e) => console.log(id, 'no primary', String(e).slice(0, 60)));
      await page.waitForTimeout(press ? 5500 : 800);
    }
    await page.locator(sel).first().screenshot({ path: path.join(out, `${id}.png`) });
    console.log('captured', id);
    await ctx.close();
  }
  await browser.close();
  server.close();
});
