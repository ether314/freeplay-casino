// Plays Gumdrop Falls in a headless browser and checks the money and the show.
//   0. The loading moment, in its own page with the sweets' pictures held back 1.5 s and one of them lost: the grid waits out of sight
//      behind a loader, SPIN, Space, Buy and Auto spins wait with it, and the reveal comes whole and without waiting for the lost picture.
//   1. A bought free-spins round with a fixed seed: the amount the screen pays must equal the amount the rules (gumdropfalls-math.js)
//      pay for the same seed, and the free-spins counter, the start card, a bomb's multiplier and the win screen must all have shown.
//      The valley's dusk picture must have faded in for the free spins (and its files must load) and out again after them.
//      The win screen's word must be jelly letters (a filled copy over each letter's outline) in four or more candy colors.
//      On a desktop-sized stage the counter must be the tall card (the words on three lines over a number of 60 px or more).
//      At desktop sizes the win list beside the grid must be a striped candy panel whose rows are white-rimmed pills that rest on a pile
//      at the list's foot, the newest on top, none over the top edge. With --motion, a win that lands on a full pile must make the
//      rows under it fall one place, not jump (try --width 1280 --height 700, where the list holds two rows).
//   2. Twelve paid spins and one ante spin: every round's balance change is its pay minus its stake, and the WIN field shows the pay.
//      The ante card's white words must stand at 4.5 to 1 or more against its filling, switched off and switched on.
//      Between them, Auto spins: the site's Turbo and Auto controls and the Auto spins dialog wear the game's candy style, the card fits
//      a 390 by 844 screen (and any window 640 px or wider from 520 px tall) without scrolling with every control 44 px or more, a short run's rounds add up and end on Stop, and the
//      bet, ante and buy controls are free again afterwards.
//   3. A balance under the stake (B1.50 against a B5.00 bet): the status line names the cost, the balance and the bet that fits, the
//      minus button is pointed out, and nothing is played.
//   In a desktop window (1180 px or wider, 720 px or taller) it first opens the Paytable: the rules must sit beside the nine rows of
//   pays, all in view without scrolling. On a phone (480 px wide or under) it opens the Paytable at the highest bet instead: nine
//   pictures shown, each row's three pays on one line 8 px or more apart, no sideways scroll, the table's roles present.
//   Before the bought round it opens the Buy card at the opening bet, which the opening balance cannot cover (the card must offer the bet
//   that fits, not the purchase), then the Buy free spins dialog at the lowest bet: the candy card fits the screen without scrolling, both buttons sit inside
//   it on one row, and Escape closes it without a round and puts focus back on the Buy button.
// It exits 1 on any failure or page error. About 40 seconds (the rounds run under reduced motion).
//   With --motion it also measures the pace of the show (wait, count, burst, multiplier flight) against the reference clip's, over two
//   seeded bought rounds pooled (about four minutes in all), and fails if a figure has fewer than four samples.
//   It then sets each sound beside the picture it belongs to (a column's thud and its landing, a lollipop's chime, the pop and the
//   burst, a bomb's bang, its number's swish and tick, and every other sound against the frame that follows it) and fails if a
//   median is more than 35 ms from its picture.
// Usage: node tools/playtest/gumdropfalls.cjs [--boost] [--width 390 --height 844] [--motion] [--video DIR] [--shots DIR] [--seed N]
//   --boost plays Gumdrop Falls Boost (the route gumdropfallsboost) against the 102% paytable, BOOST_MODEL
//   --motion   plays two seeded bought rounds at full speed with the animations on (about four minutes in all)
//   --video    records the page to DIR (with --motion, this is the film to check the movement against)
//   --shots    with --motion: writes a screenshot of each stage of the show to DIR (cascade, bomb, win screen ...)
//   --log      with --motion: writes the time of each sound the bought round asked for (ms since the page loaded) to FILE as JSON, to
//              find a moment in the film
//   --seed     plays this seed for the bought round, not the first one that has bombs, extra spins and a win of 150x to 600x
//   --seed2    with --motion: plays this seed for the second bought round, not the first one that has three extra-spins cards, three
//              spins with bombs and at least 18 spins that pay nothing (a quick round: about 90 seconds)
//   --one-seed with --motion: plays only the first bought round (a shorter film); the pace figures then rest on fewer samples
//   --sync-control with --motion: starts every fall 120 ms late, so each landing comes 120 ms after its thud; the run passes only if the
//              "sounds against the pictures" step reports the thuds and the landing chimes, and nothing else
//   --auto-control gives the first Auto run a round that ends it by its own rule (a win of 10 times the bet); the run passes only if
//              the auto-spins step notes that, starts another run and ends that one with Stop
//   --turbo    with --motion: switches Turbo on for the bought rounds, so every animation and wait runs at 0.55 of its length. The pace
//              figures are then printed and not judged (their bands are the reference clip's, at full speed); the "sounds against
//              the pictures" step is judged as at full speed, since a sound belongs with its picture at any speed
// Without --motion or --video the run also opens the game at 1280 by 720, 1920 by 1080 and 2560 by 1440 ("large windows"): the first
// keeps the site's 1004 px column, the other two grow past it without passing the fold or the window's sides.
// The "sounds against the pictures" step is judged only where nine frames in ten come within 25 ms of the last (see the step).
const http = require('http'), fs = require('fs'), path = require('path'), url = require('url');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const arg = (name, dflt) => { const i = process.argv.indexOf('--' + name); return i < 0 ? dflt : process.argv[i + 1]; };
const flag = (name) => process.argv.includes('--' + name);
const W = +arg('width', 390), H = +arg('height', 844), MOTION = flag('motion'), VIDEO = arg('video', null), SHOTS = arg('shots', null);
const LOG = arg('log', null);
const SYNC_CONTROL = flag('sync-control');
const AUTO_CONTROL = flag('auto-control');
const TURBO = MOTION && flag('turbo'); // the bought rounds at Turbo speed (0.55 of every wait and animation)
const SECOND = MOTION && !flag('one-seed'); // a second bought round at full speed, for the pace figures
const BOOST = flag('boost'), ROUTE = BOOST ? 'gumdropfallsboost' : 'gumdropfalls';

// A seeded stand-in for crypto.getRandomValues, the same text in the page and here, so the page's round can be replayed in Node.
const STUB = `(() => {
  let a = 0, on = false;
  const next = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
  const real = crypto.getRandomValues.bind(crypto);
  globalThis.__gdfSeed = (s) => { a = s | 0; on = true; };
  globalThis.__gdfUnseed = () => { on = false; };
  crypto.getRandomValues = (buf) => { if (!on) return real(buf); for (let i = 0; i < buf.length; i++) buf[i] = next(); return buf; };
})()`;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const fails = [];
const check = (ok, what) => { if (!ok) fails.push(what); return ok; };

