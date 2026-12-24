// Photographs the board of each puzzle game for its lobby cover (art lane, 2026-12-15). Each game is played once with a seeded random stream (every
// crypto.getRandomValues draw comes from one fixed generator, so a board is the same every run), then its board, the largest dark panel
// (`[data-isle]`, which js/theme.js marks) that holds no chips and no Deal button, is photographed alone at 3x. tools/assets/puzzle-covers.py sets each on
// a sunburst of its own. Writes <out>/<id>.png and <out>/<id>.json (the panel's size and corner radius in CSS pixels, and what was picked).
//   node tools/assets/puzzle-covers.cjs <out dir> [--only tidepools,gear train]     (needs Playwright with Chromium; about three minutes for 65)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const IDS = 'newhigh ladder pickthree switchgrid geartrain cheapestroute symmetrygrid mirrormaze tidepools roombooking mapcolors hailstone treeheight stacksort heapswaps linkup towermoves pancakesort nimheaps slidepuzzle latincheck roundrobin codebreaker magicsquare mirrorrun ladderclimb chainreact waterjugs stablematch parkinglot longestclimb ropeknots lanternrow elevatorstops tilespiral dominolinks seatingchart weighingscale beadstring tightrope tugofwar hatcheck oddone ladderrungs mailboxmix lowdrop evenoddsplit secondhigh bracket balancebeam cyclecount tangle zigzag compasspick colorruns orbitmatch multiplierduo ringecho dominochain exactlytwo vaultkey longestrun doublepick triplepick threecolor'.split(' ');
// 2026-12-15, the 28 games left without a cover after the puzzles: the mini-games, five dice puzzles, five arcade games, Bit Flip and Tile Flip
const EXTRA = 'twobag scratch bingo marbles penalty gemswap pachinko pickbox overunder rising alldiff bothbig eitherbig justonebig loneone allsame rps plus3 edgewalk subsetsum dialspread gapfill luckyseven walk echo strike lockpick dig bitflip tileflip'.split(' ');
const SEED = 17;
// the games whose board is not a dark panel marked data-isle: the arcade games (press Start, photograph the arena a moment later) and Scratch Card's grid
const BOARD_OF = { compasspick: '.cover-wrap', vaultkey: '.cover-wrap', scratch: '.sc-grid', echo: '.mg-board', strike: '.mg-board', lockpick: '.mg-stage', dig: '.mg-board' };
const ARCADE = ['echo', 'strike', 'lockpick', 'dig'];
// games whose picture takes some play first. Vault Key: cards are tried until one holds the key (the doors light up), then both rows are wrapped into one box
// a wide table shot at a phone's width, where it stacks taller and fills more of the picture
const NARROW = ['fantan', 'shutbox', 'yacht'];

