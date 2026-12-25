// The table games' felt and the slots' themed stages and win screens (js/card-skin.js, css/feltskin.css, css/slotskin.css, css/slotwin.css; art lane,
// 2026-12-14, the owner's goals "apply the visual improvements for blackjack to all table games and all card games" and, for the slots, "don't make
// them all candy themes, be super creative, diversity is key").
//
//   node tools/playtest/stage-skin.cjs            (all of it, about four minutes)
//   node tools/playtest/stage-skin.cjs --only roulette   (the Roulette section alone, about six seconds)
//   node tools/playtest/stage-skin.cjs --only felt       (the felt games and Craps' legend, about half a minute)
//   --only takes one section, so a long run can be split into one sandbox call per section (the 540 s limit):
//     felt, slotStage, marquee, clusterPop, symbols, signs, lobbySlots, lobbyDice, lobbyCoins, lobbyTable, winScreen, roulette, keno, wheel, negative
//
// It proves, on the real pages:
//   - FELT: each table game (`.felt`) and each card game that draws a `.hl-row` loads css/feltskin.css, and its felt paints the fiber tile
//     (assets/felt-fibers.webp came back 200) inside the modeled rail (assets/table/rail.webp, rail-craps.webp on Craps); a `.hl-row` inside a `.felt` is left to the felt. Sic Bo's dice sit in the rendered
//     dome (assets/table/dome-tray.webp behind them, dome-glass.webp over them, no pointer events). Craps' puck turns with the point.
//   - CRASH: js/crash-skin.js puts the rendered rocket on the climb (ready, flying, crashed).
//   - CRAPS LEGEND: the Craps and Craps Boost felts print "PASS LINE · 7 OR 11 WINS" on the top edge, behind the contents (the roll log lands on the bottom edge); Baccarat, Dragon Tiger and Sic Bo print none (no room: measured).
//   - THREE CARD POKER LEGEND: its felt (base and Boost, 320, 390 and 1280 px, and after a deal) prints "DEALER NEEDS QUEEN HIGH" along the bottom edge, behind the contents, 8 px or more clear of the lowest thing on the felt.
//   - SLOT STAGE: each of the nine small slots (and a Boost) loads css/slotskin.css and css/slotwin.css and wears its own theme (`--sk-theme`: vegas,
//     neon, royal, saloon, cosmos, deepsea, emerald, blossom, forge). Its reel box paints a backdrop and a frame of its own, its cells have a plate
//     of their own, it is NOT the Gumdrop candy backdrop, and the nine are pairwise different (backdrop, frame, light effect, cell, status pill).
//     A Boost wears its base game's theme. Nothing scrolls sideways at 320 px, and a win lights the stage.
//   - WIN SCREEN: on every slot route but Gumdrop Falls the shared banner (`winBanner`) wears the page's world (`--w-theme`; the big machines are
//     gem, vault and girls), the amount sits on a plaque, the rendered ornaments over the word load, the nine small slots' win screens carry
//     their game's scene, and the twelve worlds' words, plaques and ornaments are pairwise different. On Dice, which is no slot, the same banner is untouched.
//   - ROULETTE: Roulette and its Boost load css/roulettestage.css; the betting board paints the walnut rail, the woven felt and brass piping without moving its 8 px border; the wheel's stage paints the Blender walnut (assets/roulette/stage.webp, 200) under a brass
//     frame, the pool of light under the wheel is a soft gradient with no shadow of the old ring, the live wheel's bowl wraps the walnut grain
//     (assets/roulette/bowl.webp, 200, when WebGL runs), the idle result puck is walnut and a puck marked red, black or green keeps its own color,
//     and the pool does not make the page scroll sideways at 320 and 390 px.
//   - NEGATIVE: Dice does not load the slot sheets or Roulette's, Plinko loads none of the four, Gumdrop Falls does not load the win-screen sheet.
//   - FRAME: each small slot's stage wears the modeled frame of its world (slotscenes/frame-<theme>.webp, a nine-slice border: slice 120, 40 px wide, round),
//     the picture loads, the band sits 5 px over the stage's padding; Triple Seven's bulbs chase between two pictures and stand still with reduced motion;
//     a control with the stage sheet switched off must be seen by the frame check.
//   - TILES: Cluster Pop's gems (c0 to c4) sit on their forged tiles (slotscenes/tile-forge-<n>.webp, 200) and the text glyph is hidden (the cells are aria-hidden).
//   - PLATE: each reel cell (all but Cluster Pop, which has none) sits on its world's modeled plate (slotscenes/plate-<theme>.webp, 200), with no inset shadow over it.
//   - LOBBY COVERS: the 18 small-slot cards (nine worlds, each with its Boost) draw cover-<world>.webp (loaded, nine different pictures), Gumdrop Falls and Dice keep their own.
//   - SYMBOLS: each small slot's reel symbols are its world's own pictures (slotscenes/sym-<theme>-<name>.webp, loaded, 200), with a control that blocks the swap script and must see the flat ones.
//   - ROLL: a symbol drawn in a reel cell drops in with `sk-land` (not with reduced motion), so the turning reels read as symbols rolling past the window.
//   - LIT PLATE: the same plate with its channel lit (slotscenes/plate-<theme>-win.webp) is fetched with the page, and a cell that paid (`win-cell`) shows it instead of the plain one.
// Exit 1 on any failure. About two minutes.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});