(async () => {
  // the rules, in Node, with the same seeded numbers the page will get
  (0, eval)(STUB);
  const M = await import(url.pathToFileURL(path.join(ROOT, 'js/games/gumdropfalls-math.js')).href);
  const { randInt } = await import(url.pathToFileURL(path.join(ROOT, 'js/rng.js')).href);
  const replay = (seed) => { globalThis.__gdfSeed(seed); const r = M.playRound(randInt, { buy: true }, true, BOOST ? M.BOOST_MODEL : M.MODEL); globalThis.__gdfUnseed(); return r; };
  let seed = arg('seed', null) === null ? 0 : +arg('seed');
  let want = seed ? replay(seed) : null;
  for (let s = 1; !want && s < 200000; s++) {
    const r = replay(s);
    const bombsUsed = r.free.filter((f) => f.multiplier > 1).length;
    if (r.win >= 15000 && r.win <= 60000 && bombsUsed >= 2 && r.free.some((f) => f.added) && r.free.length <= 16 && r.free.some((f) => f.steps.length >= 2)) { seed = s; want = r; }
  }
  if (!want) { console.log('no seed found for the bought round'); process.exit(1); }
  // --auto-control: a paid round that pays 10 times the bet or more with no free spins, which ends an Auto run by its own rule
  let autoSeed = 0;
  if (AUTO_CONTROL) {
    for (let sd = 1; !autoSeed && sd < 200000; sd++) {
      globalThis.__gdfSeed(sd);
      const r = M.playRound(randInt, { ante: false, buy: false }, true, BOOST ? M.BOOST_MODEL : M.MODEL);
      globalThis.__gdfUnseed();
      if (r.win >= 1000 && !r.triggered) autoSeed = sd;
    }
    if (!autoSeed) { console.log('no seed found for the Auto control'); process.exit(1); }
  }
  // the second round (full speed only): one with three extra-spins cards, so the two card figures have four samples with the first round's
  // one, and mostly spins that pay nothing, so it is quick
  let seed2 = 0, want2 = null;
  if (SECOND) {
    seed2 = arg('seed2', null) === null ? 0 : +arg('seed2');
    want2 = seed2 ? replay(seed2) : null;
    for (let s = 1; !want2 && s < 200000; s++) {
      if (s === seed) continue;
      const r = replay(s);
      if (r.free.filter((f) => f.added).length >= 3 && r.free.length <= 25 && r.free.filter((f) => f.multiplier > 1).length >= 3 && r.free.filter((f) => !f.steps.length).length >= 18 && r.win >= 10000 && r.win <= 70000) { seed2 = s; want2 = r; }
    }
    if (!want2) { console.log('no seed found for the second bought round'); process.exit(1); }
  }
  const MIN_BET = 100; // the lowest bet, in units (B1.00)
  const expected = Math.round((MIN_BET * want.win) / 100);
  console.log(`bought round, seed ${seed}: the rules pay ${want.win / 100}x the bet in ${want.free.length} free spins (${want.free.filter((f) => f.multiplier > 1).length} with bombs, ${want.free.filter((f) => f.added).length} adding spins)`);
  if (SECOND) console.log(`second bought round, seed ${seed2}: the rules pay ${want2.win / 100}x the bet in ${want2.free.length} free spins (${want2.free.filter((f) => f.multiplier > 1).length} with bombs, ${want2.free.filter((f) => f.added).length} adding spins)`);

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const errors = [];
  try {
    // ---- 0. the loading moment: with the sweets' pictures 1.5 s away the grid waits out of sight behind a loader, SPIN, Space and Buy
    //         wait with it, and the reveal holds every picture that could arrive; one picture that never arrives does not lock the game ----
    {
      const slow = await browser.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce' });
      await slow.addInitScript(() => { window.__gdfRounds = []; });
      const p = await slow.newPage();
      p.on('pageerror', (e) => errors.push('slow load: ' + e.message));
      let lost = '';
      await p.route('**/assets/gumdropfalls/sym/**', async (route) => {
        const file = route.request().url().split('/').pop();
        if (/^pear-/.test(file)) { lost = file; return route.abort(); } // one sweet's picture never arrives
        await new Promise((r) => setTimeout(r, 1500));
        return route.continue();
      });
      const failsBefore = fails.length;
      await p.goto(base + '#/' + ROUTE, { waitUntil: 'commit' });
      await p.waitForSelector('.gdf-stage', { timeout: 15000 });
      await p.waitForTimeout(700);
      const during = await p.evaluate(() => {
        const st = document.querySelector('.gdf-stage'), ld = st.querySelector('.gdf-loader');
        return { loading: st.classList.contains('loading'), cells: getComputedStyle(st.querySelector('.gdf-cells')).visibility, loader: !!ld && +getComputedStyle(ld).opacity > 0.9, text: ld ? ld.textContent : '', spin: st.querySelector('.gdf-spin').disabled, buy: st.querySelector('.gdf-buy').disabled, auto: st.querySelector('.pm-auto').disabled };
      });
      check(during.loading && during.cells === 'hidden', `with the pictures still on their way the grid's sweets are ${during.cells} (stage loading: ${during.loading})`);
      check(during.loader && /Unwrapping the sweets/.test(during.text), `no loader is shown while the pictures are on their way ("${during.text}")`);
      check(during.spin && during.buy && during.auto, `while the pictures are on their way SPIN is ${during.spin ? 'off' : 'live'}, Buy is ${during.buy ? 'off' : 'live'} and Auto spins is ${during.auto ? 'off' : 'live'}`);
      await p.keyboard.press('Space');
      await p.waitForTimeout(200);
      check((await p.evaluate(() => window.__gdfRounds.length)) === 0, 'Space played a round before the sweets had arrived');
      const t0 = Date.now();
      await p.waitForFunction(() => !document.querySelector('.gdf-stage').classList.contains('loading'), null, { timeout: 12000 }).catch(() => fails.push('the grid was never revealed (12 s)'));
      const took = Date.now() - t0;
      // the pictures are counted at the reveal itself; the sweets' visibility a moment later (under reduced motion the site gives every
      // change a 0.01 ms transition, so the same instant still reads "hidden")
      const missing = await p.evaluate(() => [...document.querySelectorAll('.gdf-stage .gdf-cells img')].filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => (i.currentSrc || i.src).split('/').pop()));
      await p.waitForTimeout(120);
      const after = await p.evaluate(() => {
        const st = document.querySelector('.gdf-stage');
        return { missing: [], loader: !!st.querySelector('.gdf-loader'), spin: st.querySelector('.gdf-spin').disabled, auto: st.querySelector('.pm-auto').disabled, cells: getComputedStyle(st.querySelector('.gdf-cells')).visibility };
      });
      after.missing = missing;
      check(after.missing.every((f) => /^pear-/.test(f)), `at the reveal these pictures had not arrived: ${after.missing.join(', ')}`);
      check(!after.loader && !after.spin && !after.auto && after.cells === 'visible', `after the reveal: loader ${after.loader ? 'still shown' : 'gone'}, SPIN ${after.spin ? 'off' : 'live'}, Auto spins ${after.auto ? 'off' : 'live'}, sweets ${after.cells}`);
      check(took < 6000, `the lost picture (${lost}) held the grid back ${took} ms: the reveal waited for the 8 s limit`);
      if (fails.length === failsBefore) console.log(`loading moment: grid out of sight, loader shown and SPIN, Space, Buy and Auto spins waiting while the pictures were held back 1.5 s; revealed whole when they came, with ${lost || 'no picture'} lost`);
      await slow.close();
    }
    // ---- 0b. a large window: the site's game column is 1004 px wide, which left the game at half a 1920 by 1080 window's width with
    //          a 729 px grid. From 1200 by 880 the game grows past that column as far as the window's height allows (never past the
    //          fold, the window's sides or 1640 px), and from 1500 by 1000 its cards, bar and SPIN grow with it. A 1280 by 720
    //          window keeps the column; there the banner and the pay line sit on the frame's edges so the grid has their room. Skipped with --motion and --video, which play a round and need the time. ----
    if (!MOTION && !VIDEO) {
      const failsBefore = fails.length, seen = [];
      for (const [w, h] of [[1280, 720], [1366, 650], [1280, 620], [1920, 1080], [2560, 1440]]) {
        const big = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
        const p = await big.newPage();
        p.on('pageerror', (e) => errors.push(`${w} by ${h}: ` + e.message));
        await p.goto(base + '#/' + ROUTE, { waitUntil: 'load' });
        await p.waitForFunction(() => document.querySelectorAll('.gdf-sym').length === 30 && !document.querySelector('.gdf-stage').classList.contains('loading'), null, { timeout: 15000 });
        await p.waitForTimeout(400);
        const m = await p.evaluate(() => {
          const box = (sel) => document.querySelector(sel).getBoundingClientRect();
          const st = box('.gdf-stage'), gr = box('.gdf-grid'), sp = box('.gdf-spin'), bar = box('.gdf-bar'), img = document.querySelector('.gdf-sym img'), ib = img.getBoundingClientRect();
          const note = document.querySelector('.gdf-opt-note'), nl = note ? Math.round(note.getBoundingClientRect().height / parseFloat(getComputedStyle(note).lineHeight)) : 0;
          const fr = box('.gdf-frame'), bn = box('.gdf-banner'), ln = box('.gdf-line');
          return { lapTop: Math.round((bn.bottom - fr.top) * 10) / 10, overTop: Math.round((bn.bottom - gr.top) * 10) / 10, lapBottom: Math.round((fr.bottom - ln.top) * 10) / 10, overBottom: Math.round((gr.bottom - ln.top) * 10) / 10, spinClear: sp.left >= fr.right || sp.top >= fr.bottom, stage: Math.round(st.width), left: Math.round(st.left), right: Math.round(innerWidth - st.right), bottom: Math.round(st.bottom), grid: Math.round(gr.width), spin: Math.round(sp.width), spinBottom: Math.round(sp.bottom), bar: Math.round(bar.height), stageH: Math.round(st.height), drawn: Math.round(ib.width), natural: img.naturalWidth, sideways: document.documentElement.scrollWidth - innerWidth, note: nl };
        });
        seen.push(`${w} by ${h}: stage ${m.stage} px, grid ${m.grid} px, SPIN ${m.spin} px`);
        check(m.sideways <= 0, `at ${w} by ${h} the page scrolls sideways by ${m.sideways} px`);
        check(m.left >= 32 && m.right >= 32 && Math.abs(m.left - m.right) <= 2, `at ${w} by ${h} the stage sits ${m.left} px from the left edge and ${m.right} px from the right`);
        check(m.natural >= m.drawn, `at ${w} by ${h} a sweet is drawn ${m.drawn} px wide from a ${m.natural} px picture`);
        // the win banner sits on the frame's top edge and the pay line on its bottom edge (the reference clip's banner does): each over
        // the candy-cane tube, neither over a sweet, and SPIN stays clear of the frame's corner
        check(m.lapTop >= 10 && m.lapTop <= 18 && m.overTop <= 1.5, `at ${w} by ${h} the banner is ${m.lapTop} px over the frame's top and ${m.overTop} px over the grid (10 to 18 over the frame, none over the grid)`);
        check(m.lapBottom >= 8 && m.lapBottom <= 16 && m.overBottom <= 1.5, `at ${w} by ${h} the pay line is ${m.lapBottom} px over the frame's foot and ${m.overBottom} px over the grid (8 to 16 over the frame, none over the grid)`);
        check(m.spinClear, `at ${w} by ${h} SPIN stands over the frame's corner`);
        if (h < 880) {
          check(m.stage <= 1004, `at ${w} by ${h} the stage is ${m.stage} px wide: a window this short keeps the site's 1004 px column`);
          // 498 px until 2026-12-13, when the banner and the line moved onto the frame's edges and gave their 42 px to the grid
          // a laptop's browser window (a 1366 by 768 screen shows about 650 px of page): the left column set the stage's height, so the stage and SPIN
          // ended 33 px below the fold at 650 and 63 at 620. From 2026-12-14 a window of 620 to 699 px has a smaller column, and both are in view.
          if (h < 700) check(m.bottom <= h && m.spinBottom <= h, `at ${w} by ${h} the stage ends at ${m.bottom} px and SPIN at ${m.spinBottom} px: below the fold`);
          check(m.grid >= (h < 700 ? 420 : 540), `at ${w} by ${h} the grid is ${m.grid} px wide (${h < 700 ? 420 : 540} or more is expected)`);
        }
        else {
          check(m.stage > 1004 && m.stage <= 1640, `at ${w} by ${h} the stage is ${m.stage} px wide (more than the 1004 px column and at most 1640 are expected)`);
          check(m.bottom <= h && m.spinBottom <= h, `at ${w} by ${h} the stage ends at ${m.bottom} px and SPIN at ${m.spinBottom} px: below the fold`);
          check(m.grid / w >= 0.45, `at ${w} by ${h} the grid is ${m.grid} px, ${Math.round(100 * m.grid / w)}% of the window's width (45% or more is expected)`);
          check(m.spin >= 108, `at ${w} by ${h} SPIN is ${m.spin} px wide: it did not grow with the game`);
          check(m.bar / m.stageH >= 0.1, `at ${w} by ${h} the bar is ${m.bar} px of a ${m.stageH} px stage (a tenth or more is expected)`);
          check(m.note <= 1, `at ${w} by ${h} the ante card's note takes ${m.note} lines`);
        }
        await big.close();
      }
      if (fails.length === failsBefore) console.log('large windows: ' + seen.join('; ') + '; no sideways scroll, nothing below the fold, every sweet drawn from a picture at least its size');
    }
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: MOTION ? 'no-preference' : 'reduce', ...(VIDEO ? { recordVideo: { dir: VIDEO, size: { width: W, height: H } } } : {}) });
    await context.addInitScript(STUB);
    // The sounds against the pictures: every animation the show starts on a symbol or on a bomb's flying number is noted with the time
    // the page's clock gives its start (the frame it is first drawn in), and where in it the moment a sound belongs to falls: a fall's
    // first contact with its place, a burst's first frame, the number's growing and its flight. `late` is the control (--sync-control).
    await context.addInitScript(({ late, cols }) => {
      window.__gdfAnims = [];
      window.__gdfSfx = [];
      // the time of every frame, to know whether the machine kept up (see "the sounds against the pictures")
      window.__gdfFrames = [];
      const frame = (ts) => { window.__gdfFrames.push(ts); requestAnimationFrame(frame); };
      requestAnimationFrame(frame);
      // the win screen's stars pop in with a CSS animation (the class "in"), not element.animate: noted when each one starts
      document.addEventListener('animationstart', (e) => {
        if (e.animationName !== 'gdf-star-in') return;
        const a = e.target.getAnimations().find((x) => x.animationName === 'gdf-star-in');
        window.__gdfAnims.push({ kind: 'star', called: performance.now(), own: 0, delay: 0, duration: 300, contact: 0, col: -1, sym: -1, start: a && a.startTime !== null ? a.startTime : e.timeStamp });
      }, true);
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (kf, opts) {
        let kind = null;
        const first = Array.isArray(kf) && kf[0] && typeof kf[0].transform === 'string' ? kf[0].transform : '';
        if (this.classList.contains('gdf-sym')) kind = kf.length === 5 && first.startsWith('translateY(-') ? 'fall' : first.startsWith('scale(1.12)') ? 'burst' : null;
        else if (this.classList.contains('gdf-fly') && Array.isArray(kf)) kind = kf.length === 3 ? 'fly' : 'grow';
        const own = (opts && opts.delay) || 0; // the delay the game asked for
        if (kind === 'fall' && late) opts = { ...opts, delay: own + late };
        const anim = animate.call(this, kf, opts);
        if (kind) {
          const rec = { kind, called: performance.now(), own, delay: (opts && opts.delay) || 0, duration: opts.duration, contact: kind === 'fall' ? kf[1].offset : 0, col: Math.round((parseFloat(this.style.left) * cols) / 100), sym: Number(this.dataset.kind), start: null };
          window.__gdfAnims.push(rec);
          anim.ready.then(() => { rec.start = anim.startTime; }, () => {});
        }
        return anim;
      };
    }, { late: SYNC_CONTROL ? 120 : 0, cols: M.COLS });
    await context.addInitScript(() => {
      window.__gdfRounds = [];
      window.__sfxLog = [];
      // when new symbols enter the grid (a drop or a refill), for the timings: one entry per burst of additions
      window.__gdfAdds = [];
      new MutationObserver((list) => {
        if (!list.some((m) => [...m.addedNodes].some((n) => n.classList && n.classList.contains('gdf-sym')))) return;
        const t = performance.now();
        if (!window.__gdfAdds.length || t - window.__gdfAdds[window.__gdfAdds.length - 1] > 120) window.__gdfAdds.push(t);
      }).observe(document, { childList: true, subtree: true });
      // the WIN meter under the grid against the win screen's plaque, at every frame a spin's win screen is up (the round's total
      // screen, which has a line under its plaque, is left out: the meter already shows the total then)
      window.__gdfMeter = [];
      let screenId = 0;
      let wasUp = false;
      const money = (t) => Number(t.replace(/[^0-9.]/g, ''));
      const watch = () => {
        const big = document.querySelector('.gdf-overlay.big:not([hidden]) .gdf-big');
        if (big && !wasUp) screenId++;
        wasUp = !!big;
        if (big && !big.querySelector('.gdf-big-sub')) {
          const plaque = big.querySelector('.gdf-big-amount');
          const meter = document.querySelector('.gdf-win-val');
          if (plaque && meter) window.__gdfMeter.push({ id: screenId, t: performance.now(), plaque: money(plaque.textContent), meter: money(meter.textContent) });
        }
        requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
      // what the show put on screen, sampled as it runs
      window.__gdfSeen = {};
      const marks = { spins: '.gdf-spins:not([hidden])', intro: '.gdf-overlay.intro:not([hidden])', extra: '.gdf-overlay.extra:not([hidden])', big: '.gdf-overlay.big:not([hidden])', boom: '.gdf-bomb.boom', fly: '.gdf-fly', winning: '.gdf-stage.winning', log: '.gdf-log-row', float: '.gdf-float', win: '.gdf-sym.win' };
      setInterval(() => { for (const [k, sel] of Object.entries(marks)) if (!window.__gdfSeen[k] && document.querySelector(sel)) window.__gdfSeen[k] = performance.now(); }, 40);
      // the win screen's word, read the first time a win screen is up: how many letters it has, how many carry the jelly filling
      // (a gradient on the copy drawn over the letter's outline), how many colors they use, and whether each still has its outline
      window.__gdfWord = null;
      setInterval(() => {
        if (window.__gdfWord) return;
        const letters = [...document.querySelectorAll('.gdf-overlay.big:not([hidden]) .gdf-big-letter')];
        if (!letters.length) return;
        window.__gdfWord = {
          letters: letters.length,
          jelly: letters.filter((el) => { const cs = getComputedStyle(el, '::after'); return /gradient/.test(cs.backgroundImage) && cs.content !== 'none' && cs.content.replace(/"/g, '') === el.textContent; }).length,
          colors: new Set(letters.map((el) => getComputedStyle(el).color)).size,
          outlined: letters.filter((el) => parseFloat(getComputedStyle(el).webkitTextStrokeWidth) > 2).length,
        };
      }, 60);
      // the free-spins counter, measured once it has come to rest: how many lines its words take, the number's size, and whether the
      // words and the number sit inside the card with the number under the words (the tall card of a desktop-sized stage)
      window.__gdfCounter = null;
      setInterval(() => {
        if (window.__gdfCounter) return;
        const card = document.querySelector('.gdf-spins:not([hidden])');
        if (!card || card.getAnimations().some((an) => an.playState === 'running')) return;
        const words = card.querySelector('span'), num = card.querySelector('.gdf-spins-n'), cs = getComputedStyle(words);
        const c = card.getBoundingClientRect(), w = words.getBoundingClientRect(), n = num.getBoundingClientRect();
        const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
        window.__gdfCounter = {
          lines: Math.round(w.height / lh), size: parseFloat(getComputedStyle(num).fontSize),
          tall: matchMedia('(min-height: 760px)').matches && document.querySelector('.gdf-stage').clientWidth >= 900,
          inside: w.left >= c.left - 0.5 && w.right <= c.right + 0.5 && w.top >= c.top - 0.5 && n.top >= w.bottom - 8 && n.bottom <= c.bottom + 0.5,
        };
      }, 60);
      // the win list beside the grid (hidden at phone sizes): the most rows it held, and how often a pile at rest was not standing on the
      // list's floor, a row was over its top edge, or a new row did not go on top of the pile
      window.__gdfLog = { shown: false, top: 0, loose: 0, out: 0, order: 0, full: 0, fell: 0, watching: false, rim: '', pill: '' };
      setInterval(() => {
        const L = window.__gdfLog, log = document.querySelector('.gdf-log');
        if (!log || getComputedStyle(log).display === 'none') return;
        L.shown = true;
        L.rim = getComputedStyle(log).backgroundImage;
        const rows = [...log.querySelectorAll('.gdf-log-row:not(.out)')];
        L.top = Math.max(L.top, rows.length);
        // each new row must be put in as the list's first child, on top of the pile (read from the change itself, not from samples:
        // under reduced motion a clear and three new wins can fall between two samples)
        if (!L.watching) {
          L.watching = true;
          new MutationObserver((list) => {
            const added = [];
            let gone = 0;
            for (const m of list) {
              for (const n of m.addedNodes) if (n.nodeType === 1) { added.push(n); if (m.previousSibling !== null) L.order++; }
              gone += m.removedNodes.length;
            }
            // a win put on a full pile: the oldest row leaves (taken out at once, or on its way out through the floor), and the
            // rows that stay must fall the place it leaves (a running fall), not jump to it
            const stay = [...log.querySelectorAll('.gdf-log-row:not(.out)')].filter((r) => !added.includes(r));
            if (added.length && stay.length && (gone || log.querySelector('.gdf-log-row.out'))) {
              L.full++;
              if (stay.every((r) => r.getAnimations().some((an) => an.id === 'gdf-log-fall'))) L.fell++;
            }
          }).observe(log, { childList: true });
        }
        if (!rows.length || rows.some((r) => r.getAnimations().some((an) => an.playState === 'running'))) { L.wasLoose = L.wasOut = false; return; }
        const cs = getComputedStyle(rows[0]);
        L.pill = `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor} / ${parseFloat(cs.borderTopLeftRadius) >= rows[0].offsetHeight / 2 ? 'pill' : 'square'}`;
        const box = log.getBoundingClientRect(), top = box.top + log.clientTop, floor = top + log.clientHeight;
        const rs = rows.map((r) => r.getBoundingClientRect()), foot = Math.max(...rs.map((r) => r.bottom));
        // a fault counts when two samples in a row see it (80 ms apart): one sample can fall between a change of the list's height
        // and the game's answer to it, before anything is painted
        const loose = foot > floor + 0.5 || floor - foot > 14, out = rs.some((r) => r.top < top - 0.5);
        if (loose && L.wasLoose) L.loose++;
        if (out && L.wasOut) L.out++;
        L.wasLoose = loose; L.wasOut = out;
      }, 80);
      // the dusk backdrop: how far the night picture has faded in while the free spins play, and which picture it is
      window.__gdfDusk = { top: 0, image: '' };
      setInterval(() => {
        const backdrop = document.querySelector('.gdf-stage.free .gdf-backdrop');
        if (!backdrop) return;
        const cs = getComputedStyle(backdrop, '::before');
        window.__gdfDusk.top = Math.max(window.__gdfDusk.top, +cs.opacity || 0);
        window.__gdfDusk.image = cs.backgroundImage;
      }, 200);
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await page.goto(base + '#/' + ROUTE, { waitUntil: 'load' });
    await page.waitForSelector('.gdf-spin', { timeout: 15000 });
    // each sound the show asks for, with what it was asked with and the frame that followed it (a picture changed in the same step as
    // its sound is first drawn in that frame); the listener is the engine's own, on the module the game itself imports
    await page.evaluate(async () => {
      const audio = await import(new URL('js/audio.js', document.baseURI).href);
      audio.onSfx((name, arg) => {
        const e = { name, arg, t: performance.now(), frame: null };
        window.__gdfSfx.push(e);
        requestAnimationFrame((ts) => { e.frame = ts; });
      });
    });
    await page.waitForFunction(() => document.querySelectorAll('.gdf-sym').length === 30 && !document.querySelector('.gdf-stage').classList.contains('loading'), null, { timeout: 15000 });
    check(await page.evaluate(() => [...document.querySelectorAll('.gdf-sym img')].every((i) => i.complete && i.naturalWidth > 0)), 'a symbol picture did not load');

    // the sky's idle life: the clouds drift at full motion and are not drawn at all under reduced motion
    const cloudsAt = () => page.evaluate(() => [...document.querySelectorAll('.gdf-cloud')].map((c) => (getComputedStyle(c).display === 'none' ? null : c.getBoundingClientRect().left)));
    const clouds0 = await cloudsAt();
    check(clouds0.length === 3, `the backdrop holds ${clouds0.length} clouds, not 3`);

    // the banner's idle line turns over every few seconds: the old line leaves as the new one comes in, so at no frame is the
    // banner empty. Watched for seven seconds (two changes): the more visible of the two lines never drops under half strength.
    if (MOTION) {
      const least = await page.evaluate(() => new Promise((done) => {
        let low = 1;
        const t0 = performance.now();
        const step = () => {
          const most = Math.max(0, ...[...document.querySelectorAll('.gdf-banner-idle .gdf-tip')].map((t) => +getComputedStyle(t).opacity));
          low = Math.min(low, most);
          if (performance.now() - t0 < 7000) requestAnimationFrame(step);
          else done(low);
        };
        requestAnimationFrame(step);
      }));
      check(least >= 0.5, `the banner's idle line faded to ${least.toFixed(2)} of its strength while it turned over: the banner looked empty`);
      console.log(`banner tips: the line never fades below ${least.toFixed(2)} of its strength while it turns over`);
    }

    const rounds = () => page.evaluate(() => window.__gdfRounds);
    const roundDone = async (n, ms) => { await page.waitForFunction((k) => window.__gdfRounds.length >= k, n, { timeout: ms }); return (await rounds())[n - 1]; };
    const winText = () => page.evaluate(() => document.querySelector('.gdf-win-val').textContent);
    // the Paytable in a desktop window (1180 px or wider, 720 px or taller): the pays and the rules side by side, all in view
    if (W >= 1180 && H >= 720) {
      await page.evaluate(() => [...document.querySelectorAll('button, a')].find((x) => x.textContent.trim() === 'Paytable').click());
      await page.waitForSelector('.modal.gdf-modal .gdf-paytable', { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(450);
      const pt = await page.evaluate(() => {
        const m = document.querySelector('.modal.gdf-modal'), t = m && m.querySelector('.gdf-paytable table'), n = m && m.querySelector('.gdf-pt-notes');
        if (!m || !t || !n) return null;
        const a = t.getBoundingClientRect(), b = n.getBoundingClientRect(), r = m.getBoundingClientRect();
        return { over: m.scrollHeight - m.clientHeight, beside: b.left >= a.right && Math.abs(b.top - a.top) < 4, inView: r.top >= 0 && r.bottom <= innerHeight, rows: t.querySelectorAll('tbody tr').length };
      });
      if (check(!!pt, 'the Paytable did not open with its table and its rules')) {
        if (check(pt.over <= 0 && pt.beside && pt.inView && pt.rows === 9, `the Paytable at ${W} by ${H}: scrolls by ${pt.over} px, rules ${pt.beside ? 'beside' : 'not beside'} the table, ${pt.rows} rows`)) console.log(`paytable: nine rows with the rules beside them, all in view at ${W} by ${H} without scrolling`);
      }
      await page.keyboard.press('Escape');
      await page.waitForSelector('.modal', { state: 'detached', timeout: 3000 }).catch(() => fails.push('Escape did not close the Paytable'));
    }
    // the Paytable on a phone (480 px wide or under), read at the highest bet, where the amounts are widest: every sweet's picture is
    // shown, each row's three pays are on one line 8 px or more apart and clear of the picture, the card does not scroll sideways,
    // and the table still says what it is (its roles are in the markup, since its rows are laid out as two lines there)
    if (W <= 480) {
      let up = 0;
      for (let i = 0; i < 6; i++) if (await page.evaluate(() => { const b = document.querySelector('.gdf-step[aria-label="Raise bet"]'); if (b.disabled) return false; b.click(); return true; })) up++;
      await page.evaluate(() => [...document.querySelectorAll('button, a')].find((x) => x.textContent.trim() === 'Paytable').click());
      await page.waitForSelector('.modal.gdf-modal .gdf-paytable', { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(450);
      const pt = await page.evaluate(() => {
        const m = document.querySelector('.modal.gdf-modal'), t = m && m.querySelector('.gdf-paytable table');
        if (!m || !t) return null;
        const rows = [...t.querySelectorAll('tbody tr')];
        const words = (c) => { const r = document.createRange(); r.selectNodeContents(c); return r; };
        let pics = 0, lines = 0, gap = Infinity;
        for (const row of rows) {
          const tds = [...row.children], im = row.querySelector('img');
          if (im && im.getBoundingClientRect().width >= 30) pics++;
          const ext = tds.slice(2).map((c) => words(c).getBoundingClientRect());
          for (const c of tds.slice(2)) if (words(c).getClientRects().length > 1) lines++;
          gap = Math.min(gap, ext[0].left - tds[0].getBoundingClientRect().right);
          for (let i = 1; i < ext.length; i++) gap = Math.min(gap, ext[i].left - ext[i - 1].right);
        }
        const bet = document.querySelector('.gdf-bet-val').textContent;
        // the two rule boxes (lollipops, candy bombs): the picture in the box's top corner, the words beside it and then under it at
        // the box's full width. Beside the picture alone they stood in a column of about 22 letters (ten lines at 320 px).
        const boxes = [...m.querySelectorAll('.gdf-pt-special')].map((box) => {
          const im = box.querySelector('img').getBoundingClientRect(), b = box.getBoundingClientRect();
          const rects = [...words(box.querySelector('span')).getClientRects()];
          const last = rects[rects.length - 1];
          return { corner: im.top - b.top < 24 && im.left - b.left < 24, under: last.left < im.right && last.top >= im.bottom - 2, lines: new Set(rects.map((r) => Math.round(r.top))).size };
        });
        return { sideways: m.scrollWidth - m.clientWidth, rows: rows.length, pics, lines, gap: Math.round(gap * 10) / 10, bet, boxes, roles: t.getAttribute('role') === 'table' && rows.every((r) => r.getAttribute('role') === 'row') };
      });
      if (check(!!pt, 'the Paytable did not open with its table on the phone')) {
        if (check(pt.sideways <= 0 && pt.rows === 9 && pt.pics === 9 && pt.lines === 0 && pt.gap >= 8 && pt.roles, `the Paytable at ${W} px, bet ${pt.bet}: scrolls sideways by ${pt.sideways} px, ${pt.pics} of ${pt.rows} pictures shown, ${pt.lines} amount(s) on two lines, amounts ${pt.gap} px apart at the closest (8 wanted), table roles ${pt.roles ? 'present' : 'missing'}`)) console.log(`paytable: on a ${W} px phone at the highest bet (${pt.bet}), nine sweets with their pictures, three pays to a row ${pt.gap} px or more apart, no sideways scroll`);
        if (check(pt.boxes.length === 2 && pt.boxes.every((x) => x.corner && x.under), `the Paytable's rule boxes at ${W} px: ${pt.boxes.length} found (2 wanted); the picture in the top corner with the words running under it: ${pt.boxes.map((x) => (x.corner && x.under ? 'yes' : 'no')).join(', ')}`)) console.log(`paytable: the lollipop and bomb rules run around their pictures (${pt.boxes.map((x) => x.lines).join(' and ')} lines at ${W} px)`);
      }
      await page.keyboard.press('Escape');
      await page.waitForSelector('.modal', { state: 'detached', timeout: 3000 }).catch(() => fails.push('Escape did not close the Paytable'));
      for (let i = 0; i < up; i++) await page.click('.gdf-step[aria-label="Lower bet"]');
    }
    const lowest = async () => { for (let i = 0; i < 6; i++) await page.evaluate(() => { const b = document.querySelector('.gdf-step[aria-label="Lower bet"]'); if (!b.disabled) b.click(); }); };
    const money = (units) => '₿' + (units / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // ---- 1. the bought round ----
    // First, at the bet the screen opens on (B5.00), the new player's B100.00 does not cover the free spins (B500.00): the card says so,
    // offers no purchase, and its button sets the highest bet whose free spins the balance covers (B1.00), without playing a round.
    {
      const coin = () => page.evaluate(() => document.querySelector('.pill.coin')?.textContent ?? '');
      const bal0 = await coin();
      await page.click('.gdf-buy');
      await page.waitForSelector('.modal', { timeout: 5000 }).catch(() => {});
      const d = await page.evaluate(() => {
        const m = document.querySelector('.modal');
        if (!m) return null;
        return { short: !!m.querySelector('.gdf-buy-body.short'), text: m.textContent, labels: [...m.querySelectorAll('.modal-actions button')].map((x) => x.textContent.trim()) };
      });
      if (check(!!d, 'the Buy card did not open at the opening bet')) {
        check(d.short && !d.labels.some((x) => /^Buy for /.test(x)), `with B100.00 and a B500.00 price the Buy card still offers the purchase (${d.labels.join(', ')})`);
        check(d.text.includes(`You have ${money(10000)}`) && d.text.includes(money(50000)), 'the out-of-reach Buy card does not show the price and the balance');
        check(d.labels[0] === `Set bet to ${money(MIN_BET)}`, `the out-of-reach Buy card's button is "${d.labels[0]}", not "Set bet to ${money(MIN_BET)}"`);
        await page.click('.modal .modal-actions .btn-primary');
        await page.waitForSelector('.modal', { state: 'detached', timeout: 3000 }).catch(() => {});
        const a = await page.evaluate(() => ({ open: !!document.querySelector('.modal'), bet: document.querySelector('.gdf-bet-val').textContent, price: document.querySelector('.gdf-buy-price').textContent, line: document.querySelector('.gdf-line').textContent }));
        check(!a.open && a.bet === money(MIN_BET) && a.price === money(MIN_BET * 100), `the card's button left the bet at ${a.bet} and the price at ${a.price}`);
        check((await rounds()).length === 0 && (await coin()) === bal0, 'the out-of-reach Buy card played a round or moved the balance');
        if (!d.short || a.bet !== money(MIN_BET)) console.log('out-of-reach card: ' + JSON.stringify({ d, a }));
        else console.log(`out-of-reach buy card: ${money(50000)} against ${money(10000)} offers "${d.labels[0]}", which sets the bet and plays nothing`);
      }
    }
    await lowest();
    check((await page.evaluate(() => document.querySelector('.gdf-buy-price').textContent)) === money(MIN_BET * 100), 'the buy price is not 100 times the lowest bet');
    if (TURBO) {
      await page.click('.pm-turbo');
      check((await page.evaluate(() => document.querySelector('.pm-turbo').getAttribute('aria-pressed'))) === 'true', 'the Turbo button did not switch Turbo on');
    }
    await page.click('.gdf-buy');
    await page.waitForSelector('.modal', { timeout: 5000 }).catch(() => {});
    // the confirmation is the game's own candy card: it fits the screen without scrolling, both buttons sit inside it on one row, and Escape
    // closes it without buying and puts focus back on the Buy button
    {
      // measured once the card has popped in (its entrance scales it, and the four lollipops drop in after it)
      await page.waitForFunction(() => { const m = document.querySelector('.modal'); return m && m.getAnimations({ subtree: true }).every((x) => x.playState !== 'running'); }, null, { timeout: 4000 }).catch(() => {});
      const before = await page.evaluate(() => document.querySelector('.pill.coin')?.textContent ?? '');
      const d = await page.evaluate(() => {
        const m = document.querySelector('.modal');
        if (!m) return null;
        const cs = getComputedStyle(m), r = m.getBoundingClientRect();
        const inner = { left: r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), right: r.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) };
        const btns = [...m.querySelectorAll('.modal-actions button')].map((x) => { const q = x.getBoundingClientRect(); return { left: q.left, right: q.right, top: q.top, h: q.height, cut: x.scrollWidth > x.clientWidth + 1 }; });
        return { candy: m.classList.contains('gdf-modal'), scroll: m.scrollHeight > m.clientHeight + 1, fits: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, inner, btns, lollies: m.querySelectorAll('.gdf-buy-lolly img').length, price: m.querySelector('.gdf-buy-cost strong')?.textContent };
      });
      const failsBefore = fails.length;
      if (check(!!d, 'the Buy free spins dialog did not open')) {
        check(d.candy, 'the Buy free spins dialog is not the candy card (no .gdf-modal)');
        check(!d.scroll && d.fits, `the Buy free spins dialog does not fit a ${W} by ${H} screen without scrolling`);
        check(d.btns.length === 2 && Math.abs(d.btns[0].top - d.btns[1].top) < 2, 'the Buy and Cancel buttons are not on one row');
        check(d.btns.every((q) => q.left >= d.inner.left - 0.5 && q.right <= d.inner.right + 0.5 && !q.cut && q.h >= 44), 'a button of the Buy dialog runs out of the card, is cut, or is under 44 px tall');
        check(d.lollies === 4 && d.price === money(MIN_BET * 100), `the Buy dialog shows ${d.lollies} lollipops and the price ${d.price}`);
        const n0 = (await rounds()).length;
        await page.keyboard.press('Escape');
        await page.waitForSelector('.modal', { state: 'detached', timeout: 3000 }).catch(() => {});
        const after = await page.evaluate(() => ({ open: !!document.querySelector('.modal'), focus: document.activeElement?.classList.contains('gdf-buy'), bal: document.querySelector('.pill.coin')?.textContent ?? '' }));
        check(!after.open && after.focus, 'Escape did not close the Buy dialog with focus back on the Buy button');
        check(before !== '' && (await rounds()).length === n0 && after.bal === before, 'closing the Buy dialog with Escape started a round or moved the balance');
        if (fails.length === failsBefore) console.log(`buy dialog: candy card, fits ${W} by ${H} without scrolling, both buttons on one row, Escape returns focus to Buy`);
        await page.click('.gdf-buy');
        await page.waitForSelector('.modal', { timeout: 5000 }).catch(() => {});
      }
    }
    await page.evaluate((s) => window.__gdfSeed(s), seed);
    let shots = 0;
    const shoot = async (name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${String(++shots).padStart(2, '0')}-${name}.png`) }); } };
    // a waiting bomb's fuse: the first bomb on the grid reports its spark (it sputters at full motion, and is not drawn under reduced motion)
    await page.evaluate(() => { window.__gdfFuse = null; const t = setInterval(() => { const b = document.querySelector('.gdf-bomb:not(.boom)'); if (!b) return; const cs = getComputedStyle(b, '::after'); window.__gdfFuse = { display: cs.display, anim: cs.animationName }; clearInterval(t); }, 40); });
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Buy for /.test(x.textContent.trim())); b.click(); });
    if (SHOTS && MOTION) {
      // one screenshot the first time each stage of the show is on screen
      const stages = [['drop', '.gdf-sym', 500], ['cascade-win', '.gdf-sym.win', 250], ['burst', '.gdf-float', 420], ['intro', '.gdf-overlay.intro:not([hidden])', 700], ['free-spin', '.gdf-spins:not([hidden])', 1500], ['bomb', '.gdf-bomb.boom', 120], ['multiplier', '.gdf-banner-win.multiplied', 250], ['extra-spins', '.gdf-overlay.extra:not([hidden])', 500], ['win-screen', '.gdf-overlay.big:not([hidden])', 1700]];
      const left = new Map(stages.map((s) => [s[0], s]));
      const t0 = Date.now();
      while (left.size && Date.now() - t0 < 240000 && (await rounds()).length < 1) {
        for (const [name, sel, wait] of [...left.values()]) {
          if (await page.$(sel)) { await page.waitForTimeout(wait); await shoot(name); left.delete(name); break; }
        }
        await page.waitForTimeout(30);
      }
    }
    const bought = await roundDone(1, MOTION ? 300000 : 120000);
    await page.evaluate(() => window.__gdfUnseed());
    // the WIN meter counts in step with the plaque (the reference clip): through each spin's win screen, the meter is the plaque's
    // amount plus what the round had paid before it, so the gap between the two never changes
    const meterCheck = async () => {
      const samples = await page.evaluate(() => { const list = window.__gdfMeter; window.__gdfMeter = []; return list; });
      const gaps = new Map();
      for (const m of samples) {
        if (!gaps.has(m.id)) gaps.set(m.id, []);
        gaps.get(m.id).push(Math.round((m.meter - m.plaque) * 100));
      }
      check(gaps.size > 0, "no spin's win screen was sampled in the bought round, so the WIN meter was not checked against the plaque");
      let worst = 0;
      for (const [id, list] of gaps) {
        const apart = Math.max(...list) - Math.min(...list);
        worst = Math.max(worst, apart);
        check(apart <= 1, `win screen ${id}: the WIN meter ran up to ${(apart / 100).toFixed(2)} apart from the plaque's count over ${list.length} frames`);
      }
      console.log(`WIN meter and plaque: ${gaps.size} win screens, ${samples.length} frames, never more than ${(worst / 100).toFixed(2)} apart`);
      // how long each spin's win screen was up (first to last sampled frame; the count plus the hold): at Turbo it runs at 0.55 of its length, so no screen may pass 4.3 s (full speed: up to 4.2 s of count and 2 s of hold)
      const up = new Map();
      for (const m of samples) { const e = up.get(m.id) || [m.t, m.t]; e[1] = m.t; up.set(m.id, e); }
      const spans = [...up.values()].map(([a, b]) => Math.round(b - a)).sort((x, y) => x - y);
      if (spans.length) {
        console.log(`win screens up for ${spans.join(', ')} ms${TURBO ? ' (Turbo)' : ''}`);
        if (TURBO) check(spans[spans.length - 1] <= 4300, `at Turbo a win screen was up for ${spans[spans.length - 1]} ms (limit 4300)`);
      }
    };
    await meterCheck();
    await page.waitForTimeout(500);
    check(bought.cost === MIN_BET * 100, `the bought round cost ${bought.cost}, not ${MIN_BET * 100}`);
    check(bought.total === expected, `the bought round paid ${bought.total} units; the rules pay ${expected} for seed ${seed}`);
    check(bought.freeSpins === want.free.length, `the bought round played ${bought.freeSpins} free spins; the rules play ${want.free.length}`);
    check(bought.after === bought.before - bought.cost + bought.total, 'the balance after the bought round is not the balance before, less the stake, plus the pay');
    check((await winText()) === money(expected), `the WIN field shows ${await winText()} after the bought round, not ${money(expected)}`);
    const seen = await page.evaluate(() => window.__gdfSeen);
    for (const k of ['spins', 'intro', 'extra', 'big', 'boom', 'winning', 'float', 'win']) check(!!seen[k], `the bought round never showed: ${k}`);
    if (MOTION) check(!!seen.fly, 'no bomb multiplier flew to the banner');
    check(await page.evaluate(() => document.querySelector('.gdf-spins').hidden && !document.querySelector('.gdf-options').hidden && document.querySelector('.gdf-overlay').hidden), 'the screen did not return to the paid game after the free spins');
    // the win screen's word: jelly letters, each with its outline, in at least four candy colors
    {
      const Wd = await page.evaluate(() => window.__gdfWord);
      if (check(!!Wd, "the win screen's word was never read") && check(Wd.letters >= 4 && Wd.jelly === Wd.letters && Wd.outlined === Wd.letters && Wd.colors >= 4, `the win screen's word: ${Wd.jelly} of ${Wd.letters} letters have the jelly filling, ${Wd.outlined} have an outline, in ${Wd.colors} colors`)) console.log(`win word: ${Wd.letters} jelly letters in ${Wd.colors} candy colors, each with its outline`);
    }
    // the free-spins counter on a desktop-sized stage (900 px or wider, in a window 760 px or taller): the tall card
    {
      const C = await page.evaluate(() => window.__gdfCounter);
      if (check(!!C, 'the free-spins counter was never measured at rest') && C.tall) {
        if (check(C.lines === 3 && C.size >= 60 && C.inside, `the tall free-spins counter has its words on ${C.lines} line(s) and a ${C.size} px number, ${C.inside ? 'inside' : 'not inside'} the card`)) console.log(`free-spins counter: the tall card, the words on three lines over a ${C.size} px number`);
      }
    }
    // the win list (desktop sizes): a candy panel with a striped rim; each win lands on the pile at the foot, the newest on top
    {
      const L = await page.evaluate(() => window.__gdfLog);
      if (L.shown) {
        const failsBefore = fails.length;
        check(L.top >= 1, 'the win list beside the grid never held a row during the bought round');
        check(/repeating-linear-gradient/.test(L.rim), 'the win list has no candy-striped rim');
        check(/^2px solid rgb\(255, 255, 255\) \/ pill$/.test(L.pill), `a row of the win list is not a white-rimmed pill (${L.pill || 'no row measured'})`);
        check(L.loose === 0, `${L.loose} time(s) the win list's pile was at rest off the list's floor`);
        check(L.out === 0, `${L.out} time(s) a row of the win list was over the list's top edge`);
        check(L.order === 0, `${L.order} time(s) a new win did not go on top of the win list's pile`);
        // full motion only: under reduced motion the oldest row is taken out at once, by design
        if (MOTION) check(L.fell === L.full, `${L.full - L.fell} of ${L.full} time(s) a win landed on a full win list and the rows under it jumped a place instead of falling`);
        if (fails.length === failsBefore) console.log(`win list: a striped candy panel; up to ${L.top} row(s), each a white-rimmed pill resting on the pile at the foot, the newest on top${MOTION ? (L.full ? `; ${L.full} win(s) landed on a full pile and the rows under them fell one place` : '; no win landed on a full pile in this round') : ''}`);
      }
    }
    // the free spins play at dusk: the night picture of the valley fades in over the day one, and out again afterwards
    {
      const dusk = await page.evaluate(async () => {
        const d = window.__gdfDusk, urls = [...d.image.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]), ok = [];
        for (const u of urls) ok.push((await fetch(u)).ok);
        return { top: d.top, files: urls.map((u) => u.split('/').pop()), ok };
      });
      check(dusk.top >= 0.99, `the dusk backdrop only reached opacity ${dusk.top} during the free spins`);
      check(dusk.files.length > 0 && dusk.files.every((f) => /night/.test(f)) && dusk.ok.every(Boolean), `the dusk backdrop's pictures are ${dusk.files.join(', ') || 'missing'} (loaded: ${dusk.ok.join(', ')})`);
      await page.waitForTimeout(1100);
      const left = await page.evaluate(() => +getComputedStyle(document.querySelector('.gdf-backdrop'), '::before').opacity);
      check(left <= 0.01, `the dusk backdrop is still at opacity ${left} after the free spins`);
      if (dusk.top >= 0.99 && left <= 0.01) console.log(`dusk backdrop: ${dusk.files.join(', ')} faded in for the free spins and out after them`);
    }
    await shoot('after-round');
    const clouds1 = await cloudsAt();
    const fuse = await page.evaluate(() => window.__gdfFuse);
    check(!!fuse, 'no bomb was seen on the grid in a round that has bombs');
    if (fuse) check(MOTION ? fuse.display !== 'none' && fuse.anim === 'gdf-fuse' : fuse.display === 'none', `a waiting bomb's fuse spark is ${JSON.stringify(fuse)}`);
    if (MOTION) check(clouds0.every((x, i) => x !== null && clouds1[i] !== null && Math.abs(clouds1[i] - x) > 2), 'a cloud did not drift during the bought round');
    else check(clouds0.every((x) => x === null) && clouds1.every((x) => x === null), 'the clouds are drawn under reduced motion');
    // ---- the second bought round (full speed only): more samples for the pace figures, and the money checked again ----
    let split = Infinity; // the page's clock when the second round began: the sound log before it is the first round's
    if (SECOND) {
      await page.waitForFunction(() => !document.querySelector('.gdf-buy').disabled, null, { timeout: 20000 });
      split = await page.evaluate(() => performance.now());
      await page.click('.gdf-buy');
      await page.waitForSelector('.modal', { timeout: 5000 }).catch(() => {});
      await page.evaluate((s) => window.__gdfSeed(s), seed2);
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Buy for /.test(x.textContent.trim())); b.click(); });
      const second = await roundDone(2, 400000);
      await page.evaluate(() => window.__gdfUnseed());
      await meterCheck();
      await page.waitForTimeout(500);
      const expected2 = Math.round((MIN_BET * want2.win) / 100);
      check(second.cost === MIN_BET * 100, `the second bought round cost ${second.cost}, not ${MIN_BET * 100}`);
      check(second.total === expected2, `the second bought round paid ${second.total} units; the rules pay ${expected2} for seed ${seed2}`);
      check(second.freeSpins === want2.free.length, `the second bought round played ${second.freeSpins} free spins; the rules play ${want2.free.length}`);
      check(second.after === second.before - second.cost + second.total, 'the balance after the second bought round is not the balance before, less the stake, plus the pay');
      check((await winText()) === money(expected2), `the WIN field shows ${await winText()} after the second bought round, not ${money(expected2)}`);
    }
    if (MOTION) {
      // The pace of the show at full speed, against what was measured in the owner's reference clip (docs/lanes/art.md): a win waits
      // about 0.35 s after the grid lands (0.33 s after a refill and 0.40 s after a fresh grid at 30 fps; 0.25 s was a 15 fps reading), counts for about 0.6 s, its symbols burst for about 0.3 s before the refill falls, and a
      // bomb's number grows in place for about 0.25 s, takes about 0.43 s to fly to the win bar (0.3 s until 2026-12-13, when a close
      // crop of the clip at 30 fps showed the flight easing in and out from 39.77 to 40.20 s), and the product follows 0.8 s later. Each is the median over the bought round, from the times the
      // screen asked for its sounds and added its symbols. A median outside the band fails: the show has drifted from the clip.
      const all = await page.evaluate(() => ({ log: window.__sfxLog.filter((x) => x.name.startsWith('gf')), adds: window.__gdfAdds }));
      if (LOG) fs.writeFileSync(LOG, JSON.stringify(all.log.map((x) => ({ name: x.name, t: Math.round(x.t) }))));
      const median = (a) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : NaN);
      // one round's samples: its slice of the sound log and of the times symbols were added
      const measure = (log, adds) => {
      const after = (t, name) => log.find((x) => x.name === name && x.t > t);
      const wait = [], count = [], burst = [], flight = [], change = [], pile = [], fuse = [], product = [], deadRest = [], winRest = [], cardWait = [], cardLong = [];
      log.forEach((e, i) => {
        if (e.name === 'gfwin') {
          const land = log.slice(0, i).reverse().find((x) => x.name === 'gfdrop');
          if (land && e.t - land.t < 1500) wait.push(e.t - land.t);
          const pop = after(e.t, 'gfpop');
          if (pop && pop.t - e.t < 3000) count.push(pop.t - e.t);
        } else if (e.name === 'gfpop') {
          const add = adds.find((t) => t > e.t);
          if (add && add - e.t < 3000) burst.push(add - e.t);
        } else if (e.name === 'gffly') {
          const lands = after(e.t, 'gfmult');
          if (lands && lands.t - e.t < 3000) flight.push(lands.t - e.t);
          // the bomb went off (the last gfbomb) and its number grew in place before this flight
          const off = log.slice(0, i).reverse().find((x) => x.name === 'gfbomb');
          if (off && e.t - off.t < 3000) fuse.push(e.t - off.t);
          // the last multiplier of a spin lands, and the banner's product follows: the next gfmult, with no bomb between
          const k = lands ? log.indexOf(lands) : -1;
          if (k >= 0 && log[k + 1] && log[k + 1].name === 'gfmult' && log[k + 1].t - lands.t < 3000) product.push(log[k + 1].t - lands.t);
        } else if (e.name === 'gfretrigger') {
          // the extra-spins card: how long after the grid's last landing it comes, and how long until the next grid falls
          const land = log.slice(0, i).reverse().find((x) => x.name === 'gfdrop');
          if (land && e.t - land.t < 3000) cardWait.push(e.t - land.t);
          const next = after(e.t, 'gfwhoosh');
          if (next && next.t - e.t < 6000) cardLong.push(next.t - e.t);
        } else if (e.name === 'gfwhoosh') {
          // a change of grid: the old one starts to fall out, and the six columns of the new one land (the next six thuds)
          const drops = [];
          for (let k = i + 1; k < log.length && drops.length < 6 && log[k].name !== 'gfwin' && log[k].name !== 'gfwhoosh'; k++) if (log[k].name === 'gfdrop') drops.push(log[k].t);
          if (drops.length === 6) { change.push(drops[5] - e.t); pile.push(drops[5] - drops[0]); }
          // the rest before this fall: from the last landing of the spin before it. A spin that paid nothing is a dead rest, one that
          // only paid cascades is a win rest; a spin with a bomb, a card or a win screen in it is not counted
          let from = i - 1;
          while (from >= 0 && log[from].name !== 'gfwhoosh') from--;
          if (from >= 0) {
            const spin = log.slice(from + 1, i);
            const lastDrop = spin.slice().reverse().find((x) => x.name === 'gfdrop');
            const plain = spin.every((x) => ['gfdrop', 'gflolly', 'gfbombland', 'gfwin', 'gfpop'].includes(x.name));
            if (lastDrop && plain) (spin.some((x) => x.name === 'gfwin') ? winRest : deadRest).push(e.t - lastDrop.t);
          }
        }
      });
        return { wait, count, burst, fuse, flight, product, change, pile, deadRest, winRest, cardWait, cardLong };
      };
      // each figure: its name, its key, the clip's figure, and the band the median must fall in
      const FIGURES = [['wait before a win', 'wait', 350, 230, 480], ['win count', 'count', 600, 480, 760], ['burst before the refill', 'burst', 300, 230, 430], ['bomb off to its number leaving', 'fuse', 250, 180, 340], ['multiplier flight', 'flight', 430, 330, 530], ['last multiplier landed to the product', 'product', 800, 650, 950], ['a change of grid, first fall to last landing', 'change', 1500, 1300, 1700], ['first column landed to last', 'pile', 330, 250, 420], ['rest after a free spin that paid nothing', 'deadRest', 860, 700, 1020], ['rest after a free spin that paid', 'winRest', 820, 660, 980], ['landing to the extra-spins card', 'cardWait', 600, 450, 750], ['extra-spins card to the next fall', 'cardLong', 2400, 2000, 2800]];
      const part = (from, to) => measure(all.log.filter((x) => x.t >= from && x.t < to), all.adds.filter((t) => t >= from && t < to));
      const rounds2 = SECOND ? [[seed, part(0, split)], [seed2, part(split, Infinity)]] : [[seed, part(0, Infinity)]];
      const pooled = Object.fromEntries(FIGURES.map(([, key]) => [key, rounds2.flatMap(([, m]) => m[key])]));
      if (SECOND) for (const [sd, m] of rounds2) console.log(`pace, seed ${sd}, median ms: ` + FIGURES.map(([name, key]) => `${name} ${m[key].length ? Math.round(median(m[key])) : 'none'} (${m[key].length} seen)`).join('; '));
      console.log(`pace at ${TURBO ? 'Turbo speed, not judged' : 'full speed'}${SECOND ? ', both rounds' : ''}, median ms (the clip${TURBO ? ', at full speed' : ''}): ` + FIGURES.map(([name, key, clip]) => `${name} ${Math.round(median(pooled[key]))} (${clip}, ${pooled[key].length} seen)`).join('; '));
      if (!TURBO) for (const [name, key, , lo, hi] of FIGURES) {
        const a = pooled[key];
        check(a.length > 0 && median(a) >= lo && median(a) <= hi, `pace: ${name} is ${Math.round(median(a))} ms over ${a.length} samples, outside ${lo} to ${hi}`);
        // two rounds are played so that no figure rests on one or two moments
        if (SECOND) check(a.length >= 4, `pace: ${name} has ${a.length} samples over both rounds; at least 4 are wanted`);
      }

      // ---- the sounds against the pictures ----
      // A landing's thud and chime are set on a timer when the fall is started, and the fall itself begins at the frame after; a pop, a
      // bang and a swish are asked for in the step that starts their animation; a multiplier's tick waits for its flight to end; every
      // other sound is asked for in the step that changes the picture. So a slow frame or a late timer could pull a sound away from
      // what it belongs to. For each sound of the bought rounds: the time it was asked for, less the time its picture reaches that
      // moment on the page's clock (ms; below zero is the sound first). A player hears it about 10 ms later (the engine schedules
      // every effect 10 ms ahead) plus the device's output delay, and sees the picture at the frame's next refresh.
      const sync = await page.evaluate(() => ({ anims: window.__gdfAnims.filter((x) => x.start !== null), unstarted: window.__gdfAnims.filter((x) => x.start === null).length, sfx: window.__gdfSfx.filter((e) => e.name.startsWith('gf')) }));
      // how the machine kept up while the rounds played: the gap between frames that nine in ten stay under. A screen draws one every
      // 16.7 ms, and an animation begins at the second frame after the step that asks for it, so a sound leads its picture by about
      // two frames whatever the game does. This headless browser draws without a graphics card. Measured 2026-12-13: at 390 by 844
      // nine frames in ten came within 17 ms and the sounds led by 15 to 23 ms; at 1280 by 720, 33 ms, and 2 pops of 16 led by more
      // than 60 ms; at 1920 by 1080 (a stage of 1250 by 920 px), 67 ms, and the sounds led by 35 to 71 ms. So the step is judged
      // only where nine frames in ten come within 25 ms (a frame and a half): above that the figures are the machine's, not the game's.
      const gapsBetween = await page.evaluate(() => { const f = window.__gdfFrames, out = []; for (let i = 1; i < f.length; i++) out.push(f[i] - f[i - 1]); return out.sort((x, y) => x - y); });
      const frameMs = gapsBetween.length ? gapsBetween[Math.floor(gapsBetween.length * 0.9)] : NaN, keptUp = frameMs <= 25;
      const moment = (x) => x.start + x.delay + x.contact * x.duration;
      const kindOf = (k) => sync.anims.filter((x) => x.kind === k);
      const falls = kindOf('fall'), bursts = kindOf('burst'), grows = kindOf('grow'), flies = kindOf('fly');
      // a win screen's three stars and their three notes: the fanfare carries the notes, at the pace it was asked with (js/audio.js's
      // gfbig), and the nth note belongs to the nth star to pop in (they are 95 ms apart, so they are paired by order when every note
      // has its star, and by the nearest star otherwise)
      const stars = kindOf('star').sort((x, y) => x.start - y.start);
      const notes = sync.sfx.filter((e) => e.name === 'gfbig').flatMap((e) => [0, 1, 2].map((n) => ({ t: e.t + (500 + n * 95) * e.arg.pace })));
      const gaps = { thud: [], chime: [], pop: [], bang: [], swish: [], tick: [], star: [], step: [] };
      for (const e of sync.sfx) {
        if (e.name === 'gfdrop') {
          // the column's fall that was started last before the thud, and the last of its symbols to touch down
          const col = falls.filter((x) => x.col === e.arg && x.called < e.t);
          if (!col.length) continue;
          const last = Math.max(...col.map((x) => x.called));
          gaps.thud.push(e.t - Math.max(...col.filter((x) => x.called > last - 50).map(moment)));
        } else if (e.name === 'gflolly' || e.name === 'gfbombland') {
          // its own symbol: the lollipop or bomb whose timer was set for this moment
          const kind = e.name === 'gflolly' ? M.LOLLY : M.BOMB;
          const due = (x) => x.called + x.own + x.contact * x.duration;
          const own = falls.filter((x) => x.sym === kind && x.called < e.t).sort((x, y) => Math.abs(e.t - due(x)) - Math.abs(e.t - due(y)))[0];
          if (own && Math.abs(e.t - due(own)) < 200) gaps.chime.push(e.t - moment(own));
        } else if (e.name === 'gfpop') {
          const set = bursts.filter((x) => x.called >= e.t && x.called - e.t < 100);
          if (set.length) gaps.pop.push(e.t - Math.min(...set.map(moment)));
        } else if (e.name === 'gfbomb') {
          const g = grows.find((x) => x.called >= e.t && x.called - e.t < 100);
          if (g) gaps.bang.push(e.t - moment(g));
        } else if (e.name === 'gffly') {
          const f = flies.find((x) => x.called >= e.t && x.called - e.t < 100);
          if (f) gaps.swish.push(e.t - moment(f));
        } else if (e.name === 'gfmult' && e.arg === 0) {
          const f = flies.filter((x) => x.called < e.t && e.t - x.called < 1500).pop();
          if (f) gaps.tick.push(e.t - (f.start + f.duration));
        } else if (e.frame !== null) gaps.step.push(e.t - e.frame);
      }
      notes.forEach((e, i) => {
        const own = stars.length === notes.length ? stars[i] : stars.filter((x) => Math.abs(x.start - e.t) < 300).sort((x, y) => Math.abs(x.start - e.t) - Math.abs(y.start - e.t))[0];
        if (own) gaps.star.push(e.t - own.start);
      });
      const pct = (a, q) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(q * b.length))] : NaN; };
      const SYNC = [['a column\'s thud against its landing', 'thud'], ['a lollipop\'s or a bomb\'s chime against its landing', 'chime'], ['the pop against the burst', 'pop'], ['a bomb\'s bang against its number growing', 'bang'], ['the swish against the number leaving', 'swish'], ['the tick against the number arriving', 'tick'], ['a star\'s note against the star popping in', 'star'], ['every other sound against the frame after it', 'step']];
      console.log('sounds against the pictures, ms (below zero: the sound is asked for first): ' + SYNC.map(([name, key]) => `${name} ${Math.round(pct(gaps[key], 0.5))} (${Math.round(Math.min(...gaps[key]))} to ${Math.round(Math.max(...gaps[key]))}, ${gaps[key].length} seen)`).join('; ') + `; ${sync.unstarted} animations never started; nine frames in ten came within ${Math.round(frameMs)} ms of the last`);
      if (process.env.SYNC_DUMP) fs.writeFileSync(process.env.SYNC_DUMP, JSON.stringify({ gaps, sync }));
      // Measured on 2026-12-13 over one bought round: the thud -19 (165 seen), the chime -17, the pop -20, the bang -22, the swish -15,
      // the tick +14 and the rest -5: an animation begins a frame or two after the step that starts it, and nothing is further out
      // than that. The median is what the game sets, so it must stay within 35 ms (two frames); one slow frame in a run is the
      // machine's (a pop was 76 ms early once in 16), so single moments past 60 ms fail only when they are two or more and over a tenth.
      const syncFails = [];
      for (const [name, key] of SYNC) {
        const a = gaps[key], mid = pct(a, 0.5), far = a.filter((x) => Math.abs(x) > 60).length;
        if (!a.length) syncFails.push([key, `sounds: ${name} was never seen`]);
        else if (Math.abs(mid) > 35) syncFails.push([key, `sounds: ${name} is ${Math.round(mid)} ms at the median over ${a.length} moments; within 35 ms is wanted`]);
        // with --shots or --video the single moments are not judged: a screenshot holds the page's frames back (by up to a second, at
        // 1280 by 720) while its timers run on, so the sounds of that moment come before their pictures in the test alone
        else if (!SHOTS && !VIDEO && far >= 2 && far > a.length / 10) syncFails.push([key, `sounds: ${name} is more than 60 ms apart at ${far} moments of ${a.length}`]);
      }
      if (SYNC_CONTROL) {
        const seen = syncFails.map(([key]) => key).sort().join(' ');
        check(seen === 'chime thud', `control: with every fall started 120 ms late the step reported "${seen || 'nothing'}", not the thuds and the landing chimes alone`);
        if (seen === 'chime thud') console.log(`control: every fall started 120 ms late; the step reported the thuds (${Math.round(pct(gaps.thud, 0.5))} ms) and the landing chimes (${Math.round(pct(gaps.chime, 0.5))} ms), and nothing else`);
      } else if (!keptUp) console.log(`sounds against the pictures: not judged, the machine drew too slowly (nine frames in ten within ${Math.round(frameMs)} ms; 25 ms or less is needed)${syncFails.length ? '. It would have reported: ' + syncFails.map(([key]) => key).join(', ') : ''}`);
      else for (const [, msg] of syncFails) check(false, msg);
      // Turbo off again, so the steps after this one play as they do without --turbo
      if (TURBO) {
        await page.waitForFunction(() => !document.querySelector('.pm-turbo').disabled, null, { timeout: 20000 }).catch(() => {});
        await page.click('.pm-turbo');
        check((await page.evaluate(() => document.querySelector('.pm-turbo').getAttribute('aria-pressed'))) === 'false', 'the Turbo button did not switch Turbo off');
      }
    }

    // ---- 2. twelve paid spins, then one with the ante bet ----
    await page.emulateMedia({ reducedMotion: 'reduce' });
    let n = SECOND ? 2 : 1;
    const spinOnce = async (stake) => {
      await page.waitForFunction(() => !document.querySelector('.gdf-spin').disabled, null, { timeout: 20000 });
      await page.click('.gdf-spin');
      const r = await roundDone(++n, 180000);
      check(r.cost === stake, `a spin cost ${r.cost}, not ${stake}`);
      check(r.after === r.before - r.cost + r.total, `round ${n}: the balance moved by ${r.after - r.before}, not ${r.total - r.cost}`);
      await page.waitForTimeout(380);
      check((await winText()) === money(r.total), `round ${n}: the WIN field shows ${await winText()}, the round paid ${money(r.total)}`);
      return r;
    };
    let paid = 0, wins = 0;
    for (let i = 0; i < 12; i++) { const r = await spinOnce(MIN_BET); paid += r.total; if (r.total > 0) wins++; }
    // ---- 2b. Auto spins: the site's controls wear the game's candy style, the card fits a phone, and a short run's rounds add up ----
    {
      await page.waitForFunction(() => !document.querySelector('.gdf-spin').disabled, null, { timeout: 20000 });
      const failsBefore = fails.length;
      const pill = await page.evaluate(() => { const b = document.querySelector('.gdf-tools .pm-auto'), cs = getComputedStyle(b); return { font: cs.fontFamily, border: cs.borderTopColor, h: Math.round(b.getBoundingClientRect().height) }; });
      check(/Lilita/.test(pill.font) && pill.border === 'rgb(255, 255, 255)', `the Auto spins button is not a candy pill (font ${pill.font}, border ${pill.border})`);
      check(pill.h >= 44, `the Auto spins button is ${pill.h} px tall`);
      await page.click('.gdf-tools .pm-auto');
      await page.waitForSelector('.modal.pm-modal', { timeout: 5000 });
      await page.waitForFunction(() => document.querySelector('.modal.pm-modal').getAnimations({ subtree: true }).every((x) => x.playState !== 'running'), null, { timeout: 5000 });
      const d = await page.evaluate(() => {
        const m = document.querySelector('.modal.pm-modal'), cs = getComputedStyle(m), box = m.getBoundingClientRect();
        const ctl = [...m.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), out: r.left < box.left - 0.5 || r.right > box.right + 0.5 }; });
        const bg = (el) => getComputedStyle(el).backgroundImage;
        return { border: cs.borderTopColor, radius: cs.borderTopLeftRadius, bg: cs.backgroundImage, title: getComputedStyle(m.querySelector('h2')).fontFamily, over: m.scrollHeight - m.clientHeight, ctl,
          on: bg(m.querySelector('.pm-opt[aria-pressed="true"]')), off: bg(m.querySelector('.pm-opt[aria-pressed="false"]')), start: bg([...m.querySelectorAll('.btn')].find((b) => b.textContent.trim() === 'Start')) };
      });
      check(d.border === 'rgb(255, 255, 255)' && d.radius === '30px' && /138, 59, 224/.test(d.bg), `the Auto spins dialog is not the candy card (border ${d.border}, radius ${d.radius}, background ${d.bg.slice(0, 60)})`);
      check(/Lilita/.test(d.title), `the Auto spins title is set in ${d.title}`);
      check(/255, 243, 107/.test(d.on) && !/255, 243, 107/.test(d.off), 'the chosen Auto spins option is not the sun-yellow pill, or an unchosen one is');
      check(/255, 243, 107/.test(d.start), 'Start is not the sun-yellow button');
      for (const c of d.ctl) { check(c.h >= 44 && c.w >= 44, `Auto spins: "${c.t}" is ${c.w} by ${c.h} px`); check(!c.out, `Auto spins: "${c.t}" runs out of the card`); }
      // the card must fit a tall phone or desktop (800 px or more) and, in two columns, any window 640 px or wider from 520 px tall
      const autoFits = (W >= 390 && H >= 800) || (W >= 640 && H >= 520);
      if (autoFits) check(d.over <= 0, `the Auto spins card scrolls by ${d.over} px at ${W} by ${H}`);
      let n0 = (await rounds()).length;
      if (AUTO_CONTROL) await page.evaluate((sd) => window.__gdfSeed(sd), autoSeed);
      await page.evaluate(() => [...document.querySelectorAll('.modal.pm-modal .btn')].find((b) => b.textContent.trim() === 'Start').click());
      await page.waitForSelector('.gdf-tools .pm-status:not([hidden])', { timeout: 5000 });
      const st = await page.evaluate(() => { const s = document.querySelector('.gdf-tools .pm-status'), tag = s.querySelector('.tag'), stop = s.querySelector('.pm-stop'), r = stop.getBoundingClientRect(); return { tag: getComputedStyle(tag).backgroundColor, tagText: tag.textContent.trim(), stopW: Math.round(r.width), stopH: Math.round(r.height), stopBg: getComputedStyle(stop).backgroundImage, spin: document.querySelector('.gdf-spin').classList.contains('is-stop') }; });
      check(st.tag === 'rgb(255, 243, 107)', `the run's ${st.tagText} tag is ${st.tag}, not the sun-yellow tab`);
      check(/212, 42, 138/.test(st.stopBg) && st.stopH >= 44 && st.stopW >= 44, `the run's Stop is ${st.stopW} by ${st.stopH} px on ${st.stopBg.slice(0, 50)}, not a raspberry pill of 44 px or more`);
      check(st.spin, 'the SPIN button did not turn into STOP during the run');
      // A run can end by its own rules before Stop is pressed: a win of 10 times the bet or a bonus feature ends it, and its rounds are
      // not seeded, so now and then one of the first two does (seen 2026-12-13 on Boost: Stop was gone when the second round ended, and
      // the click waited 30 s for it). That run is not this step's subject: another is started, up to three times. --auto-control
      // gives the first run such a round on purpose, and passes only if the step says so and Stop then ends the second run.
      let ownEnds = 0;
      for (;;) {
        const hidden = () => page.evaluate(() => document.querySelector('.gdf-tools .pm-status').hidden);
        for (const until = Date.now() + 120000; (await rounds()).length < n0 + 2 && !(await hidden()) && Date.now() < until; ) await page.waitForTimeout(100);
        if (!(await hidden()) && (await rounds()).length >= n0 + 2 && (await page.click('.gdf-tools .pm-stop', { timeout: 3000 }).then(() => true, () => false))) break;
        if (AUTO_CONTROL) await page.evaluate(() => window.__gdfUnseed());
        await page.waitForFunction(() => document.querySelector('.gdf-tools .pm-status').hidden && !document.querySelector('.gdf-spin').disabled && !document.querySelector('.gdf-tools .pm-auto').disabled, null, { timeout: 180000 });
        const why = await page.evaluate(() => document.querySelector('.gdf-tools .pm-note')?.textContent ?? '');
        if (++ownEnds >= 3) throw new Error(`three Auto runs in a row ended before Stop could be pressed ("${why}")`);
        console.log(`auto spins: a run ended on its own before Stop ("${why}"); starting another`);
        n0 = (await rounds()).length;
        await page.click('.gdf-tools .pm-auto');
        await page.waitForSelector('.modal.pm-modal', { timeout: 5000 });
        await page.evaluate(() => [...document.querySelectorAll('.modal.pm-modal .btn')].find((b) => b.textContent.trim() === 'Start').click());
        await page.waitForSelector('.gdf-tools .pm-status:not([hidden])', { timeout: 5000 });
      }
      if (AUTO_CONTROL) {
        check(ownEnds === 1, `control: the first Auto run was given a round that ends it, and ${ownEnds} run(s) ended on their own`);
        if (ownEnds === 1) console.log('control: the first Auto run ended on its own round, the step started another and Stop ended that one');
      }
      await page.waitForFunction(() => document.querySelector('.gdf-tools .pm-status').hidden && !document.querySelector('.gdf-spin').disabled && !document.querySelector('.gdf-spin').classList.contains('is-stop'), null, { timeout: 120000 });
      const all = await rounds();
      check(all.length - n0 >= 2 && all.length - n0 < 10, `the Auto run played ${all.length - n0} rounds before Stop; 2 to 9 were expected`);
      for (let i = n0; i < all.length; i++) check(all[i].cost === MIN_BET && all[i].after === all[i].before - all[i].cost + all[i].total, `Auto round ${i - n0 + 1}: cost ${all[i].cost}, and the balance moved by ${all[i].after - all[i].before}, not ${all[i].total - all[i].cost}`);
      await page.waitForTimeout(700);
      check((await rounds()).length === all.length, 'a round played after Stop');
      // the bet, the ante and the buy button are locked during a run, and free again once it ends
      const locked = await page.evaluate(() => ['.gdf-ante', '.gdf-buy', '.gdf-step[aria-label="Raise bet"]'].filter((q) => document.querySelector(q).disabled));
      if (!check(!locked.length, `after the Auto run ended these stayed locked: ${locked.join(', ')}`)) throw new Error(fails[fails.length - 1]);
      n = all.length;
      if (fails.length === failsBefore) console.log(`auto spins: candy card${autoFits ? `, fits ${W} by ${H} without scrolling` : ''}, every control 44 px or more; a run of ${all.length - n0} rounds added up, Stop ended it and the bet controls came free`);
    }
    // the ante card's white words against the lightest stop of its filling (the top of the gradient), switched off and on: 4.5 to 1 or more
    const anteContrast = () => page.evaluate(() => {
      const m = /rgba?\((\d+), (\d+), (\d+)/.exec(getComputedStyle(document.querySelector('.gdf-ante')).backgroundImage);
      if (!m) return 0;
      const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      return Math.round((1.05 / (0.2126 * lin(+m[1]) + 0.7152 * lin(+m[2]) + 0.0722 * lin(+m[3]) + 0.05)) * 100) / 100;
    });
    const anteOff = await anteContrast();
    await page.click('.gdf-ante');
    check(await page.evaluate(() => document.querySelector('.gdf-ante').getAttribute('aria-pressed') === 'true' && document.querySelector('.gdf-buy').disabled), 'the ante bet did not switch on, or the buy button stayed enabled with it on');
    const anteOn = await anteContrast();
    if (check(anteOff >= 4.5 && anteOn >= 4.5, `the ante card's white words stand at ${anteOff} to 1 switched off and ${anteOn} to 1 switched on; 4.5 to 1 is wanted in both`)) console.log(`ante card: white words at ${anteOff} to 1 switched off and ${anteOn} to 1 switched on`);
    check((await page.evaluate(() => document.querySelector('.gdf-bet-val').textContent)) === money(MIN_BET * 1.25), 'the bet field does not show 1.25 times the bet with the ante on');
    await spinOnce(MIN_BET * 1.25);
    // ---- 3. a balance under the stake: the status line says what a spin costs, what is left and which bet fits; nothing is played ----
    {
      await page.waitForFunction(() => !document.querySelector('.gdf-spin').disabled, null, { timeout: 20000 });
      await page.click('.gdf-ante'); // off again
      // the purse is spent down to B1.50 through the store itself, and the bet raised to B5.00
      const left = await page.evaluate(async () => { const m = await import('/js/store.js'); const spare = m.getState().balance - 150; if (spare >= 100) m.placeBet(spare); return m.getState().balance; });
      check(left === 150, `the balance could not be spent down to 150 units for the short-stake check (it is ${left})`);
      for (let i = 0; i < 2; i++) await page.click('.gdf-step[aria-label="Raise bet"]');
      const n0 = (await rounds()).length;
      await page.click('.gdf-spin');
      await page.waitForTimeout(250);
      const a = await page.evaluate(() => ({ line: document.querySelector('.gdf-line').textContent, nudge: document.querySelector('.gdf-step[aria-label="Lower bet"]').classList.contains('nudge'), toast: [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | '), spinOff: document.querySelector('.gdf-spin').disabled }));
      const wantLine = `A spin costs ${money(500)} and you have ${money(150)}. Lower the bet to ${money(100)}.`;
      check(a.line === wantLine, `with B1.50 and a B5.00 bet the status line reads "${a.line}", not "${wantLine}"`);
      check(a.nudge, 'the minus button was not pointed out when the balance was under the stake');
      check(!/Not enough/.test(a.toast), `the old toast still shows: ${a.toast}`);
      check((await rounds()).length === n0 && !a.spinOff, 'a spin the balance could not cover played a round or left SPIN disabled');
      check((await page.evaluate(async () => (await import('/js/store.js')).getState().balance)) === 150, 'a spin the balance could not cover moved the balance');
      // the bet the line names can be played
      for (let i = 0; i < 2; i++) await page.click('.gdf-step[aria-label="Lower bet"]');
      const r = await spinOnce(MIN_BET);
      check(r.before === 150, `the spin at the bet the line named started from ${r.before} units, not 150`);
      console.log(`short of the stake: "${a.line}"; the minus button is pointed out, nothing is played, and the B1.00 spin then plays`);
    }
    const sounds = await page.evaluate(() => [...new Set(window.__sfxLog.map((x) => x.name))].filter((x) => x.startsWith('gf')).sort());
    for (const s of ['gfdrop', 'gfwhoosh', 'gfwin', 'gfpop', 'gfbomb', 'gfmult', 'gftrigger', 'gfbig', 'gftotal']) check(sounds.includes(s), `the sound ${s} was never asked for`);
    console.log(`paid spins: 12 at ${money(MIN_BET)}, ${wins} paid, ${money(paid)} in all; ante spin played at ${money(MIN_BET * 1.25)}`);
    console.log('sounds asked for: ' + sounds.join(' '));
    await context.close();
  } finally { await browser.close(); server.close(); }
  for (const e of errors) fails.push('page error: ' + e);
  if (fails.length) { console.log('FAIL\n  ' + fails.join('\n  ')); process.exit(1); }
  console.log(ROUTE + ': ok');
  process.exit(0);
})().catch((e) => { console.log('FAIL ' + (e && e.stack || e)); process.exit(1); });