const PREP = {
  pachinko: async (page) => { // a handful of balls on their way down through the pins
    for (let i = 0; i < 7; i++) {
      await page.locator('.game button.btn-primary.big').first().click({ timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(260);
    }
    await page.waitForTimeout(350);
  },
  bingo: async (page) => { // call balls until the card carries a spread of chips
    for (let i = 0; i < 40 && await page.locator('.bg-cell.marked').count() < 9; i++) {
      await page.getByRole('button', { name: 'Call', exact: true }).click({ timeout: 4000 });
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(900);
  },
  fantan: async (page) => { // the full heap of buttons beside the wand, before the count: a reload brings the dealt-out tray back
    await page.reload();
    await page.waitForSelector('.ftn-bead', { timeout: 8000 });
    await page.waitForTimeout(1500);
  },
  nimheaps: async (page) => { // full heaps, so the picture shows plenty of matches
    for (let i = 0; i < 14 && await page.locator('.nh-stick').count() < 12; i++) {
      await page.locator('.game button.btn-primary.big').first().click({ timeout: 4000 });
      await page.waitForFunction(() => !document.querySelector('.game button.btn-primary.big').disabled, null, { timeout: 15000 });
      await page.waitForTimeout(500);
    }
  },
  codebreaker: async (page) => { // a hand that shows at least three of the four blocks
    for (let i = 0; i < 12 && await page.evaluate(() => new Set([...document.querySelectorAll('.cb-peg')].map((g) => g.dataset.color)).size < 3); i++) {
      await page.locator('.game button.btn-primary.big').first().click({ timeout: 4000 });
      await page.waitForFunction(() => !document.querySelector('.game button.btn-primary.big').disabled, null, { timeout: 12000 });
      await page.waitForTimeout(500);
    }
  },
  tightrope: async (page) => { // a round that stays on, so the ball shows on the rope
    for (let i = 0; i < 10 && await page.locator('.trp-cell.fell').count(); i++) {
      await page.locator('.game button.btn-primary.big').first().click({ timeout: 4000 });
      await page.waitForTimeout(4600);
    }
  },
  compasspick: async (page) => { // the brass rim sits outside the dial, so it is photographed in a box with room for it
    await page.evaluate(() => {
      const dial = document.querySelector('.cp2-compass'), wrap = document.createElement('div');
      wrap.className = 'cover-wrap';
      wrap.style.cssText = 'width:max-content;margin:0 auto;padding:22px;border-radius:26px;background:#1d1230';
      dial.before(wrap);
      wrap.append(dial);
      dial.style.margin = '0';
    });
    await page.waitForTimeout(400);
  },
  marbles: async (page) => { // back a marble and start, caught while they are still on the rails
    await page.locator('.mb-picks button').first().click({ timeout: 4000 });
    await page.locator('.game .gs-actions button').first().click({ timeout: 4000 });
    await page.waitForTimeout(1500);
  },
  ladder: async (page) => { // two rungs up, so the climbed oak and the waiting walnut both show
    for (let i = 0; i < 2; i++) {
      await page.getByRole('button', { name: /^climb$/i }).click({ timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(1200);
    }
  },
  pickthree: async (page) => { // the draw needs three numbers first
    for (const n of [1, 4, 7]) await page.locator('.ck-num').nth(n).click({ timeout: 4000 });
    await page.locator('.game button.btn-primary.big').first().click({ timeout: 4000 });
    await page.waitForTimeout(3500);
  },
  vaultkey: async (page) => {
    for (let i = 0; i < 12; i++) {
      await page.locator('.vk-card').first().click({ timeout: 4000 });
      await page.waitForTimeout(900);
      if (await page.locator('.vk-door[data-face="on"]').count()) break;
      await page.waitForTimeout(900);
      await page.locator('.game button.btn-primary').first().click({ timeout: 4000 });
      await page.waitForTimeout(700);
    }
    await page.evaluate(() => {
      const cards = document.querySelector('.vk-cards'), doors = document.querySelector('.vk-doors'), wrap = document.createElement('div');
      wrap.className = 'cover-wrap';
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:360px;margin:0 auto;border-radius:18px;overflow:hidden';
      cards.before(wrap);
      wrap.append(cards, doors);
      cards.style.margin = doors.style.margin = '0';
    });
    await page.waitForTimeout(600);
  },
};
const WAIT = { symmetrygrid: 7500, switchgrid: 900 }; // ms after the deal: Symmetry turns through six moves before it rests; Switch Grid is taken with lamps still lit
const PICK_FIRST = { newhigh: '.nh-pick' }; // the roll button stays off until a pick is made: without one the photo shows unrolled dice
const out = process.argv[2];
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : IDS.concat(EXTRA);
if (!out) { console.log('usage: node tools/assets/puzzle-covers.cjs <out dir> [--only a,b]'); process.exit(2); }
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
  const queue = [...only];
  const one = async (id) => {
    const ctx = await browser.newContext({ viewport: { width: NARROW.includes(id) ? 390 : 1280, height: 1000 }, deviceScaleFactor: 3 });
    await ctx.addInitScript((s) => {
      let a = s >>> 0; // mulberry32: the same stream every time
      const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0); };
      crypto.getRandomValues = (b) => { for (let i = 0; i < b.length; i++) b[i] = next(); return b; };
    }, SEED);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log(id, 'pageerror', String(e).slice(0, 100)));
    await page.goto(`http://127.0.0.1:${port}/#/${id}`);
    await page.waitForTimeout(2200);
    if (ARCADE.includes(id)) {
      await page.getByRole('button', { name: /^start$/i }).first().click({ timeout: 4000 }).catch(() => console.log(id, 'no Start button'));
      await page.waitForTimeout(id === 'echo' ? 900 : 1500);
    } else {
      if (PICK_FIRST[id]) await page.locator(PICK_FIRST[id]).first().click({ timeout: 4000 }).catch(() => console.log(id, 'no pick button'));
      await page.locator(PICK_FIRST[id] ? '.game button.btn-primary.big' : '.game button.btn-primary').first().click({ timeout: 4000 }).catch(() => console.log(id, 'no primary button'));
      await page.waitForTimeout(WAIT[id] || 4600);
      if (PREP[id]) await PREP[id](page);
    }
    // the picture is the board alone: no win screen, no coins in the air, no page decoration behind the rounded corners
    await page.addStyleTag({ content: 'html, body, #app, .game, main { background: transparent !important; } body::before, body::after, #app::before, #app::after { display: none !important; }' });
    const pick = await page.evaluate((forced) => {
      for (const el of [...document.body.children]) if (!el.contains(document.querySelector('.game, .mg')) && !['SCRIPT', 'STYLE', 'LINK'].includes(el.tagName)) el.style.display = 'none';
      document.querySelectorAll('.mg-board [class*="-status"]').forEach((n) => { n.style.visibility = 'hidden'; }); // an arena's instruction line is text, not the picture
      if (forced && document.querySelector(forced)) {
        const f = document.querySelector(forced);
        f.setAttribute('data-cover-pick', '1');
        const r = f.getBoundingClientRect();
        return { cls: String(f.className).slice(0, 60), w: Math.round(r.width), h: Math.round(r.height), radius: parseFloat(getComputedStyle(f).borderTopLeftRadius) || 0 };
      }
      const bad = '.chips, .bj-panel, .bet-line, .dice-message, .ck-pays, .bw, .hint, .game-head, .btn-primary'; // a pick game's board holds buttons (its faces, its compass points)
      const stage = document.querySelector('.game .ck-screen'); // the pick games' oval stage (the dice, the coins, the numbered balls) is the picture; the pad of choices under it is not
      if (stage) { stage.setAttribute('data-isle', 'stage'); stage.querySelectorAll('.dice-message').forEach((m) => { m.style.display = 'none'; }); } // its status line is text, not the picture
      const cands = [...document.querySelectorAll('.game [data-isle]')].filter((e) => !e.matches(bad) && !e.querySelector(bad) && e.getBoundingClientRect().width > 80);
      if (stage && !cands.includes(stage)) cands.unshift(stage);
      if (!cands.length) return null;
      cands.sort((a, b) => (b === stage) - (a === stage) || 0);
      if (cands[0] !== stage) cands.sort((a, b) => b.getBoundingClientRect().width * b.getBoundingClientRect().height - a.getBoundingClientRect().width * a.getBoundingClientRect().height);
      const el = cands[0];
      el.setAttribute('data-cover-pick', '1');
      const r = el.getBoundingClientRect();
      return { cls: String(el.className).slice(0, 60), w: Math.round(r.width), h: Math.round(r.height), radius: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 };
    }, BOARD_OF[id] || '');
    if (!pick) { console.log(id, 'NO BOARD FOUND'); await ctx.close(); return; }
    await page.locator('[data-cover-pick="1"]').first().screenshot({ path: path.join(out, `${id}.png`), omitBackground: true });
    fs.writeFileSync(path.join(out, `${id}.json`), JSON.stringify(pick));
    console.log('captured', id, JSON.stringify(pick));
    await ctx.close();
  };
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await one(queue.shift()); }));
  await browser.close();
  server.close();
});