const FELT_GAMES = ['baccarat', 'craps', 'dice', 'hilo', 'dragontiger', 'threecard', 'sicbo'];
const ROW_GAMES = ['twin', 'fivecard', 'aces5', 'reddog', 'suithunt', 'letitride', 'letitrideboost'];
// route, the reel box and the cell of its stage, the theme it wears
const SMALL = [
  ['triple', '.tr-reels', '.tr-reel', 'vegas'], ['nudge', '.tr-reels', '.tr-reel', 'neon'], ['wildtriple', '.ww-reels', '.ww-reel', 'royal'],
  ['bellbonus', '.bb-reels', '.bb-reel', 'saloon'], ['stardouble', '.sd-reels', '.sd-reel', 'cosmos'], ['tworeel', '.tw-reels', '.tw-reel', 'deepsea'],
  ['lucky5', '.lk-grid', '.lk-cell', 'emerald'], ['cherryscatter', '.cs-reels', '.cs-cell', 'blossom'], ['clusterpop', '.cp-board', null, 'forge'],
  ['tripleboost', '.tr-reels', '.tr-reel', 'vegas'],
];
// the win screen: a route and the world it wears (the small slots' and the three big machines')
const SCENE_WORLDS = ['vegas', 'neon', 'royal', 'saloon', 'cosmos', 'deepsea', 'emerald', 'blossom', 'forge'];
const WIN_SCREEN = [
  ['triple', 'vegas'], ['nudge', 'neon'], ['wildtriple', 'royal'], ['bellbonus', 'saloon'], ['stardouble', 'cosmos'], ['tworeel', 'deepsea'],
  ['lucky5', 'emerald'], ['cherryscatter', 'blossom'], ['clusterpop', 'forge'], ['tripleboost', 'vegas'],
  ['slots', 'gem'], ['gem3d', 'gem'], ['gemhd', 'gem'], ['vaultrush', 'vault'], ['vaultboost', 'vault'], ['girls', 'girls'],
];
// The frame: a modeled nine-slice picture on the stage's ::after (tools/assets/slot-frames.py), 40 px corners cut from a 360 px square (slice 120), a 40 px
// tile of edge repeated (`round`), a band --ring-b thick that sits 5 px over the stage's padding, so the box's top is 5 - band.
function frameProblems(r, theme) {
  const out = [];
  // the marquee runs between two pictures, so which one the page shows depends on the moment
  if (!new RegExp(`slotscenes/frame-${theme}(-b)?\\.webp`).test(r.ring || '')) out.push(`the frame is not the ${theme} picture (${(r.ring || 'none').slice(0, 70)})`);
  if (r.ringW !== '40px') out.push(`the frame's border width is ${r.ringW}, expected 40px`);
  if (!/^120( 120){0,3}$/.test(r.ringSlice || '')) out.push(`the frame's slice is ${r.ringSlice}, expected 120`);
  if (!(r.ringRepeat || '').startsWith('round')) out.push(`the frame's edge repeats "${r.ringRepeat}", expected round`);
  const band = parseFloat(r.band);
  if (!(band >= 8 && band <= 20)) out.push(`the band width is ${r.band}`);
  else if (Math.abs(parseFloat(r.top) - (5 - band)) > 0.01) out.push(`the frame sits at ${r.top}, expected ${5 - band}px`);
  return out;
}
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const T0 = Date.now(); // each line says when its check finished, so a slow section shows in the log
const ok = (m) => console.log(`ok   ${m} [${Math.round((Date.now() - T0) / 1000)} s]`);

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, w = 1280, h = 800) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { const u = r.url().replace(/^https?:\/\/[^/]+/, ''); page.hits[u] = r.status(); });
    await page.goto(`http://localhost:${port}/#/${route}`);
    await page.waitForTimeout(1800);
    return page;
  }
  const sheets = (page) => page.evaluate(() => ['feltskin', 'slotskin', 'slotwin', 'roulettestage', 'kenoballs', 'wheelstage'].filter((n) => document.querySelector(`link[rel="stylesheet"][href="css/${n}.css"]`)));

  const onlyAt = process.argv.indexOf('--only');
  const only = onlyAt >= 0 ? process.argv[onlyAt + 1] || '' : '';
  const SECTIONS = ['felt', 'slotStage', 'marquee', 'clusterPop', 'symbols', 'signs', 'lobbySlots', 'lobbyDice', 'lobbyCoins', 'lobbyTable', 'winScreen', 'roulette', 'keno', 'wheel', 'negative'];
  if (onlyAt >= 0 && !SECTIONS.includes(only)) {
    console.error(`stage-skin: --only takes one of: ${SECTIONS.join(' ')}`);
    process.exit(2);
  }
  const skip = (name) => only !== '' && only !== name; // --only runs the one section whose label has this name
  const finish = async () => {
    await browser.close();
    server.close();
    console.log(failures.length ? `\nFAILED: ${failures.length}` : '\nstage-skin: ok');
    process.exit(failures.length ? 1 : 0);
  };

  // ---- felt ----
  felt: {
    if (skip('felt')) break felt;
  for (const route of FELT_GAMES.concat(ROW_GAMES)) {
    const page = await open(route);
    const loaded = await sheets(page);
    if (!loaded.includes('feltskin')) fail(`${route}: css/feltskin.css was not loaded (${loaded.join(',') || 'none'})`);
    const r = await page.evaluate(() => {
      const el = document.querySelector('.felt') || document.querySelector('.hl-row');
      if (!el) return null;
      const s = getComputedStyle(el);
      return { cls: el.className, img: s.backgroundImage, rail: s.borderImageSource };
    });
    if (!r) fail(`${route}: neither a .felt nor a .hl-row on the page`);
    else {
      if (!r.img.includes('felt-fibers.webp')) fail(`${route}: ${r.cls} does not paint the fiber tile (${r.img.slice(0, 80)})`);
      const rail = route.startsWith('craps') ? 'table/rail-craps.webp' : 'table/rail.webp';
      if (!r.rail.includes(rail)) fail(`${route}: ${r.cls} does not wear the modeled rail ${rail} (${r.rail.slice(0, 80)})`);
      else if (page.hits[`/assets/${rail}`] !== 200) fail(`${route}: assets/${rail} came back ${page.hits[`/assets/${rail}`]}`);
    }
    if (page.hits['/assets/felt-fibers.webp'] !== 200) fail(`${route}: assets/felt-fibers.webp came back ${page.hits['/assets/felt-fibers.webp']}`);
    // Sic Bo's dice sit in the rendered dome: the tray behind them, the glass over them, and neither takes a tap
    if (route === 'sicbo') {
      const d = await page.evaluate(() => ['::before', '::after'].map((p) => { const s = getComputedStyle(document.querySelector('.sb-dice'), p); return { img: s.backgroundImage, pe: s.pointerEvents }; }));
      for (const [i, name] of ['dome-tray', 'dome-glass'].entries()) {
        if (!d[i].img.includes(`table/${name}.webp`)) fail(`${route}: the dice have no ${name} (${d[i].img.slice(0, 80)})`);
        else if (d[i].pe !== 'none') fail(`${route}: ${name} takes taps`);
        else if (page.hits[`/assets/table/${name}.webp`] !== 200) fail(`${route}: assets/table/${name}.webp came back ${page.hits[`/assets/table/${name}.webp`]}`);
      }
    }
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok(`felt: ${FELT_GAMES.length + ROW_GAMES.length} routes checked`);

  // Shut the Box's flip tiles are rendered maple (css/shutboxskin.css)
  for (const route of ['shutbox', 'shutboxboost']) {
    const page = await open(route);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.sbx-tile')).backgroundImage.includes('shutbox-tiles.webp'), null, { timeout: 5000 }).catch(() => fail(`${route}: the tiles have no rendered wood`));
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/shutbox-tiles.webp'] !== 200) fail(`${route}: assets/pieces/shutbox-tiles.webp came back ${page.hits['/assets/pieces/shutbox-tiles.webp']}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('shut the box: the tiles are rendered wood');

  // Shut the Box and Yacht sit in the rendered walnut box (css/diceboxskin.css)
  for (const [route, sel] of [['shutbox', '.sbx-stage'], ['shutboxboost', '.sbx-stage'], ['yacht', '.yht-stage'], ['yachtboost', '.yht-stage']]) {
    const page = await open(route);
    await page.waitForFunction((q) => getComputedStyle(document.querySelector(q)).borderImageSource.includes('dicebox.webp'), sel, { timeout: 5000 }).catch(() => fail(`${route}: no walnut box`));
    await page.waitForTimeout(300);
    if (page.hits['/assets/table/dicebox.webp'] !== 200) fail(`${route}: assets/table/dicebox.webp came back ${page.hits['/assets/table/dicebox.webp']}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('shut the box and yacht: the walnut box');

  // The dealing shoe and discard tray on wide card tables, and not on a phone (css/shoeskin.css)
  for (const route of ['hilo', 'threecard', 'letitride', 'dragontiger']) {
    for (const [w, h, want] of [[1280, 800, true], [390, 844, false]]) {
      const page = await open(route, w, h);
      await page.waitForFunction(() => document.querySelector('link[href="css/shoeskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/shoeskin.css did not load`));
      const has = await page.evaluate(() => getComputedStyle(document.querySelector('.felt'), '::after').backgroundImage.includes('table/card-shoe.webp'));
      if (has !== want) fail(`${route} at ${w}: the card shoe is ${has ? 'shown' : 'missing'}`);
      if (want) {
        await page.waitForTimeout(300);
        for (const f of ['card-shoe', 'discard-tray']) if (page.hits[`/assets/table/${f}.webp`] !== 200) fail(`${route}: assets/table/${f}.webp came back ${page.hits[`/assets/table/${f}.webp`]}`);
      }
      if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
      await page.close();
    }
  }
  // the wide card rows carry the same pair; Video Poker's narrow row does not
  for (const [route, want] of [['reddog', true], ['acehunt', true], ['videopoker', false]]) {
    const page = await open(route);
    await page.waitForFunction(() => document.querySelector('link[href="css/shoeskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/shoeskin.css did not load`));
    const has = await page.evaluate(() => getComputedStyle(document.querySelector('.game .hl-row'), '::after').backgroundImage.includes('table/card-shoe.webp'));
    if (has !== want) fail(`${route}: the card row's shoe is ${has ? 'shown' : 'missing'}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('card tables: the dealing shoe and discard tray');

  // Andar Bahar lies on the same cloth and rendered rail as the other card tables (css/feltskin.css)
  for (const [route, sel] of [['andarbahar', '.anb-stage'], ['fantan', '.ftn-stage']]) {
    const page = await open(route);
    await page.waitForFunction((q) => getComputedStyle(document.querySelector(q)).borderImageSource.includes('table/rail.webp'), sel, { timeout: 5000 }).catch(() => fail(`${route}: the stage has no rendered rail`));
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('andar bahar and fan-tan: rail and cloth');

  // Video poker's pay table sits in a rendered machine bezel (css/vpskin.css)
  {
    const page = await open('videopoker');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.vp-pays')).borderImageSource.includes('table/vp-bezel.webp'), null, { timeout: 5000 }).catch(() => fail('videopoker: the pay table has no bezel'));
    await page.waitForTimeout(300);
    if (page.hits['/assets/table/vp-bezel.webp'] !== 200) fail(`videopoker: assets/table/vp-bezel.webp came back ${page.hits['/assets/table/vp-bezel.webp']}`);
    if (page.errs.length) fail(`videopoker: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('video poker: the machine bezel');

  // The brass bingo cage stands beside the card on a wide screen, and not on a phone (css/bingocageskin.css)
  for (const [w, h, want] of [[1280, 800, true], [390, 844, false]]) {
    const page = await open('bingo', w, h);
    await page.waitForFunction(() => document.querySelector('link[href="css/bingocageskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('bingo: css/bingocageskin.css did not load'));
    const has = await page.evaluate(() => getComputedStyle(document.querySelector('.bg-card'), '::before').backgroundImage.includes('pieces/bingo-cage.webp'));
    if (has !== want) fail(`bingo at ${w}: the cage is ${has ? 'shown' : 'missing'}`);
    if (want) {
      await page.waitForTimeout(300);
      if (page.hits['/assets/pieces/bingo-cage.webp'] !== 200) fail(`bingo: assets/pieces/bingo-cage.webp came back ${page.hits['/assets/pieces/bingo-cage.webp']}`);
    }
    if (page.errs.length) fail(`bingo: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('bingo: the brass cage');

  // The ball blower stands beside the Keno board on a wide screen (css/kenoblowerskin.css), and the status line stays under the pinned bet line
  for (const [w, h, want] of [[1100, 800, true], [390, 844, false]]) {
    const page = await open('keno', w, h);
    await page.waitForFunction(() => document.querySelector('link[href="css/kenoblowerskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('keno: css/kenoblowerskin.css did not load'));
    const has = await page.evaluate(() => getComputedStyle(document.querySelector('.kn-screen'), '::before').backgroundImage.includes('pieces/keno-blower.webp'));
    if (has !== want) fail(`keno at ${w}: the blower is ${has ? 'shown' : 'missing'}`);
    if (want) {
      await page.waitForTimeout(300);
      if (page.hits['/assets/pieces/keno-blower.webp'] !== 200) fail(`keno: assets/pieces/keno-blower.webp came back ${page.hits['/assets/pieces/keno-blower.webp']}`);
      const onTop = await page.evaluate(() => { const b = document.querySelector('.game.keno .bet-line .btn-primary'); const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!top && (top === b || b.contains(top)); });
      if (!onTop) fail(`keno at ${w}: something is painted over Play`);
    }
    if (page.errs.length) fail(`keno: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('keno: the ball blower, and Play is not covered');

  // The stickman's stick and dice bowl lie on a wide craps felt, and not on a phone (css/crapspropskin.css)
  for (const [w, h, want] of [[1280, 800, true], [390, 844, false]]) {
    const page = await open('craps', w, h);
    await page.waitForFunction(() => document.querySelector('link[href="css/crapspropskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('craps: css/crapspropskin.css did not load'));
    const has = await page.evaluate(() => ['.craps-dice', '.craps-log'].map((q) => getComputedStyle(document.querySelector(q), '::before').backgroundImage.includes('table/craps-')));
    if (has[0] !== want || has[1] !== want) fail(`craps at ${w}: the bowl and stick are ${want ? 'missing' : 'shown'}`);
    if (want) {
      await page.waitForTimeout(300);
      for (const f of ['craps-bowl', 'craps-stick']) if (page.hits[`/assets/table/${f}.webp`] !== 200) fail(`craps: assets/table/${f}.webp came back ${page.hits[`/assets/table/${f}.webp`]}`);
    }
    if (page.errs.length) fail(`craps: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('craps: the stick and the dice bowl');

  // The croupier's chips sit at the end of a wide roulette stage, and not on a phone (css/chipstackskin.css)
  for (const [w, h, want] of [[1280, 800, true], [390, 844, false]]) {
    const page = await open('roulette', w, h);
    // the sheet is added when the croupier's stage is drawn, which on a loaded sandbox can take longer than the page's 1.8 s settle
    await page.waitForSelector('.rl-top', { timeout: 15000 }).catch(() => {});
    await page.waitForFunction(() => document.querySelector('link[href="css/chipstackskin.css"]')?.sheet, null, { timeout: 15000 }).catch(() => fail('roulette: css/chipstackskin.css did not load'));
    const has = await page.evaluate(() => getComputedStyle(document.querySelector('.rl-top'), '::after').backgroundImage.includes('table/chip-stacks.webp'));
    if (has !== want) fail(`roulette at ${w}: the chip stacks are ${has ? 'shown' : 'missing'}`);
    if (want) {
      await page.waitForTimeout(300);
      if (page.hits['/assets/table/chip-stacks.webp'] !== 200) fail(`roulette: assets/table/chip-stacks.webp came back ${page.hits['/assets/table/chip-stacks.webp']}`);
    }
    if (page.errs.length) fail(`roulette: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('roulette: the chip stacks');

  // Tile Match's dealt tiles wear the render picked by their face (css/tilematchskin.css)
  {
    const page = await open('tilematch', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/tilematchskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('tilematch: css/tilematchskin.css did not load'));
    await page.locator('.game button.chip').first().click();
    await page.locator('.game button:has-text("Deal")').first().click();
    await page.waitForFunction(() => document.querySelectorAll('.tmt-die[data-face]').length === 4, null, { timeout: 8000 }).catch(() => fail('tilematch: four tiles were not dealt'));
    const bad = await page.evaluate(() => [...document.querySelectorAll('.tmt-die[data-face]')].filter((e) => !getComputedStyle(e).backgroundImage.includes('pieces/tmt-tiles.webp')).length);
    if (bad) fail(`tilematch: ${bad} dealt tiles without the render`);
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/tmt-tiles.webp'] !== 200) fail(`tilematch: assets/pieces/tmt-tiles.webp came back ${page.hits['/assets/pieces/tmt-tiles.webp']}`);
    if (page.errs.length) fail(`tilematch: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('tilematch: the rendered tiles');

  // The lobby's Chest button keeps its words clear of the little chest picture (css/chestskin.css)
  for (const [w, h] of [[1280, 800], [320, 640]]) {
    const page = await open('', w, h);
    await page.waitForFunction(() => document.querySelector('link[href="css/chestskin.css"]')?.sheet, null, { timeout: 8000 }).catch(() => fail('lobby: css/chestskin.css did not load'));
    const gap = await page.evaluate(() => {
      const b = document.querySelector('.pg-strip-chest'); if (!b) return null;
      const s = getComputedStyle(b, '::before'); const end = parseFloat(s.left) + parseFloat(s.width);
      const range = document.createRange(); range.selectNodeContents(b);
      return Math.min(...[...range.getClientRects()].filter((r) => r.width > 4).map((r) => r.left)) - b.getBoundingClientRect().left - end;
    });
    if (gap === null || gap < 0) fail(`lobby at ${w}: the chest picture covers the button's words (${gap})`);
    if (page.errs.length) fail(`lobby: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('lobby: the chest button reads clear of its picture');

  // Double Pick's and Triple Pick's face buttons show the face-on dice renders (css/facepickskin.css)
  for (const route of ['doublepick', 'triplepick']) {
    const page = await open(route, 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/facepickskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/facepickskin.css did not load`));
    const got = await page.evaluate(() => [...document.querySelectorAll('.dp-face')].map((e) => { const s = getComputedStyle(e, '::before'); return s.backgroundImage.includes('pieces/face-dice.webp') ? s.backgroundPositionX : 'none'; }).join(' '));
    if (got !== '0px 20% 40% 60% 80% 100%') fail(`${route}: the face buttons show ${got}`);
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/face-dice.webp'] !== 200) fail(`${route}: assets/pieces/face-dice.webp came back ${page.hits['/assets/pieces/face-dice.webp']}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('face picker: six face-on dice');

  // Ropes and Slides' squares are walnut renders and a glass pawn stands on the current one (css/ropeslidesskin.css)
  {
    const page = await open('ropeslides', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/ropeslidesskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('ropeslides: css/ropeslidesskin.css did not load'));
    await page.locator('.game button.chip').first().click();
    await page.locator('.game button:has-text("Deal")').first().click();
    await page.waitForSelector('.rsl-sq.tok', { timeout: 8000 }).catch(() => fail('ropeslides: no square is marked'));
    const got = await page.evaluate(() => ({
      plain: [...document.querySelectorAll('.rsl-sq')].every((e) => getComputedStyle(e).backgroundImage.includes('pieces/rsl-tiles.webp')),
      pawn: getComputedStyle(document.querySelector('.rsl-sq.tok'), '::after').backgroundImage.includes('pieces/rsl-pawn.webp'),
    }));
    if (!got.plain || !got.pawn) fail(`ropeslides: squares ${got.plain}, pawn ${got.pawn}`);
    await page.waitForTimeout(300);
    for (const f of ['rsl-tiles', 'rsl-pawn']) if (page.hits[`/assets/pieces/${f}.webp`] !== 200) fail(`ropeslides: assets/pieces/${f}.webp came back ${page.hits[`/assets/pieces/${f}.webp`]}`);
    if (page.errs.length) fail(`ropeslides: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('ropeslides: walnut squares and the pawn');

  // Color Runs' dealt gems are the cut-stone renders, each color its own cut (css/gemcutskin.css)
  {
    const page = await open('colorruns', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/gemcutskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('colorruns: css/gemcutskin.css did not load'));
    await page.locator('.game button.chip').first().click();
    await page.locator('.game button:has-text("Deal")').first().click();
    await page.waitForFunction(() => document.querySelectorAll('.cr-gem[data-c]').length === 7, null, { timeout: 8000 }).catch(() => fail('colorruns: seven gems were not dealt'));
    const bad = await page.evaluate(() => [...document.querySelectorAll('.cr-gem[data-c]')].filter((e) => { const s = getComputedStyle(e); return !s.backgroundImage.includes('pieces/cut-gems.webp') || s.backgroundPositionX !== ['0px', '50%', '100%'][+e.dataset.c]; }).length);
    if (bad) fail(`colorruns: ${bad} gems show the wrong stone`);
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/cut-gems.webp'] !== 200) fail(`colorruns: assets/pieces/cut-gems.webp came back ${page.hits['/assets/pieces/cut-gems.webp']}`);
    if (page.errs.length) fail(`colorruns: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('colorruns: the cut gems');

  // Bucket Pick's buckets are the pail renders (css/pailskin.css): purple waiting, gilt where the ball lands
  {
    const page = await open('bucketpick', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/pailskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('bucketpick: css/pailskin.css did not load'));
    await page.locator('.game button.chip').first().click();
    await page.locator('.game button:has-text("Deal")').first().click();
    await page.waitForTimeout(600);
    await page.locator('.bkt-bucket').nth(2).click();
    await page.waitForFunction(() => document.querySelector('.bkt-bucket.landed'), null, { timeout: 8000 }).catch(() => fail('bucketpick: the ball did not land'));
    const bad = await page.evaluate(() => [...document.querySelectorAll('.bkt-bucket')].filter((e) => !getComputedStyle(e).backgroundImage.includes('pieces/pails.webp') || (e.classList.contains('landed') && !e.classList.contains('won') && getComputedStyle(e).backgroundPositionX !== '33.3333%')).length);
    if (bad) fail(`bucketpick: ${bad} buckets show the wrong pail`);
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/pails.webp'] !== 200) fail(`bucketpick: assets/pieces/pails.webp came back ${page.hits['/assets/pieces/pails.webp']}`);
    if (page.errs.length) fail(`bucketpick: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('bucketpick: the pails');

  // Pick a Suit's four buttons are the porcelain tile renders (css/suittileskin.css); the chosen one is gilt
  {
    const page = await open('picksuit', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/suittileskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('picksuit: css/suittileskin.css did not load'));
    await page.locator('.pr-rank').nth(1).click();
    const state = await page.evaluate(() => [...document.querySelectorAll('.pr-rank')].map((e) => { const s = getComputedStyle(e); return [s.backgroundImage.includes('pieces/suit-tiles.webp'), s.backgroundPositionX, s.backgroundPositionY]; }));
    const want = [['0px', '0px'], ['33.3333%', '100%'], ['66.6667%', '0px'], ['100%', '0px']];
    if (state.length !== 4 || state.some(([img, x, y], i) => !img || x !== want[i][0] || y !== want[i][1])) fail(`picksuit: tiles read ${JSON.stringify(state)}`);
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/suit-tiles.webp'] !== 200) fail(`picksuit: assets/pieces/suit-tiles.webp came back ${page.hits['/assets/pieces/suit-tiles.webp']}`);
    if (page.errs.length) fail(`picksuit: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('picksuit: the suit tiles');

  // Pick a Rank's buttons are blank porcelain tiles and Pick a Color's are lacquer plaques (css/ranktileskin.css); the chosen rank turns gilt
  for (const [route, sheet] of [['pickrank', 'rank-tiles'], ['pickcolor', 'color-plaques']]) {
    const page = await open(route, 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/ranktileskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/ranktileskin.css did not load`));
    await page.locator('.pr-rank').nth(1).click();
    const bad = await page.evaluate((name) => [...document.querySelectorAll('.pr-rank')].filter((e) => !getComputedStyle(e).backgroundImage.includes(`pieces/${name}.webp`)).length, sheet);
    if (bad) fail(`${route}: ${bad} buttons are not the render`);
    const x = await page.locator('.pr-rank').nth(1).evaluate((e) => getComputedStyle(e).backgroundPositionX);
    if (x !== '100%') fail(`${route}: the second button reads ${x}, not its own cell`);
    await page.waitForTimeout(300);
    if (page.hits[`/assets/pieces/${sheet}.webp`] !== 200) fail(`${route}: assets/pieces/${sheet}.webp came back ${page.hits[`/assets/pieces/${sheet}.webp`]}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('pickrank, pickcolor: the tiles and plaques');

  // Bracket's drawn slots are the seed plaques (css/seedcardskin.css): gilt for seed 1, blue for seed 2
  {
    const page = await open('bracket', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/seedcardskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('bracket: css/seedcardskin.css did not load'));
    await page.locator('.game button.chip').first().click();
    await page.locator('.game button:has-text("Deal")').first().click();
    await page.waitForFunction(() => document.querySelectorAll('.br-slot:not(.empty)').length === 8, null, { timeout: 9000 }).catch(() => fail('bracket: the eight slots were not drawn'));
    const bad = await page.evaluate(() => [...document.querySelectorAll('.br-slot:not(.empty)')].filter((e) => { const s = getComputedStyle(e); const want = e.dataset.seed === '1' ? '50%' : e.dataset.seed === '2' ? '100%' : '0px'; return !s.backgroundImage.includes('pieces/seed-cards.webp') || s.backgroundPositionX !== want; }).length);
    if (bad) fail(`bracket: ${bad} slots show the wrong plaque`);
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/seed-cards.webp'] !== 200) fail(`bracket: assets/pieces/seed-cards.webp came back ${page.hits['/assets/pieces/seed-cards.webp']}`);
    if (page.errs.length) fail(`bracket: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('bracket: the seed plaques');

  // The Calm/Wild toggles are lacquer plaques, gilt when chosen, on every game that has them (css/riskskin.css)
  for (const route of ['colorruns', 'headsrow', 'combolock']) {
    const page = await open(route, 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/riskskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/riskskin.css did not load`));
    const read = () => page.evaluate(() => [...document.querySelectorAll('.game button[class*="-riskbtn"]')].map((e) => { const s = getComputedStyle(e); return s.backgroundImage.includes('pieces/toggle-plaques.webp') && s.backgroundPositionX === (e.getAttribute('aria-checked') === 'true' ? '100%' : '0px'); }));
    let state = await read();
    if (state.length < 2 || state.includes(false)) fail(`${route}: toggles read ${JSON.stringify(state)}`);
    await page.locator('.game button[class*="-riskbtn"]').nth(1).click();
    state = await read();
    if (state.includes(false)) fail(`${route}: after choosing the second, toggles read ${JSON.stringify(state)}`);
    await page.waitForTimeout(200);
    if (page.hits['/assets/pieces/toggle-plaques.webp'] !== 200) fail(`${route}: assets/pieces/toggle-plaques.webp came back ${page.hits['/assets/pieces/toggle-plaques.webp']}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('colorruns, headsrow, combolock: the risk toggles');

  // Marble Race's five pick buttons and its racing marbles are the rendered glass cat's eyes (css/marbleskin.css, assets/pieces/cats-eye.webp)
  {
    const page = await open('marbles', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/marbleskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('marbles: css/marbleskin.css did not load'));
    const state = await page.evaluate(() => [...document.querySelectorAll('.mb-pick')].map((e) => { const s = getComputedStyle(e); return s.backgroundImage.includes('pieces/cats-eye.webp') && s.backgroundPositionX; }));
    if (state.join() !== '0px,25%,50%,75%,100%') fail(`marbles: the picks read ${state.join()}`);
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/cats-eye.webp'] !== 200) fail(`marbles: assets/pieces/cats-eye.webp came back ${page.hits['/assets/pieces/cats-eye.webp']}`);
    if (page.errs.length) fail(`marbles: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('marbles: the glass marbles');

  // The dice-face and total buttons are lacquer plaques, gilt when chosen (css/numbtnskin.css)
  for (const route of ['twodice', 'twofaces']) {
    const page = await open(route, 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/numbtnskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/numbtnskin.css did not load`));
    await page.locator('.ck-num').nth(2).click();
    const bad = await page.evaluate(() => [...document.querySelectorAll('.ck-picks > .ck-num')].filter((e) => { const s = getComputedStyle(e); return !s.backgroundImage.includes('pieces/pick-squares.webp') || s.backgroundPositionX !== (e.classList.contains('on') ? '100%' : '0px'); }).length);
    if (bad) fail(`${route}: ${bad} buttons show the wrong plaque`);
    await page.waitForTimeout(200);
    if (page.hits['/assets/pieces/pick-squares.webp'] !== 200) fail(`${route}: assets/pieces/pick-squares.webp came back ${page.hits['/assets/pieces/pick-squares.webp']}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('twodice, twofaces: the number plaques');

  // The pick games' option buttons are lacquer plaques (css/choiceskin.css), each state its own color
  {
    const page = await open('balloonpump', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/choiceskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('balloonpump: css/choiceskin.css did not load'));
    const src = () => page.evaluate(() => [...document.querySelectorAll('.blp-target')].map((e) => getComputedStyle(e).borderImageSource.match(/choice-([a-z]+)\.webp/)?.[1] ?? 'none'));
    let got = await src();
    if (got.length !== 6 || got.some((c) => c !== 'violet')) fail(`balloonpump: the idle plaques read ${got}`);
    await page.locator('.blp-target').first().evaluate((e) => e.classList.add('picked', 'won'));
    got = await src();
    if (got[0] !== 'green') fail(`balloonpump: a winning pick reads ${got[0]}`);
    await page.waitForTimeout(300);
    for (const n of ['violet', 'green']) if (page.hits[`/assets/pieces/choice-${n}.webp`] !== 200) fail(`balloonpump: choice-${n}.webp came back ${page.hits[`/assets/pieces/choice-${n}.webp`]}`);
    if (page.errs.length) fail(`balloonpump: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('balloonpump: the option plaques');

  // Frog Pond's frog, lily pads and bank are renders (css/frogpondskin.css)
  {
    const page = await open('frogpond', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/frogpondskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('frogpond: css/frogpondskin.css did not load'));
    const got = await page.evaluate(() => [getComputedStyle(document.querySelector('.frg-frog')).backgroundImage.includes('pieces/frog.webp'), ...[...document.querySelectorAll('.frg-pad')].map((e) => getComputedStyle(e).backgroundImage.includes('pieces/lilypads.webp'))]);
    if (got.length !== 10 || got.includes(false)) fail(`frogpond: the frog and pads read ${got}`);
    await page.waitForTimeout(300);
    for (const n of ['frog', 'lilypads']) if (page.hits[`/assets/pieces/${n}.webp`] !== 200) fail(`frogpond: ${n}.webp came back ${page.hits[`/assets/pieces/${n}.webp`]}`);
    if (page.errs.length) fail(`frogpond: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('frogpond: the frog and pads');

  // The flip games' tiles are renders (css/fliptileskin.css): a jeweled back face down, with the "?" out of sight
  for (const [route, sel, file] of [['tileflip', '.tf-tile', 'flip-tiles'], ['pairflip', '.pfl-tile', 'flip-back'], ['starpair', 'button.sp-tile', 'flip-back']]) {
    const page = await open(route, 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/fliptileskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/fliptileskin.css did not load`));
    const got = await page.evaluate(([s, f]) => [...document.querySelectorAll(s)].filter((e) => !getComputedStyle(e).backgroundImage.includes(`pieces/${f}.webp`) || getComputedStyle(e.firstElementChild || e).fontSize !== '0px').length, [sel, file]);
    if (got) fail(`${route}: ${got} face-down tiles are not the render`);
    await page.waitForTimeout(300);
    if (page.hits[`/assets/pieces/${file}.webp`] !== 200) fail(`${route}: ${file}.webp came back ${page.hits[`/assets/pieces/${file}.webp`]}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('tileflip, pairflip, starpair: the tile backs');

  // The dice and coin games' bet choices are lacquer plaques (css/pickplaqueskin.css); the chosen one keeps the game's gold
  {
    const page = await open('topdie', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/pickplaqueskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('topdie: css/pickplaqueskin.css did not load'));
    const src = () => page.evaluate(() => [...document.querySelectorAll('.td-pick')].map((e) => (getComputedStyle(e).borderImageSource.includes('choice-violet') ? 'v' : '-')).join(''));
    const idle = await src();
    if (idle.length < 6 || idle.includes('-')) fail(`topdie: the idle plaques read ${idle}`);
    await page.locator('.td-pick').nth(2).click();
    const got = await src();
    if (got[2] !== '-' || got.split('-').length !== 2) fail(`topdie: with one chosen they read ${got}`);
    if (page.errs.length) fail(`topdie: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('topdie: the pick plaques');

  // Dice Race's and Track Pick's lanes are renders (css/racelaneskin.css): walnut, a brass rim, and lacquer rods
  for (const [route, sel] of [['dicerace', '.dr-track'], ['trackpick', '.trk-track']]) {
    const page = await open(route, 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/racelaneskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/racelaneskin.css did not load`));
    const got = await page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => !getComputedStyle(e).backgroundImage.includes('pieces/lane-wood.webp')).length, sel);
    if (got) fail(`${route}: ${got} lanes are not walnut`);
    if (route === 'dicerace' && !(await page.evaluate(() => [...document.querySelectorAll('.dr-fill')].every((e) => getComputedStyle(e).borderImageSource.includes('lane-rod') && getComputedStyle(e).backgroundImage === 'none')))) fail('dicerace: a rod still shows the old fill');
    await page.waitForTimeout(300);
    for (const n of ['lane-wood', 'lane-rim']) if (page.hits[`/assets/pieces/${n}.webp`] !== 200) fail(`${route}: ${n}.webp came back ${page.hits[`/assets/pieces/${n}.webp`]}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('dicerace, trackpick: the racing lanes');

  // The puzzle games' unlit result boxes are lacquer tabs under the lamp skin (css/lampskin.css)
  for (const [route, sel] of [['geartrain', '.gt-band'], ['roombooking', '.rb-band'], ['symmetrygrid', '.sg2-move:not(.yes)'], ['bracket', '.br-bar:not(.meet)']]) {
    const page = await open(route, 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/lampskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/lampskin.css did not load`));
    const got = await page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => !e.classList.contains('on') && !getComputedStyle(e).borderImageSource.includes('choice-iron')).length, sel);
    if (got) fail(`${route}: ${got} unlit boxes are still flat`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('geartrain, roombooking, symmetrygrid, bracket: the lacquer tabs');

  // The mode toggles are lacquer plaques, and one reads as chosen from the first paint (css/pickplaqueskin.css)
  for (const route of ['coinflip', 'mines']) {
    const page = await open(route, 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/pickplaqueskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/pickplaqueskin.css did not load`));
    const got = await page.evaluate(() => [...document.querySelectorAll('.dice-mode')].map((e) => { const s = getComputedStyle(e); return [e.getAttribute('aria-pressed'), s.borderImageSource.includes('choice-violet'), e.classList.contains('on') ? s.backgroundImage.includes('gradient') : s.boxShadow.includes('255, 210, 74')]; }));
    if (got.filter((g) => g[0] === 'true' && g[2]).length !== 1) fail(`${route}: the chosen toggle does not read as chosen (${JSON.stringify(got)})`);
    if (got.some((g) => g[0] !== 'true' && (!g[1] || g[2]))) fail(`${route}: an unchosen toggle is flat or reads as chosen`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('coinflip, mines: the mode toggles');

  // Horse Race's picks are enamel discs, one colour each, and the picked one shows its whole face (css/horsepickskin.css)
  {
    const page = await open('horses', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/horsepickskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('horses: css/horsepickskin.css did not load'));
    const got = await page.evaluate(() => [...document.querySelectorAll('.hr-pick')].map((e) => { const s = getComputedStyle(e); return [s.backgroundImage.includes('horse-picks'), s.backgroundPosition, e.classList.contains('on'), Math.abs(e.offsetWidth - e.offsetHeight)]; }));
    if (got.length !== 6 || got.some((g) => !g[0] || g[3] > 1)) fail(`horses: a pick is flat or not round (${JSON.stringify(got)})`);
    if (new Set(got.map((g) => g[1])).size !== 6) fail('horses: two picks share a disc');
    if (got.filter((g) => g[2] && g[1].endsWith('100%')).length !== 1) fail('horses: the picked disc does not show its face');
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/horse-picks.webp'] !== 200) fail(`horses: horse-picks.webp came back ${page.hits['/assets/pieces/horse-picks.webp']}`);
    if (page.errs.length) fail(`horses: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('horses: the pick discs');

  // Combo Lock's dial buttons are brass keys, an up and a down (css/combokeyskin.css), and they still turn the dials
  {
    const page = await open('combolock', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/combokeyskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('combolock: css/combokeyskin.css did not load'));
    const got = await page.evaluate(() => [...document.querySelectorAll('.clk-step')].map((e) => { const s = getComputedStyle(e); return [s.backgroundImage.includes('combo-keys'), s.backgroundPositionX, e.dataset.d]; }));
    if (got.length !== 6 || got.some((g) => !g[0] || parseInt(g[1], 10) !== (g[2] === '1' ? 0 : 100))) fail(`combolock: a dial button shows the wrong key (${JSON.stringify(got)})`);
    const before = await page.textContent('.clk-digit');
    await page.click('.clk-step[data-i="0"][data-d="1"]');
    if ((await page.textContent('.clk-digit')) === before) fail('combolock: the up key did not turn the dial');
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/combo-keys.webp'] !== 200) fail(`combolock: combo-keys.webp came back ${page.hits['/assets/pieces/combo-keys.webp']}`);
    if (page.errs.length) fail(`combolock: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('combolock: the brass dial keys');

  // Dial Window's sectors are enamel discs, and each state has its own face (css/sectorskin.css)
  {
    const page = await open('dialwindow', 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/sectorskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail('dialwindow: css/sectorskin.css did not load'));
    const got = await page.evaluate(() => { const e = document.querySelector('.dwn-sector'); return ['', 'hot', 'won', 'lost'].map((c) => { e.className = 'dwn-sector ' + c; const s = getComputedStyle(e); return s.backgroundImage.includes('sector-discs') ? s.backgroundPositionX : 'flat'; }); });
    if (got.includes('flat') || new Set(got).size !== 4) fail(`dialwindow: the states do not each have a face (${got})`);
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/sector-discs.webp'] !== 200) fail(`dialwindow: sector-discs.webp came back ${page.hits['/assets/pieces/sector-discs.webp']}`);
    if (page.errs.length) fail(`dialwindow: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('dialwindow: the sector discs');

  // Mirror Maze's mirrors are rendered glass over the game's strokes, the way each one leans (css/mirrorskin.css)
  {
    const page = await open('mirrormaze', 390, 844);
    await page.click('.game button.chip');
    let got = [];
    for (let round = 0; round < 4 && !got.length; round++) {
      await page.locator('.game button.btn-primary').filter({ hasText: 'Deal' }).first().click().catch(() => {});
      await page.waitForFunction(() => document.querySelector('.mm-board.done'), null, { timeout: 9000 }).catch(() => {});
      got = await page.evaluate(() => [...document.querySelectorAll('.mm-cell.has')].map((g) => { const i = g.querySelector('.mm-glass'), l = g.querySelector('.mm-mirror'); return [!!i && i.getAttribute('href').includes(g.dataset.v === '1' ? 'slash' : 'back'), !!l && getComputedStyle(l).stroke === 'rgba(0, 0, 0, 0)', g.querySelectorAll('.mm-glass').length]; }));
    }
    if (!got.length || got.some((g) => !g[0] || !g[1] || g[2] !== 1)) fail(`mirrormaze: a mirror is not the render (${JSON.stringify(got)})`);
    for (const n of ['mirror-slash', 'mirror-back']) if (page.hits[`/assets/pieces/${n}.webp`] && page.hits[`/assets/pieces/${n}.webp`] !== 200) fail(`mirrormaze: ${n}.webp came back ${page.hits[`/assets/pieces/${n}.webp`]}`);
    if (page.errs.length) fail(`mirrormaze: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('mirrormaze: the rendered mirrors');

  // High-Low's calls and Crash's auto cash-out chips are lacquer plaques; the chosen cash-out stays gold (css/pickplaqueskin.css)
  for (const [route, sel] of [['hilo', '.hl-call'], ['crash', '.crash-auto']]) {
    const page = await open(route, 390, 844);
    await page.waitForFunction(() => document.querySelector('link[href="css/pickplaqueskin.css"]')?.sheet, null, { timeout: 5000 }).catch(() => fail(`${route}: css/pickplaqueskin.css did not load`));
    const got = await page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => [e.getAttribute('aria-pressed') === 'true', getComputedStyle(e).borderImageSource.includes('choice-violet')]), sel);
    if (!got.length || got.some(([on, plaque]) => on === plaque)) fail(`${route}: a choice is flat, or the chosen one lost its gold (${JSON.stringify(got)})`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('hilo, crash: the choice plaques');

  // The progress page's achievement medals are renders (css/medalskin.css)
  {
    const page = await open('progress');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.pg-medal')).backgroundImage.includes('pieces/pg-medals.webp'), null, { timeout: 5000 }).catch(() => fail('progress: the achievement medals are not the rendered sheet'));
    if (page.errs.length) fail(`progress: page error ${page.errs[0]}`);
    await page.close();
    ok('progress: rendered medals');
  }

  // Lucky Numbers plays with the rendered balls (css/lotteryskin.css)
  {
    const page = await open('lottery');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.lt-num'), '::before').backgroundImage.includes('pieces/lotto-white.webp'), null, { timeout: 5000 }).catch(() => fail('lottery: the numbers are not rendered balls'));
    await page.waitForTimeout(300);
    if (page.hits['/assets/pieces/lotto-white.webp'] !== 200) fail(`lottery: assets/pieces/lotto-white.webp came back ${page.hits['/assets/pieces/lotto-white.webp']}`);
    if (!(await page.evaluate(() => getComputedStyle(document.querySelector('.lt-draw')).backgroundImage.includes('table/lotto-rail.webp')))) fail('lottery: the draw has no brass rail');
    if (page.hits['/assets/table/lotto-rail-front.webp'] !== 200) fail(`lottery: assets/table/lotto-rail-front.webp came back ${page.hits['/assets/table/lotto-rail-front.webp']}`);
    if (page.errs.length) fail(`lottery: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('lottery: rendered balls on the brass rail');

  // Crash's rocket (js/crash-skin.js, css/crashskin.css): on the pad at rest, flying once the line has points, the fireball when the graph is
  // marked crashed. The line and the mark are written by hand, so the check does not wait for a round.
  for (const route of ['crash', 'crashboost']) {
    const page = await open(route);
    await page.waitForSelector('.crash-rocket[data-state]', { timeout: 5000 }).catch(() => {});
    const seen = await page.evaluate(async () => {
      const r = document.querySelector('.crash-rocket');
      const svg = document.querySelector('.crash-graph');
      if (!r || !svg) return 'no rocket';
      const next = () => new Promise((ok) => setTimeout(ok, 50));
      const out = [r.dataset.state];
      svg.querySelector('.line').setAttribute('d', 'M0 160L150 90L300 20'); await next(); out.push(r.dataset.state);
      svg.classList.add('crashed'); await next(); out.push(r.dataset.state);
      return out.join(',');
    });
    if (seen !== 'ready,flying,crashed') fail(`${route}: the rocket went ${seen}, expected ready,flying,crashed`);
    await page.waitForTimeout(300);
    for (const path of ['/assets/pieces/rocket.webp', '/assets/pieces/flame.webp', '/assets/mines/pieces.webp']) if (page.hits[path] !== 200) fail(`${route}: ${path.slice(1)} came back ${page.hits[path]}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  ok('crash: the rocket waits, flies and blows up with the graph');

  // Craps' puck: OFF at rest, ON while the log holds a point step and no win or lose step, OFF again once the round is decided. The log steps are
  // written by hand here, so the check does not wait for a throw to set a point.
  for (const route of ['craps', 'crapsboost']) {
    const page = await open(route);
    const faces = await page.evaluate(() => {
      const f = document.querySelector('.craps-felt'), log = f.querySelector('.craps-log');
      const face = () => (getComputedStyle(f, '::after').backgroundImage.match(/table\/puck-(on|off)\.webp/) || [])[1] || 'none';
      const step = (kind) => log.append(Object.assign(document.createElement('span'), { className: `craps-step ${kind}`, textContent: kind }));
      const seen = [face()];
      step('point'); seen.push(face());
      step('win'); seen.push(face());
      return seen.join(',');
    });
    await page.waitForTimeout(400);
    if (faces !== 'off,on,off') fail(`${route}: the puck went ${faces}, expected off,on,off`);
    for (const name of ['puck-off', 'puck-on']) if (page.hits[`/assets/table/${name}.webp`] !== 200) fail(`${route}: assets/table/${name}.webp came back ${page.hits[`/assets/table/${name}.webp`]}`);
    await page.close();
  }
  ok('felt: the Craps puck is OFF, ON for a point, OFF after');

  // Craps prints its one bet along the TOP edge, behind the dice, the status line and the roll log (the bottom edge is where the log lands: the first version sat there
  // and collided). The other felts keep the label off (it says BLACKJACK PAYS 3 TO 2).
  for (const route of ['craps', 'crapsboost']) {
    const page = await open(route);
    const r = await page.evaluate(() => {
      const f = document.querySelector('.craps-felt');
      if (!f) return null;
      const b = getComputedStyle(f, '::before');
      const fb = f.getBoundingClientRect();
      return { content: b.content, top: b.top, z: b.zIndex, iso: getComputedStyle(f).isolation, dice: document.querySelector('.craps-dice').getBoundingClientRect().top - fb.top };
    });
    if (!r) fail(`${route}: no .craps-felt`);
    else {
      if (!r.content.includes('PASS LINE')) fail(`${route}: the felt prints no pass line (${r.content})`);
      if (r.top !== '4px' || r.z !== '-1' || r.iso !== 'isolate') fail(`${route}: the legend is not on the back wall behind the contents (${r.top}, z ${r.z}, ${r.iso})`);
      if (r.dice < 26) fail(`${route}: the dice start ${r.dice} px down, too near the legend`);
    }
    await page.close();
  }
  for (const route of ['baccarat', 'baccaratboost', 'dragontiger', 'sicbo']) { // measured 2026-12-15: no room for a legend (8 to 18 px free at the bottom edge, labels or dice along the top)
    const page = await open(route);
    const c = await page.evaluate(() => getComputedStyle(document.querySelector('.felt'), '::before').content);
    if (c !== 'none') fail(`${route}'s felt prints a legend (${c})`);
    await page.close();
  }
  // Three Card Poker prints "DEALER NEEDS QUEEN HIGH" along the bottom edge, behind the contents, with 8 px or more clear of the lowest thing the felt holds, on the base
  // game and the Boost, at three widths, and again after a deal (the cards and the hand names change what is lowest).
  const tcpClear = (page) => page.evaluate(() => {
    const f = document.querySelector('.tcp-felt');
    if (!f) return null;
    const cs = getComputedStyle(f), b = getComputedStyle(f, '::before');
    const fr = f.getBoundingClientRect();
    const zoom = parseFloat(getComputedStyle(f).zoom) || 1;
    const lowest = Math.max(...[...f.querySelectorAll('*')].filter((k) => { const r = k.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(k).visibility !== 'hidden'; }).map((k) => k.getBoundingClientRect().bottom));
    // the legend's box: its bottom is `bottom` px above the padding box's bottom; its height is one line
    const legendBottom = fr.bottom - parseFloat(cs.borderBottomWidth) * zoom - parseFloat(b.bottom) * zoom;
    const legendTop = legendBottom - parseFloat(b.lineHeight === 'normal' ? parseFloat(b.fontSize) * 1.5 : b.lineHeight) * zoom;
    return { content: b.content, z: b.zIndex, iso: cs.isolation, clear: Math.round((legendTop - lowest) * 10) / 10, w: Math.round(fr.width), over: f.scrollWidth - f.clientWidth, legendW: null };
  });
  for (const route of ['threecard', 'threecardboost']) {
    for (const w of [320, 390, 1280]) {
      const page = await open(route, w, w < 600 ? 844 : 900);
      const r = await tcpClear(page);
      if (!r) fail(`${route} at ${w}: no .tcp-felt`);
      else {
        if (!r.content.includes('DEALER NEEDS QUEEN HIGH')) fail(`${route} at ${w}: the felt prints no legend (${r.content})`);
        if (r.z !== '-1' || r.iso !== 'isolate') fail(`${route} at ${w}: the legend is not behind the contents (z ${r.z}, ${r.iso})`);
        if (r.clear < 8) fail(`${route} at ${w}: the legend is ${r.clear} px from the lowest thing on the felt (needs 8)`);
        if (r.over > 0) fail(`${route} at ${w}: the felt scrolls sideways by ${r.over}px`);
      }
      if (w === 390) {
        await page.getByRole('button', { name: 'Deal', exact: true }).click();
        await page.waitForTimeout(2600);
        const d = await tcpClear(page);
        const hint = await page.evaluate(() => (document.querySelector('.tcp-hint')?.textContent || '').trim());
        if (!d) fail(`${route}: no felt after the deal`);
        else if (hint && d.content !== 'none') fail(`${route} after a deal: the legend still prints under the suggestion "${hint.slice(0, 30)}"`);
        else if (!hint && d.clear < 8) fail(`${route} after a deal with no suggestion: the legend is ${d.clear} px from the lowest thing on the felt (needs 8)`);
        else if (!hint) { /* nothing under it, and it clears */ }
        else ok(`${route}: the legend steps aside for the suggestion line`);
      }
      if (page.errs.length) fail(`${route} at ${w}: page error ${page.errs[0]}`);
      await page.close();
    }
  }
  ok('felt: Craps prints its pass line on a rubber back wall at the top edge; Three Card Poker prints its dealer rule at the bottom with 8 px clear; Baccarat, Dragon Tiger and Sic Bo print none');
  if (only) await finish();
  }

  // ---- slot stage ----
  slotStage: {
    if (skip('slotStage')) break slotStage;
  const prints = {};
  for (const [route, box, cell, theme] of SMALL) {
    const page = await open(route);
    const loaded = await sheets(page);
    if (!loaded.includes('slotskin')) fail(`${route}: css/slotskin.css was not loaded (${loaded.join(',') || 'none'})`);
    if (!loaded.includes('slotwin')) fail(`${route}: css/slotwin.css was not loaded`);
    const r = await page.evaluate(([b, c]) => {
      const el = document.querySelector(b);
      if (!el) return null;
      const s = getComputedStyle(el);
      const a = getComputedStyle(el, '::after');
      const f = getComputedStyle(el, '::before');
      const k = c && document.querySelector(c);
      const msg = el.nextElementSibling;
      const ks = k && getComputedStyle(k);
      return {
        theme: getComputedStyle(el.closest('.game')).getPropertyValue('--sk-theme').trim(),
        img: s.backgroundImage, after: a.content, ring: a.borderImageSource, ringW: a.borderImageWidth, ringSlice: a.borderImageSlice, ringRepeat: a.borderImageRepeat, top: a.top, band: getComputedStyle(el.closest('.game')).getPropertyValue('--ring-b').trim(), fx: f.backgroundImage, radius: s.borderTopLeftRadius,
        cell: ks ? ks.boxShadow + '|' + ks.backgroundImage + '|' + ks.borderTopColor : null,
        pill: msg ? getComputedStyle(msg).borderTopColor + '|' + getComputedStyle(msg).boxShadow : null,
      };
    }, [box, cell]);
    if (!r) fail(`${route}: no ${box} on the page`);
    else {
      if (r.theme !== theme) fail(`${route}: wears theme "${r.theme}", expected "${theme}"`);
      if (!r.img || r.img === 'none') fail(`${route}: ${box} paints no backdrop`);
      if (r.img.includes('backdrop-1280')) fail(`${route}: ${box} still paints the Gumdrop candy backdrop`);
      if (!r.img.includes(`slotscenes/${theme}-1000.webp`)) fail(`${route}: ${box} does not paint its rendered scene (${r.img.slice(0, 90)})`);
      if (r.after === 'none' || r.after === 'normal' || !r.ring || r.ring === 'none') fail(`${route}: ${box} has no frame (${r.after}, ${(r.ring || '').slice(0, 60)})`);
      if (r.ring.includes('rgb(255, 79, 163) 0px, rgb(255, 79, 163) 10px')) fail(`${route}: ${box} still has the candy-cane frame`);
      for (const p of frameProblems(r, theme)) fail(`${route}: ${p}`);
      if (cell) {
        // the plate: a modeled picture behind each cell (tools/assets/slot-plates.py), its bevel in the picture, so no inset shadow is left on the cell
        const [shadow, bg] = r.cell.split('|');
        if (!bg.includes(`slotscenes/plate-${theme}.webp`)) fail(`${route}: ${cell} has no ${theme} plate (${bg.slice(0, 70)})`);
        if (/inset/.test(shadow)) fail(`${route}: ${cell} still has an inset shadow over the plate (${shadow.slice(0, 70)})`);
        if (page.hits[`/assets/slotscenes/plate-${theme}.webp`] !== 200) fail(`${route}: the plate picture came back ${page.hits[`/assets/slotscenes/plate-${theme}.webp`]}`);
        // the lit plate (slot-plates.py --win): fetched with the page (a zero-size layer on the cell), and a cell that paid (`win-cell`) shows it, not the plain one
        if (page.hits[`/assets/slotscenes/plate-${theme}-win.webp`] !== 200) fail(`${route}: the lit plate was not fetched with the page (${page.hits[`/assets/slotscenes/plate-${theme}-win.webp`]})`);
        const lit = await page.evaluate((c) => {
          const el = document.querySelector(c); if (!el) return 'no cell';
          const was = el.classList.contains('win-cell'); el.classList.add('win-cell');
          const bg = getComputedStyle(el).backgroundImage; if (!was) el.classList.remove('win-cell');
          return bg;
        }, cell);
        if (!lit.includes(`slotscenes/plate-${theme}-win.webp`) || lit.includes(`slotscenes/plate-${theme}.webp`)) fail(`${route}: a cell that paid does not show the lit plate (${lit.slice(0, 90)})`);
      }
      if (page.hits[`/assets/slotscenes/frame-${theme}.webp`] !== 200) fail(`${route}: the frame picture came back ${page.hits[`/assets/slotscenes/frame-${theme}.webp`]}`);
      if (r.fx === 'none') fail(`${route}: ${box} has no light effect`);
      if (cell && (r.cell || '').includes('rgb(194, 48, 124)')) fail(`${route}: ${cell} still has the candy plum lip`);
      prints[route] = [r.img, r.ring, r.fx, r.cell, r.pill, r.radius].join('##');
    }
    // a win: the game sets `win` on the status line after the reels, and the stage must answer with its glow (the adjacency is the contract)
    const pulse = await page.evaluate(([b]) => {
      const el = document.querySelector(b); const msg = el && el.nextElementSibling;
      if (!msg || !msg.classList.contains('dice-message')) return 'the status line does not follow the reels';
      const before = getComputedStyle(el).animationName;
      msg.className = 'dice-message win';
      const after = getComputedStyle(el).animationName;
      return before === 'none' && after === 'sk-win' ? 'ok' : `animation ${before} -> ${after}`;
    }, [box]);
    if (pulse !== 'ok') fail(`${route}: the win pulse (${pulse})`);
    if (page.hits[`/assets/slotscenes/${theme}-1000.webp`] !== 200) fail(`${route}: the scene picture came back ${page.hits[`/assets/slotscenes/${theme}-1000.webp`]}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
    const narrow = await open(route, 320, 700);
    const sw = await narrow.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (sw > 0) fail(`${route}: scrolls sideways by ${sw}px at 320`);
    await narrow.close();
  }
  {
    // diversity: the nine base games all look different; a Boost looks like its base
    const base = SMALL.filter(([route]) => !route.endsWith('boost')).map(([route]) => route);
    const seen = {};
    for (const route of base) { const k = prints[route]; if (!k) continue; if (seen[k]) fail(`${route} and ${seen[k]} have the same stage (diversity is the point)`); seen[k] = route; }
    // each part on its own too: no two games share a backdrop, a frame, a light effect or a cell plate
    for (const part of [0, 1, 2, 3]) {
      const bag = {};
      for (const route of base) { const v = (prints[route] || '').split('##')[part]; if (bag[v]) fail(`${route} and ${bag[v]} share the stage's ${['backdrop', 'frame', 'light effect', 'cell plate'][part]}`); bag[v] = route; }
    }
    if (prints.tripleboost !== prints.triple) fail('tripleboost does not look like triple');
  }
  ok(`slot stage: ${SMALL.length} routes checked (the 320 px width of each, a win, and that the nine differ)`);
  if (only) await finish();
  }

  // ---- the marquee chase and the frame control ----
  marquee: {
    if (skip('marquee')) break marquee;
    const seenSources = async (page) => {
      const seen = new Set();
      for (let i = 0; i < 26; i++) {
        seen.add(await page.evaluate(() => getComputedStyle(document.querySelector('.tr-reels'), '::after').borderImageSource.replace(/^url\("?|"?\)$/g, '').replace(/^.*\//, '')));
        await page.waitForTimeout(100);
      }
      return [...seen];
    };
    const page = await open('triple');
    const moving = await seenSources(page);
    if (!(moving.includes('frame-vegas.webp') && moving.includes('frame-vegas-b.webp'))) fail(`triple: the bulbs do not chase (saw ${moving.join(', ')})`);
    if (page.hits['/assets/slotscenes/frame-vegas-b.webp'] !== 200) fail(`triple: the second marquee picture came back ${page.hits['/assets/slotscenes/frame-vegas-b.webp']}`);
    // control: with the stage sheet off, the frame check must see it
    const bare = await page.evaluate(() => {
      document.querySelector('link[rel="stylesheet"][href="css/slotskin.css"]').disabled = true;
      const a = getComputedStyle(document.querySelector('.tr-reels'), '::after');
      return { ring: a.borderImageSource, ringW: a.borderImageWidth, ringSlice: a.borderImageSlice, ringRepeat: a.borderImageRepeat, top: a.top, band: '' };
    });
    if (frameProblems(bare, 'vegas').length < 3) fail('control: the frame check does not notice that the stage sheet is off');
    await page.close();
    const still = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    await still.goto(`http://localhost:${port}/#/triple`);
    await still.waitForTimeout(1800);
    const quiet = await seenSources(still);
    if (quiet.length !== 1 || quiet[0] !== 'frame-vegas.webp') fail(`triple, reduced motion: the frame moves (saw ${quiet.join(', ')})`);
    await still.close();
    ok(`marquee: the bulbs chase between two pictures (${moving.length} seen), stand still with reduced motion, and the control sees a bare stage`);
    if (only) await finish();
  }

  // ---- Cluster Pop's gems ----
  clusterPop: {
    if (skip('clusterPop')) break clusterPop;
    const page = await open('clusterpop');
    await page.locator('button.btn-primary').first().click();
    await page.waitForTimeout(3200);
    const cells = await page.evaluate(() => [...document.querySelectorAll('.cp-cell')].map((c) => {
      const m = /\bc([0-4])\b/.exec(c.className);
      const s = getComputedStyle(c);
      return { n: m ? +m[1] : -1, bg: s.backgroundImage, color: s.color, glyph: c.textContent };
    }).filter((c) => c.n >= 0));
    if (cells.length < 5) fail(`clusterpop: only ${cells.length} gems after a deal`);
    for (const c of cells) {
      if (!c.bg.includes(`slotscenes/tile-forge-${c.n}.webp`)) fail(`clusterpop: gem c${c.n} is not on its tile (${c.bg.slice(0, 70)})`);
      if (c.color !== 'rgba(0, 0, 0, 0)') fail(`clusterpop: gem c${c.n} still shows its glyph "${c.glyph}" (${c.color})`);
      if (page.hits[`/assets/slotscenes/tile-forge-${c.n}.webp`] !== 200) fail(`clusterpop: tile ${c.n} came back ${page.hits[`/assets/slotscenes/tile-forge-${c.n}.webp`]}`);
    }
    if (page.errs.length) fail(`clusterpop: page error ${page.errs[0]}`);
    await page.close();
    ok(`cluster pop: ${cells.length} gems on their forged tiles, glyphs hidden`);
    if (only) await finish();
  }

  // ---- symbols: each world draws the games' symbols in its own material (js/sym-skin.js, tools/assets/slot-syms.py) ----
  symbols: {
    if (skip('symbols')) break symbols;
  const symProblems = (imgs, theme, hits) => {
    const out = [];
    if (imgs.length < 1) out.push('no symbol pictures after a spin');
    for (const i of imgs) {
      const want = `assets/slotscenes/sym-${theme}-${i.alt}.webp`;
      if (i.src !== want) out.push(`${i.alt} is "${i.src}", expected ${want}`);
      else if (!i.w) out.push(`${i.alt} did not load`);
      else if (hits[`/${want}`] !== 200) out.push(`${i.alt} came back ${hits[`/${want}`]}`);
    }
    return out;
  };
  const readSyms = (page) => page.evaluate(() => [...document.querySelectorAll('.game img[alt]')].map((i) => ({ alt: i.getAttribute('alt'), src: i.getAttribute('src'), w: i.naturalWidth })));
  // press Spin until the settled reels show a symbol: a spin can land on blank cells only (the pictures also come and go while the reels turn), and a click before
  // the game is ready does nothing, so wait for each spin to settle, read, and spin again when nothing is drawn
  const spinForSymbols = async (page) => {
    let imgs = [];
    for (let k = 0; k < 10 && !imgs.length; k++) {
      await page.locator('.game button.btn-primary').first().click({ timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(2600);
      imgs = await readSyms(page);
    }
    return imgs;
  };
  for (const [route, , , theme] of SMALL.filter((r) => r[3] !== 'forge')) {
    const page = await open(route);
    const imgs = await spinForSymbols(page);
    for (const p of symProblems(imgs, theme, page.hits)) fail(`${route}: symbols: ${p}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
    ok(`${route}: ${imgs.length} symbols drawn in the ${theme} world`);
  }
  {
    // the roll: a symbol drawn in a reel cell drops in (sk-land), and not with reduced motion
    for (const [reduced, want] of [[false, 'sk-land'], [true, 'none']]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
      const page = await ctx.newPage();
      await page.goto(`http://localhost:${port}/#/triple`);
      await page.waitForTimeout(1800);
      const imgs = await spinForSymbols(page);
      const anim = await page.evaluate(() => { const i = document.querySelector('.game img[alt]'); return i ? getComputedStyle(i).animationName : 'no picture'; });
      if (!imgs.length || anim !== want) fail(`triple${reduced ? ' (reduced motion)' : ''}: a symbol's animation is "${anim}", expected "${want}"`);
      else ok(`triple${reduced ? ' (reduced motion)' : ''}: a symbol drops in with ${want}`);
      // the title sign's glint: a pseudo-element animation, off with reduced motion
      const glint = await page.evaluate(() => { const g = document.querySelector('.game .sk-sign'); return g ? getComputedStyle(g, '::after').animationName : 'no sign'; });
      const wantGlint = reduced ? 'none' : 'sk-sign-glint';
      if (glint !== wantGlint) fail(`triple${reduced ? ' (reduced motion)' : ''}: the sign's glint is "${glint}", expected "${wantGlint}"`);
      else ok(`triple${reduced ? ' (reduced motion)' : ''}: the sign's glint is ${wantGlint}`);
      await ctx.close();
    }
  }
  {
    // control: with the swap script blocked the symbols stay flat, and the same check must say so
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.route('**/js/sym-skin.js', (r) => r.abort());
    const page = await ctx.newPage();
    page.hits = {};
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    await page.goto(`http://localhost:${port}/#/triple`);
    await page.waitForTimeout(1500);
    const bad = symProblems(await spinForSymbols(page), 'vegas', page.hits);
    if (bad.length < 1) fail('control: the symbols check found no problem with the swap blocked');
    else ok(`control: ${bad.length} symbol problems seen with the swap blocked`);
    await ctx.close();
  }
  if (only) await finish();
  }

  // ---- signs: each world hangs its modeled title sign above the reels (js/sym-skin.js, tools/assets/slot-signs.py) ----
  signs: {
    if (skip('signs')) break signs;
  const signProblems = (r, route, theme, hits) => {
    const out = [];
    if (r.count !== 1) return [`${r.count} signs, expected 1`];
    const want = `assets/slotscenes/sign-${theme}.webp`;
    if (r.src !== want) out.push(`the sign is "${r.src}", expected ${want}`);
    if (!r.next) out.push('the sign is not just above the reels');
    if (hits[`/${want}`] !== 200) out.push(`the sign came back ${hits[`/${want}`]}`);
    if (r.hidden !== 'true' || r.tag !== 'DIV') out.push('the sign is not decorative (an aria-hidden box)');
    const wantTag = /boost$/.test(route) ? 1 : 0;
    if (r.tag2 !== wantTag) out.push(`${r.tag2} BOOST plaques, expected ${wantTag}`);
    if (r.width < 180 || r.width > 364) out.push(`the sign is ${r.width} px wide`); // 240 px on a phone, up to 360 on a wide screen
    return out;
  };
  const readSign = (page, sel) => page.evaluate((box) => {
    const all = [...document.querySelectorAll('.game .sk-sign')];
    const i = all[0];
    const m = i && /url\("?(?:https?:\/\/[^/]+\/)?([^")]+)"?\)/.exec(getComputedStyle(i).backgroundImage);
    return { count: all.length, src: m && m[1], next: !!(i && i.nextElementSibling && i.nextElementSibling.matches(box)), tag: i && i.tagName,
      hidden: i && i.getAttribute('aria-hidden'), width: i ? Math.round(i.getBoundingClientRect().width) : 0, tag2: i ? i.querySelectorAll('.sk-boost').length : 0 };
  }, sel);
  for (const [route, sel, , theme] of SMALL) {
    const page = await open(route);
    await page.waitForTimeout(1200);
    for (const p of signProblems(await readSign(page, sel), route, theme, page.hits)) fail(`${route}: sign: ${p}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
    ok(`${route}: the ${theme} sign hangs above the reels`);
  }
  {
    // control: with the script blocked there is no sign, and the same check must say so
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.route('**/js/sym-skin.js', (r) => r.abort());
    const page = await ctx.newPage();
    page.hits = {};
    await page.goto(`http://localhost:${port}/#/triple`);
    await page.waitForTimeout(1500);
    const bad = signProblems(await readSign(page, '.tr-reels'), 'triple', 'vegas', page.hits);
    if (bad.length < 1) fail('control: the sign check found no problem with the script blocked');
    else ok('control: no sign with the script blocked, as the check says');
    await ctx.close();
  }
  if (only) await finish();
  }

  // ---- the lobby: each small slot's card wears its world's own cover (js/slot-covers.js, tools/assets/slot-covers.py) ----
  lobbySlots: {
    if (skip('lobbySlots')) break lobbySlots;
    const WORLD_OF = { triple: 'vegas', tripleboost: 'vegas', nudge: 'neon', nudgeboost: 'neon', wildtriple: 'royal', wildtripleboost: 'royal', bellbonus: 'saloon', bellbonusboost: 'saloon',
      stardouble: 'cosmos', stardoubleboost: 'cosmos', tworeel: 'deepsea', tworeelboost: 'deepsea', lucky5: 'emerald', lucky5boost: 'emerald', cherryscatter: 'blossom',
      cherryscatterboost: 'blossom', clusterpop: 'forge', clusterpopboost: 'forge' };
    const page = await open('', 1280, 900);
    const seen = new Set();
    let drawn = 0;
    for (const [id, world] of Object.entries(WORLD_OF)) {
      // the shelves draw a card's picture when it scrolls near, so bring the card into view first
      const card = page.locator(`a.tile[href="#/${id}"]`).first();
      if (!(await card.count())) { fail(`lobby: ${id} has no card`); continue; }
      await card.scrollIntoViewIfNeeded();
      await page.waitForFunction((i) => { const a = document.querySelector(`a.tile[href="#/${i}"]`); const m = a && a.querySelector('.art-world img'); return m && m.complete; }, id, { timeout: 6000 }).catch(() => {}); // the first card with this link is the one measured below (a shelf card comes before the tile)
      const r = await card.evaluate((a) => { const i = a.querySelector('.art-world img'); return i ? { src: i.getAttribute('src'), w: i.naturalWidth, cls: a.querySelector('.art').className } : null; });
      if (!r || r.src !== `assets/slotscenes/cover-${world}.webp`) fail(`lobby: ${id} shows ${r && r.src}, expected cover-${world}.webp`);
      else if (!r.w) fail(`lobby: ${id}'s cover did not load`);
      else { drawn++; seen.add(r.src); }
      if (/boost$/.test(id) && r && !r.cls.includes('art-boost')) fail(`lobby: ${id} is a Boost and its art lacks art-boost`);
    }
    if (seen.size !== 9) fail(`lobby: ${seen.size} different covers across the nine worlds, expected 9`);
    const other = await page.evaluate(() => ({ gdf: !!document.querySelector('a[href="#/gumdropfalls"] .art-gumdropfalls'), crash: document.querySelector('a[href="#/crash"] .art') }));
    if (!other.gdf) fail('lobby: Gumdrop Falls lost its own card art');
    if (!other.crash || /art-world|art-dice-cover/.test(other.crash.className)) fail('lobby: Crash should keep its own card art');
    if (page.errs.length) fail(`lobby: page error ${page.errs[0]}`);
    await page.close();
    ok(`lobby: ${drawn} small-slot cards wear their world's cover (${seen.size} different)`);
    if (only) await finish();
  }
  // ---- the lobby: each dice game's card shows its rendered cover (js/slot-covers.js, tools/assets/dice-cover-scenes.py) ----
  lobbyDice: {
    if (skip('lobbyDice')) break lobbyDice;
    const page = await open('', 1280, 900);
    const DICE = await page.evaluate(async () => (await import('/js/slot-covers.js')).DICE_COVERS); // every dice cover the lobby lists, not a copy of the list
    const seen = new Set();
    let n = 0;
    const ids = await page.evaluate((base) => base.flatMap((b) => [b, b + 'boost']).filter((i) => document.querySelector(`a.tile[href="#/${i}"]`)), DICE);
    for (const id of ids) {
      const base = id.replace(/boost$/, '');
      const card = page.locator(`a.tile[href="#/${id}"]`).first();
      await card.scrollIntoViewIfNeeded();
      await page.waitForFunction((i) => { const a = document.querySelector(`a.tile[href="#/${i}"]`); const m = a && a.querySelector('.art-dice-cover img'); return m && m.complete; }, id, { timeout: 6000 }).catch(() => {}); // the first card with this link is the one measured below (a shelf card comes before the tile)
      const r = await card.evaluate((a) => { const i = a.querySelector('.art-dice-cover img'); return i ? { src: i.getAttribute('src'), w: i.naturalWidth, cls: a.querySelector('.art').className } : null; });
      if (!r || r.src !== `assets/dice/cover-${base}.webp`) fail(`lobby: ${id} shows ${r && r.src}, expected cover-${base}.webp`);
      else if (!r.w) fail(`lobby: ${id}'s dice cover did not load`);
      else { n++; seen.add(r.src); }
      if (/boost$/.test(id) && r && !r.cls.includes('art-boost')) fail(`lobby: ${id} is a Boost and its art lacks art-boost`);
    }
    if (seen.size !== DICE.length) fail(`lobby: ${seen.size} different dice covers, expected ${DICE.length}`);
    if (page.errs.length) fail(`lobby: page error ${page.errs[0]}`);
    await page.close();
    ok(`lobby: ${n} dice cards (${seen.size} games and their Boosts) show a rendered cover`);
    if (only) await finish();
  }
  // ---- the lobby: each coin game's card shows its rendered cover (js/slot-covers.js, tools/assets/coin-cover-scenes.py) ----
  lobbyCoins: {
    if (skip('lobbyCoins')) break lobbyCoins;
    const page = await open('', 1280, 900);
    const COINS = await page.evaluate(async () => (await import('/js/slot-covers.js')).COIN_COVERS);
    const seen = new Set();
    let n = 0;
    for (const base of COINS) {
      for (const id of [base, base + 'boost']) {
        const card = page.locator(`a.tile[href="#/${id}"]`).first();
        if (!(await card.count())) { if (id === base) fail(`lobby: ${id} has no card`); continue; } // a game with no Boost has no second card
        if (!(await card.isVisible())) { // a tile the lobby does not draw has no cover to read; scrolling to it waits forever
          if (id === base) fail(`lobby: ${id} is not drawn, so it has no cover to read`); else console.log(`note ${id} is not drawn in the lobby`);
          continue;
        }
        await card.scrollIntoViewIfNeeded();
        await page.waitForFunction((i) => { const a = document.querySelector(`a.tile[href="#/${i}"]`); const m = a && a.querySelector('.art-coin-cover img'); return m && m.complete; }, id, { timeout: 6000 }).catch(() => {});
        const r = await card.evaluate((a) => { const i = a.querySelector('.art-coin-cover img'); return i ? { src: i.getAttribute('src'), w: i.naturalWidth, cls: a.querySelector('.art').className } : null; });
        if (!r || r.src !== `assets/coins/cover-${base}.webp`) fail(`lobby: ${id} shows ${r && r.src}, expected assets/coins/cover-${base}.webp`);
        else if (!r.w) fail(`lobby: ${id}'s coin cover did not load`);
        else { n++; seen.add(r.src); }
        if (/boost$/.test(id) && r && !r.cls.includes('art-boost')) fail(`lobby: ${id} is a Boost and its art lacks art-boost`);
      }
    }
    if (seen.size !== COINS.length) fail(`lobby: ${seen.size} different coin covers, expected ${COINS.length}`);
    if (page.errs.length) fail(`lobby: page error ${page.errs[0]}`);
    await page.close();
    ok(`lobby: ${n} coin cards (${seen.size} games and their Boosts) show a rendered cover`);
    if (only) await finish();
  }
  // ---- the lobby: the table and card games show the game in play (js/slot-covers.js, tools/assets/blackjack-cover.cjs, tools/assets/flagship-covers.py) ----
  lobbyTable: {
    if (skip('lobbyTable')) break lobbyTable;
    const SINS = ['pride', 'greed', 'wrath', 'envy', 'sloth', 'gluttony', 'lust']; // the seven sin machines have no Boosts
    const page = await open('', 1280, 900);
    const TABLE = await page.evaluate(async () => (await import('/js/slot-covers.js')).TABLE_COVERS); // every table, card and puzzle cover the lobby lists
    let n = 0;
    for (const [base, want] of Object.entries(TABLE)) {
      for (const id of SINS.includes(base) ? [base] : [base, base + 'boost']) {
        const card = page.locator(`a.tile[href="#/${id}"]`).first();
        if (!(await card.count())) { if (id === base) fail(`lobby: ${id} has no card`); continue; } // a game with no Boost has no second card
        if (!(await card.isVisible())) { // a tile the lobby does not draw has no cover to read; scrolling to it waits forever
          if (id === base) fail(`lobby: ${id} is not drawn, so it has no cover to read`); else console.log(`note ${id} is not drawn in the lobby`);
          continue;
        }
        await card.scrollIntoViewIfNeeded();
        await page.waitForFunction((i) => { const a = document.querySelector(`a.tile[href="#/${i}"]`); const m = a && a.querySelector('.art-table-cover img'); return m && m.complete; }, id, { timeout: 6000 }).catch(() => {}); // the first card with this link is the one measured below (a shelf card comes before the tile)
        const r = await card.evaluate((a) => { const i = a.querySelector('.art-table-cover img'); return i ? { src: i.getAttribute('src'), w: i.naturalWidth, cls: a.querySelector('.art').className } : null; });
        if (!r || r.src !== want) fail(`lobby: ${id} shows ${r && r.src}, expected ${want}`);
        else if (!r.w) fail(`lobby: ${id}'s cover did not load`);
        else if (/boost$/.test(id) && !r.cls.includes('art-boost')) fail(`lobby: ${id} is a Boost and its art lacks art-boost`);
        else n++;
      }
    }
    if (page.errs.length) fail(`lobby: page error ${page.errs[0]}`);
    await page.close();
    ok(`lobby: ${n} table and card cards show their game in play`);
    if (only) await finish();
  }

  // ---- win screen ----
  async function banner(page) {
    return page.evaluate(async () => {
      const m = await import('/js/fx.js');
      m.winBanner('BIG WIN', 12500);
      await new Promise((r) => setTimeout(r, 400));
      const amt = document.querySelector('.bw-amount');
      const inner = document.querySelector('.bw-inner');
      const title = document.querySelector('.bw-title');
      if (!amt || !inner || !title) return null;
      const s = getComputedStyle(amt);
      const bw = document.querySelector('.bw');
      return {
        theme: getComputedStyle(document.body).getPropertyValue('--w-theme').trim(),
        radius: parseFloat(s.borderTopLeftRadius), img: s.backgroundImage,
        orn: getComputedStyle(inner, '::after').backgroundImage, ornContent: getComputedStyle(inner, '::after').content,
        word: getComputedStyle(title).backgroundImage, screen: getComputedStyle(bw).backgroundImage, font: getComputedStyle(title).fontFamily,
      };
    });
  }
  winScreen: {
    if (skip('winScreen')) break winScreen;
  const worlds = {};
  for (const [route, theme] of WIN_SCREEN) {
    const page = await open(route);
    const loaded = await sheets(page);
    if (!loaded.includes('slotwin')) fail(`${route}: css/slotwin.css was not loaded`);
    const b = await banner(page);
    if (!b) fail(`${route}: the win banner did not open`);
    else {
      if (b.theme !== theme) fail(`${route}: the win screen wears "${b.theme}", expected "${theme}"`);
      if (!(b.radius > 0 && b.img.includes('linear-gradient'))) fail(`${route}: the win amount is not on a plaque (radius ${b.radius}, ${b.img.slice(0, 50)})`);
      if (b.ornContent === 'none' || b.ornContent === 'normal' || !b.orn.includes(`slotscenes/orn-${theme}-660.webp`)) fail(`${route}: the win screen has no rendered ornaments (${b.ornContent}, ${b.orn.slice(0, 80)})`);
      if (page.hits[`/assets/slotscenes/orn-${theme}-660.webp`] !== 200) fail(`${route}: the ornament picture came back ${page.hits[`/assets/slotscenes/orn-${theme}-660.webp`]}`);
      if (b.orn.includes('goldstar') || b.word.includes('255, 79, 163')) fail(`${route}: the win screen is still the candy one`);
      if (SCENE_WORLDS.includes(theme) && !b.screen.includes(`slotscenes/${theme}-1000.webp`)) fail(`${route}: the win screen does not carry the game's scene (${b.screen.slice(0, 90)})`);
      worlds[theme] = [b.word, b.orn, b.screen, b.img].join('##');
    }
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    await page.close();
  }
  {
    const names = Object.keys(worlds);
    for (const part of [0, 1, 2, 3]) {
      const bag = {};
      for (const n of names) { const v = worlds[n].split('##')[part]; if (bag[v]) fail(`the ${n} and ${bag[v]} win screens share a ${['word', 'ornament', 'screen', 'plaque'][part]}`); bag[v] = n; }
    }
    if (names.length !== 12) fail(`expected twelve win-screen worlds, measured ${names.length}`);
  }
  ok(`win screen: ${WIN_SCREEN.length} slot routes checked, ${Object.keys(worlds).length} worlds, all different`);
  if (only) await finish();
  }

  // ---- roulette ----
  async function wheel() {
    // Lucky Wheel: walnut stage, brass pointer, walnut pay table (css/wheelstage.css). The old triangle sat 9 to 11 px left of the hub: keep it centered.
    for (const w of [320, 390, 1280]) {
      const page = await open('wheel', w, w > 600 ? 900 : 780);
      const loaded = await sheets(page);
      if (!loaded.includes('wheelstage')) fail(`wheel at ${w}: css/wheelstage.css was not loaded (${loaded.join(',') || 'none'})`);
      const r = await page.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const scr = q('.wheel-screen'), stage = q('.wheel-stage'), ptr = q('.wheel-pointer'), pan = q('.dice-panel'), td = q('.wheel-table td');
        if (!scr || !stage || !ptr || !pan || !td) return null;
        const sb = stage.getBoundingClientRect(), pb = ptr.getBoundingClientRect();
        const ss = getComputedStyle(scr), ps = getComputedStyle(ptr), ds = getComputedStyle(pan), ts = getComputedStyle(td);
        return {
          screen: ss.backgroundImage, frame: ss.boxShadow, pointer: ps.backgroundImage, panel: ds.backgroundImage, line: ts.borderBottomColor,
          off: (pb.left + pb.width / 2) - (sb.left + sb.width / 2), tipDepth: pb.bottom - sb.top, w: pb.width, h: pb.height,
          halo: getComputedStyle(stage, '::before').backgroundImage, over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      if (!r) { fail(`wheel at ${w}: no .wheel-screen, .wheel-stage, .wheel-pointer, .dice-panel or table cell on the page`); await page.close(); continue; }
      if (!r.screen.includes('roulette/stage.webp')) fail(`wheel at ${w}: the stage does not paint the walnut (${r.screen.slice(0, 80)})`);
      if (!r.frame.includes('rgba(255, 214, 120')) fail(`wheel at ${w}: the stage has no brass frame (${r.frame.slice(0, 80)})`);
      if (!r.panel.includes('roulette/stage.webp')) fail(`wheel at ${w}: the pay table's panel is not walnut (${r.panel.slice(0, 80)})`);
      if (!r.line.includes('217, 178, 90')) fail(`wheel at ${w}: the pay table's row lines are not brass (${r.line})`);
      if (!r.pointer.includes('wheel/pointer.webp')) fail(`wheel at ${w}: the pointer is not the modeled one (${r.pointer.slice(0, 70)})`);
      if (Math.abs(r.off) > 1) fail(`wheel at ${w}: the pointer is ${r.off.toFixed(1)} px off the hub's center line`);
      if (r.tipDepth < 24 || r.tipDepth > 40) fail(`wheel at ${w}: the pointer's tip rests ${r.tipDepth.toFixed(1)} px into the stage, not on the rim (24 to 40)`);
      if (r.w < 24 || r.h < 36) fail(`wheel at ${w}: the pointer is ${r.w} by ${r.h} px, too small to see`);
      if (!r.halo.includes('radial-gradient')) fail(`wheel at ${w}: no halo around the rim (${r.halo.slice(0, 60)})`);
      if (r.over > 0) fail(`wheel at ${w} scrolls sideways by ${r.over} px`);
      if (page.hits['/assets/wheel/pointer.webp'] !== 200) fail(`wheel at ${w}: assets/wheel/pointer.webp came back ${page.hits['/assets/wheel/pointer.webp']}`);
      if (page.errs.length) fail(`wheel at ${w}: page error ${page.errs[0]}`);
      await page.close();
    }
    for (const route of ['dice', 'roulette']) {
      const page = await open(route);
      if ((await sheets(page)).includes('wheelstage')) fail(`${route} loaded css/wheelstage.css: only Lucky Wheel should pay for it`);
      await page.close();
    }
    ok('wheel: the walnut stage, the centered brass pointer, the halo and the walnut pay table on Lucky Wheel');
  }

  async function keno() {
    // Keno's numbers are glossy lottery balls (css/kenoballs.css): one sheet, four frames, one per state.
    const FRAME = { plain: '0px', pick: '33.3333%', hit: '66.6667%', miss: '100%' };
    const lum = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    for (const route of ['keno', 'kenoboost']) {
      const page = await open(route, 390, 844);
      const loaded = await sheets(page);
      if (!loaded.includes('kenoballs')) fail(`${route}: css/kenoballs.css was not loaded (${loaded.join(',') || 'none'})`);
      const r = await page.evaluate(() => {
        const cell = document.querySelector('.kn-cell');
        if (!cell) return null;
        // a cell's background transitions and a hit pops: read the settled look and the layout width, not a frame of either
        const quiet = document.createElement('style');
        quiet.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }';
        document.head.appendChild(quiet);
        const states = { plain: 'kn-cell', pick: 'kn-cell pick', hit: 'kn-cell pick drawn hit', miss: 'kn-cell drawn miss' };
        const out = { cells: document.querySelectorAll('.kn-cell').length, size: cell.offsetWidth, states: {} };
        for (const [k, cls] of Object.entries(states)) {
          cell.className = cls;
          const cs = getComputedStyle(cell);
          out.states[k] = { pos: cs.backgroundPositionX + ' ' + cs.backgroundPositionY, size: cs.backgroundSize, img: cs.backgroundImage, radius: cs.borderRadius, color: cs.color, w: cell.offsetWidth };
        }
        cell.className = 'kn-cell';
        const ball = document.createElement('span');
        ball.className = 'kn-ball hit';
        ball.textContent = '7';
        cell.parentNode.appendChild(ball);
        const bs = getComputedStyle(ball);
        out.ball = { pos: bs.backgroundPositionX, img: bs.backgroundImage, color: bs.color };
        ball.remove();
        return out;
      });
      if (!r) { fail(`${route}: no .kn-cell on the page`); await page.close(); continue; }
      if (r.cells !== 80) fail(`${route}: ${r.cells} cells, not 80`);
      for (const [k, v] of Object.entries(r.states)) {
        if (!v.img.includes('keno/balls.webp')) fail(`${route}: a ${k} cell does not paint the ball sheet (${v.img.slice(0, 70)})`);
        if (v.pos.split(' ')[0] !== FRAME[k]) fail(`${route}: a ${k} cell shows frame ${v.pos}, not ${FRAME[k]}`);
        if (v.radius !== '50%') fail(`${route}: a ${k} cell is not round (${v.radius})`);
        if (lum(v.color) > 0.12) fail(`${route}: a ${k} cell's numeral ${v.color} is too light for the white disc`);
        if (Math.abs(v.w - r.size) > 0.5) fail(`${route}: a ${k} cell is ${v.w}px wide, not ${r.size}px (the skin must not resize the grid)`);
      }
      if (!r.ball.img.includes('keno/balls.webp') || r.ball.pos !== '66.6667%') fail(`${route}: a drawn ball in the row under the board is not the emerald ball (${r.ball.pos})`);
      if (page.hits['/assets/keno/balls.webp'] !== 200) fail(`${route}: assets/keno/balls.webp came back ${page.hits['/assets/keno/balls.webp']}`);
      if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
      await page.close();
    }
    for (const w of [320, 390]) {
      const page = await open('keno', w, 780);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) fail(`keno at ${w} px scrolls sideways by ${over} px`);
      await page.close();
    }
    const dice = await open('dice');
    if ((await sheets(dice)).includes('kenoballs')) fail('dice loaded css/kenoballs.css: only Keno should pay for it');
    await dice.close();
    ok('keno: the lottery-ball sheet, its four state frames, dark numerals and unchanged cell size on Keno and its Boost');
  }

  async function roulette() {
    for (const route of ['roulette', 'rouletteboost']) {
      const page = await open(route);
      const loaded = await sheets(page);
      if (!loaded.includes('roulettestage')) fail(`${route}: css/roulettestage.css was not loaded (${loaded.join(',') || 'none'})`);
      const r = await page.evaluate(() => {
        const top = document.querySelector('.rl-top');
        const w = document.querySelector('.wheel-wrap');
        if (!top || !w) return null;
        const ts = getComputedStyle(top);
        const pool = getComputedStyle(w, '::before');
        const puck = document.querySelector('.rl-result');
        const idle = getComputedStyle(puck).backgroundImage;
        const colors = {};
        for (const c of ['red', 'black', 'green']) {
          puck.className = 'rl-result ' + c;
          const cs = getComputedStyle(puck);
          colors[c] = [cs.backgroundColor, cs.backgroundImage];
        }
        puck.className = 'rl-result';
        const grid = document.querySelector('.rt-grid');
        const gs = grid && getComputedStyle(grid);
        return { grid: gs ? [gs.backgroundImage, gs.borderTopWidth, gs.boxShadow] : null, img: ts.backgroundImage, shadow: ts.boxShadow, is3d: w.classList.contains('is3d'), poolDisplay: pool.display, poolShadow: pool.boxShadow, poolImg: pool.backgroundImage, idle, colors };
      });
      if (!r) { fail(`${route}: no .rl-top or .wheel-wrap on the page`); await page.close(); continue; }
      if (!r.grid) fail(`${route}: no .rt-grid (the betting board) on the page`);
      else {
        if (!r.grid[0].includes('roulette/bowl.webp') || !r.grid[0].includes('felt-fibers.webp')) fail(`${route}: the betting board does not paint the walnut rail and the woven felt (${r.grid[0].slice(0, 90)})`);
        if (!r.grid[2].includes('rgba(255, 214, 120')) fail(`${route}: the betting board has no brass piping (${r.grid[2].slice(0, 80)})`);
        if (r.grid[1] !== '8px') fail(`${route}: the board's rail is ${r.grid[1]} wide, not the 8 px app.css gives it (the skin must not move it)`);
      }
      if (!r.img.includes('roulette/stage.webp')) fail(`${route}: the stage does not paint the walnut (${r.img.slice(0, 90)})`);
      if (!r.shadow.includes('rgba(255, 214, 120')) fail(`${route}: the stage has no brass frame (${r.shadow.slice(0, 80)})`);
      if (page.hits['/assets/roulette/stage.webp'] !== 200) fail(`${route}: assets/roulette/stage.webp came back ${page.hits['/assets/roulette/stage.webp']}`);
      if (r.is3d) {
        if (r.poolDisplay !== 'block' || !r.poolImg.includes('closest-side')) fail(`${route}: no pool of light under the wheel (${r.poolDisplay}, ${r.poolImg.slice(0, 60)})`);
        if (r.poolShadow !== 'none') fail(`${route}: the pool still throws the old ring's shadow (${r.poolShadow.slice(0, 60)})`);
        if (page.hits['/assets/roulette/bowl.webp'] !== 200) fail(`${route}: assets/roulette/bowl.webp came back ${page.hits['/assets/roulette/bowl.webp']}`);
      } else ok(`${route}: no WebGL here, so the wheel's own checks were skipped`);
      if (!r.idle.includes('radial-gradient')) fail(`${route}: the idle result puck is not walnut (${r.idle.slice(0, 60)})`);
      const want = { red: 'rgb(193, 32, 47)', black: 'rgb(20, 18, 28)', green: 'rgb(14, 138, 74)' };
      for (const c of Object.keys(want)) if (r.colors[c][0] !== want[c] || r.colors[c][1] !== 'none') fail(`${route}: a ${c} puck lost its color (${r.colors[c].join(' / ').slice(0, 90)})`);
      if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
      await page.close();
    }
    // the pool of light is wider than the stage: on a phone it must be clipped, or the page scrolls sideways
    for (const w of [320, 390]) {
      const page = await open('roulette', w, 780);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) fail(`roulette at ${w} px scrolls sideways by ${over} px`);
      await page.close();
    }
    ok('roulette: the walnut stage, the pool of light, the bowl grain and the puck colors on Roulette and its Boost');

  }
  roulette: {
    if (skip('roulette')) break roulette;
    await roulette();
    if (only) await finish();
  }
  keno: {
    if (skip('keno')) break keno;
    await keno();
    if (only) await finish();
  }
  wheel: {
    if (skip('wheel')) break wheel;
    await wheel();
    if (only) await finish();
  }

  // ---- negative ----
  negative: {
    if (skip('negative')) break negative;
    const page = await open('dice');
    const loaded = await sheets(page);
    if (loaded.includes('roulettestage')) fail('dice loaded the roulette sheet');
    if (loaded.includes('slotskin') || loaded.includes('slotwin')) fail(`dice loaded a slot sheet (${loaded.join(',')})`);
    const b = await banner(page);
    if (!b || b.radius >= 50 || b.img.includes('linear-gradient')) fail(`dice: the win banner changed (${JSON.stringify(b)})`);
    await page.close();
    for (const route of ['plinko', 'gumdropfalls']) {
      const p = await open(route);
      const l = await sheets(p);
      const wrong = route === 'plinko' ? l : l.filter((n) => n !== 'feltskin');
      if (wrong.length) fail(`${route} loaded ${wrong.join(',')}`);
      await p.close();
    }
    ok('negative: dice, plinko and gumdropfalls load only what they should');
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\nFAILED: ${failures.length}` : '\nstage-skin: ok');
  process.exit(failures.length ? 1 : 0);
});
