// Checks the Gem Rush machine (art lane, 2026-11-23): its reels show the HD sprites, spins land on real pictures,
// and the sins keep their own SVG symbols. Headless, about a minute.
//
// Usage: node tools/playtest/gem-rush-machine.cjs            (run from the repo root)
// Exit 0 when every check passes, 1 with the failed checks listed otherwise.
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const failures = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures.push(what); };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // audio.js catches a failing sound and only warns, so a broken sound would be silent: count those warnings as errors
  page.on('console', (m) => { if (m.type() === 'warning' && /sfx failed/.test(m.text())) errors.push(m.text()); });
  try {
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .strip img', { timeout: 15000 });
    await page.waitForTimeout(800);
    // the bet starts at 5 tokens, and the checks spin about 40 times: drop it to the minimum (1 token), so a run of losses cannot
    // empty the balance. An empty balance refuses every spin without a sound, which was the cause of an earlier flaky failure.
    for (let k = 0; k < 2; k++) await page.click('.machine-gem-rush button.step[aria-label="Lower bet"]');

    // 1. the reel pictures are the HD sprites and they have loaded
    const sprites = await page.$$eval('.machine-gem-rush .strip img', (imgs) => imgs.map((i) => ({ src: i.currentSrc || i.src, w: i.naturalWidth })));
    check(sprites.length === 20, `Gem Rush shows its reel pictures (${sprites.length} cells: 5 reels, each a filler and three rows)`);
    check(sprites.every((s) => s.src.includes('assets/symbols-3d/webp/')), 'every Gem Rush cell uses the HD sprites (assets/symbols-3d/webp)');
    check(sprites.every((s) => s.w > 0), 'every HD sprite has loaded (no broken picture)');
    // the cabinet frame is the Blender-rendered ring (tools/assets/gemrush-frame.py), used as a 9-slice border
    const frame = await page.$eval('.machine-gem-rush .frame', (f) => getComputedStyle(f).borderImageSource);
    // the base frame's copy per density is gemrush-frame-band-<W>.webp (queue 428 item 12); the 1024 px gemrush-frame.webp is its reference
    check(/gemrush-frame(-band-\d+(-lossless)?)?\.webp/.test(frame), 'the cabinet frame is the Blender-rendered ring (border-image)');
    const frameOk = await page.evaluate(async () => (await fetch('assets/machine/gemrush-frame.webp')).ok);
    check(frameOk, 'the rendered frame file is served');
    const plaque = await page.$eval('.machine-gem-rush .plaque', (p) => getComputedStyle(p).borderImageSource);
    // the base plaque's copy per density is gemrush-plaque-band-<W>.webp (queue 428 item 13); the 480 px gemrush-plaque.webp is its fallback
    check(/gemrush-plaque(-band-\d+(-lossless)?)?\.webp/.test(plaque), 'the title plaque is the Blender-rendered gold plate (border-image)');
    const velvet = await page.$eval('.machine-gem-rush .reels', (r) => getComputedStyle(r).backgroundImage);
    check(/reel-velvet(-768|-1024)?\./.test(velvet), 'the reel window is the Blender-rendered velvet (512 px on a phone, 768 px on a 1x wide screen, 1024 px on a 2x wide screen)');
    const spin = await page.$eval('.machine-gem-rush .btn-spin', (x) => getComputedStyle(x).backgroundImage);
    check(/spin-gem(-\d+)?\./.test(spin), 'the spin button is the Blender-rendered gold pill');
    const glass = await page.$eval('.machine-gem-rush .reels-wrap', (x) => getComputedStyle(x, '::before').backgroundImage);
    check(glass.includes('reel-glass.'), 'the reel glass is the GIMP-painted overlay');
    const bezel = await page.$eval('.machine-gem-rush .frame', (x) => getComputedStyle(x, '::after').borderImageSource);
    // the bezel's copy per density is window-bezel-<W>.webp (queue 428 item 9); window-bezel.webp is its fallback
    check(/window-bezel(-\d+)?\.webp/.test(bezel), 'the window bezel is the Blender-rendered gold ring');
    const logo = await page.$eval('.machine-gem-rush .logo', (x) => getComputedStyle(x).backgroundImage);
    check(/logo-gem-rush(-\d+)?\./.test(logo), 'the title is the Blender-rendered 3D gold logo');
    const stage = await page.$eval('.stage.machine-gem-rush', (x) => getComputedStyle(x).backgroundImage);
    check(stage.includes('stage-gem.'), 'the stage is the Blender-rendered crystal backdrop');
    const winGlow = await page.$eval('.machine-gem-rush .hud-cell.win', (x) => getComputedStyle(x).backgroundImage);
    check(winGlow.includes('glow-ring'), 'the WIN counter has the Blender-rendered gold glow (glow-ring, at 1x the -128 copy)');

    // 2. spins land and show a result, with every picture still loaded
    const bad = [];
    let streak = null;
    let glint = null;
    for (let n = 0; n < 6; n++) {
      await page.click('.machine-gem-rush .btn-spin');
      if (n === 0) { // while the first spin runs: the turning reel streaks, and the first reel to land sweeps its light
        await page.waitForSelector('.machine-gem-rush .reel.spinning', { timeout: 5000 });
        streak = await page.$eval('.machine-gem-rush .reel.spinning', (r) => getComputedStyle(r, '::after').animationName);
        // the landing class lasts 360 ms: read the glint in the same frame the class is first seen, not after a round trip (a late read gave none once)
        const landed = await page.waitForFunction(() => { const r = document.querySelector('.machine-gem-rush .reel.thud'); if (r) window.__glintSeen = getComputedStyle(r, '::before').animationName; return !!r; }, null, { timeout: 15000 }).then(() => true).catch(() => false);
        glint = landed ? await page.evaluate(() => window.__glintSeen) : null;
      }
      await page.waitForFunction(() => !document.querySelector('.machine-gem-rush .btn-spin')?.disabled && !/Spinning/.test(document.querySelector('.machine-gem-rush .win-lines')?.textContent || ''), null, { timeout: 30000 });
      const after = await page.$$eval('.machine-gem-rush .strip img', (imgs) => imgs.filter((i) => i.complete && i.naturalWidth === 0).length);
      bad.push(after);
      await page.waitForTimeout(250);
    }
    check(bad.every((b) => b === 0), 'after six spins no reel picture failed to load');

    // 2a. motion: the streaks run on a turning reel, the light sweeps a landing one, the keyframes are loaded and a big win rumbles the cabinet
    check(streak === 'gr-streak', `a turning reel streaks (animation: ${streak})`);
    check(glint === 'gr-glint', `a landing reel sweeps a band of light (animation: ${glint})`);
    const keyframes = await page.evaluate(() => {
      const names = new Set();
      for (const sheet of document.styleSheets) {
        try { for (const r of sheet.cssRules) if (r instanceof CSSKeyframesRule) names.add(r.name); } catch (e) { /* a sheet from another origin: skip */ }
      }
      return [...names];
    });
    for (const want of ['gr-settle', 'gr-glint', 'gr-streak', 'gr-rumble', 'gr-starturn', 'gr-crownflare', 'gr-plaque-shine', 'gr-halo']) check(keyframes.includes(want), `the motion ${want} is loaded`);
    const rumble = await page.$eval('.machine-gem-rush .cabinet', (c) => { c.classList.add('big-win'); const n = getComputedStyle(c).animationName; c.classList.remove('big-win'); return n; });
    check(rumble === 'gr-rumble', `a big win rumbles the cabinet (animation: ${rumble})`);
    const halo = await page.$eval('.machine-gem-rush .cabinet', (c) => { c.classList.add('big-win'); const n = getComputedStyle(c.querySelector('.plaque')).animationName; c.classList.remove('big-win'); return n; });
    check(halo === 'gr-halo', `a big win flares the plaque halo (animation: ${halo})`);
    // the star and crown classes a random opening spin can leave on the cabinet would change the big-win picture: these reads are of a big win on its own
    const bezelFlash = await page.$eval('.machine-gem-rush .cabinet', (cab) => { cab.classList.remove('star-win', 'crown-win'); cab.classList.add('big-win'); const n = getComputedStyle(cab.querySelector('.frame'), '::after').animationName; cab.classList.remove('big-win'); return n; });
    check(bezelFlash === 'gr-bezel', `a big win flashes the window bezel (animation: ${bezelFlash})`);
    // the bulbs blink twice as fast on a big win, and stay still under reduced motion (video target; Vision item 3)
    const bulbs = await page.$eval('.machine-gem-rush .cabinet', (cab) => { cab.classList.add('big-win'); const cs = getComputedStyle(cab.querySelector('.frame'), '::before'); const r = [cs.animationName, cs.animationDuration]; cab.classList.remove('big-win'); return r; });
    check(bulbs[0] === 'gr-bulbs' && bulbs[1] === '0.36s', `a big win makes the bulbs blink faster (${bulbs.join(', ')})`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const bulbsStill = await page.$eval('.machine-gem-rush .cabinet', (cab) => { cab.classList.add('big-win'); const n = getComputedStyle(cab.querySelector('.frame'), '::before').animationName; cab.classList.remove('big-win'); return n; });
    check(bulbsStill === 'none', 'reduced motion keeps the bulbs still on a big win');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const pileBg = await page.$eval('.machine-gem-rush .cabinet', (cab) => { cab.classList.remove('pile-s', 'pile-m'); cab.classList.add('pile-l'); const n = getComputedStyle(cab.querySelector('.hud-cell.win')).backgroundImage; cab.classList.remove('pile-l'); return n; });
    check(/coin-pile(-140)?\.webp/.test(pileBg), 'a big win puts the coin heap on the WIN counter');
    // the heap is sized by the win: the class decides the picture (small under 30x, medium under 100x, the large one from 100x)
    const tiers = await page.evaluate(() => {
      const cab = document.querySelector('.machine-gem-rush .cabinet');
      cab.classList.remove('star-win', 'crown-win'); // the big win's own heap (a star or crown win left by an opening spin would change the picture)
      const bg = (cls) => { cab.classList.add(cls); const v = getComputedStyle(cab.querySelector('.hud-cell.win')).backgroundImage; cab.classList.remove(cls); return v; };
      return { s: bg('pile-s'), m: bg('pile-m'), l: bg('pile-l') };
    });
    check(/coin-pile-s(-72)?\.webp/.test(tiers.s) && /coin-pile-m(-112)?\.webp/.test(tiers.m) && /coin-pile(-140)?\.webp/.test(tiers.l), `the coin heap steps up: small, medium and large pictures for the three win sizes (s ${tiers.s.slice(-45)}; m ${tiers.m.slice(-45)}; l ${tiers.l.slice(-45)})`);
    // the heap is its own class, so it stays on the counter once the rumble has ended: the big-win card covers the counter for 3.8 s, and a heap that cleared with the rumble (2.2 s) was never seen (art lane, round 161 WA)
    const stays = await page.$eval('.machine-gem-rush .cabinet', (cab) => { cab.classList.remove('big-win', 'star-win', 'crown-win'); cab.classList.add('pile-m'); const n = getComputedStyle(cab.querySelector('.hud-cell.win')).backgroundImage; cab.classList.remove('pile-m'); return n; });
    check(/coin-pile-m(-112)?\.webp/.test(stays), 'the coin heap stays on the WIN counter once the big-win rumble has ended');
    const line = await page.$eval('.machine-gem-rush .win-lines', (el) => el.textContent.trim());
    check(line.length > 0 && !/Spinning/.test(line), `a spin shows its result (last: "${line.slice(0, 60)}")`);

    // 2b. sound: the drum ratchets once a spin, each reel knocks as it stops, and a win rings or sings
    await page.evaluate(() => { window.__sfxLog = []; });
    const sfxNames = () => page.evaluate(() => window.__sfxLog.map((e) => e.name));
    const WIN_SOUNDS = ['gemring', 'tier', 'shimmer', 'royal'];
    let spins = 0;
    let heard = false;
    let coinsInFlight = 0;
    let coinSrc = [];
    // the sound loop starts with a forced win (three sevens across the middle line), so a win sound is always proven; the loop still goes on until one plays
    await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      // five sevens on the middle line: a big win at any bet. Three sevens pay less than the bet at some bets, so they are quiet, make no win sound, and the loop below then needed luck (LA)
      const s = [0, 1, 2, 3, 4].map((r) => { for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'seven') return k; return 0; });
      const queue = [...s];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
    });
    while (spins < 30 && !heard) {
      await page.click('.machine-gem-rush .btn-spin');
      await page.waitForFunction(() => !document.querySelector('.machine-gem-rush .btn-spin')?.disabled && !/Spinning/.test(document.querySelector('.machine-gem-rush .win-lines')?.textContent || ''), null, { timeout: 30000 });
      spins++;
      heard = (await sfxNames()).some((n) => WIN_SOUNDS.includes(n));
      if (heard) {
        // the coins are read in flight, with the count: a coin is removed when its flight ends, so a read after the spin loop finds none (the check failed on that timing)
        coinsInFlight = await page.$$eval('.gr-coin', (els) => els.length);
        coinSrc = await page.$$eval('.gr-coin', (els) => els.map((e) => e.style.backgroundImage || ''));
      }
      if (heard) {
        const flared = await page.waitForFunction(() => document.querySelector('.machine-gem-rush .hud-cell.win')?.classList.contains('landed'), null, { timeout: 3000 }).then(() => true).catch(() => false);
        check(flared, 'the WIN counter flares when the last coin lands');
      }
    }
    const names = await sfxNames();
    const diag = await page.evaluate(() => ({ bal: document.querySelector('.machine-gem-rush .hud-val')?.textContent, modal: document.querySelector('.modal, dialog[open], .lock')?.className || null, last: document.querySelector('.machine-gem-rush .win-lines')?.textContent }));
    check(names.filter((n) => n === 'ratchet').length === spins, `the drum ratchets once a spin (${spins} spins; balance ${diag.bal}, modal ${diag.modal}, last: ${diag.last})`);
    check(names.filter((n) => n === 'reelstop').length === spins * 5, 'each reel knocks as it stops (five a spin)');
    check(coinsInFlight > 0, `a win sends coins to the WIN counter (${coinsInFlight} in flight as it lands)`);

    check(coinSrc.length > 0 && coinSrc.every((s) => s.includes('coin-spin.')), 'the flying coins turn over: each is the Blender-rendered eight-frame coin strip (assets/machine/coin-spin.webp)');

    check(heard, `a win rings or sings within ${spins} spins (gemring, tier, shimmer or royal)`);

    // 2d. anticipation: force three sevens across the first three drums on the middle line (the random source is queued,
    // see js/rng.js), then check the cue plays, the last drum turns slowly and the sevens land on the middle line
    const stops = await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      const s = [0, 1, 2].map((r) => {
        for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'seven') return k;
        return -1;
      });
      const queue = [...s, 0, 0];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
      return s;
    });
    check(stops.every((k) => k >= 0), `three sevens can be lined up on the middle line (stops ${stops.join(', ')})`);
    await page.evaluate(() => { window.__sfxLog = []; });
    // a new spin clears the WIN counter's coin heap (round 161 WA): a heap set by hand here must be gone once the spin has started
    await page.$eval('.machine-gem-rush .cabinet', (cab) => cab.classList.add('pile-l'));
    await page.click('.machine-gem-rush .btn-spin');
    const heapCleared = await page.waitForFunction(() => !/pile-/.test(document.querySelector('.machine-gem-rush .cabinet')?.className || ''), null, { timeout: 3000 }).then(() => true).catch(() => false);
    check(heapCleared, "a new spin clears the WIN counter's coin heap");
    const anticipating =await page.waitForSelector('.machine-gem-rush .cabinet.anticipate', { timeout: 3000 }).then(() => true).catch(() => false);
    check(anticipating, 'the cabinet shows the anticipation cue while the last drum turns');
    await page.waitForFunction(() => !document.querySelector('.machine-gem-rush .btn-spin')?.disabled && !/Spinning/.test(document.querySelector('.machine-gem-rush .win-lines')?.textContent || ''), null, { timeout: 30000 });
    const tensionPlayed = (await sfxNames()).includes('tension');
    check(tensionPlayed, 'the riser (tension) plays with it');
    const middle = await page.$$eval('.machine-gem-rush .strip', (strips) => strips.slice(0, 3).map((st) => st.children[2]?.alt || ''));
    check(middle.every((alt) => alt === 'Lucky 7'), `the three sevens land on the middle line (${middle.join(' | ')})`);
    const sevenHalo = await page.$$eval('.machine-gem-rush .strip img[data-sym="seven"]', (imgs) => imgs.filter((i) => (i.getAttribute('src') || '').includes('seven-halo')).length);
    check(sevenHalo > 0, `the winning sevens show the Lucky Seven halo (${sevenHalo} cells)`);
    check((await page.$('.machine-gem-rush .cabinet.anticipate')) === null, 'the anticipation cue clears when the spin ends');

    // 2e. the crown wild: three crowns across the first three drums on the middle line pay, and the winning crowns show the haloed picture
    const crownStops = await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      const s = [0, 1, 2].map((r) => {
        for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'crown') return k;
        return -1;
      });
      const queue = [...s, 0, 0];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
      return s;
    });
    check(crownStops.every((k) => k >= 0), `three crowns can be lined up on the middle line (stops ${crownStops.join(', ')})`);
    await page.click('.machine-gem-rush .btn-spin');
    await page.waitForFunction(() => !document.querySelector('.machine-gem-rush .btn-spin')?.disabled && !/Spinning/.test(document.querySelector('.machine-gem-rush .win-lines')?.textContent || ''), null, { timeout: 30000 });
    const haloed = await page.$$eval('.machine-gem-rush .strip img[data-sym="crown"]', (imgs) => imgs.filter((i) => (i.getAttribute('src') || '').includes('crown-halo')).length);
    check(haloed > 0, `a winning crown shows the haloed picture (${haloed} cells)`);
    const crownTint = await page.evaluate(() => ({ cls: document.querySelector('.machine-gem-rush .cabinet')?.classList.contains('crown-win') ?? false, anim: getComputedStyle(document.querySelector('.machine-gem-rush .cabinet .plaque')).animationName }));
    check(crownTint.cls && crownTint.anim === 'gr-halo-crown', `a crown line win tints the plaque halo (animation: ${crownTint.anim})`);
    const crownRest = await page.evaluate(() => ({ bezel: getComputedStyle(document.querySelector('.machine-gem-rush .frame'), '::after').animationName, win: getComputedStyle(document.querySelector('.machine-gem-rush .hud-cell.win')).boxShadow }));
    check(crownRest.bezel === 'gr-bezel-crown', `a crown line win tints the window bezel (animation: ${crownRest.bezel})`);
    check(crownRest.win.includes('200, 150, 255'), 'a crown line win gives the WIN counter a violet glow');
    // the cells that do not pay dim during a win (round-five item R)
    await page.waitForFunction(() => !!document.querySelector('.machine-gem-rush .cabinet.winning .strip img.win'), null, { timeout: 5000 }).catch(() => {}); // the win's class and its paying cells land with the result (a run read 0 dimmed when only the class had landed)
    // the win tag counts up from zero (round-twenty-nine item YD): record each text the tag shows, from the win on
    await page.evaluate(() => { window.__tagSeq = []; window.__tagObs?.disconnect(); window.__tagObs = new MutationObserver(() => { document.querySelectorAll('.machine-gem-rush .win-tag').forEach((t) => { const v = t.textContent; if (window.__tagSeq.at(-1) !== v) window.__tagSeq.push(v); }); }); window.__tagObs.observe(document.body, { subtree: true, childList: true, characterData: true }); });
    // the dim fades in over 0.35 s: wait for the opacity to settle at 0.7, not for a fixed time (a fixed 450 ms read 0 dimmed in some runs)
    await page.waitForFunction(() => [...document.querySelectorAll('.machine-gem-rush .cabinet.winning .strip img:not(.win)')].some((i) => getComputedStyle(i).opacity === '0.7'), null, { timeout: 4000 }).catch(() => {});
    const dimmed = await page.$$eval('.machine-gem-rush .cabinet.winning .strip img:not(.win)', (els) => els.map((e) => getComputedStyle(e).opacity));
    check(dimmed.length > 0 && dimmed.some((o) => o === '0.7'), `the cells that do not pay dim during a win (${dimmed.filter((o) => o === '0.7').length} dimmed of ${dimmed.length}; values ${JSON.stringify([...new Set(dimmed)])})`);
    // the amount of each line win sits on its middle cell (video target 3)
    const winTags = await page.$$eval('.machine-gem-rush .win-tag', (els) => els.map((e) => e.textContent || ''));
    check(winTags.length > 0 && winTags.every((x) => /\d/.test(x)), `a crown line win tags its amount on the middle cell (${winTags.join(', ') || 'no tags'})`);
    const tagSeq = await page.evaluate(() => { window.__tagObs?.disconnect(); return window.__tagSeq || []; });
    check(new Set(tagSeq).size >= 3 && winTags.every((x) => tagSeq.includes(x)), `the win tag counts up to its amount under motion (${tagSeq.length} readings: ${tagSeq.slice(0, 5).join(' | ')})`);
    // the tag has a gold coin before its amount, drawn in CSS (round-twenty-nine item YE)
    // under the short-desktop zoom (css/scene.css, T100-A) computed lengths are in unzoomed px and are snapped to device pixels,
    // so the coin is read to within 0.05 px rather than as the exact string "12px"
    const coin = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .win-tag'); if (!tg) return null; const c = getComputedStyle(tg, '::before'); const z = parseFloat(getComputedStyle(document.querySelector('.stage.machine-gem-rush') || document.body).zoom) || 1; return { w: c.width, h: c.height, d: c.display, z }; });
    check(!!coin && Math.abs(parseFloat(coin.w) - 12) < 0.05 && Math.abs(parseFloat(coin.h) - 12) < 0.05 && coin.d === 'inline-block', `the win tag has a 12 px gold coin before its amount (${JSON.stringify(coin)})`);
    // EE (round-thirty-five item EE): the tag's figures are tabular, so the count does not change the tag's width
    const tabularFig = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .win-tag'); return tg ? getComputedStyle(tg).fontVariantNumeric : null; });
    const payingPop = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .cabinet.winning .win-tag'); return tg ? getComputedStyle(tg).animationDuration : null; });
    check(payingPop === '0.35s', `a paying tag pops in 0.35 s (the control for HB; animation: ${payingPop})`);
    check(!!tabularFig && tabularFig.includes('tabular-nums'), `the win tag's figures are tabular (font-variant-numeric: ${tabularFig})`);
    // a crown line win's tag takes the crown's violet (round-thirty-one item AD); with the crown class off, the same tag is gold again (the control)
    const crownTag = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .cabinet.crown-win .win-tag'); return tg ? getComputedStyle(tg).boxShadow : null; });
    check(!!crownTag && crownTag.includes('200, 150, 255'), `a crown line win's tag takes the crown's violet rim (box-shadow: ${crownTag})`);
    const goldTag = await page.evaluate(() => { const cab = document.querySelector('.machine-gem-rush .cabinet'); const tg = document.querySelector('.machine-gem-rush .win-tag'); if (!cab || !tg) return null; cab.classList.remove('crown-win'); const v = getComputedStyle(tg).boxShadow; cab.classList.add('crown-win'); return v; });
    check(!!goldTag && goldTag.includes('255, 214, 90') && !goldTag.includes('200, 150, 255'), `without the crown the tag keeps its gold rim (control: ${goldTag})`);
    // one gold glint crosses the tag as it lands (round-thirty item ZD)
    const tagGlint = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .win-tag'); return tg ? getComputedStyle(tg, '::after').animationName : null; });
    check(tagGlint === 'gr-tag-shine', `the win tag takes one gold glint under motion (animation: ${tagGlint})`);
    // the reel window washes in the crown's colour on a line win, and fades back (video target: Vision item 3)
    const washing = await page.$eval('.machine-gem-rush .reels', (x) => ({ on: x.classList.contains('wash'), shadow: getComputedStyle(x).boxShadow }));
    check(washing.on && washing.shadow.includes('200, 150, 255'), 'a crown line win washes the reel window in the crown colour');
    // the WIN figure stays brighter while the win stands (round-seven item AD): a crown line win is still on the reels here
    const winStand = await page.$eval('.machine-gem-rush .cabinet.winning .hud-cell.win .win-amount', (x) => getComputedStyle(x).filter).catch(() => 'none');
    check(winStand.includes('0.9'), `the WIN figure stays brighter while a win stands (filter: ${winStand.slice(0, 70)})`);
    // the WIN cell has a gold underline while a win stands (round-seventeen item KC)
    const winLine = await page.$eval('.machine-gem-rush .cabinet.winning .hud-cell.win', (x) => getComputedStyle(x, '::after').backgroundColor).catch(() => 'none');
    check(winLine === 'rgb(255, 214, 90)', `the WIN cell has a gold underline while a win stands (${winLine})`);
    const lampGlow = await page.$eval('.machine-gem-rush .reels', (x) => getComputedStyle(x, '::before').filter).catch(() => 'none');
    check(lampGlow.includes('200, 150, 255'), `the top lamp bar takes the crown colour during the wash (filter: ${lampGlow.slice(0, 80)})`);
    // a spinning reel has a gold edge (round-sixteen item JD)
    const reelEdge = await page.evaluate(() => { const r = document.querySelector('.machine-gem-rush .reel'); r.classList.add('spinning'); const s = getComputedStyle(r, '::after').boxShadow; r.classList.remove('spinning'); return s; });
    check(reelEdge.includes('255, 214, 90'), 'a spinning reel has a gold edge');
    // the gold specks drift on the stage while Auto spins runs (round-nine item CD)
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.add('auto-on'));
    const dust = await page.$eval('.stage.machine-gem-rush', (x) => getComputedStyle(x, '::after').animationName).catch(() => 'none');
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.remove('auto-on'));
    check(dust === 'gr-dust', `gold specks drift on the stage while Auto spins runs (animation: ${dust})`);
    const glassFlash = await page.$eval('.machine-gem-rush .reels-wrap', (x) => getComputedStyle(x, '::before').animationName).catch(() => 'none');
    check(glassFlash === 'gr-glass-flash', `the reel glass catches the light during the win wash (animation: ${glassFlash})`);

    // 2f. the star scatter: three stars across the first three drums on the middle line pay anywhere, and the winning stars show the burst
    const starStops = await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      const s = [0, 1, 2].map((r) => {
        for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'star') return k;
        return -1;
      });
      const queue = [...s, 0, 0];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
      return s;
    });
    check(starStops.every((k) => k >= 0), `three stars can be lined up on the middle line (stops ${starStops.join(', ')})`);
    await page.click('.machine-gem-rush .btn-spin');
    await page.waitForFunction(() => !document.querySelector('.machine-gem-rush .btn-spin')?.disabled && !/Spinning/.test(document.querySelector('.machine-gem-rush .win-lines')?.textContent || ''), null, { timeout: 30000 });
    const burst = await page.$$eval('.machine-gem-rush .strip img[data-sym="star"]', (imgs) => imgs.filter((i) => (i.getAttribute('src') || '').includes('star-burst')).length);
    check(burst > 0, `a winning star shows the burst (${burst} cells)`);
    // 2g. the paying gems: four cherries (rubies, which pay from four up) and three diamonds across the middle line pay, and the winning cells show their halo
    for (const [sym, pic, drums] of [['cherry', 'ruby-halo', 4], ['diamond', 'diamond-halo', 3], ['lemon', 'topaz-halo', 4], ['grape', 'amethyst-halo', 3], ['bell', 'emerald-halo', 3], ['bar', 'bars-halo', 3]]) {
      const gemStops = await page.evaluate(async ([symbol, n]) => {
        const m = await import('/js/games/slots-math.js');
        const s = Array.from({ length: n }, (_, r) => {
          for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === symbol) return k;
          return -1;
        });
        const queue = [...s, 0, 0];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        return s;
      }, [sym, drums]);
      check(gemStops.every((k) => k >= 0), `${drums} of the ${sym} symbol can be lined up on the middle line (stops ${gemStops.join(', ')})`);
      await page.click('.machine-gem-rush .btn-spin');
      await page.waitForFunction(() => !document.querySelector('.machine-gem-rush .btn-spin')?.disabled && !/Spinning/.test(document.querySelector('.machine-gem-rush .win-lines')?.textContent || ''), null, { timeout: 30000 });
      const haloCells = await page.$$eval(`.machine-gem-rush .strip img[data-sym="${sym}"]`, (imgs, p) => imgs.filter((i) => (i.getAttribute('src') || '').includes(p)).length, pic);
      check(haloCells > 0, `a winning ${sym} shows its halo (${pic}, ${haloCells} cells)`);
    }

    // 2c. music: Gem Rush picks one of its five tunes each time it opens; other games keep theirs
    const tunes = await page.evaluate(async () => {
      const a = await import('/js/audio.js');
      const seen = new Set();
      for (let i = 0; i < 60; i++) seen.add(a.trackFor('slots', 'gem'));
      return { seen: [...seen], other: a.trackFor('gem3d', 'gem'), running: a.getState().running };
    });
    check(tunes.seen.length === 5 && tunes.seen.every((t) => ['gem', 'gemcrown', 'gemjackpot', 'gemstomp', 'gemvelvet'].includes(t)), `Gem Rush picks among its five tunes (${tunes.seen.join(', ')})`);
    check(tunes.other === 'gem', 'other games keep their own track');
    // each tune really plays: start it, let the sequencer run, and read back its title (a bad step would be a page error)
    const titles = { gem: 'Gem Rush Anthem', gemcrown: 'Crown Rush', gemjackpot: 'Jackpot Swing', gemstomp: 'Star Scatter Stomp', gemvelvet: 'Velvet Crown' };
    const played = await page.evaluate(async (names) => {
      const a = await import('/js/audio.js');
      const out = {};
      for (let k = 0; k < 120 && a.getMode(); k++) await new Promise((r) => setTimeout(r, 100)); // a tension moment from the spins above holds its loop for up to 8 s
      for (const name of names) { a.setTrack(name); await new Promise((r) => setTimeout(r, 400)); out[name] = a.getState().track; }
      return out;
    }, Object.keys(titles));
    for (const [name, title] of Object.entries(titles)) check(played[name] === title, `the tune ${name} plays as "${title}" (got "${played[name]}")`);
    // the sounds above are only built when the audio engine runs, so this says whether the new sound code really ran
    check(tunes.running === true, 'the audio engine runs in the browser, so the new sounds were built and not skipped');

    // 3. the sins and Boost keep their own pictures (the dressing is for the base Gem Rush only)
    await page.goto(base + '#/pride', { waitUntil: 'load' });
    await page.waitForSelector('.strip img', { timeout: 15000 });
    await page.waitForTimeout(600);
    const sinSrc = await page.$$eval('.strip img', (imgs) => imgs.map((i) => i.getAttribute('src') || ''));
    check(sinSrc.length > 0 && sinSrc.every((s) => !s.includes('symbols-3d')), 'Pride keeps its own symbols (no HD sprites, no machine dressing)');
    check((await page.$('.machine-gem-rush')) === null, 'Pride does not carry the Gem Rush machine class');

    // 3. Gem Rush Boost is the same machine: the velvet window, the HD sprites and the machine dressing, with its own title
    await page.goto(base + '#/slotsboost', { waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .strip img', { timeout: 15000 });
    await page.waitForTimeout(600);
    const boostReels = await page.$eval('.machine-gem-rush .reels', (r) => getComputedStyle(r).backgroundImage);
    check(/reel-velvet(-768|-1024)?\./.test(boostReels), 'Gem Rush Boost has the velvet reel window');
    const boostTitle = await page.$eval('.machine-gem-rush .logo', (l) => l.textContent.trim());
    check(/GEM RUSH BOOST/i.test(boostTitle), `Gem Rush Boost keeps its own title ("${boostTitle}")`);
    const boostSprites = await page.$$eval('.machine-gem-rush .strip img', (imgs) => imgs.length > 0 && imgs.every((i) => (i.getAttribute('src') || '').includes('symbols-3d/webp/')));
    check(boostSprites, 'Gem Rush Boost draws the HD sprites');
    // 4. a sin machine's win: Pride's sevens (its own symbol) line up on the middle line, and the winning cells carry the shared win glow
    await page.goto(base + '#/pride', { waitUntil: 'load' });
    await page.waitForSelector('.strip img', { timeout: 15000 });
    await page.waitForTimeout(600);
    for (let k = 0; k < 2; k++) await page.click('button.step[aria-label="Lower bet"]');
    const prideStops = await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      const s = [0, 1, 2].map((r) => {
        for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'seven') return k;
        return -1;
      });
      const queue = [...s, 0, 0];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
      return s;
    });
    check(prideStops.every((k) => k >= 0), `Pride: three sevens can be lined up (stops ${prideStops.join(', ')})`);
    await page.click('.btn-spin');
    await page.waitForFunction(() => !document.querySelector('.btn-spin')?.disabled && !/Spinning/.test(document.querySelector('.win-lines')?.textContent || ''), null, { timeout: 30000 });
    const prideWin = await page.$$eval('.strip img.win', (imgs) => imgs.map((i) => ({ anim: getComputedStyle(i).animationName, src: i.getAttribute('src') || '' })));
    check(prideWin.length > 0 && prideWin.every((c) => c.anim.includes('winpop')), `Pride's winning sevens carry the shared win glow (${prideWin.length} cells)`);
    check(prideWin.length > 0 && prideWin.every((c) => c.src.includes('sins/win/pride-win')), 'Pride\'s winning sevens show the sin\'s own win glow (sins/win/pride-win)');

    // 5. the phone stage: at 390 px the tall crystal backdrop (stage-gem-portrait) replaces the landscape one
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .strip img', { timeout: 15000 });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    const phoneStage = await page.$eval('.stage.machine-gem-rush', (x) => getComputedStyle(x).backgroundImage);
    check(phoneStage.includes('stage-gem-portrait.'), 'at 390 px the stage is the tall crystal backdrop');
    // at desktop width the stage shows the landscape crystal backdrop, behind the cabinet (round-eleven item EB)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(200);
    const deskStage = await page.$eval('.stage.machine-gem-rush', (x) => getComputedStyle(x).backgroundImage).catch(() => 'none');
    await page.setViewportSize({ width: 390, height: 844 });
    check(deskStage.includes('stage-gem.') && !deskStage.includes('stage-gem-portrait.'), 'at 1280 px the stage is the landscape crystal backdrop');
    // the HUD labels line up across the row at desktop width (round-eleven item EC)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(200);
    const hudTops = await page.$$eval('.machine-gem-rush .hud-cell .label', (ls) => ls.map((l) => Math.round(l.getBoundingClientRect().top)));
    await page.setViewportSize({ width: 390, height: 844 });
    check(hudTops.length === 3 && Math.max(...hudTops) - Math.min(...hudTops) <= 1, `the HUD labels line up across the row at 1280 px (tops ${hudTops.join(', ')})`);
    // the title plate does not jump across the 600 px breakpoint (round-eleven item EE)
    const plateAt = {};
    for (const w of [599, 601]) { await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(250); plateAt[w] = await page.$eval('.machine-gem-rush .plaque', (x) => x.getBoundingClientRect().height).catch(() => 0); }
    await page.setViewportSize({ width: 390, height: 844 });
    const jump = Math.abs(plateAt[601] - plateAt[599]) / Math.max(1, plateAt[599]);
    check(plateAt[599] > 0 && jump <= 0.1, `the title plate does not jump across 600 px (599: ${Math.round(plateAt[599])} px, 601: ${Math.round(plateAt[601])} px)`);

    // 6. Auto spins: while the cabinet is auto-on, the Auto spins pill breathes with a gold ring; reduced motion stops it
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.add('auto-on'));
    await page.waitForTimeout(150);
    const autoAnim = await page.$eval('.pm-auto', (x) => getComputedStyle(x).animationName).catch(() => 'none');
    check(autoAnim.includes('gr-auto-ring'), 'Auto spins: the Auto pill breathes with a gold ring while the cabinet is auto-on');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(150);
    const autoStill = await page.$eval('.pm-auto', (x) => getComputedStyle(x).animationName).catch(() => 'none');
    check(autoStill === 'none', 'reduced motion stops the Auto ring');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // 6b. Auto spins: the glint travels along the top lamp bar while auto-on; reduced motion keeps the lamps still
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.add('auto-on'));
    await page.waitForTimeout(150);
    const lampAnim = await page.$eval('.stage.machine-gem-rush .reels', (x) => getComputedStyle(x, '::before').animationName).catch(() => 'none');
    check(lampAnim.includes('gr-lamp-chase'), `Auto spins: a glint travels along the top lamp bar while auto-on (animation: ${lampAnim})`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(150);
    const lampStill = await page.$eval('.stage.machine-gem-rush .reels', (x) => getComputedStyle(x, '::before').animationName).catch(() => 'none');
    check(lampStill === 'none', 'reduced motion keeps the top lamp bar still');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.remove('auto-on'));

    // 7. the TOTAL BET cell has a thin gold rim (an inset line on its ::after), inside its own box
    const betRim = await page.$eval('.machine-gem-rush .hud-cell.bet', (x) => getComputedStyle(x, '::after').boxShadow).catch(() => 'none');
    check(betRim.includes('inset') && betRim.includes('255, 214, 90'), 'the TOTAL BET cell has a gold rim');
    // the rim breathes while Auto spins runs, and stops under reduced motion (Vision item 5)
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.add('auto-on'));
    await page.waitForTimeout(120);
    const rimLive = await page.$eval('.machine-gem-rush .hud-cell.bet', (x) => getComputedStyle(x, '::after').animationName).catch(() => 'none');
    check(rimLive === 'gr-rim-live', `the TOTAL BET rim breathes while Auto spins runs (animation: ${rimLive})`);
    const sheenDur = await page.$eval('.machine-gem-rush .btn-spin', (x) => getComputedStyle(x, '::after').animationDuration).catch(() => 'none');
    check(sheenDur === '9s', `the SPIN sheen crosses slower during an auto run (${sheenDur})`);
    // the bet's coin stack shines once when the bet changes (round-three item J)
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.remove('auto-on'));
    await page.click('.machine-gem-rush .hud-cell.bet .step[aria-label="Raise bet"]');
    await page.waitForTimeout(60);
    const shine = await page.$eval('.machine-gem-rush .hud-cell.bet', (x) => ({ cls: x.classList.contains('bumped'), anim: getComputedStyle(x, '::before').animationName })).catch(() => ({ cls: false, anim: 'none' }));
    check(shine.cls && shine.anim === 'gr-coin-shine', `a bet change makes the coin stack shine once (animation: ${shine.anim})`);
    // the TOTAL BET figure glows once on a bet change (round-seven item AA)
    const betGlow = await page.$eval('.machine-gem-rush .hud-cell.bet .bet-amount', (x) => getComputedStyle(x).animationName).catch(() => 'none');
    check(betGlow === 'gr-bet-glow', `the TOTAL BET figure glows once on a bet change (animation: ${betGlow})`);
    // the TOTAL BET figure steps down while the bet is locked (round-fifteen item IB)
    const betLocked = await page.evaluate(() => { const c = document.querySelector('.machine-gem-rush .cabinet'); c.classList.add('auto-on'); const o = getComputedStyle(document.querySelector('.machine-gem-rush .hud-cell.bet .bet-amount')).opacity; c.classList.remove('auto-on'); return o; });
    check(betLocked === '0.8', `the TOTAL BET figure steps down while Auto runs (opacity ${betLocked})`);
    // a reel symbol lifts under a mouse (round-seven item AB)
    const hoverCell = await page.$('.machine-gem-rush .reel .strip img:nth-child(2)');
    if (hoverCell) { await hoverCell.hover({ timeout: 5000, force: true }).catch(() => {}); await page.waitForFunction(() => { const x = document.querySelector('.machine-gem-rush .reel .strip img:hover'); return !!x && getComputedStyle(x).translate.includes('-2px'); }, null, { timeout: 2000 }).catch(() => {}); } // the 0.15 s lift settles; a read mid-transition gave -1.85 px once
    const lift = await page.$eval('.machine-gem-rush .reel .strip img:hover', (x) => getComputedStyle(x).translate).catch(() => 'none');
    check(lift.includes('-2px'), `a reel symbol lifts 2 px under a mouse (translate: ${lift})`);
    const pulseFast = await page.$eval('.stage.machine-gem-rush', (x) => { x.querySelector('.cabinet').classList.add('big-win'); const d = getComputedStyle(x, '::before').animationDuration; x.querySelector('.cabinet').classList.remove('big-win'); return d; }).catch(() => 'none');
    check(pulseFast === '1.2s', `a big win quickens the stage's crystal pulse (${pulseFast})`);
    // the plaque's shine crosses twice as fast on a big win (round-five item S)
    const shineFast = await page.$eval('.machine-gem-rush .cabinet', (cab) => { cab.classList.add('big-win'); const d = getComputedStyle(cab.querySelector('.plaque'), '::after').animationDuration; cab.classList.remove('big-win'); return d; }).catch(() => 'none');
    check(shineFast === '2.5s', `a big win quickens the plaque's shine (${shineFast})`);
    // the bottom lamp row dims on a big win, so the top row carries it (round-six item V)
    const bottomLamp = await page.$eval('.machine-gem-rush .cabinet', (cab) => { cab.classList.add('big-win'); const o = getComputedStyle(cab.querySelector('.reels'), '::after').opacity; cab.classList.remove('big-win'); return o; }).catch(() => 'none');
    check(bottomLamp === '0.35', `a big win dims the bottom lamp row (opacity ${bottomLamp})`);
    // the frame glows steadily while Auto spins runs (round-six item W)
    const frameGlow = await page.$eval('.machine-gem-rush .cabinet', (cab) => { cab.classList.add('auto-on'); const s = getComputedStyle(cab.querySelector('.frame')).boxShadow; cab.classList.remove('auto-on'); return s; }).catch(() => 'none');
    check(frameGlow.includes('255, 210, 90'), 'the frame glows steadily while Auto spins runs');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(120);
    const rimStill = await page.$eval('.machine-gem-rush .hud-cell.bet', (x) => getComputedStyle(x, '::after').animationName).catch(() => 'none');
    check(rimStill === 'none', 'reduced motion keeps the TOTAL BET rim still');
    // a small lock mark follows the TOTAL BET label while Auto runs (round-eight item BA)
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.add('auto-on'));
    await page.waitForTimeout(120);
    const lockMark = await page.$eval('.machine-gem-rush .hud-cell.bet .label', (x) => { const cs = getComputedStyle(x, '::after'); return cs.content !== 'none' && cs.width !== '0px'; }).catch(() => false);
    check(lockMark, 'a lock mark follows the TOTAL BET label while Auto spins runs');
    // the SPIN sheen dims while SPIN is disabled, and shows when it is ready (round-eight item BB)
    const sheenBusy = await page.evaluate(() => { const b = document.querySelector('.machine-gem-rush .btn-spin'); b.disabled = true; const o1 = getComputedStyle(b, '::after').opacity; b.disabled = false; const o2 = getComputedStyle(b, '::after').opacity; return [o1, o2]; });
    check(sheenBusy[0] === '0.15' && sheenBusy[1] !== '0.15', `the SPIN sheen dims while SPIN is disabled (${sheenBusy.join(' / ')})`);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.remove('auto-on'));

    // 8. the big-win card's winged crest: a Gem Rush banner (tagged .gem-tier by js/games/slots.js) shows the crest above its title
    await page.evaluate(() => {
      const el = document.createElement('div');
      el.className = 'bw gem-tier';
      el.style.setProperty('--tone', '200, 150, 255');
      el.innerHTML = '<div class="bw-rays"></div><div class="bw-glow"></div><div class="bw-inner"><div class="bw-title">MEGA WIN</div><div class="bw-amount">₿80.00</div></div>';
      document.body.append(el);
    });
    await page.waitForTimeout(150);
    const crestBg = await page.$eval('.bw.gem-tier .bw-inner', (x) => getComputedStyle(x, '::after').backgroundImage).catch(() => 'none');
    check(/orn-gem-\d+\.webp/.test(crestBg), 'the Gem Rush big-win card shows the gem world\'s ornament');
    await page.waitForTimeout(1100); // its pop-in (0.15 s + 0.8 s) moves it; the resting place is what is measured
    const orn = await page.$eval('.bw.gem-tier .bw-inner', (x) => { const s = getComputedStyle(x, '::after'); return { end: parseFloat(s.top) + parseFloat(s.height), t: s.transform }; }).catch(() => null);
    check(!!orn && orn.end <= 1 && orn.t === 'none', `the ornament sits above the word, not over it (its foot is ${orn?.end} px below the top of the card text, transform ${orn?.t})`);
    const crestAnim = await page.$eval('.bw.gem-tier .bw-inner', (x) => getComputedStyle(x, '::after').animationName).catch(() => 'none');
    check(crestAnim === 'bwpop', `the ornament pops in as the card appears (animation: ${crestAnim})`);
    const tapLine = await page.$eval('.bw.gem-tier .bw-amount', (x) => getComputedStyle(x, '::after').content).catch(() => 'none');
    check(/TAP TO CONTINUE/.test(tapLine), 'the Gem Rush big-win card says it can be tapped away');
    // the TAP TO CONTINUE plate pulses once when the card appears (round-fifteen item ID)
    const tapPulse = await page.$eval('.bw.gem-tier .bw-amount', (x) => getComputedStyle(x, '::after').animationName).catch(() => 'none');
    check(tapPulse === 'gr-tap-pulse', `the TAP TO CONTINUE plate pulses once as the card appears (animation: ${tapPulse})`);
    // the card's title keeps one line at 320 px (round-ten item DA)
    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(150);
    const titleLines = await page.$eval('.bw.gem-tier .bw-title', (x) => { const lh = parseFloat(getComputedStyle(x).lineHeight) || parseFloat(getComputedStyle(x).fontSize); return Math.round(x.getBoundingClientRect().height / lh); }).catch(() => 0);
    await page.setViewportSize({ width: 390, height: 844 });
    check(titleLines === 1, `the Gem Rush card's title keeps one line at 320 px (${titleLines} line(s))`);
    // the card's rays take the win's colour (round-six item Y)
    const raysTone = await page.$eval('.bw.gem-tier .bw-rays', (x) => getComputedStyle(x).backgroundImage).catch(() => 'none');
    check(raysTone.includes('repeating-conic-gradient'), 'the big-win card has the gem world\'s rays');
    // the big-win amount glows in the same colour (round-fourteen item HC)
    const amountGlow = await page.$eval('.bw.gem-tier .bw-amount', (x) => getComputedStyle(x).filter).catch(() => 'none');
    check(amountGlow.includes('200, 150, 255'), 'the big-win amount glows in the win colour');
    // the ribbon takes a glow in the win's colour (round-sixteen item JE)
    const ribbonGlow = await page.$eval('.bw.gem-tier .bw-inner', (x) => getComputedStyle(x, '::before').filter).catch(() => 'none');
    check(ribbonGlow.includes('200, 150, 255'), 'the big-win ribbon takes a glow in the win colour');
    // the Paytable title takes one warm light pulse as it opens (round-four item O)
    await page.evaluate(() => { document.querySelectorAll('.bw').forEach((el) => el.remove()); [...document.querySelectorAll('button, a')].find((b) => b.textContent.trim() === 'Paytable')?.click(); });
    await page.waitForSelector('.modal .paytable.gem-paytable', { timeout: 8000 });
    const titleAnim = await page.$eval('.modal:has(.paytable.gem-paytable) h2', (x) => getComputedStyle(x).animationName).catch(() => 'none');
    check(titleAnim === 'none', `the Paytable title holds still in the light dialog (animation: ${titleAnim})`);
    // the paytable's rows rise in one after another on open (round-nine item CB)
    const rowAnim = await page.$$eval('.modal .paytable.gem-paytable tr', (rows) => rows.slice(1, 3).map((r) => getComputedStyle(r).animationName));
    check(rowAnim.every((n) => n === 'gr-row-in'), `the Paytable rows rise in as it opens (animation: ${rowAnim.join(', ')})`);
    // the crown row, the wild, carries a faint gold tint (round-fourteen item HB)
    const crownRow = await page.$eval('.modal .paytable.gem-paytable tbody tr:first-child', (r) => getComputedStyle(r).backgroundImage).catch(() => 'none');
    check(crownRow.includes('255, 201, 40'), 'the crown (wild) row of the Paytable carries a faint gold tint');
    // the crown's five-of-a-kind figure is bolder and gold (round-sixteen item JB)
    const topPrize = await page.$eval('.modal .paytable.gem-paytable tbody tr:first-child td:last-child', (x) => ({ w: getComputedStyle(x).fontWeight, c: getComputedStyle(x).color })).catch(() => ({ w: '', c: '' }));
    check(Number(topPrize.w) >= 800 && topPrize.c === 'rgb(138, 82, 0)', `the crown's five-of-a-kind figure is bolder and dark gold (weight ${topPrize.w}, colour ${topPrize.c})`);
    // the Paytable's star note sits under a gold left rule (round-seven item AC)
    const starRule = await page.$$eval('.modal .paytable.gem-paytable > p', (ps) => { const p = ps.find((x) => /Star pays anywhere/.test(x.textContent)); return p ? getComputedStyle(p).borderLeftWidth : 'none'; });
    check(starRule === '3px', `the Paytable's star note has a gold left rule (${starRule})`);
    // the title plate has a fine gold edge on desktop (round-seven item AE): measure at 1280 px, then back to the phone width
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(200);
    // the computed outline is in unzoomed px: at the short-desktop zoom (0.7) it reads 1.42857 px and is drawn 1 device px wide
    const plateEdge = await page.$eval('.machine-gem-rush .plaque', (x) => ({ w: getComputedStyle(x).outlineWidth, z: parseFloat(getComputedStyle(document.querySelector('.stage.machine-gem-rush') || document.body).zoom) || 1 })).catch(() => null);
    const edgeDevice = plateEdge ? parseFloat(plateEdge.w) * plateEdge.z : NaN;
    check(Math.abs(edgeDevice - 1) < 0.05, `the title plate has a fine gold edge on desktop (outline ${plateEdge ? plateEdge.w : 'none'} at zoom ${plateEdge ? plateEdge.z : '?'}: ${edgeDevice.toFixed(2)} device px)`);
    // the reel window has a faint inner vignette on desktop (round-eight item BD)
    const vignette = await page.$eval('.machine-gem-rush .reels', (x) => getComputedStyle(x).boxShadow).catch(() => 'none');
    check(vignette.includes('inset') && vignette.includes('90px'), 'the reel window has an inner vignette on desktop');
    await page.setViewportSize({ width: 390, height: 844 });
    // the Turbo bolt flickers while Turbo is on (round-five item P)
    const boltAnim = await page.evaluate(() => { const b = document.querySelector('.machine-gem-rush .pm-turbo'); if (!b) return 'none'; b.setAttribute('aria-pressed', 'true'); const n = getComputedStyle(b.querySelector('svg')).animationName; b.setAttribute('aria-pressed', 'false'); return n; });
    check(boltAnim === 'gr-bolt', `the Turbo bolt flickers while Turbo is on (animation: ${boltAnim})`);
    // the top lamp row brightens while Turbo is on (round-fourteen item HD)
    const lampOn = await page.evaluate(() => { const b = document.querySelector('.machine-gem-rush .pm-turbo'); b.setAttribute('aria-pressed', 'true'); const f = getComputedStyle(document.querySelector('.machine-gem-rush .reels'), '::before').filter; b.setAttribute('aria-pressed', 'false'); return f; });
    check(lampOn.includes('brightness(1.3)'), `the top lamp row brightens while Turbo is on (filter: ${lampOn.slice(0, 40)})`);
    // the Turbo pill reads on at a glance: brighter with a ring when pressed (round-six item X)
    const turboOn = await page.evaluate(() => { const b = document.querySelector('.machine-gem-rush .pm-turbo'); b.setAttribute('aria-pressed', 'true'); const r = getComputedStyle(b).backgroundImage; const sh = getComputedStyle(b).boxShadow; b.setAttribute('aria-pressed', 'false'); return r.includes('255, 211, 77') && sh.includes('255, 214, 90'); });
    check(turboOn, 'the Turbo pill is brighter with a gold ring when on');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelectorAll('.bw.gem-tier').forEach((el) => el.remove()));
    // 9. Auto spins: the Infinite choice starts a run with no spin limit, and Stop ends it (owner's request)
    await page.evaluate(() => { document.querySelectorAll('.bw').forEach((el) => el.remove()); document.querySelector('.machine-gem-rush .pm-auto')?.click(); });
    await page.waitForSelector('.modal.pm-modal .pm-opt', { timeout: 8000 });
    const infiniteChip = await page.evaluate(() => { const b = [...document.querySelectorAll('.modal.pm-modal .pm-opt')].find((x) => x.textContent.trim() === 'Infinite'); if (!b) return 'missing'; b.click(); return b.getAttribute('aria-pressed'); });
    check(infiniteChip === 'true', `the Auto spins setup has an Infinite choice, which pressed reads ${infiniteChip}`);
    // the no-limit summary is set apart by a gold rule (round-sixteen item JA)
    const endRule = await page.$eval('.modal.pm-modal .pm-summary', (x) => getComputedStyle(x).borderLeftWidth).catch(() => 'none');
    check(endRule === '3px', `the no-limit summary has a gold rule (border ${endRule})`);
    // the Start button is larger on desktop (round-fifteen item IE)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(200);
    const startSize = await page.$eval('.modal.pm-modal .btn-primary', (x) => parseFloat(getComputedStyle(x).fontSize)).catch(() => 0);
    await page.setViewportSize({ width: 390, height: 844 });
    check(startSize >= 19, `the Auto setup's Start button is larger on desktop (font ${startSize}px)`);
    // the Infinite chip carries the gold infinity mark (round-thirteen item GD)
    const mark = await page.evaluate(() => { const b = document.querySelector('.modal.pm-modal .pm-opt.pm-endless'); return b ? getComputedStyle(b, '::after').content : 'none'; });
    check(/∞/.test(mark), `the Infinite chip carries the gold infinity mark (content: ${mark})`);
    await page.evaluate(() => document.querySelector('.modal.pm-modal .btn-primary')?.click());
    await page.waitForFunction(() => !document.querySelector('.machine-gem-rush .pm-status')?.hidden, null, { timeout: 8000 }).catch(() => {});
    const runText = await page.$eval('.machine-gem-rush .pm-status .pm-left', (x) => x.textContent).catch(() => 'none');
    check(/no spin limit/.test(runText), `an infinite run shows no spin limit ("${runText}")`);
    await page.waitForTimeout(1500);
    const stillRunning = await page.$eval('.machine-gem-rush .pm-status', (x) => !x.hidden).catch(() => false);
    check(stillRunning, 'an infinite run keeps going past its first spins');
    // the status bar sweeps while an infinite run goes on (round-thirteen item GB)
    const sweep = await page.$eval('.machine-gem-rush .pm-status', (x) => getComputedStyle(x, '::after').animationName).catch(() => 'none');
    check(sweep === 'gr-endless-sweep', `the status bar sweeps during an infinite run (animation: ${sweep})`);
    // the stage's crystals brighten on a big win (round-seventeen item KE)
    const stageBright = await page.$eval('.stage.machine-gem-rush', (x) => { x.querySelector('.cabinet').classList.add('big-win'); const f = getComputedStyle(x, '::before').filter; x.querySelector('.cabinet').classList.remove('big-win'); return f; }).catch(() => 'none');
    check(stageBright.includes('brightness(2.1)'), `the stage's crystals brighten on a big win (filter: ${stageBright.slice(0, 40)})`);
    // the cabinet frame flares once when an infinite run starts (round-fourteen item HA)
    const flare = await page.$eval('.machine-gem-rush .cabinet .frame', (x) => getComputedStyle(x).animationName).catch(() => 'none');
    check(flare === 'gr-endless-flare', `the cabinet frame flares when an infinite run starts (animation: ${flare})`);
    // the Stop button pulses a red ring while the run is on (round-thirteen item GC)
    const stopPulse = await page.$eval('.machine-gem-rush .pm-status .pm-stop', (x) => getComputedStyle(x).animationName).catch(() => 'none');
    check(stopPulse === 'gr-stop-ring', `the Stop button pulses a red ring during a run (animation: ${stopPulse})`);
    await page.evaluate(() => document.querySelector('.machine-gem-rush .pm-stop')?.click());
    await page.waitForFunction(() => document.querySelector('.machine-gem-rush .pm-status')?.hidden === true, null, { timeout: 30000 }).catch(() => {});
    const stopped = await page.$eval('.machine-gem-rush .pm-status', (x) => x.hidden).catch(() => false);
    check(stopped, 'Stop ends an infinite run');
    // a finite run's last spin closes the cabinet: the bulbs brighten (round-fifteen item IA). No win stop and no bonus stop,
    // and the largest loss limit, so a 10-spin run reaches its last spin
    // a ₿1 bet, so 10 spins cost at most ₿10 and the ₿50 loss limit cannot stop the run before its last spin
    await page.evaluate(() => { document.querySelector('.machine-gem-rush .hud-cell.bet .step[aria-label="Lower bet"]')?.click(); document.querySelector('.machine-gem-rush .hud-cell.bet .step[aria-label="Lower bet"]')?.click(); });
    await page.evaluate(() => document.querySelector('.machine-gem-rush .pm-auto')?.click());
    await page.waitForSelector('.modal.pm-modal .pm-opt', { timeout: 8000 });
    await page.evaluate(() => { const opts = [...document.querySelectorAll('.modal.pm-modal .pm-opt')]; opts.find((x) => x.textContent.trim() === '10')?.click(); opts.find((x) => x.textContent.trim() === 'Never')?.click(); opts.find((x) => /50\.00/.test(x.textContent))?.click(); document.querySelector('.modal.pm-modal .pm-check input')?.click(); });
    await page.evaluate(() => document.querySelector('.modal.pm-modal .btn-primary')?.click());
    let closed = false;
    let ended = false;
    for (let i = 0; i < 300 && !closed && !ended; i++) { await page.waitForTimeout(400); const s = await page.evaluate(() => ({ closing: !!document.querySelector('.machine-gem-rush .cabinet.closing'), hidden: document.querySelector('.machine-gem-rush .pm-status')?.hidden !== false })); closed = s.closing; ended = s.hidden; }
    const endInfo = await page.evaluate(() => ({ status: document.querySelector('.machine-gem-rush .pm-status .pm-left')?.textContent || '', note: document.querySelector('.machine-gem-rush .pm-note')?.textContent || '' })).catch(() => ({ status: '', note: '' }));
    check(closed, `a finite run closes the cabinet on its last spin (the bulbs brighten) [last status: "${endInfo.status}"; note: "${endInfo.note.slice(0, 90)}"]`);
    await page.waitForFunction(() => document.querySelector('.machine-gem-rush .pm-status')?.hidden === true, null, { timeout: 60000 }).catch(() => {});
    // 10. the controls are at least 44 px tall at phone width (round-eighteen item LD), and reduced motion stops the machine's loops (item LE)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const smallTaps = await page.$$eval('.machine-gem-rush button', (bs) => bs.filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44; }).map((b) => (b.getAttribute('aria-label') || b.textContent.trim()).slice(0, 20)));
    check(smallTaps.length === 0, `the Gem Rush controls are at least 44 px tall at 390 px${smallTaps.length ? ' (short: ' + smallTaps.join(', ') + ')' : ''}`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(600);
    const loopsReduced = await page.evaluate(() => document.getAnimations().filter((a) => { const tg = a.effect && a.effect.target; if (!tg || !tg.closest || !tg.closest('.machine-gem-rush')) return false; return a.playState === 'running' && a.effect.getComputedTiming().iterations === Infinity; }).length);
    // under reduced motion a spin moves the reel in one plain ease, with two keyframes (round-twenty-six item UB)
    await page.evaluate(() => document.querySelector('.machine-gem-rush .btn-spin')?.click());
    await page.waitForTimeout(120);
    const reelKf = await page.evaluate(() => { const a = document.querySelector('.machine-gem-rush .reel .strip')?.getAnimations?.()[0]; return a ? a.effect.getKeyframes().length : 0; });
    await page.waitForFunction(() => !document.querySelector('.machine-gem-rush .reel.spinning'), null, { timeout: 15000 }).catch(() => {});
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    check(loopsReduced === 0, `reduced motion stops every looping animation in the Gem Rush machine (${loopsReduced} running)`);
    check(reelKf === 2, `under reduced motion a spin moves the reel in two keyframes (${reelKf})`);
    // 11. Gem Rush 3D (round-nineteen items MA and MC): the 3D stage carries the Gem Rush dressing, and a forced five-crown win tags
    // its big-win card with the crown's colour (the same card as the flat machine's)
    await page.goto(base + '#/gem3d', { waitUntil: 'load' });
    await page.waitForTimeout(3500);
    const dressed = await page.evaluate(() => !!document.querySelector('.stage.machine-gem-rush'));
    check(dressed, 'Gem Rush 3D carries the Gem Rush dressing (the stage class)');
    // the 3D SPIN sits above the fold at 390 by 844 px (round-twenty-five item TB)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const spinBottom = await page.evaluate(() => Math.round(document.querySelector('.btn-spin')?.getBoundingClientRect().bottom || 9999));
    check(spinBottom <= 844, `Gem Rush 3D's SPIN is above the fold at 390 by 844 px (bottom ${spinBottom})`);
    await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      const s = [0, 1, 2, 3, 4].map((r) => { for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'crown') return k; return -1; });
      const queue = [...s];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
      document.querySelector('.btn-spin')?.click();
    });
    // the 3D tag's text from the win on (round-thirty-one item AB): under motion it counts up from zero, so there are several readings
    await page.evaluate(() => { window.__tagSeq3d = []; window.__tagObs3d?.disconnect(); window.__tagObs3d = new MutationObserver(() => { document.querySelectorAll('.machine-gem-rush .scene3d .win-tag').forEach((t) => { const v = t.textContent; if (window.__tagSeq3d.at(-1) !== v) window.__tagSeq3d.push(v); }); }); window.__tagObs3d.observe(document.body, { subtree: true, childList: true, characterData: true }); });
    let bw3d = null;
    for (let i = 0; i < 60 && !bw3d; i++) { await page.waitForTimeout(500); bw3d = await page.evaluate(() => { const c = document.querySelector('.bw'); return c ? { amount: c.querySelector('.bw-amount')?.textContent || '', tagged: c.classList.contains('gem-tier'), tone: c.style.getPropertyValue('--tone'), title: c.querySelector('.bw-title')?.textContent || '' } : null; }); }
    check(!!bw3d && bw3d.title === 'SUPERB WIN', `a five-crown win on Gem Rush 3D (100 times the bet or more) shows the SUPERB WIN card (${bw3d?.title})`);
    check(!!bw3d && bw3d.tagged && bw3d.tone === '200, 150, 255', `Gem Rush 3D's big-win card is the Gem Rush card, tinted by the crown (${JSON.stringify(bw3d)})`);
    // DD (round-thirty-four item DD): the 3D card's amount counts up from zero, as the flat card does (fx.js winBanner): the reading taken when the card is first seen is below the amount 2.2 s later
    await page.waitForTimeout(2200);
    const bwFinal = await page.evaluate(() => document.querySelector('.bw .bw-amount')?.textContent || '');
    const numOf = (s) => Number((s || '').replace(/[^\d.]/g, '')) || 0;
    check(!!bw3d && numOf(bwFinal) > 0 && numOf(bw3d.amount) < numOf(bwFinal), `Gem Rush 3D's big-win amount counts up (first reading ${bw3d?.amount}, then ${bwFinal})`);
    // the 3D machine tags its line wins with their amounts, as the flat machine does (round-thirty item ZE): the tags sit on the win's cells, and read the amount once they have counted up
    await page.waitForTimeout(600);
    const tags3d = await page.$$eval('.machine-gem-rush .scene3d .win-tag', (els) => els.map((e) => e.textContent || ''));
    check(tags3d.length > 0 && tags3d.every((x) => /\d/.test(x)), `Gem Rush 3D tags each line win with its amount (${tags3d.join(', ') || 'no tags'})`);
    const seq3d = await page.evaluate(() => { window.__tagObs3d?.disconnect(); return window.__tagSeq3d || []; });
    check(new Set(seq3d).size >= 3 && tags3d.every((x) => seq3d.includes(x)), `Gem Rush 3D's win tag counts up to its amount under motion (${seq3d.length} readings: ${seq3d.slice(0, 5).join(' | ')})`);
    // the 3D tag takes the flat tag's glint (round-thirty-one item AA; the same .machine-gem-rush .win-tag rule). Reduced motion's read is the flat machine's in section 12
    const tagGlint3d = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .scene3d .win-tag'); return tg ? getComputedStyle(tg, '::after').animationName : null; });
    check(tagGlint3d === 'gr-tag-shine', `Gem Rush 3D's win tag takes the glint under motion (animation: ${tagGlint3d})`);
    // LB (round-forty-one item LB): the 3D win line is a polite status, as the flat one is
    const lineRole3dLB = await page.$eval('.machine-gem-rush .win-lines', (e) => `${e.getAttribute('role')}/${e.getAttribute('aria-live')}`).catch(() => null);
    check(lineRole3dLB === 'status/polite', `Gem Rush 3D's win line is a polite status (${lineRole3dLB})`);
    // BE (round-thirty-two): a crown win on the 3D machine takes the violet tints of the flat one, so its tags have the violet rim (the rule is .cabinet.crown-win)
    const tagRim3d = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .cabinet.crown-win .scene3d .win-tag'); return tg ? getComputedStyle(tg).boxShadow : null; });
    check(!!tagRim3d && tagRim3d.includes('200, 150, 255'), `Gem Rush 3D's crown win takes the violet rim on its tags (box-shadow: ${tagRim3d})`);
    // CB (round-thirty-three item CB): the 3D crown win's plaque and bezel take the violet tints under motion
    const tints3d = await page.evaluate(() => { const cab = document.querySelector('.machine-gem-rush .cabinet.crown-win'); if (!cab) return null; return { plaque: getComputedStyle(cab.querySelector('.plaque')).animationName, bezel: getComputedStyle(cab.querySelector('.frame'), '::after').animationName }; });
    check(!!tints3d && tints3d.plaque === 'gr-halo-crown' && tints3d.bezel === 'gr-bezel-crown', `Gem Rush 3D's crown win tints the plaque and the bezel (${JSON.stringify(tints3d)})`);
    // DC (round-thirty-four item DC): the 3D crown win lights the WIN counter violet, as the flat one does (motion.css, .crown-win)
    const winCell3d = await page.evaluate(() => { const c = document.querySelector('.machine-gem-rush .cabinet.crown-win .hud-cell.win'); return c ? getComputedStyle(c).boxShadow : null; });
    check(!!winCell3d && winCell3d.includes('200, 150, 255'), `Gem Rush 3D's crown win lights the WIN counter violet (box-shadow: ${winCell3d})`);
    // the 3D paytable takes the Gem Rush paytable's styling (round-twenty item NA)
    await page.evaluate(() => [...document.querySelectorAll('button, a')].find((x) => x.textContent.trim() === 'Paytable')?.click());
    await page.waitForSelector('.modal .paytable', { timeout: 8000 }).catch(() => {});
    const pt3d = await page.evaluate(() => !!document.querySelector('.modal .paytable.gem-paytable'));
    check(pt3d, 'the 3D Gem Rush paytable takes the Gem Rush paytable styling');
    // OS (round-forty-four OS): the 3D Paytable's star line is teal too
    const starNote3d = await page.$eval('.modal .star-note', (e) => getComputedStyle(e).color).catch(() => '');
    check(starNote3d === 'rgb(82, 38, 217)', `the 3D Paytable's star line takes the accent ink (${starNote3d})`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    // a toast does not cover SPIN on the Gem Rush screen (round-twenty-three item RB)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(async () => { const ui = await import('/js/ui.js'); ui.toast('Achievement unlocked: First round (+10 XP)'); });
    await page.waitForTimeout(300);
    const toastOverSpin = await page.evaluate(() => { const a = document.querySelector('.toast')?.getBoundingClientRect(); const c = document.querySelector('.machine-gem-rush .btn-spin')?.getBoundingClientRect(); return !!(a && c && a.bottom > c.top && a.top < c.bottom); });
    check(!toastOverSpin, 'a toast does not cover SPIN on the Gem Rush screen');
    // the toast's two lines are balanced, so no single word is left on the second line (round-twenty-four item SA)
    const toastLast = await page.evaluate(() => { const all = document.querySelectorAll('.toast'); const t = all[all.length - 1]; if (!t) return 0; const range = document.createRange(); range.selectNodeContents(t); const rects = [...range.getClientRects()]; const tops = [...new Set(rects.map((x) => Math.round(x.top)))]; const lastRow = rects.filter((x) => Math.round(x.top) === tops[tops.length - 1]); return tops.length > 1 ? Math.round(lastRow.reduce((a, x) => a + x.width, 0)) : 999; });
    check(toastLast >= 60, `the toast's last line is more than one short word at 390 px (${toastLast} px)`);
    // 12. under reduced motion a forced five-crown win draws no coin shower, and the big-win card still shows (round-twenty-eight item XA)
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
    await page.waitForTimeout(400);
    await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      const s = [0, 1, 2, 3, 4].map((r) => { for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'crown') return k; return -1; });
      const queue = [...s];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
      document.querySelector('.btn-spin')?.click();
    });
    // the win tag's text from the win on (round-thirty item ZB): under reduced motion the amount shows at once, so there is one reading
    await page.evaluate(() => { window.__tagSeq12 = []; window.__tagObs12 = new MutationObserver(() => { document.querySelectorAll('.machine-gem-rush .win-tag').forEach((t) => { const v = t.textContent; if (window.__tagSeq12.at(-1) !== v) window.__tagSeq12.push(v); }); }); window.__tagObs12.observe(document.body, { subtree: true, childList: true, characterData: true }); });
    let shower = 0, cardUp = false, still = null, coinsMax = 0, landedMax = 0;
    for (let i = 0; i < 60; i++) { await page.waitForTimeout(120); const sn = await page.evaluate(() => { const c = document.querySelector('.bw'); const cab = document.querySelector('.machine-gem-rush .cabinet'); return { canvas: document.querySelectorAll('canvas.fx-canvas').length, card: !!c, rumble: cab ? getComputedStyle(cab).animationName : 'none', rise: c ? getComputedStyle(c.querySelector('.bw-inner'), '::after').animationName : 'none', coins: document.querySelectorAll('.gr-coin').length, landed: document.querySelectorAll('.machine-gem-rush .hud-cell.landed').length, tagOn: !!document.querySelector('.machine-gem-rush .win-tag'), tag: document.querySelector('.machine-gem-rush .win-tag') ? getComputedStyle(document.querySelector('.machine-gem-rush .win-tag')).animationName : 'none' }; }); shower = Math.max(shower, sn.canvas); coinsMax = Math.max(coinsMax, sn.coins); landedMax = Math.max(landedMax, sn.landed); if (sn.card && !still) still = sn; if (sn.card) cardUp = true; if (cardUp && i > 4) break; }
    check(still && still.rumble === 'none', `under reduced motion the big-win cabinet does not rumble (animation: ${still?.rumble})`);
    check(still && still.rise === 'none', `under reduced motion the big-win ornament does not pop (animation: ${still?.rise})`);
    check(still && still.tagOn && still.tag === 'none', `under reduced motion the win tag is on the reels and does not pop (tag present: ${still?.tagOn}, animation: ${still?.tag})`);
    // the 3D reels turn once under reduced motion (round-twenty-eight item XE). The spin is a JS tween, not a keyframe, so the rule is read in the code
    const gem3dSrc = fs.readFileSync(path.join(ROOT, 'js/games/gem3d.js'), 'utf8');
    check(gem3dSrc.includes('const turns = reducedMotion() ? 1 : 3 + i;'), 'under reduced motion each 3D reel turns once with no column offset (the rule in js/games/gem3d.js)');
    check(gem3dSrc.includes('(reducedMotion() ? 1 - (1 - p) ** 3 : easeOutBack(p, 1.05))'), 'under reduced motion the 3D reel settles with a plain ease-out, with no bounce (the rule in js/games/gem3d.js)');
    check(gem3dSrc.includes('scale.setScalar(reducedMotion() ? 2.0 : 2.0 + 0.3 * Math.sin(t * 6))'), 'under reduced motion the 3D win glow holds its size and does not breathe (the rule in js/games/gem3d.js)');
    // a crown line win's 3D glow is violet, the other wins gold (round-thirty-one item AE): read in the code, as the other 3D rules are
    // IA (round-thirty-nine item IA): the 3D ★N badge is in the code (no 3D four-star win is forced here)
    check(gem3dSrc.includes('c.stars >= 4 ? `★${c.stars}` : null'), 'Gem Rush 3D shows a ★N badge for a star win of four or five (the rule in js/games/gem3d.js)');
    check(gem3dSrc.includes("const glowColour = wins.some((x) => x.type === 'line' && x.symbol === 'crown') ? 0xc896ff : wins.some((x) => x.type === 'scatter') ? 0x78f0ff : 0xffe9a0;") && gem3dSrc.includes('color: glowColour'), 'a crown line win glows violet on Gem Rush 3D, and the other wins keep the gold (the rule in js/games/gem3d.js)');
    check(gem3dSrc.includes("wins.some((x) => x.type === 'scatter') ? 0x78f0ff : 0xffe9a0"), 'a scatter win glows teal on Gem Rush 3D (the rule in js/games/gem3d.js)');
    check(shower === 0 && cardUp, `under reduced motion a five-crown win draws no coin shower, and the big-win card still shows (shower canvases ${shower}, card ${cardUp})`);
    const tagSeq12 = await page.evaluate(() => { window.__tagObs12?.disconnect(); return window.__tagSeq12 || []; });
    check(tagSeq12.length === 1, `under reduced motion the win tag shows its amount at once, with no count (${tagSeq12.length} reading${tagSeq12.length === 1 ? '' : 's'}: ${tagSeq12.join(' | ')})`);
    // the coin flights, their turn and the WIN counter's landing flare are all skipped under reduced motion (flyCoins returns first, round-thirty item ZC); the motion-on coin check in section 8 is the control
    check(coinsMax === 0 && landedMax === 0, `under reduced motion no coin flies to the WIN counter and the counter does not flare (coins ${coinsMax}, flares ${landedMax})`);
    const tagGlintRest = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .win-tag'); return tg ? getComputedStyle(tg, '::after').animationName : null; });
    check(tagGlintRest === 'none', `under reduced motion the win tag's glint does not run (animation: ${tagGlintRest})`);
    // the reel stop thud (round-twenty-nine item YA): app.css shortens every animation to 0.01 ms under reduced motion, so the thud is instant. A probe element reads its duration; with motion on it is 0.36 s, which is the control
    const thudDuration = () => page.evaluate(() => { const d = document.createElement('div'); d.className = 'reel thud'; document.body.append(d); const v = getComputedStyle(d).animationDuration; d.remove(); return v; });
    const thudOff = await thudDuration();
    check(parseFloat(thudOff) < 0.001, `under reduced motion the reel stop thud lasts ${thudOff}, not 0.36 s`);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const thudOn = await thudDuration();
    check(parseFloat(thudOn) > 0.3, `with motion on the reel stop thud lasts ${thudOn} (the control for the check above)`);
    // 12b. under reduced motion Gem Rush 3D's win tag shows its amount at once, with no count (round-thirty-one item AB): a three-crown win on the 3D machine, the tag's text read from the win on
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(base + '#/gem3d', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .scene3d', { timeout: 15000 });
    await page.waitForTimeout(3500);
    await page.evaluate(() => { window.__tagSeq3r = []; window.__tagObs3r?.disconnect(); window.__tagObs3r = new MutationObserver(() => { document.querySelectorAll('.machine-gem-rush .scene3d .win-tag').forEach((t) => { const v = t.textContent; if (window.__tagSeq3r.at(-1) !== v) window.__tagSeq3r.push(v); }); }); window.__tagObs3r.observe(document.body, { subtree: true, childList: true, characterData: true }); });
    await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      const s = [0, 1, 2].map((r) => { for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'crown') return k; return -1; });
      const queue = [...s, 0, 0];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
      document.querySelector('.btn-spin')?.click();
    });
    let tag3r = null;
    for (let i = 0; i < 40 && !tag3r; i++) { await page.waitForTimeout(250); tag3r = await page.evaluate(() => document.querySelector('.machine-gem-rush .scene3d .win-tag')?.textContent || null); }
    await page.waitForTimeout(800);
    const seq3r = await page.evaluate(() => { window.__tagObs3r.disconnect(); return window.__tagSeq3r || []; });
    check(!!tag3r && seq3r.length === 1, `under reduced motion Gem Rush 3D's win tag shows its amount at once, with no count (${seq3r.length} reading${seq3r.length === 1 ? '' : 's'}: ${seq3r.join(' | ')})`);
    // CB under reduced motion: the same tints are off on the 3D machine (the plaque and the bezel stop, as on the flat one)
    const tints3dRest = await page.evaluate(() => { const cab = document.querySelector('.machine-gem-rush .cabinet.crown-win'); if (!cab) return null; return { plaque: getComputedStyle(cab.querySelector('.plaque')).animationName, bezel: getComputedStyle(cab.querySelector('.frame'), '::after').animationName }; });
    check(!!tints3dRest && tints3dRest.plaque === 'none' && tints3dRest.bezel === 'none', `under reduced motion Gem Rush 3D's crown tints do not run (${JSON.stringify(tints3dRest)})`);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // 13. win tags (round-thirty-two item BB, round-thirty-six item FA): the wins through one middle cell make one tag, whose amount is their sum
    const amountOf = (s) => Number((s || '').replace(/[^\d.]/g, '')) || 0;
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
    await page.waitForTimeout(400);
    // a stop set where two line wins share a middle cell: searched in the page with the game's own evaluate, not forced by hand
    const stackStops = await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      for (let n = 0; n < 400000; n++) {
        const stops = [0, 1, 2, 3, 4].map(() => Math.floor(Math.random() * m.STRIP_LENGTH));
        const { wins } = m.evaluate(m.gridAt(stops), 10);
        const mids = wins.filter((w) => w.type === 'line' && w.cells.length >= 3).map((w) => { const [r, row] = w.cells[Math.floor((w.cells.length - 1) / 2)]; return `${r},${row}`; });
        // exactly two line wins, through one middle cell: the merged tag is their sum alone (FA)
        if (wins.length === 2 && mids.length !== new Set(mids).size) return stops;
      }
      return null;
    });
    check(Array.isArray(stackStops), `a stop set exists where two line wins share a middle cell (${JSON.stringify(stackStops)})`);
    if (Array.isArray(stackStops)) {
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, stackStops);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .win-tag').length >= 1, null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const betBB = amountOf(await page.locator('.machine-gem-rush .hud-cell.bet .bet-amount').first().textContent().catch(() => ''));
      const sumBB = await page.evaluate(async ([stops, bet]) => { const m = await import('/js/games/slots-math.js'); return m.evaluate(m.gridAt(stops), bet, m.GEM_PAYTABLE, m.GEM_SCATTER_PAY).total /* the gem machines pay on the 101% table */ }, [stackStops, betBB]);
      const mergedBB = await page.$$eval('.machine-gem-rush .win-tag', (els) => els.map((e) => e.textContent || ''));
      check(mergedBB.length === 1 && Math.abs(amountOf(mergedBB[0]) - sumBB) < 0.006, `two line wins through one cell make one tag with their sum (${mergedBB.join(', ')}; the wins total ${sumBB.toFixed(2)})`);
      // KD (round-forty-one item KD): the win line says that two wins pay through one cell
      const lineBB = await page.$eval('.machine-gem-rush .win-lines', (el) => el.textContent || '').catch(() => '');
      // a quiet win (its total is no more than the bet) shows its Returned line instead, so the check follows the bet
      const bbPaying = sumBB > betBB;
      check(bbPaying ? /2[ \u00a0]wins on one cell/.test(lineBB) : lineBB.startsWith('Returned'), `the win line says two wins pay through one cell, or names the quiet return ("${lineBB}")`);
      // LD (round-forty-one item LD): a paying line names the wins, not their figures (the figures are on the tags)
      check(!bbPaying || !lineBB.includes('₿'), `a paying win line names the wins and not their figure ("${lineBB}")`);
      // GA (round-thirty-seven item GA): two wins through one cell show a ×2 badge beside the tag, and the tag's figure stays the sum
      const badgeBB = await page.$$eval('.machine-gem-rush .win-tag-x', (els) => els.map((e) => e.textContent || ''));
      check(badgeBB.length === 1 && badgeBB[0] === '×2', `two wins through one cell show a ×2 badge beside the tag (${badgeBB.join(', ') || 'no badge'})`);
      // JB (round-forty item JB): the badge says how many wins it counts
      const badgeAria = await page.$eval('.machine-gem-rush .win-tag-x', (e) => e.getAttribute('aria-label') || '').catch(() => '');
      check(badgeAria.includes('2 wins'), `the ×2 badge says how many wins it counts ("${badgeAria}")`);
      // HG (round-thirty-eight item HG): the badge pops once as it appears
      const badgePop = await page.$eval('.machine-gem-rush .win-tag-x', (e) => getComputedStyle(e).animationName).catch(() => 'none');
      check(badgePop === 'gr-badge-pop', `the ×2 badge pops once as it appears (animation: ${badgePop})`);
    }
    // BC (round-thirty-two item BC): a quiet win (its total is no more than the bet) still tags its line with the amount, and the cabinet does not glow
    for (let i = 0; i < 12; i++) await page.locator('button[aria-label="Lower bet"]').first().click().catch(() => {});
    const bcBet = Number((await page.locator('.machine-gem-rush .hud-cell.bet .bet-amount').first().textContent().catch(() => '')).replace(/[^\d.]/g, '')) || 1;
    const quietStops = await page.evaluate(async (bet) => {
      const m = await import('/js/games/slots-math.js');
      for (let n = 0; n < 400000; n++) {
        const stops = [0, 1, 2, 3, 4].map(() => Math.floor(Math.random() * m.STRIP_LENGTH));
        // the gem machines pay on the 101% table, and a quiet win is decided on that table (the default table read a near-boundary stop set as quiet)
        const { total, wins } = m.evaluate(m.gridAt(stops), bet, m.GEM_PAYTABLE, m.GEM_SCATTER_PAY);
        if (total > 0 && total <= bet && wins.some((w) => w.type === 'line')) return stops;
      }
      return null;
    }, bcBet);
    check(Array.isArray(quietStops), `a stop set exists with a line win no more than the ₿${bcBet} bet (${JSON.stringify(quietStops)})`);
    if (Array.isArray(quietStops)) {
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, quietStops);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .win-tag').length >= 1, null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const quietTags = await page.$$eval('.machine-gem-rush .win-tag', (els) => els.map((e) => e.textContent || ''));
      const glowing = await page.evaluate(() => !!document.querySelector('.machine-gem-rush .cabinet.winning'));
      const quietLineText = await page.$eval('.machine-gem-rush .win-lines', (el) => el.textContent || '').catch(() => '');
      const returnedFig = amountOf((quietLineText.match(/Returned (\S+)/) || [])[1]);
      // HC (round-thirty-eight item HC): the quiet tag's amount is the figure the line under the reels names as returned
      // a quiet win can have a tag on each of its cells: their figures sum to the Returned figure (two-decimal rounding, so 0.012)
      const quietSum = quietTags.reduce((s, x) => s + amountOf(x), 0);
      check(quietTags.length >= 1 && Math.abs(quietSum - returnedFig) < 0.012, `a quiet win's tags sum to the "Returned" figure under the reels (tags ${quietTags.join(', ')}; line "${quietLineText}")`);
      // JA (round-forty item JA): a quiet tag says it is a quiet return
      const quietAria = await page.$eval('.machine-gem-rush .win-tag', (e) => e.getAttribute('aria-label') || '').catch(() => '');
      check(quietAria.startsWith('Quiet win, ₿'), `a quiet tag's label says it is a quiet return ("${quietAria}")`);
      check(quietTags.length > 0 && !glowing, `a quiet win tags its line with its amount (${quietTags.join(', ') || 'no tags'}) and the cabinet does not glow (glowing ${glowing})`);
    // CD (round-thirty-three item CD): the quiet win's tag is muted; with the cabinet's winning class on (a paying win), the same tag is not
    const quietFilter = await page.evaluate(() => { const cab = document.querySelector('.machine-gem-rush .cabinet'); const tg = document.querySelector('.machine-gem-rush .win-tag'); if (!cab || !tg) return null; const quiet = getComputedStyle(tg).filter; cab.classList.add('winning'); const paying = getComputedStyle(tg).filter; cab.classList.remove('winning'); return { quiet, paying }; });
    check(!!quietFilter && quietFilter.quiet.includes('brightness(0.8)') && quietFilter.paying === 'none', `a quiet win's tag is muted, and a paying one is not (${JSON.stringify(quietFilter)})`);
    }
    // BD (round-thirty-two item BD): a scatter win (three or more stars) tags its middle star with its amount. The stop set has only the scatter, so the tag can only come from it
    const scatterStops = await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      for (let n = 0; n < 400000; n++) {
        const stops = [0, 1, 2, 3, 4].map(() => Math.floor(Math.random() * m.STRIP_LENGTH));
        const { wins } = m.evaluate(m.gridAt(stops), 10);
        if (wins.length > 0 && wins.every((w) => w.type === 'scatter')) return stops;
      }
      return null;
    });
    check(Array.isArray(scatterStops), `a stop set exists where only the scatter pays (${JSON.stringify(scatterStops)})`);
    if (Array.isArray(scatterStops)) {
      // the button must be enabled, or the click is ignored and an earlier win's coins and wash are read instead (round-forty-seven)
      await page.waitForFunction(() => { const b = document.querySelector('.btn-spin'); return !!b && !b.disabled && !/Spinning/.test(document.querySelector('.machine-gem-rush .win-lines')?.textContent || ''); }, null, { timeout: 15000 }).catch(() => {});
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        // the peaks are kept by an observer installed before the click: a loaded machine can miss a 360 ms reel sweep or a flying coin when it polls (round-fifty-three: the two star timing checks failed in some runs under load)
        // every reel that gets the sweep is recorded by its position, so a sweep is never missed; two reels need not overlap (the stops land a few hundred ms apart)
        window.__starLandSeen = new Set(); window.__starCoinsMax = 0;
        new MutationObserver(() => {
          [...document.querySelectorAll('.machine-gem-rush .reel')].forEach((el, i) => { if (el.classList.contains('star-land')) window.__starLandSeen.add(i); });
          window.__starCoinsMax = Math.max(window.__starCoinsMax, document.querySelectorAll('.gr-coin.star').length);
        }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
        document.querySelector('.btn-spin')?.click();
      }, scatterStops);
      // QA (round-forty-five): the reels that land stars take the teal sweep, read as they land
      // PL (round-forty-seven PL): every stopped star reel sweeps teal; the largest count seen while the reels land is kept, since each reel's class lasts 360 ms
      await page.waitForFunction(() => window.__starLandSeen.size >= 3, null, { timeout: 8000 }).catch(() => {});
      const starLandN = await page.evaluate(() => window.__starLandSeen.size);
      check(starLandN >= 3, `the reels that land stars all take the teal sweep (${starLandN} of the three that land stars swept during the spin)`);
      await page.waitForFunction(() => !!document.querySelector('.machine-gem-rush .win-tag.scatter'), null, { timeout: 10000 }).catch(() => {});
      // OC and OH are read first: the coins fly for about a second, and the landing wait below runs longer
      const starCoinsOC = await page.evaluate(() => window.__starCoinsMax);
      const washOH = await page.$eval('.machine-gem-rush .reels', (e) => e.style.getPropertyValue('--wash')).catch(() => '');
      // OC and OH (round-forty-four): the flying coins and the reel's wash, read as this win's own star tag appears
      // OE (round-forty-four OE): the WIN counter glows teal on a win of stars alone
      const winGlowOE = await page.$eval('.machine-gem-rush .cabinet.star-win .hud-cell.win', (e) => getComputedStyle(e).boxShadow).catch(() => '');
      check(winGlowOE.includes('120, 240, 255'), `a win of stars alone glows the WIN counter teal (box-shadow: ${winGlowOE})`);
      // PF (round-forty-five PF): the WIN figure of a win of stars alone is teal
      // the figure's text is a gradient clipped to the text (app.css), so the teal is read in the gradient, not in `color` (round-fifty-one YE: the old colour read passed while the figure stayed gold)
      const winFigPF = await page.$eval('.machine-gem-rush .cabinet.star-win .hud-cell.win .win-amount', (e) => getComputedStyle(e).backgroundImage).catch(() => '');
      check(winFigPF.includes('rgb(168, 246, 255)') && !winFigPF.includes('rgb(255, 248, 226)'), `the WIN figure of a win of stars alone is teal (${winFigPF.slice(0, 80)})`);
      // OR (round-forty-four OR): the win line of a win of stars alone is teal
      const lineColourOR = await page.$eval('.machine-gem-rush .win-lines', (e) => getComputedStyle(e).color).catch(() => '');
      check(lineColourOR === 'rgb(120, 240, 255)', `a win of stars alone sets its win line in the star's teal (${lineColourOR})`);
      check(starCoinsOC >= 1, `a win of stars alone flies teal coins (${starCoinsOC} in flight)`);
      check(washOH === '120, 240, 255', `a win of stars alone washes the reel teal (--wash: ${washOH})`);
      await page.waitForTimeout(1200);
      const scatterTags = await page.$$eval('.machine-gem-rush .win-tag', (els) => els.map((e) => e.textContent || ''));
      // IF (round-thirty-nine item IF): the tag's aria-label names its kind and its amount, for a screen reader
      const scatterAria = await page.$eval('.machine-gem-rush .win-tag.scatter', (e) => e.getAttribute('aria-label') || '').catch(() => '');
      check(/^Star win, ₿[\d,]+\.\d\d$/.test(scatterAria) && scatterAria.endsWith(scatterTags[0] || '\u0000'), `a star tag's aria-label names the kind and the amount ("${scatterAria}")`);
      check(scatterTags.length === 1 && /\d/.test(scatterTags[0]), `a scatter win tags its middle star with its amount (${scatterTags.join(', ') || 'no tags'})`);
      // ID (round-thirty-nine item ID): the line under the reels names the stars of a star win (the count, as "3 Stars"; the amount is on the tag)
      const starLine = await page.$eval('.machine-gem-rush .win-lines', (el) => el.textContent || '').catch(() => '');
      check(/\d+[  ]Star/i.test(starLine), `the line under the reels names a star win's stars ("${starLine}")`); // the count and its name are joined by a no-break space (round-eighty V82-B)
      // DE (round-thirty-four item DE): the scatter tag has a teal rim, not the gold of a line tag
      const scatterRim = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .win-tag.scatter'); return tg ? getComputedStyle(tg).boxShadow : null; });
      check(!!scatterRim && scatterRim.includes('120, 240, 255') && !scatterRim.includes('255, 214, 90'), `a scatter tag has a teal rim, not the line tag's gold (box-shadow: ${scatterRim})`);
      // QB (round-forty-five QB): the star tag's glint is teal
      const starGlint = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .win-tag.scatter'); return tg ? getComputedStyle(tg, '::after').backgroundImage : ''; });
      check(starGlint.includes('190, 250, 255'), `a star tag's glint is teal (${starGlint.slice(0, 80)})`);
      // EC (round-thirty-five item EC): the scatter's star cells glow teal
      const starGlow = await page.evaluate(() => { const s = document.querySelector('.machine-gem-rush .strip img.win[data-sym="star"]'); return s ? getComputedStyle(s).filter : null; });
      check(!!starGlow && starGlow.includes('120, 240, 255'), `a scatter win's star cells glow teal (filter: ${starGlow})`);
    }
    // CA (round-thirty-three item CA): the 3D machine tags a scatter win on its middle star too, with the same stop set as BD
    if (Array.isArray(scatterStops)) {
      await page.goto(base + '#/gem3d', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.machine-gem-rush .scene3d', { timeout: 15000 });
      await page.waitForTimeout(3500);
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, scatterStops);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .scene3d .win-tag').length >= 1, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1000);
      const scatter3d = await page.$$eval('.machine-gem-rush .scene3d .win-tag', (els) => els.map((e) => e.textContent || ''));
      check(scatter3d.length === 1 && /\d/.test(scatter3d[0]), `Gem Rush 3D tags a scatter win on its middle star (${scatter3d.join(', ') || 'no tags'})`);
      // IH (round-thirty-nine item IH): the 3D tag carries the same label
      const scatter3dAria = await page.$eval('.machine-gem-rush .scene3d .win-tag.scatter', (e) => e.getAttribute('aria-label') || '').catch(() => '');
      check(/^Star win, ₿/.test(scatter3dAria), `Gem Rush 3D's star tag names its kind and amount ("${scatter3dAria}")`);
      // OB (round-forty-four OB): the 3D star tag's coin is teal
      const scatter3dCoin = await page.$eval('.machine-gem-rush .scene3d .win-tag.scatter', (e) => getComputedStyle(e, '::before').backgroundImage).catch(() => '');
      check(scatter3dCoin.includes('120, 240, 255'), `Gem Rush 3D's star tag coin is teal (${scatter3dCoin.slice(0, 80)})`);
      // OM (round-forty-four OM): the 3D WIN counter glows teal on a win of stars alone
      const winGlow3d = await page.$eval('.machine-gem-rush .cabinet.star-win:not(.crown-win) .hud-cell.win', (e) => getComputedStyle(e).boxShadow).catch(() => '');
      check(winGlow3d.includes('120, 240, 255'), `Gem Rush 3D's WIN counter glows teal on a win of stars alone (box-shadow: ${winGlow3d})`);
      // PH (round-forty-seven PH): the crystal backdrop of a win of stars alone is teal
      const stagePH = await page.$eval('.stage.machine-gem-rush', (e) => getComputedStyle(e, '::before').filter).catch(() => '');
      check(stagePH.includes('hue-rotate(150deg)'), `the crystal backdrop of a win of stars alone is teal (filter: ${stagePH})`);
      // PG (round-forty-six PG): the 3D bulb ring of a win of stars alone is teal too
      const ringPG = await page.$eval('.machine-gem-rush .cabinet.star-win .frame', (e) => getComputedStyle(e, '::before').filter).catch(() => '');
      check(ringPG.includes('hue-rotate(150deg)'), `Gem Rush 3D's bulb ring of a win of stars alone is teal (filter: ${ringPG})`);
    }
    // CC (round-thirty-three item CC): three line wins through one middle cell stack three tags, and at 320 px all three stay inside the reel window
    const tripleStops = await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      for (let n = 0; n < 800000; n++) {
        const stops = [0, 1, 2, 3, 4].map(() => Math.floor(Math.random() * m.STRIP_LENGTH));
        const { wins } = m.evaluate(m.gridAt(stops), 10);
        const counts = new Map();
        for (const w of wins) { if (w.type !== 'line' || w.cells.length < 3) continue; const [r, row] = w.cells[Math.floor((w.cells.length - 1) / 2)]; const k = `${r},${row}`; counts.set(k, (counts.get(k) || 0) + 1); }
        // exactly three line wins, all through one middle cell: the stack alone, with no tag from another cell (EA)
        if ([...counts.values()].some((c) => c >= 3) && wins.length === 3) return stops;
      }
      return null;
    });
    check(Array.isArray(tripleStops), `a stop set exists where three line wins share a middle cell (${JSON.stringify(tripleStops)})`);
    if (Array.isArray(tripleStops)) {
      // back on the flat machine: section CA left the 3D route
      await page.goto(base + '#/slots', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
      await page.setViewportSize({ width: 320, height: 800 });
      await page.waitForTimeout(400);
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, tripleStops);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .win-tag').length >= 1, null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const boxes = await page.evaluate(() => {
        const w = document.querySelector('.machine-gem-rush .reels-wrap').getBoundingClientRect();
        return { wrap: [w.left, w.top, w.right, w.bottom], tags: [...document.querySelectorAll('.machine-gem-rush .win-tag')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }) };
      });
      const inside = boxes.tags.length === 1 && boxes.tags.every(([l, t, r, b]) => l >= boxes.wrap[0] && t >= boxes.wrap[1] && r <= boxes.wrap[2] && b <= boxes.wrap[3]);
      const mergedCC = await page.$$eval('.machine-gem-rush .win-tag', (els) => els.map((e) => e.textContent || ''));
      const betCC = amountOf(await page.locator('.machine-gem-rush .hud-cell.bet .bet-amount').first().textContent().catch(() => ''));
      const sumCC = await page.evaluate(async ([stops, bet]) => { const m = await import('/js/games/slots-math.js'); return m.evaluate(m.gridAt(stops), bet, m.GEM_PAYTABLE, m.GEM_SCATTER_PAY).total /* the gem machines pay on the 101% table */ }, [tripleStops, betCC]);
      // LE (round-forty-one item LE): a paying win line stays within two lines at 320 px, measured from its line height and padding
      const lineCC = await page.$eval('.machine-gem-rush .win-lines', (e) => { const cs = getComputedStyle(e); const h = e.getBoundingClientRect().height; const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2; const pads = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom); return { h, twoLines: h <= 2 * lh + pads + 2, threeLines: h <= 3 * lh + pads + 2, text: `${e.textContent} [${cs.fontSize}, line ${Math.round(lh)} px]` }; }).catch(() => ({ h: 999, twoLines: false, threeLines: false, text: '' }));
      // a quiet three-win cell shows its short Returned line instead, so the check applies to a paying win only
      // a long line of three wins with long names ("3× Amethyst · 4× Amethyst · 3× Amethyst · 3 wins on one cell") takes three lines at 13 px: the limit at 320 px
      check(lineCC.text.startsWith('Returned') || lineCC.threeLines, `a paying win line stays within three lines at 320 px (${Math.round(lineCC.h)} px: "${lineCC.text}")`);
      // the longest paying line seen (three paying wins and the one-cell note), set directly, so the layout is checked whatever the stop set paid
      const longLine = await page.evaluate(() => {
        const el = document.querySelector('.machine-gem-rush .win-lines');
        const prev = el.textContent;
        el.textContent = '3× Emerald · 4× Ruby · 3× Gold bars · 3 wins on one cell';
        const cs = getComputedStyle(el); const h = el.getBoundingClientRect().height; const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2; const pads = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
        const rg = document.createRange(); rg.selectNodeContents(el); const rects = [...rg.getClientRects()]; const box = el.getBoundingClientRect();
        const lines = new Set(rects.map((r) => Math.round(r.top))).size; const inside = rects.every((r) => r.top >= box.top - 1 && r.bottom <= box.bottom + 1);
        el.textContent = prev;
        return { h, lines, twoLines: lines <= 2 && inside };
      });
      check(longLine.twoLines, `the longest paying win line stays within two lines at 320 px (${longLine.lines} lines in ${Math.round(longLine.h)} px)`);
      check(mergedCC.length === 1 && Math.abs(amountOf(mergedCC[0]) - sumCC) < 0.006, `three line wins through one cell make one tag with their sum at 320 px (${mergedCC.join(', ')}; the wins total ${sumCC.toFixed(2)})`);
      // GC (round-thirty-seven item GC): the merged tag's figures are at least 11 px at 320 px
      const tagFontFlat = await page.$eval('.machine-gem-rush .win-tag', (e) => parseFloat(getComputedStyle(e).fontSize)).catch(() => 0);
      check(tagFontFlat >= 11, `the merged tag's figures are at least 11 px at 320 px (${tagFontFlat} px)`);
      check(inside, `the merged tag at 320 px stays inside the reel window (${boxes.tags.length} tag; tags ${JSON.stringify(boxes.tags)}; window ${JSON.stringify(boxes.wrap.map(Math.round))})`);
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    // CE (round-thirty-three item CE): a quiet win on Gem Rush 3D gets a tag too, as on the flat machine (BC): the bet is at its minimum, and the search is the same one
    await page.goto(base + '#/gem3d', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .scene3d', { timeout: 15000 });
    await page.waitForTimeout(3500);
    for (let i = 0; i < 12; i++) await page.locator('button[aria-label="Lower bet"]').first().click().catch(() => {});
    const ceBet = Number((await page.locator('.machine-gem-rush .hud-cell.bet .bet-amount').first().textContent().catch(() => '')).replace(/[^\d.]/g, '')) || 1;
    const quiet3d = await page.evaluate(async (bet) => {
      const m = await import('/js/games/slots-math.js');
      for (let n = 0; n < 400000; n++) {
        const stops = [0, 1, 2, 3, 4].map(() => Math.floor(Math.random() * m.STRIP_LENGTH));
        // the gem machines pay on the 101% table, and a quiet win is decided on that table (the default table read a near-boundary stop set as quiet)
        const { total, wins } = m.evaluate(m.gridAt(stops), bet, m.GEM_PAYTABLE, m.GEM_SCATTER_PAY);
        if (total > 0 && total <= bet && wins.some((w) => w.type === 'line')) return stops;
      }
      return null;
    }, ceBet);
    check(Array.isArray(quiet3d), `a stop set exists with a quiet line win on the 3D machine at ₿${ceBet} (${JSON.stringify(quiet3d)})`);
    if (Array.isArray(quiet3d)) {
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, quiet3d);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .scene3d .win-tag').length >= 1, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const quiet3dTags = await page.$$eval('.machine-gem-rush .scene3d .win-tag', (els) => els.map((e) => e.textContent || ''));
      const glowing3d = await page.evaluate(() => !!document.querySelector('.machine-gem-rush .cabinet.winning'));
      // JC (round-forty item JC): the 3D quiet tag says it is a quiet return
      const quiet3dAria = await page.$eval('.machine-gem-rush .scene3d .win-tag', (e) => e.getAttribute('aria-label') || '').catch(() => '');
      check(quiet3dAria.startsWith('Quiet win, ₿'), `Gem Rush 3D's quiet tag says it is a quiet return ("${quiet3dAria}")`);
      check(quiet3dTags.length >= 1 && !glowing3d, `Gem Rush 3D tags a quiet win and does not glow (${quiet3dTags.join(', ') || 'no tags'}; glowing ${glowing3d})`);
      // EB (round-thirty-five item EB): the 3D quiet win names its return under the reels, as the flat machine does
      const quiet3dLine = await page.evaluate(() => document.querySelector('.machine-gem-rush .win-lines')?.textContent || '');
      check(quiet3dLine.includes('Returned'), `Gem Rush 3D's quiet win names its return under the reels ("${quiet3dLine}")`);
      // DA (round-thirty-four item DA): the 3D quiet tag is muted by CD's filter too
      const quiet3dFilter = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .scene3d .win-tag'); return tg ? getComputedStyle(tg).filter : null; });
      check(!!quiet3dFilter && quiet3dFilter.includes('brightness(0.8)'), `Gem Rush 3D's quiet tag is muted (filter: ${quiet3dFilter})`);
      // HH (round-thirty-eight item HH): the 3D quiet tag pops in 0.2 s too
      const quiet3dPop = await page.evaluate(() => { const tg = document.querySelector('.machine-gem-rush .scene3d .win-tag'); return tg ? getComputedStyle(tg).animationDuration : null; });
      check(quiet3dPop === '0.2s', `Gem Rush 3D's quiet tag pops in 0.2 s (animation: ${quiet3dPop})`);
    }
    // DB (round-thirty-four item DB): three stacked tags on the 3D machine stay inside the 3D scene at 390 px, as CC does on the flat machine
    if (Array.isArray(tripleStops)) {
      await page.goto(base + '#/gem3d', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForSelector('.machine-gem-rush .scene3d', { timeout: 15000 });
      await page.waitForTimeout(3500);
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, tripleStops);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .scene3d .win-tag').length >= 1, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const scene3dBoxes = await page.evaluate(() => {
        const s = document.querySelector('.machine-gem-rush .scene3d').getBoundingClientRect();
        return { scene: [s.left, s.top, s.right, s.bottom], tags: [...document.querySelectorAll('.machine-gem-rush .scene3d .win-tag')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }) };
      });
      const inside3d = scene3dBoxes.tags.length === 1 && scene3dBoxes.tags.every(([l, t, r, b]) => l >= scene3dBoxes.scene[0] && t >= scene3dBoxes.scene[1] && r <= scene3dBoxes.scene[2] && b <= scene3dBoxes.scene[3]);
      const merged3d = await page.$$eval('.machine-gem-rush .scene3d .win-tag', (els) => els.map((e) => e.textContent || ''));
      const bet3d = amountOf(await page.locator('.machine-gem-rush .hud-cell.bet .bet-amount').first().textContent().catch(() => ''));
      const sum3d = await page.evaluate(async ([stops, bet]) => { const m = await import('/js/games/slots-math.js'); return m.evaluate(m.gridAt(stops), bet, m.GEM_PAYTABLE, m.GEM_SCATTER_PAY).total /* the gem machines pay on the 101% table */ }, [tripleStops, bet3d]);
      check(merged3d.length === 1 && Math.abs(amountOf(merged3d[0]) - sum3d) < 0.006, `three line wins through one cell make one tag with their sum on Gem Rush 3D (${merged3d.join(', ')}; the wins total ${sum3d.toFixed(2)})`);
      // GD (round-thirty-seven item GD): three wins through one cell show a ×3 badge on the 3D machine too
      const badge3d = await page.$$eval('.machine-gem-rush .scene3d .win-tag-x', (els) => els.map((e) => e.textContent || ''));
      check(badge3d.length === 1 && badge3d[0] === '×3', `three wins through one cell show a ×3 badge on Gem Rush 3D (${badge3d.join(', ') || 'no badge'})`);
      // IC (round-thirty-nine item IC): the 3D badge pops once, as the flat one does
      const badge3dPop = await page.$eval('.machine-gem-rush .scene3d .win-tag-x', (e) => getComputedStyle(e).animationName).catch(() => 'none');
      check(badge3dPop === 'gr-badge-pop', `the 3D ×3 badge pops once as it appears (animation: ${badge3dPop})`);
      check(inside3d, `the merged tag on Gem Rush 3D at 390 px stays inside the scene (${scene3dBoxes.tags.length} tags; tags ${JSON.stringify(scene3dBoxes.tags)}; scene ${JSON.stringify(scene3dBoxes.scene.map(Math.round))})`);
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    // EF (round-thirty-five item EF): a single line win's tag on the 3D machine stays inside the scene at 320 px (crownStops is section 8's three crowns on the middle line)
    if (Array.isArray(crownStops)) {
      await page.goto(base + '#/gem3d', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.setViewportSize({ width: 320, height: 800 });
      await page.waitForSelector('.machine-gem-rush .scene3d', { timeout: 15000 });
      await page.waitForTimeout(3500);
      await page.evaluate((stops) => {
        const queue = [...stops, 0, 0];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, crownStops);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .scene3d .win-tag').length >= 1, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const one3d = await page.evaluate(() => {
        const s = document.querySelector('.machine-gem-rush .scene3d').getBoundingClientRect();
        return { scene: [s.left, s.top, s.right, s.bottom], tags: [...document.querySelectorAll('.machine-gem-rush .scene3d .win-tag')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }) };
      });
      const oneInside = one3d.tags.length === 1 && one3d.tags.every(([l, t, r, b]) => l >= one3d.scene[0] && t >= one3d.scene[1] && r <= one3d.scene[2] && b <= one3d.scene[3]);
      check(oneInside, `a single line tag on Gem Rush 3D at 320 px stays inside the scene (${JSON.stringify(one3d.tags)}; scene ${JSON.stringify(one3d.scene.map(Math.round))})`);
      const tagFont3d = await page.$eval('.machine-gem-rush .scene3d .win-tag', (e) => parseFloat(getComputedStyle(e).fontSize)).catch(() => 0);
      check(tagFont3d >= 11, `the 3D tag's figures are at least 11 px at 320 px (${tagFont3d} px)`);
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    // FB (round-thirty-six item FB): two tags on different rows of one reel do not overlap at 320 px (two lines whose middle cells share a reel, on different rows)
    const twoRowStops = await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      for (let n = 0; n < 800000; n++) {
        const stops = [0, 1, 2, 3, 4].map(() => Math.floor(Math.random() * m.STRIP_LENGTH));
        const { wins } = m.evaluate(m.gridAt(stops), 10);
        const lines = wins.filter((w) => w.type === 'line' && w.cells.length >= 3);
        if (lines.length !== 2 || lines.length !== wins.length) continue;
        const mids = lines.map((w) => w.cells[Math.floor((w.cells.length - 1) / 2)]);
        if (mids[0][0] === mids[1][0] && mids[0][1] !== mids[1][1]) return stops;
      }
      return null;
    });
    check(Array.isArray(twoRowStops), `a stop set exists with two lines through one reel on different rows (${JSON.stringify(twoRowStops)})`);
    if (Array.isArray(twoRowStops)) {
      await page.goto(base + '#/slots', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
      await page.setViewportSize({ width: 320, height: 800 });
      await page.waitForTimeout(400);
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, twoRowStops);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .win-tag').length >= 2, null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const boxesFB = await page.$$eval('.machine-gem-rush .win-tag', (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
      const apartFB = boxesFB.length === 2 && !boxesFB.some((a, i) => boxesFB.some((b, j) => j > i && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]));
      check(apartFB, `two tags on different rows of one reel do not overlap at 320 px (${JSON.stringify(boxesFB.map((b) => b.map(Math.round)))})`);
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    // FE (round-thirty-six item FE): labelWins makes one tag per middle cell, the sum of the wins through it. A line through the cell keeps the gold rim; a star win alone is teal.
    // Called directly with known cells, since a random stop set almost never puts a star on a line's middle cell
    const feRes = await page.evaluate(async () => {
      const sl = await import('/js/games/slotkit.js');
      const root = document.createElement('div');
      root.className = 'machine-gem-rush';
      root.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:400px';
      document.body.append(root);
      // a cabinet that is not winning: a quiet win's tags are muted by it (GE)
      const cab = document.createElement('div');
      cab.className = 'cabinet';
      cab.style.cssText = 'position:absolute;left:0;top:0;width:400px;height:400px';
      root.append(cab);
      const mk = (x, y, w, h) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px`; cab.append(d); return d; };
      const wrap = mk(0, 0, 320, 300);
      const reels = [0, 1, 2, 3, 4].map((i) => ({ el: mk(i * 60, 0, 50, 300) }));
      const fxLayer = mk(0, 0, 320, 300);
      const kit = { reelsWrap: wrap, fxLayer };
      const rl = { reels, cell: () => null };
      const line = { type: 'line', line: 0, symbol: 'bar', count: 3, amount: 1.02, cells: [[0, 1], [1, 1], [2, 1]] };
      const star = { type: 'scatter', symbol: 'star', count: 3, amount: 2.04, cells: [[0, 0], [1, 1], [2, 2]] }; // its middle star is (1,1), the line's middle cell
      const starOnly = { type: 'scatter', symbol: 'star', count: 3, amount: 4, cells: [[0, 0], [3, 0], [4, 0]] }; // its middle star is (3,0), on its own
      sl.labelWins(kit, rl, [line, star, starOnly], (v) => `₿${v.toFixed(2)}`);
      // countUp sets dataset.v to the target at once; the count itself runs on animation frames
      const tags = [...fxLayer.querySelectorAll('.win-tag')].map((e) => ({ target: Number(e.dataset.v), scatter: e.classList.contains('scatter'), rim: getComputedStyle(e).boxShadow, filter: getComputedStyle(e).filter, coin: getComputedStyle(e, '::before').width, coinBg: getComputedStyle(e, '::before').backgroundImage, anim: getComputedStyle(e).animationDuration }));
      const badgeEl = fxLayer.querySelector('.win-tag-x');
      const badgeFilter = badgeEl ? getComputedStyle(badgeEl).filter : null;
      root.remove();
      return { tags, badgeFilter };
    });
    const feUnit = feRes.tags;
    const feMerged = feUnit.find((t) => Math.abs(t.target - 3.06) < 0.001);
    const feStar = feUnit.find((t) => Math.abs(t.target - 4) < 0.001);
    // GE (round-thirty-seven item GE): a quiet merged tag keeps its muted filter
    check(!!feMerged && feMerged.filter.includes('brightness(0.8)'), `a merged tag on a cabinet that is not winning is muted (filter: ${feMerged?.filter})`);
    // HA (round-thirty-eight item HA): the ×N badge of a quiet cell is muted with its tag
    check(!!feRes.badgeFilter && feRes.badgeFilter.includes('brightness(0.8)'), `a ×2 badge on a quiet win is muted too (filter: ${feRes.badgeFilter})`);
    // HB (round-thirty-eight item HB): a quiet tag pops in 0.2 s; a paying tag takes 0.35 s (checked in section 8)
    check(!!feMerged && feMerged.anim === '0.2s', `a quiet tag pops in 0.2 s (animation: ${feMerged?.anim})`);
    // GF (round-thirty-seven item GF): a star-only tag has the same 12 px gold coin as a line's
    check(!!feStar && feStar.coin === '12px', `a star-only tag has the 12 px gold coin (${feStar?.coin})`);
    // OA (round-forty-four OA): a star tag's coin is teal
    check(!!feStar && feStar.coinBg.includes('120, 240, 255'), `a star tag's coin is teal (${feStar?.coinBg?.slice(0, 80)})`);
    // OG (round-forty-four OG): a quiet star tag is muted too (the star tag sits on a cabinet that is not winning)
    check(!!feStar && feStar.filter.includes('brightness(0.8)'), `a quiet star tag is muted (filter: ${feStar?.filter})`);
    check(feUnit.length === 2 && !!feMerged && !feMerged.scatter && feMerged.rim.includes('255, 214, 90') && !!feStar && feStar.scatter && feStar.rim.includes('120, 240, 255'), `a line and a star through one cell make one gold tag with their sum (₿3.06), and a star alone is teal (₿4.00) (${JSON.stringify(feUnit.map((t) => [t.target, t.scatter]))})`);
    // FF (round-thirty-six item FF): a single line tag on the top row of the 3D machine at 320 px stays inside the scene
    const topRow = await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      for (let n = 0; n < 800000; n++) {
        const stops = [0, 1, 2, 3, 4].map(() => Math.floor(Math.random() * m.STRIP_LENGTH));
        const { wins } = m.evaluate(m.gridAt(stops), 10);
        if (wins.length !== 1 || wins[0].type !== 'line' || wins[0].cells.length < 3) continue;
        const mid = wins[0].cells[Math.floor((wins[0].cells.length - 1) / 2)];
        if (mid[1] === 0) return stops;
      }
      return null;
    });
    check(Array.isArray(topRow), `a stop set exists with one line on the top row (${JSON.stringify(topRow)})`);
    if (Array.isArray(topRow)) {
      await page.goto(base + '#/gem3d', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.setViewportSize({ width: 320, height: 800 });
      await page.waitForSelector('.machine-gem-rush .scene3d', { timeout: 15000 });
      await page.waitForTimeout(3500);
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, topRow);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .scene3d .win-tag').length >= 1, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const top3d = await page.evaluate(() => {
        const s = document.querySelector('.machine-gem-rush .scene3d').getBoundingClientRect();
        return { scene: [s.left, s.top, s.right, s.bottom], tags: [...document.querySelectorAll('.machine-gem-rush .scene3d .win-tag')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }) };
      });
      const topInside = top3d.tags.length === 1 && top3d.tags.every(([l, t, r, b]) => l >= top3d.scene[0] && t >= top3d.scene[1] && r <= top3d.scene[2] && b <= top3d.scene[3]);
      check(topInside, `a single line tag on the top row of Gem Rush 3D at 320 px stays inside the scene (${JSON.stringify(top3d.tags.map((b) => b.map(Math.round)))}; scene ${JSON.stringify(top3d.scene.map(Math.round))})`);
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    // GB (round-thirty-seven item GB): merged tags do not pile up across spins: after a two-cell win, the tags are that win's alone
    const forceSpin = async (stops) => {
      await page.waitForFunction(() => { const b = document.querySelector('.btn-spin'); return !!b && !b.disabled; }, null, { timeout: 15000 }).catch(() => {});
      await page.evaluate((s) => {
        const queue = [...s];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, stops);
    };
    if (Array.isArray(crownStops) && Array.isArray(twoRowStops)) {
      await page.goto(base + '#/slots', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
      await page.waitForTimeout(400);
      await forceSpin([...crownStops, 0, 0]);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .win-tag').length >= 1, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1500);
      await forceSpin(twoRowStops);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .win-tag').length >= 2, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const afterGB = await page.$$eval('.machine-gem-rush .win-tag', (els) => els.length);
      check(afterGB === 2, `after a second two-cell win the flat machine shows that win's two tags alone (${afterGB} tags)`);
      await page.goto(base + '#/gem3d', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.machine-gem-rush .scene3d', { timeout: 15000 });
      await page.waitForTimeout(3500);
      await forceSpin([...crownStops, 0, 0]);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .scene3d .win-tag').length >= 1, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1500);
      await forceSpin(twoRowStops);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .scene3d .win-tag').length >= 2, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const afterGB3d = await page.$$eval('.machine-gem-rush .scene3d .win-tag', (els) => els.length);
      check(afterGB3d === 2, `after a second two-cell win Gem Rush 3D shows that win's two tags alone (${afterGB3d} tags)`);
    }
    // HE and HF (round-thirty-eight items HE and HF), called directly: a star win of four on reel 4 shows a ★4 badge that stays inside the reel window
    const badgeUnit = await page.evaluate(async () => {
      const sl = await import('/js/games/slotkit.js');
      const root = document.createElement('div');
      root.className = 'machine-gem-rush';
      root.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:400px';
      document.body.append(root);
      const wrap = document.createElement('div');
      wrap.style.cssText = 'position:absolute;left:0;top:0;width:300px;height:300px';
      root.append(wrap);
      const mk = (x, y, w, h) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px`; wrap.append(d); return d; };
      const reels = [0, 1, 2, 3, 4].map((i) => ({ el: mk(i * 56, 0, 50, 300) }));
      const fxLayer = mk(0, 0, 300, 300);
      const kit = { reelsWrap: wrap, fxLayer };
      const rl = { reels, cell: () => null };
      // the middle star is the second in reel order: (4,0)
      const starFour = { type: 'scatter', symbol: 'star', count: 4, amount: 2, cells: [[0, 0], [4, 0], [4, 1], [4, 2]] };
      sl.labelWins(kit, rl, [starFour], (v) => `₿${v.toFixed(2)}`);
      const badge = fxLayer.querySelector('.win-tag-x');
      const wr = wrap.getBoundingClientRect();
      const br = badge ? badge.getBoundingClientRect() : null;
      const out = { anim: badge ? getComputedStyle(badge).animationName : null, bg: badge ? getComputedStyle(badge).backgroundColor : null, text: badge?.textContent || null, inside: !!br && br.left >= wr.left && br.right <= wr.right, badge: br ? [Math.round(br.left - wr.left), Math.round(br.right - wr.left)] : null, wrap: [0, Math.round(wr.width)] };
      root.remove();
      return out;
    });
    check(badgeUnit.text === '★4', `a star win of four shows a ★4 badge (${badgeUnit.text})`);
    // JE (round-forty item JE): the star badge pops as the ×N badge does
    check(badgeUnit.anim === 'gr-badge-pop', `the ★4 badge pops as the ×N badge does (animation: ${badgeUnit.anim})`);
    // IB (round-thirty-nine item IB): the star count takes the teal of a star tag
    check(badgeUnit.bg === 'rgb(120, 240, 255)', `the ★4 badge is teal, like a star tag (background ${badgeUnit.bg})`);
    check(badgeUnit.inside, `the ★4 badge on reel 4 stays inside the reel window (badge ${JSON.stringify(badgeUnit.badge)} of ${JSON.stringify(badgeUnit.wrap)})`);
    // HD (round-thirty-eight item HD): a badge inside a 3D cabinet that is not winning is muted, as the flat one is
    await page.goto(base + '#/gem3d', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .scene3d', { timeout: 15000 });
    await page.waitForTimeout(2000);
    const hd = await page.evaluate(() => {
      const cab = document.querySelector('.machine-gem-rush .cabinet');
      const wasWinning = cab.classList.contains('winning');
      cab.classList.remove('winning');
      const b = document.createElement('span');
      b.className = 'win-tag-x';
      b.textContent = '×2';
      cab.append(b);
      const f = getComputedStyle(b).filter;
      b.remove();
      if (wasWinning) cab.classList.add('winning');
      return f;
    });
    check(hd.includes('brightness(0.8)'), `a ×N badge on a 3D cabinet that is not winning is muted (filter: ${hd})`);
    // JD (round-forty item JD): the win line under the reels is a polite status, so a screen reader hears what paid
    const winLineRole = await page.$eval('.machine-gem-rush .win-lines', (e) => `${e.getAttribute('role')}/${e.getAttribute('aria-live')}`).catch(() => null);
    check(winLineRole === 'status/polite', `the win line under the reels is a polite status (${winLineRole})`);
    // IE (round-thirty-nine item IE): a five-star win's card says "5 Stars" under its title (the stop set is searched: five stars, and nothing else pays)
    const fiveStars = await page.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      for (let n = 0; n < 2000000; n++) {
        const stops = [0, 1, 2, 3, 4].map(() => Math.floor(Math.random() * m.STRIP_LENGTH));
        const { wins } = m.evaluate(m.gridAt(stops), 10);
        if (wins.length === 1 && wins[0].type === 'scatter' && wins[0].count === 5) return stops;
      }
      return null;
    });
    check(Array.isArray(fiveStars), `a stop set exists where five stars pay alone (${JSON.stringify(fiveStars)})`);
    if (Array.isArray(fiveStars)) {
      await page.goto(base + '#/slots', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
      await page.waitForTimeout(400);
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, fiveStars);
      await page.waitForSelector('.bw .bw-sub', { timeout: 15000 }).catch(() => {});
      const sub5 = await page.$eval('.bw .bw-sub', (e) => e.textContent || '').catch(() => null);
      check(sub5 === '5 Stars', `a five-star win's card says "5 Stars" under its title (${sub5})`);
      // OD (round-forty-four OD): the card of a win of stars alone takes the star's teal
      const tone5 = await page.$eval('.bw', (e) => e.style.getPropertyValue('--tone')).catch(() => '');
      check(tone5 === '120, 240, 255', `a five-star card is teal (--tone: ${tone5})`);
      // PA (round-forty-five PA): the TAP TO CONTINUE pill of a star-only card is teal
      const pillPA = await page.$eval('.bw.star-card .bw-amount', (e) => getComputedStyle(e, '::after').boxShadow).catch(() => '');
      check(pillPA.includes('120, 240, 255'), `the TAP TO CONTINUE pill of a star-only card is teal (box-shadow: ${pillPA.slice(0, 90)})`);
      // PK (round-forty-seven PK): the bezel flash of a five-star win is teal
      const bezelPK = await page.$eval('.machine-gem-rush .cabinet.star-win.big-win .frame', (e) => getComputedStyle(e, '::after').animationName).catch(() => 'none');
      check(bezelPK === 'gr-bezel-star', `a five-star win's bezel flashes teal (animation: ${bezelPK})`);
      // PD (round-forty-six PD): the bulb ring of a win of stars alone is teal (the frame's ::before is an SVG, so a hue filter tints the bulbs only)
      const ringPD = await page.$eval('.machine-gem-rush .cabinet.star-win .frame', (e) => getComputedStyle(e, '::before').filter).catch(() => '');
      check(ringPD.includes('hue-rotate(150deg)'), `the bulb ring of a win of stars alone is teal (filter: ${ringPD})`);
      // PC (round-forty-six PC): the five-star win's coin shower is teal: its canvas holds more teal coin pixels than gold
      const showerPC = await page.waitForFunction(() => {
        const c = document.querySelector('canvas.fx-canvas.star'); if (!c) return false;
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let t = 0, g = 0;
        for (let i = 0; i < d.length; i += 32) { if (d[i + 3] > 200) { const r = d[i], gg = d[i + 1], b = d[i + 2]; if (gg > r + 40 && b > r + 40) t++; else if (r > gg + 40 && r > b + 40) g++; } }
        window.__showerPC = { t, g };
        return t > 20 && t > g * 3;
      }, null, { timeout: 5000, polling: 200 }).then(() => page.evaluate(() => window.__showerPC)).catch(() => page.evaluate(() => window.__showerPC ?? null));
      check(!!showerPC && showerPC.t > showerPC.g * 3, `the five-star win's coin shower is teal (teal ${showerPC?.t}, gold ${showerPC?.g} sampled pixels)`);
      // OI (round-forty-five OI): a five-star win (61 times the bet, so the medium pile) shows the teal pile on the WIN counter
      const pileOI = await page.$eval('.machine-gem-rush .cabinet.star-win .hud-cell.win', (e) => getComputedStyle(e).backgroundImage).catch(() => '');
      check(pileOI.includes('coin-pile-m-teal'), `the WIN counter's pile is the teal one on a win of stars alone (${pileOI.slice(0, 120)})`);
      check(fs.existsSync(path.join(ROOT, 'assets/machine/coin-pile-s-teal-72.webp')) && fs.existsSync(path.join(ROOT, 'assets/machine/coin-pile-m-teal-112.webp')), 'the teal coin piles exist (assets/machine/coin-pile-{s-72,m-112}-teal)');
    }
    // II (round-thirty-nine item II): the five-star card on Gem Rush 3D says "5 Stars" too
    if (Array.isArray(fiveStars)) {
      await page.goto(base + '#/gem3d', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
      await page.waitForTimeout(3500);
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, fiveStars);
      await page.waitForSelector('.bw .bw-sub', { timeout: 20000 }).catch(() => {});
      const sub3d5 = await page.$eval('.bw .bw-sub', (e) => e.textContent || '').catch(() => null);
      check(sub3d5 === '5 Stars', `Gem Rush 3D's five-star card says "5 Stars" under its title (${sub3d5})`);
    }
    // KA, KB and KC (round-forty-one items): a two-line cell's badge and tag stay clear of the win line at 320 and 390 px, and the badge's figures are 9 px or more
    if (Array.isArray(stackStops)) {
      for (const width of [320, 390]) {
        await page.goto(base + '#/slots', { waitUntil: 'load' });
        await page.reload({ waitUntil: 'load' });
        await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
        await page.setViewportSize({ width, height: 800 });
        await page.waitForTimeout(400);
        await forceSpin(stackStops);
        await page.waitForFunction(() => !!document.querySelector('.machine-gem-rush .win-tag-x') && !!document.querySelector('.machine-gem-rush .win-tag'), null, { timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(1200);
        const geo = await page.evaluate(() => {
          const r = (el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
          const hit = (a, b) => !!a && !!b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
          const lines = document.querySelector('.machine-gem-rush .win-lines');
          const badge = document.querySelector('.machine-gem-rush .win-tag-x');
          const tag = document.querySelector('.machine-gem-rush .win-tag');
          const L = lines ? r(lines) : null;
          return { lines: L, badge: badge ? r(badge) : null, tag: tag ? r(tag) : null, badgeFont: badge ? parseFloat(getComputedStyle(badge).fontSize) : 0 };
        });
        const badgeHits = !!geo.badge && !!geo.lines && ((a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3])(geo.badge, geo.lines);
        const tagHits = !!geo.tag && !!geo.lines && ((a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3])(geo.tag, geo.lines);
        check(!!geo.badge && !!geo.lines && !badgeHits, `at ${width} px the ×2 badge stays clear of the win line (badge ${JSON.stringify(geo.badge?.map(Math.round))}; line ${JSON.stringify(geo.lines?.map(Math.round))})`);
        check(!!geo.tag && !!geo.lines && !tagHits, `at ${width} px the merged tag does not cover the win line (tag ${JSON.stringify(geo.tag?.map(Math.round))})`);
        check(geo.badgeFont >= 9, `at ${width} px the badge's figures are at least 9 px (${geo.badgeFont} px)`);
      }
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    // MC (round-forty-two item MC): the win-count badge does not pop under reduced motion
    if (Array.isArray(stackStops)) {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(base + '#/slots', { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
      await page.waitForTimeout(400);
      await forceSpin(stackStops);
      await page.waitForFunction(() => !!document.querySelector('.machine-gem-rush .win-tag-x'), null, { timeout: 12000 }).catch(() => {});
      const popRest = await page.$eval('.machine-gem-rush .win-tag-x', (e) => getComputedStyle(e).animationName).catch(() => null);
      check(popRest === 'none', `under reduced motion the ×2 badge does not pop (animation: ${popRest})`);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
    // OF (round-forty-four OF): the Paytable's star line is teal
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
    await page.evaluate(() => [...document.querySelectorAll('button, a')].find((x) => x.textContent.trim() === 'Paytable')?.click());
    await page.waitForSelector('.modal .star-note', { timeout: 8000 }).catch(() => {});
    const starNoteColour = await page.$eval('.modal .star-note', (e) => getComputedStyle(e).color).catch(() => '');
    check(starNoteColour === 'rgb(82, 38, 217)', `the Paytable's star line takes the accent ink (${starNoteColour})`);
    await page.keyboard.press('Escape');
    // QA (round-forty-five QA): a landing star sweeps teal: the direct check reads the ::before of a landing reel that holds a star
    const landTeal = await page.evaluate(() => {
      const root = document.createElement('div'); root.className = 'machine-gem-rush'; root.style.cssText = 'position:fixed;left:0;top:0'; document.body.append(root);
      const reel = document.createElement('div'); reel.className = 'reel thud star-land'; root.append(reel);
      const bg = getComputedStyle(reel, '::before').backgroundImage;
      reel.remove(); root.remove();
      return bg;
    });
    check(landTeal.includes('190, 250, 255'), `a reel that lands a star sweeps teal (${landTeal.slice(0, 80)})`);
    // OJ (round-forty-five OJ): the endless status sweep is teal after a win of stars alone (the cabinet's star-win class)
    const sweepOJ = await page.evaluate(() => {
      const root = document.createElement('div'); root.className = 'machine-gem-rush'; root.style.cssText = 'position:fixed;left:0;top:0'; document.body.append(root);
      const cab = document.createElement('div'); cab.className = 'cabinet star-win'; root.append(cab);
      const st = document.createElement('div'); st.className = 'pm-status endless'; cab.append(st);
      const bg = getComputedStyle(st, '::after').backgroundImage;
      root.remove();
      return bg;
    });
    check(sweepOJ.includes('120, 240, 255'), `after a win of stars alone the endless status sweep is teal (${sweepOJ.slice(0, 80)})`);
    // OL (round-forty-five OL): a crown line and a star win in one spin: the reel washes the crown's violet (the top line), and the star tag stays teal
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
    for (let i = 0; i < 12; i++) await page.locator('button[aria-label="Lower bet"]').first().click().catch(() => {});
    const betOL = amountOf(await page.locator('.machine-gem-rush .hud-cell.bet .bet-amount').first().textContent().catch(() => ''));
    const crownStar = await page.evaluate(async (bet) => {
      const m = await import('/js/games/slots-math.js');
      for (let n = 0; n < 2000000; n++) {
        const stops = [0, 1, 2, 3, 4].map(() => Math.floor(Math.random() * m.STRIP_LENGTH));
        const { total, wins } = m.evaluate(m.gridAt(stops), bet, m.GEM_PAYTABLE, m.GEM_SCATTER_PAY);
        if (total > bet && wins.some((w) => w.type === 'line' && w.symbol === 'crown') && wins.some((w) => w.type === 'scatter')) return stops;
      }
      return null;
    }, betOL);
    check(Array.isArray(crownStar), `a stop set exists with a crown line and a star win in one paying spin (${JSON.stringify(crownStar)})`);
    if (Array.isArray(crownStar)) {
      await page.evaluate((stops) => {
        const queue = [...stops];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      }, crownStar);
      await page.waitForFunction(() => document.querySelectorAll('.machine-gem-rush .win-tag').length >= 1, null, { timeout: 12000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const washOL = await page.$eval('.machine-gem-rush .reels', (e) => e.style.getPropertyValue('--wash')).catch(() => '');
      const starTagOL = await page.$$eval('.machine-gem-rush .win-tag.scatter', (els) => els.length);
      // the wash takes the colour of the largest line win, which is not always the crown (a grape line can pay more): the expected colour comes from the same stop set
      const expectedWash = await page.evaluate(async (stops) => {
        const m = await import('/js/games/slots-math.js');
        const { WIN_WASH } = await import('/js/games/slots.js');
        const { wins } = m.evaluate(m.gridAt(stops), 10, m.GEM_PAYTABLE, m.GEM_SCATTER_PAY);
        const top = wins.filter((w) => w.type === 'line').sort((a, b) => b.amount - a.amount)[0];
        return WIN_WASH[top?.symbol] ?? null;
      }, crownStar);
      check(!!expectedWash && washOL === expectedWash, `the reel washes the largest line win's colour when a crown line and stars pay together (--wash: ${washOL}; expected ${expectedWash})`);
      check(starTagOL >= 1, `the star tag stays teal beside the crown wash (${starTagOL} star tags)`);
    }
    // PI (round-forty-seven PI): the sparks of a win of stars alone are teal (the burst's spark, in the star-win cabinet)
    const sparkPI = await page.evaluate(() => {
      const root = document.createElement('div'); root.className = 'machine-gem-rush'; root.style.cssText = 'position:fixed;left:0;top:0'; document.body.append(root);
      const cab = document.createElement('div'); cab.className = 'cabinet star-win'; root.append(cab);
      const layer = document.createElement('div'); layer.className = 'fx-layer'; cab.append(layer);
      const sp = document.createElement('span'); sp.className = 'spark'; layer.append(sp);
      const bg = getComputedStyle(sp).backgroundImage;
      root.remove();
      return bg;
    });
    check(sparkPI.includes('120, 240, 255'), `a win of stars alone's sparks are teal (${sparkPI.slice(0, 70)})`);
    // RA (round-forty-eight RA): Gem Rush Boost's stage is warm; the base stage is not
    await page.goto(base + '#/slotsboost', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
    const stageRA = await page.evaluate(() => { const s = document.querySelector('.stage'); const cs = getComputedStyle(s); return { blend: cs.backgroundBlendMode, colour: cs.backgroundColor }; });
    check(stageRA.blend.split(',').every((v) => v.trim() === 'overlay') && stageRA.colour === 'rgb(205, 105, 55)', `Gem Rush Boost's stage is warm (blend ${stageRA.blend}, colour ${stageRA.colour})`);
    const reelsSD = await page.evaluate(() => { const r = document.querySelector('.stage.boost .reels'); if (!r) return null; const cs = getComputedStyle(r); return { blend: cs.backgroundBlendMode, colour: cs.backgroundColor }; });
    check(!!reelsSD && reelsSD.blend === 'overlay' && reelsSD.colour === 'rgb(200, 60, 55)', `Gem Rush Boost's reel velvet is warm (blend ${reelsSD?.blend}, colour ${reelsSD?.colour})`);
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
    const stageBase = await page.evaluate(() => getComputedStyle(document.querySelector('.stage')).backgroundBlendMode);
    check(stageBase !== 'overlay', `the base Gem Rush stage keeps its violet (blend ${stageBase})`);
    // SA (round-forty-nine SA): Gem Rush Boost's lobby tile is warm; the base tile is not. The lobby is read in its own page, as the probe does
    const lobbyPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await lobbyPage.goto(base + '#/', { waitUntil: 'load' });
    await lobbyPage.waitForTimeout(1500);
    await lobbyPage.evaluate(() => document.querySelector('a[href="#/slotsboost"]')?.scrollIntoView({ block: 'center' }));
    await lobbyPage.waitForTimeout(2500); // the tile's art is built when it nears the screen
    const tileSA = await lobbyPage.evaluate(() => { const img = document.querySelector('.art-boost img[src*="tile-gem-rush"]'); return img ? getComputedStyle(img).filter : null; });
    check(!!tileSA && tileSA.includes('hue-rotate'), `Gem Rush Boost's lobby tile is warm (filter: ${tileSA})`);
    const tileBaseSA = await lobbyPage.evaluate(() => { const img = document.querySelector('.art:not(.art-boost) img[src*="tile-gem-rush"]'); return img ? getComputedStyle(img).filter : null; });
    check(!!tileBaseSA && !tileBaseSA.includes('hue-rotate'), `the base Gem Rush tile keeps its gold (filter: ${tileBaseSA})`);
    // the flagship tiles draw their rendered covers (tools/assets/flagship-covers.py): filling the art box, sharp at its size, nothing laid over them
    const covers = await lobbyPage.evaluate(async () => {
      const out = [];
      for (const [id, name] of [['slots', 'tile-gem-rush-cover'], ['gem3d', 'tile-gem3d-cover'], ['vaultrush', 'tile-vault-cover'], ['slotsboost', 'tile-gem-rush-cover'], ['vaultboost', 'tile-vault-cover']]) {
        const tile = document.querySelector(`a.tile[href="#/${id}"]`); tile?.scrollIntoView({ block: 'center' });
        for (let k = 0; k < 50 && !tile?.querySelector('.art img')?.naturalWidth; k++) await new Promise((r) => setTimeout(r, 100));
        const art = tile?.querySelector('.art'); const img = art?.querySelector('img');
        const box = art?.getBoundingClientRect(); const pic = img?.getBoundingClientRect();
        out.push({ id, ok: !!img && img.currentSrc.includes(name) && img.naturalWidth >= Math.round(box.width * devicePixelRatio) && Math.abs(pic.width - box.width) < 1.5 && Math.abs(pic.height - box.height) < 1.5 && getComputedStyle(art, '::before').content === 'none' });
      }
      return out;
    });
    check(covers.every((c) => c.ok), `the flagship tiles draw their covers, edge to edge and sharp (${covers.filter((c) => !c.ok).map((c) => c.id).join(', ') || 'all five'})`);
    // BQ (round-fifty-five item BQ): Boost's lobby tile shimmers (its own copper keyframes; the filter moves between two reads), and holds still under reduced motion with its hue turn
    const shimmerBQ = await lobbyPage.evaluate(() => { const i = document.querySelector('.art-boost img[src*="tile-gem-rush"]'); return i ? getComputedStyle(i).animationName : null; });
    const bqF1 = await lobbyPage.evaluate(() => getComputedStyle(document.querySelector('.art-boost img[src*="tile-gem-rush"]')).filter);
    await lobbyPage.waitForTimeout(1200);
    const bqF2 = await lobbyPage.evaluate(() => getComputedStyle(document.querySelector('.art-boost img[src*="tile-gem-rush"]')).filter);
    check(shimmerBQ === 'gr-tile-shimmer-boost' && bqF1 !== bqF2, `Gem Rush Boost's lobby tile shimmers (animation ${shimmerBQ}; its filter moves between two reads: ${bqF1 !== bqF2})`);
    await lobbyPage.emulateMedia({ reducedMotion: 'reduce' });
    const bqStill = await lobbyPage.evaluate(() => { const cs = getComputedStyle(document.querySelector('.art-boost img[src*="tile-gem-rush"]')); return { a: cs.animationName, f: cs.filter }; });
    // PX (round-sixty-one item PX): the Boost tile's ENTER pill is copper; the base tile's keeps its brass
    const pillPX = await lobbyPage.evaluate(() => { const p = document.querySelector('.tile:has(.art-boost) .tile-play'); const q = document.querySelector('.tile:not(:has(.art-boost)) .tile-play'); return { boost: p ? getComputedStyle(p).backgroundImage : null, base: q ? getComputedStyle(q).backgroundImage : null }; });
    check(!!pillPX.boost && pillPX.boost.includes('rgb(255, 217, 176)') && !!pillPX.base && !pillPX.base.includes('rgb(255, 217, 176)'), `Gem Rush Boost's ENTER pill is copper, and the other tiles' keep their brass (boost ${String(pillPX.boost).slice(0, 50)}; base ${String(pillPX.base).slice(0, 50)})`);
    await lobbyPage.emulateMedia({ reducedMotion: 'no-preference' });
    check(bqStill.a === 'none' && bqStill.f.includes('hue-rotate(-12deg)'), `under reduced motion Boost's lobby tile holds still with its hue turn (animation ${bqStill.a}; filter ${bqStill.f.slice(0, 40)})`);
    // QZ (round-fifty-two item QZ): the BOOSTED badge on Gem Rush's Boost tile is bronze; another tile's badge keeps its gold rim
    const badgeQZ = await lobbyPage.evaluate(() => { const b = document.querySelector('.tile-frame:has(> .art-boost) > .badge'); if (!b) return null; const cs = getComputedStyle(b); return { border: cs.borderTopColor, bg: cs.backgroundImage, text: cs.color, text0: b.textContent }; });
    check(!!badgeQZ && badgeQZ.border === 'rgb(224, 154, 90)' && badgeQZ.bg.includes('rgb(138, 66, 32)') && badgeQZ.text === 'rgb(255, 224, 192)', `Gem Rush Boost's BOOSTED badge is bronze (border ${badgeQZ?.border}, text ${badgeQZ?.text}, label ${badgeQZ?.text0})`);
    const badgeOtherQZ = await lobbyPage.evaluate(() => { const b = document.querySelector('.tile-frame:not(:has(> .art-boost)) > .badge'); return b ? getComputedStyle(b).borderTopColor : null; });
    check(!!badgeOtherQZ && badgeOtherQZ !== 'rgb(224, 154, 90)', `another tile's badge is not bronze (border ${badgeOtherQZ})`);
    // QT (round-sixty-four item QT): the Boost tile's BOOSTED badge pulses once when the tile first shows
    const badgeQT = await lobbyPage.evaluate(() => { const b = document.querySelector('.tile-frame:has(> .art-boost) > .badge'); return b ? getComputedStyle(b).animationName : null; });
    check(badgeQT === 'gr-badge-once', `Gem Rush Boost's BOOSTED badge pulses once when the tile first shows (animation ${badgeQT})`);
    await lobbyPage.close();
    // section 14, XA (round-fifty item XA): Boost's frame is its own bronze picture; the base frame keeps the gold one
    await page.goto(base + '#/slotsboost', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
    const frameXA = await page.evaluate(() => { const f = document.querySelector('.stage.machine-gem-rush.boost .frame'); return f ? getComputedStyle(f).borderImageSource : null; });
    check(!!frameXA && frameXA.includes('gemrush-frame-boost'), `Gem Rush Boost's frame is bronze (border-image ${frameXA})`);
    // XB (round-fifty item XB): the TOTAL BET coin stack is bronze on Boost (a filter on its own ::before)
    const stackXB = await page.evaluate(() => { const c = document.querySelector('.stage.machine-gem-rush.boost .hud-cell.bet'); return c ? getComputedStyle(c, '::before').filter : null; });
    check(!!stackXB && stackXB.includes('hue-rotate'), `Gem Rush Boost's coin stack is bronze (filter ${stackXB})`);
    // XC (round-fifty item XC): the plaque's field is wine on Boost (the navy is the ::before gradient in app.css)
    const plaqueXC = await page.evaluate(() => { const p = document.querySelector('.stage.machine-gem-rush.boost .plaque'); return p ? getComputedStyle(p, '::before').backgroundImage : null; });
    check(!!plaqueXC && plaqueXC.includes('74, 22, 50'), `Gem Rush Boost's plaque field is wine (background ${plaqueXC})`);
    // YD (round-fifty-one item YD): Boost's SPIN is a copper picture (its own file at 1x)
    // YE (round-fifty-one item YE): Boost's WIN figure is copper; a win of stars alone's figure is teal. The figure's text is a gradient clipped to the text, so the gradient is read, not the colour (PF's colour alone never showed)
    const figYE = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const f = document.querySelector('.stage.machine-gem-rush.boost .hud-cell.win .win-amount');
      if (!c || !f) return null;
      c.classList.remove('star-win', 'crown-win'); const plain = getComputedStyle(f).backgroundImage;
      c.classList.add('star-win'); const star = getComputedStyle(f).backgroundImage; c.classList.remove('star-win');
      return { plain, star };
    });
    check(!!figYE && figYE.plain.includes('rgb(255, 197, 138)') && figYE.star.includes('rgb(168, 246, 255)'), `Gem Rush Boost's WIN figure is copper, and a star win's is teal (plain ${String(figYE?.plain).slice(0, 70)}; star ${String(figYE?.star).slice(0, 70)})`);
    // YF (round-fifty-one item YF): Boost's Turbo and Auto pills are copper, the on state brighter (the base pills are read in the slots block)
    const pillYF = await page.evaluate(() => {
      const b = document.querySelector('.stage.machine-gem-rush.boost .pm-btn'); if (!b) return null;
      b.classList.remove('on'); const off = getComputedStyle(b).backgroundImage;
      b.classList.add('on'); const on = getComputedStyle(b).backgroundImage; b.classList.remove('on');
      return { off, on };
    });
    check(!!pillYF && pillYF.off.includes('rgb(255, 230, 204)') && pillYF.on.includes('rgb(255, 240, 224)'), `Gem Rush Boost's pills are copper, the on state brighter (off ${String(pillYF?.off).slice(0, 60)}; on ${String(pillYF?.on).slice(0, 60)})`);
    // QX (round-fifty-two item QX): Boost's win line is copper-rimmed; a win of stars alone keeps its teal text
    const lineQX = await page.evaluate(() => {
      const w = document.querySelector('.stage.machine-gem-rush.boost .win-lines'); if (!w) return null;
      const plain = { shadow: getComputedStyle(w).boxShadow, colour: getComputedStyle(w).color };
      w.classList.add('star'); const star = getComputedStyle(w).color; w.classList.remove('star');
      return { ...plain, star };
    });
    check(!!lineQX && lineQX.shadow.includes('rgba(255, 170, 110, 0.75)') && lineQX.colour === 'rgb(255, 197, 138)' && lineQX.star === 'rgb(120, 240, 255)', `Gem Rush Boost's win line is copper-rimmed, and a star win's text stays teal (rim ${String(lineQX?.shadow).slice(0, 60)}; text ${lineQX?.colour}; star ${lineQX?.star})`);
    // QY (round-fifty-two item QY): Boost's bulbs are copper; a closing flash and a win of stars alone keep their own filter
    const bulbsQY = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const f = c?.querySelector('.frame'); if (!c || !f) return null;
      c.classList.remove('closing', 'star-win', 'crown-win'); const plain = getComputedStyle(f, '::before').filter; const img = getComputedStyle(f, '::before').backgroundImage;
      c.classList.add('closing'); const closing = getComputedStyle(f, '::before').filter; c.classList.remove('closing');
      c.classList.add('star-win'); const star = getComputedStyle(f, '::before').filter; c.classList.remove('star-win');
      return { plain, img, closing, star };
    });
    check(!!bulbsQY && bulbsQY.img.includes('bulb-ring-boost') && bulbsQY.plain.includes('rgb(255, 154, 74)') && bulbsQY.closing.includes('brightness(1.35)') && bulbsQY.star.includes('hue-rotate(150deg)'), `Gem Rush Boost's bulbs are copper, a closing flash keeps its brightness, and a star win's bulbs stay teal (picture ${String(bulbsQY?.img).slice(-40)}; closing ${String(bulbsQY?.closing).slice(0, 40)}; star ${String(bulbsQY?.star).slice(0, 40)})`);
    // UX (round-fifty-three item UX): Boost's bet stepper discs are copper (the base's are read in the slots block)
    const stepUX = await page.evaluate(() => { const b = document.querySelector('.stage.machine-gem-rush.boost .step'); return b ? getComputedStyle(b).backgroundImage : null; });
    check(!!stepUX && stepUX.includes('rgb(255, 230, 204)') && !stepUX.includes('rgb(255, 243, 176)'), `Gem Rush Boost's bet discs are copper (background ${String(stepUX).slice(0, 80)})`);
    // UY (round-fifty-three item UY): Boost's auto-spin ring runs its copper keyframes while auto-on; reduced motion holds it still
    const ringUY = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const p = c?.querySelector('.pm-auto'); if (!c || !p) return null;
      c.classList.add('auto-on'); const n = getComputedStyle(p).animationName; c.classList.remove('auto-on'); return n;
    });
    check(ringUY === 'gr-auto-ring-boost', `Gem Rush Boost's auto-spin ring is copper while auto-on (animation ${ringUY})`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const ringUYcalm = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const p = c?.querySelector('.pm-auto'); if (!c || !p) return null;
      c.classList.add('auto-on'); const n = getComputedStyle(p).animationName; c.classList.remove('auto-on'); return n;
    });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    check(ringUYcalm === 'none', `under reduced motion Boost's auto-spin ring holds still (animation ${ringUYcalm})`);
    // UZ (round-fifty-three item UZ): Boost's Paytable gems have an amber halo (js/games/slots.js gives its body gem-boost)
    await page.locator('button.link', { hasText: 'Paytable' }).first().click();
    await page.waitForSelector('.paytable.gem-paytable.gem-boost img', { timeout: 8000 }).catch(() => {});
    const haloUZ = await page.evaluate(() => { const i = document.querySelector('.paytable.gem-paytable.gem-boost img'); return i ? getComputedStyle(i).filter : null; });
    check(!!haloUZ && haloUZ.includes('90, 30, 0'), `Gem Rush Boost's Paytable gems have a warm shadow (filter ${String(haloUZ).slice(0, 80)})`);
    // VD (round-fifty-four item VD): the Boost Paytable's title glows copper once its entry animation has ended
    await page.waitForFunction(() => { const h = document.querySelector('.modal:has(.paytable.gem-paytable.gem-boost) h2'); return !!h && getComputedStyle(h).filter.includes('0.6)'); }, null, { timeout: 4000 }).catch(() => {});
    const titleVD = await page.evaluate(() => { const h = document.querySelector('.modal:has(.paytable.gem-paytable.gem-boost) h2'); if (!h) return null; const cs = getComputedStyle(h); return { anim: cs.animationName, filter: cs.filter }; });
    check(!!titleVD && titleVD.anim === 'none' && titleVD.filter === 'none', `Gem Rush Boost's Paytable title is plain in the light dialog (animation ${titleVD?.anim}; filter ${String(titleVD?.filter).slice(0, 60)})`);
    // KG (round-fifty-six item KG): the Boost Paytable's top row is copper-tinted
    // T68-E (round sixty-eight, item T68-E): the star note's rule on Boost's Paytable is copper, as its title, top row and halo are; the star's teal text stays
    const starRuleE = await page.evaluate(() => { const n = document.querySelector('.modal:has(.paytable.gem-paytable.gem-boost) .paytable.gem-paytable > p:nth-of-type(2)'); return n ? getComputedStyle(n).borderLeftColor : null; });
    check(starRuleE === 'rgb(255, 150, 80)', `Gem Rush Boost's Paytable star note has a copper rule (border ${starRuleE})`);
    const rowKG = await page.evaluate(() => { const r = document.querySelector('.modal:has(.paytable.gem-paytable.gem-boost) tbody tr:first-child'); return r ? getComputedStyle(r).backgroundImage : null; });
    check(!!rowKG && rowKG.includes('rgba(255, 150, 80'), `Gem Rush Boost's Paytable top row is copper-tinted (background ${String(rowKG).slice(0, 80)})`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    // VA (round-fifty-four item VA): Boost's WIN heaps are copper, at each of the three sizes; a win of stars alone keeps its teal heap
    const heapVA = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const w = c?.querySelector('.hud-cell.win'); if (!c || !w) return null;
      const read = (...cls) => { c.classList.remove('big-win', 'pile-s', 'pile-m', 'pile-l', 'star-win'); c.classList.add(...cls); const v = getComputedStyle(w).backgroundImage; c.classList.remove(...cls); return v; };
      return { small: read('big-win', 'pile-s'), medium: read('big-win', 'pile-m'), large: read('big-win', 'pile-l'), star: read('big-win', 'pile-s', 'star-win') };
    });
    check(!!heapVA && heapVA.small.includes('coin-pile-s-boost') && heapVA.medium.includes('coin-pile-m-boost') && heapVA.large.includes('coin-pile-boost') && heapVA.star.includes('coin-pile-s-teal'), `Gem Rush Boost's WIN heaps are copper at each size, and a win of stars alone keeps its teal (small ${String(heapVA?.small).slice(-40)}; large ${String(heapVA?.large).slice(-40)}; star ${String(heapVA?.star).slice(-40)})`);
    // BR (round-fifty-five item BR): Boost's SPIN idle glow is copper; reduced motion holds it still
    const glowBR = await page.evaluate(() => { const b = document.querySelector('.stage.machine-gem-rush.boost .btn-spin'); return b ? getComputedStyle(b).animationName : null; });
    check(glowBR === 'idleglow-boost', `Gem Rush Boost's SPIN idle glow is copper (animation ${glowBR})`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const glowBRcalm = await page.evaluate(() => { const b = document.querySelector('.stage.machine-gem-rush.boost .btn-spin'); return b ? getComputedStyle(b).animationName : null; });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    check(glowBRcalm === 'none', `under reduced motion Boost's SPIN glow holds still (animation ${glowBRcalm})`);
    // BS (round-fifty-five item BS): Boost's plaque shine is a warm cream sweep; the base's is white
    const shineBS = await page.evaluate(() => { const p = document.querySelector('.stage.machine-gem-rush.boost .plaque'); return p ? getComputedStyle(p, '::after').backgroundImage : null; });
    check(!!shineBS && shineBS.includes('rgba(255, 214, 184') && !shineBS.includes('rgba(255, 250, 220'), `Gem Rush Boost's plaque shine is warm (background ${String(shineBS).slice(0, 90)})`);
    // KF (round-fifty-six item KF): Boost's WIN figure glows copper, at the winning size, while a win stands
    const figKF = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const f = c?.querySelector('.hud-cell.win .win-amount'); if (!c || !f) return null;
      c.classList.add('winning'); const v = getComputedStyle(f).filter; c.classList.remove('winning'); return v;
    });
    check(!!figKF && figKF.includes('255, 150, 80') && figKF.includes('14px'), `Gem Rush Boost's WIN figure glows copper while a win stands (filter ${String(figKF).slice(0, 80)})`);
    // KH (round-fifty-six item KH): Boost's stage rays are copper
    const raysKH = await page.evaluate(() => { const r = document.querySelector('.stage.machine-gem-rush.boost .rays'); return r ? getComputedStyle(r).backgroundImage : null; });
    check(!!raysKH && raysKH.includes('rgba(255, 170, 110') && !raysKH.includes('rgba(255, 233, 160'), `Gem Rush Boost's stage rays are copper (background ${String(raysKH).slice(0, 80)})`);
    // MF (round-fifty-seven item MF): Boost's TOTAL BET rim is copper, and its auto-run breath is copper
    const rimMF = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const cell = c?.querySelector('.hud-cell.bet'); if (!c || !cell) return null;
      const plain = getComputedStyle(cell, '::after').boxShadow; c.classList.add('auto-on'); const on = getComputedStyle(cell, '::after').animationName; c.classList.remove('auto-on');
      return { plain, on };
    });
    check(!!rimMF && rimMF.plain.includes('255, 170, 110') && rimMF.on === 'gr-rim-live-boost', `Gem Rush Boost's TOTAL BET rim is copper, and it breathes copper while auto-on (rim ${String(rimMF?.plain).slice(0, 60)}; animation ${rimMF?.on})`);
    // NF (round-fifty-eight item NF): a reel's stop shows a dust puff at its foot (the ::after on the thud); reduced motion hides it
    const puffNF = await page.evaluate(() => { const r = document.querySelector('.stage.machine-gem-rush.boost .reel'); if (!r) return null; r.classList.add('thud'); const n = getComputedStyle(r, '::after').animationName; r.classList.remove('thud'); return n; });
    check(puffNF === 'gr-reel-puff', `a reel's stop shows a dust puff (animation ${puffNF})`);
    // NG (round-fifty-eight item NG): the WIN figure pops once its count-up ends; reduced motion stops it
    const popNG = await page.evaluate(() => { const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const f = c?.querySelector('.hud-cell.win .win-amount'); if (!c || !f) return null; c.classList.add('winning'); const n = getComputedStyle(f).animationName; c.classList.remove('winning'); return n; });
    check(popNG === 'gr-win-pop', `the WIN figure pops once its count-up ends (animation ${popNG})`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const popCalm = await page.evaluate(() => { const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const f = c?.querySelector('.hud-cell.win .win-amount'); if (!c || !f) return null; c.classList.add('winning'); const n = getComputedStyle(f).animationName; c.classList.remove('winning'); return n; });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    check(popCalm === 'none', `under reduced motion the WIN figure does not pop (animation ${popCalm})`);
    // NH (round-fifty-eight item NH): a bet step makes the TOTAL BET figure glow once (the .bumped class from slots.js)
    await page.locator('button.step[aria-label="Raise bet"]').first().click();
    const betNH = await page.evaluate(() => getComputedStyle(document.querySelector('.hud-cell.bet .bet-amount')).animationName);
    await page.locator('button.step[aria-label="Lower bet"]').first().click();
    check(betNH === 'gr-bet-glow', `a bet step makes the TOTAL BET figure glow (animation ${betNH})`);
    // PV (round-sixty-one item PV): the TOTAL BET stack shows one coin on the low bets, three on the middle ones, five on the high ones
    const stackAt = () => page.evaluate(() => { const cell = document.querySelector('.stage.machine-gem-rush.boost .hud-cell.bet'); return cell ? { cls: cell.className, bg: getComputedStyle(cell, '::before').backgroundImage } : null; });
    for (let k = 0; k < 6; k++) await page.locator('button.step[aria-label="Lower bet"]').first().click();
    const low = await stackAt();
    check(!!low && low.cls.includes('stack-1') && low.bg.includes('coin-stack-1'), `at the lowest bet the TOTAL BET stack is one coin (${low?.cls}; ${String(low?.bg).slice(-30)})`);
    for (let k = 0; k < 2; k++) await page.locator('button.step[aria-label="Raise bet"]').first().click();
    const mid = await stackAt();
    check(!!mid && mid.cls.includes('stack-3') && mid.bg.includes('coin-stack-3'), `at a middle bet the TOTAL BET stack is three coins (${mid?.cls}; ${String(mid?.bg).slice(-30)})`);
    for (let k = 0; k < 4; k++) await page.locator('button.step[aria-label="Raise bet"]').first().click();
    const high = await stackAt();
    check(!!high && !high.cls.includes('stack-1') && !high.cls.includes('stack-3') && /coin-stack-(24|40|56|80|96|128)\.webp/.test(high.bg), `at the highest bet the TOTAL BET stack is the five-coin stack (${high?.cls}; ${String(high?.bg).slice(-30)})`);
    for (let k = 0; k < 6; k++) await page.locator('button.step[aria-label="Lower bet"]').first().click();
    // PM (round-fifty-nine item PM): the win line pulses once while a win stands; reduced motion stops it
    const pulsePM = await page.evaluate(() => { const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const w = c?.querySelector('.win-lines'); if (!c || !w) return null; c.classList.add('winning'); const n = getComputedStyle(w).animationName; c.classList.remove('winning'); return n; });
    check(pulsePM === 'gr-win-line-pulse', `the win line pulses once while a win stands (animation ${pulsePM})`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const pulseCalm = await page.evaluate(() => { const c = document.querySelector('.stage.machine-gem-rush.boost .cabinet'); const w = c?.querySelector('.win-lines'); if (!c || !w) return null; c.classList.add('winning'); const n = getComputedStyle(w).animationName; c.classList.remove('winning'); return n; });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    check(pulseCalm === 'none', `under reduced motion the win line holds still (animation ${pulseCalm})`);
    // PP (round-fifty-nine item PP): the stepper shows a copper press ring while it is held
    const raisePP = page.locator('button.step[aria-label="Raise bet"]').first();
    await raisePP.hover(); await page.mouse.down();
    const ringPP = await raisePP.evaluate((el) => getComputedStyle(el).boxShadow);
    await page.mouse.up();
    await page.locator('button.step[aria-label="Lower bet"]').first().click();
    check(ringPP.includes('255, 176, 110'), `Gem Rush Boost's bet stepper shows a copper ring while held (box-shadow ${String(ringPP).slice(0, 80)})`);
    // PQ (round-fifty-nine item PQ): the Auto pill flashes on a finite run's last spin (a closing cabinet), copper on Boost
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush.boost .cabinet')?.classList.add('closing'));
    await page.waitForTimeout(700); // the pill's filter transition ends before the read
    const autoPQ = await page.evaluate(() => { const p = document.querySelector('.stage.machine-gem-rush.boost .cabinet .pm-auto'); const f = p ? getComputedStyle(p).filter : null; document.querySelector('.stage.machine-gem-rush.boost .cabinet')?.classList.remove('closing'); return f; });
    check(!!autoPQ && autoPQ.includes('255, 176, 110') && autoPQ.includes('brightness'), `Gem Rush Boost's Auto pill flashes copper on a closing run (filter ${String(autoPQ).slice(0, 90)})`);
    // PR (round-fifty-nine item PR): a rare glint crosses the middle gem of the middle reel every nine seconds while idle; reduced motion stops it
    const glintPR = await page.evaluate(() => { const i = document.querySelector('.stage.machine-gem-rush.boost .reels .reel:nth-child(3) .strip img:nth-child(3)'); return i ? [getComputedStyle(i).animationName, getComputedStyle(i).animationDuration] : null; });
    check(!!glintPR && glintPR[0] === 'gr-idle-glint' && glintPR[1] === '9s', `a rare glint crosses the middle gem every nine seconds (animation ${glintPR?.join(' ')})`);
    // PW (round-sixty-one item PW): Boost's bottom lamp row is copper (a hue turn on the same lamps)
    const lampPW = await page.evaluate(() => { const r = document.querySelector('.stage.machine-gem-rush.boost .reels'); return r ? getComputedStyle(r, '::after').filter : null; });
    check(!!lampPW && lampPW.includes('hue-rotate(-18deg)'), `Gem Rush Boost's bottom lamp row is copper (filter ${String(lampPW).slice(0, 60)})`);
    // QG (round-sixty-two item QG): a star landing's foot puff is teal (the dust puff is gold on the other landings)
    const puffQG = await page.evaluate(() => { const r = document.querySelector('.stage.machine-gem-rush.boost .reel:nth-child(2)'); if (!r) return null; r.classList.add('thud', 'star-land'); const n = getComputedStyle(r, '::after').animationName; r.classList.remove('thud', 'star-land'); return n; });
    check(puffQG === 'gr-star-puff', `a star landing's foot puff is teal (animation ${puffQG})`);
    // RL (round-sixty-six item RL): Boost's title plaque ring is copper
    const plaqueRL = await page.evaluate(() => { const p = document.querySelector('.stage.machine-gem-rush.boost .plaque'); return p ? getComputedStyle(p).borderImageSource : null; });
    check(!!plaqueRL && plaqueRL.includes('gemrush-plaque-boost'), `Gem Rush Boost's title plaque ring is copper (border-image ${String(plaqueRL).slice(-50)})`);
    const spinYD = await page.evaluate(() => { const b = document.querySelector('.stage.machine-gem-rush.boost .btn-spin'); return b ? getComputedStyle(b).backgroundImage : null; });
    check(!!spinYD && /spin-gem-boost(-\d+)?\.webp/.test(spinYD), `Gem Rush Boost's SPIN is copper (background ${spinYD})`);
    // VL (round-sixty-seven item VL): the SPIN's sweeping glint is copper light on Boost, the base keeps the white one
    const sheenVL = await page.evaluate(() => getComputedStyle(document.querySelector('.stage.machine-gem-rush.boost .btn-spin'), '::after').backgroundImage);
    check(/spin-sheen-boost(-\d+)?\.webp/.test(sheenVL),`Gem Rush Boost's SPIN glint is copper light (background ${sheenVL.slice(-50)})`);
    // T73-A (round-seventy-three item T73-A): Boost's STOP (an auto run's SPIN) is the red gradient, as the other machines' are, not the copper picture
    await page.evaluate(() => { const b = document.querySelector('.stage.machine-gem-rush.boost .btn-spin'); b.classList.add('is-stop'); });
    const stopT73 = await page.evaluate(() => getComputedStyle(document.querySelector('.stage.machine-gem-rush.boost .btn-spin')).backgroundImage);
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush.boost .btn-spin').classList.remove('is-stop'));
    check(stopT73.includes('radial-gradient') && stopT73.includes('255, 77, 98') && !stopT73.includes('spin-gem-boost'),`Gem Rush Boost's STOP is the red gradient, not the copper SPIN picture (background ${stopT73.slice(0, 80)})`);
    // VC (round-sixty-seven item VC): Boost's coin shower is amber, not gold, and the star's teal shower keeps its colour. Stand-in canvases read the filters
    const showers = await page.evaluate(() => {
      const gold = document.createElement('canvas'); gold.className = 'fx-canvas';
      const star = document.createElement('canvas'); star.className = 'fx-canvas star';
      document.body.append(gold, star);
      const out = [getComputedStyle(gold).filter, getComputedStyle(star).filter];
      gold.remove(); star.remove();
      return out;
    });
    check(showers[0].includes('hue-rotate') && showers[1] === 'none', `Gem Rush Boost's coin shower is amber, the star's stays teal (filter ${showers.join(' / ')})`);
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
    const frameBaseXA = await page.evaluate(() => { const f = document.querySelector('.stage.machine-gem-rush .frame'); return f ? getComputedStyle(f).borderImageSource : null; });
    check(!!frameBaseXA && /gemrush-frame(-band-\d+(-lossless)?)?\.webp/.test(frameBaseXA) && !frameBaseXA.includes('boost'), `the base Gem Rush frame keeps its gold (border-image ${frameBaseXA})`);
    const stackBaseXB = await page.evaluate(() => { const c = document.querySelector('.stage.machine-gem-rush .hud-cell.bet'); return c ? getComputedStyle(c, '::before').filter : null; });
    check(stackBaseXB === 'none', `the base coin stack keeps its gold (filter ${stackBaseXB})`);
    const plaqueBaseXC = await page.evaluate(() => { const p = document.querySelector('.stage.machine-gem-rush .plaque'); return p ? getComputedStyle(p, '::before').backgroundImage : null; });
    check(!!plaqueBaseXC && plaqueBaseXC.includes('42, 23, 99'), `the base plaque field keeps its navy (background ${plaqueBaseXC})`);
    const figBaseYE = await page.evaluate(() => { const f = document.querySelector('.stage.machine-gem-rush .hud-cell.win .win-amount'); return f ? getComputedStyle(f).backgroundImage : null; });
    check(!!figBaseYE && figBaseYE.includes('rgb(255, 248, 226)') && !figBaseYE.includes('rgb(255, 197, 138)'), `the base WIN figure keeps its gold (background ${String(figBaseYE).slice(0, 70)})`);
    const pillBaseYF = await page.evaluate(() => { const b = document.querySelector('.stage.machine-gem-rush .pm-btn'); return b ? getComputedStyle(b).backgroundImage : null; });
    check(!!pillBaseYF && pillBaseYF.includes('rgb(255, 243, 176)') && !pillBaseYF.includes('rgb(255, 217, 184)'), `the base pills keep their gold (background ${String(pillBaseYF).slice(0, 60)})`);
    const bulbsBaseQY = await page.evaluate(() => { const f = document.querySelector('.stage.machine-gem-rush .cabinet .frame'); return f ? getComputedStyle(f, '::before').filter : null; });
    check(!!bulbsBaseQY && bulbsBaseQY.includes('255, 216, 74') && !bulbsBaseQY.includes('hue-rotate'), `the base bulbs keep their gold glow (filter ${String(bulbsBaseQY).slice(0, 70)})`);
    const lineBaseQX = await page.evaluate(() => { const w = document.querySelector('.stage.machine-gem-rush .win-lines'); return w ? getComputedStyle(w).boxShadow : null; });
    check(!!lineBaseQX && lineBaseQX.includes('rgba(255, 214, 90, 0.7)') && !lineBaseQX.includes('rgba(255, 170, 110'), `the base win line keeps its gold rim (box-shadow ${String(lineBaseQX).slice(0, 60)})`);
    const stepBaseUX = await page.evaluate(() => { const b = document.querySelector('.stage.machine-gem-rush .step'); return b ? getComputedStyle(b).backgroundImage : null; });
    check(!!stepBaseUX && stepBaseUX.includes('rgb(255, 243, 176)') && !stepBaseUX.includes('rgb(255, 230, 204)'), `the base bet discs keep their gold (background ${String(stepBaseUX).slice(0, 80)})`);
    const ringBaseUY = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush .cabinet'); const p = c?.querySelector('.pm-auto'); if (!c || !p) return null;
      c.classList.add('auto-on'); const n = getComputedStyle(p).animationName; c.classList.remove('auto-on'); return n;
    });
    check(ringBaseUY === 'gr-auto-ring', `the base auto-spin ring keeps its gold (animation ${ringBaseUY})`);
    await page.locator('button.link', { hasText: 'Paytable' }).first().click();
    await page.waitForSelector('.paytable.gem-paytable img', { timeout: 8000 }).catch(() => {});
    const haloBaseUZ = await page.evaluate(() => { const i = document.querySelector('.paytable.gem-paytable img'); return i ? { filter: getComputedStyle(i).filter, boost: !!document.querySelector('.paytable.gem-boost') } : null; });
    check(!!haloBaseUZ && haloBaseUZ.filter.includes('70, 40, 10') && !haloBaseUZ.boost, `the base Paytable's gems keep their own shadow (filter ${String(haloBaseUZ?.filter).slice(0, 80)})`);
    await page.waitForFunction(() => { const h = document.querySelector('.modal:has(.paytable.gem-paytable) h2'); return !!h && getComputedStyle(h).filter.includes('0.6)'); }, null, { timeout: 4000 }).catch(() => {});
    const titleBaseVD = await page.evaluate(() => { const h = document.querySelector('.modal:has(.paytable.gem-paytable) h2'); return h ? { anim: getComputedStyle(h).animationName, filter: getComputedStyle(h).filter } : null; });
    check(!!titleBaseVD && titleBaseVD.anim === 'none' && titleBaseVD.filter === 'none', `the base Paytable title is plain in the light dialog (animation ${titleBaseVD?.anim}; filter ${String(titleBaseVD?.filter).slice(0, 60)})`);
    const rowBaseKG = await page.evaluate(() => { const r = document.querySelector('.modal:has(.paytable.gem-paytable) tbody tr:first-child'); return r ? getComputedStyle(r).backgroundImage : null; });
    check(!!rowBaseKG && rowBaseKG.includes('rgba(255, 201, 40') && !rowBaseKG.includes('rgba(255, 150, 80'), `the base Paytable top row keeps its gold tint (background ${String(rowBaseKG).slice(0, 80)})`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const heapBaseVA = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush .cabinet'); const w = c?.querySelector('.hud-cell.win'); if (!c || !w) return null;
      c.classList.add('big-win', 'pile-s'); const v = getComputedStyle(w).backgroundImage; c.classList.remove('big-win', 'pile-s'); return v;
    });
    check(!!heapBaseVA && /coin-pile-s(-72)?\.webp/.test(heapBaseVA) && !heapBaseVA.includes('boost'), `the base WIN heap keeps its gold (background ${String(heapBaseVA).slice(-60)})`);
    const glowBaseBR = await page.evaluate(() => { const b = document.querySelector('.stage.machine-gem-rush .btn-spin'); return b ? getComputedStyle(b).animationName : null; });
    check(glowBaseBR === 'idleglow', `the base SPIN keeps its gold idle glow (animation ${glowBaseBR})`);
    const shineBaseBS = await page.evaluate(() => { const p = document.querySelector('.stage.machine-gem-rush .plaque'); return p ? getComputedStyle(p, '::after').backgroundImage : null; });
    check(!!shineBaseBS && shineBaseBS.includes('rgba(255, 250, 220'), `the base plaque shine keeps its white (background ${String(shineBaseBS).slice(0, 90)})`);
    const figBaseKF = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush .cabinet'); const f = c?.querySelector('.hud-cell.win .win-amount'); if (!c || !f) return null;
      c.classList.add('winning'); const v = getComputedStyle(f).filter; c.classList.remove('winning'); return v;
    });
    check(!!figBaseKF && figBaseKF.includes('247, 201, 72') && !figBaseKF.includes('255, 150, 80'), `the base WIN figure keeps its gold winning glow (filter ${String(figBaseKF).slice(0, 80)})`);
    const raysBaseKH = await page.evaluate(() => { const r = document.querySelector('.stage.machine-gem-rush .rays'); return r ? getComputedStyle(r).backgroundImage : null; });
    check(!!raysBaseKH && raysBaseKH.includes('rgba(255, 233, 160') && !raysBaseKH.includes('rgba(255, 170, 110'), `the base stage rays keep their gold (background ${String(raysBaseKH).slice(0, 80)})`);
    const rimBaseMF = await page.evaluate(() => {
      const c = document.querySelector('.stage.machine-gem-rush .cabinet'); const cell = c?.querySelector('.hud-cell.bet'); if (!c || !cell) return null;
      const plain = getComputedStyle(cell, '::after').boxShadow; c.classList.add('auto-on'); const on = getComputedStyle(cell, '::after').animationName; c.classList.remove('auto-on');
      return { plain, on };
    });
    check(!!rimBaseMF && rimBaseMF.plain.includes('255, 214, 90') && rimBaseMF.on === 'gr-rim-live', `the base TOTAL BET rim keeps its gold (rim ${String(rimBaseMF?.plain).slice(0, 60)}; animation ${rimBaseMF?.on})`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const puffCalm = await page.evaluate(() => { const r = document.querySelector('.stage.machine-gem-rush .reel'); if (!r) return null; r.classList.add('thud'); const d = getComputedStyle(r, '::after').display; r.classList.remove('thud'); return d; });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    check(puffCalm === 'none', `under reduced motion the dust puff is hidden (display ${puffCalm})`);
    const raiseBasePP = page.locator('button.step[aria-label="Raise bet"]').first();
    await raiseBasePP.hover(); await page.mouse.down();
    const ringBasePP = await raiseBasePP.evaluate((el) => getComputedStyle(el).boxShadow);
    await page.mouse.up();
    await page.locator('button.step[aria-label="Lower bet"]').first().click();
    check(ringBasePP.includes('255, 226, 138'), `the base bet stepper shows a gold ring while held (box-shadow ${String(ringBasePP).slice(0, 80)})`);
    await page.evaluate(() => document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.add('closing'));
    await page.waitForTimeout(700);
    const autoBasePQ = await page.evaluate(() => { const p = document.querySelector('.stage.machine-gem-rush .cabinet .pm-auto'); const f = p ? getComputedStyle(p).filter : null; document.querySelector('.stage.machine-gem-rush .cabinet')?.classList.remove('closing'); return f; });
    check(!!autoBasePQ && autoBasePQ.includes('255, 226, 138') && autoBasePQ.includes('brightness'), `the base Auto pill flashes gold on a closing run (filter ${String(autoBasePQ).slice(0, 90)})`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const glintCalm = await page.evaluate(() => { const i = document.querySelector('.stage.machine-gem-rush .reels .reel:nth-child(3) .strip img:nth-child(3)'); return i ? getComputedStyle(i).animationName : null; });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    check(glintCalm === 'none', `under reduced motion the idle glint is still (animation ${glintCalm})`);
    const lampBasePW = await page.evaluate(() => { const r = document.querySelector('.stage.machine-gem-rush .reels'); return r ? getComputedStyle(r, '::after').filter : null; });
    check(lampBasePW === 'none', `the base bottom lamp row keeps its gold (filter ${lampBasePW})`);
    const plaqueBaseRL = await page.evaluate(() => { const p = document.querySelector('.stage.machine-gem-rush .plaque'); return p ? getComputedStyle(p).borderImageSource : null; });
    check(!!plaqueBaseRL && /gemrush-plaque(-band-\d+(-lossless)?)?\.webp/.test(plaqueBaseRL) && !plaqueBaseRL.includes('boost'), `the base title plaque ring keeps its gold (border-image ${String(plaqueBaseRL).slice(-50)})`);
    const spinBaseYD = await page.evaluate(() => { const b = document.querySelector('.stage.machine-gem-rush .btn-spin'); return b ? getComputedStyle(b).backgroundImage : null; });
    check(!!spinBaseYD && /spin-gem(-\d+)?\.webp/.test(spinBaseYD) && !spinBaseYD.includes('boost'),`the base SPIN keeps its gold (background ${spinBaseYD})`);
    // VB (round-sixty-seven item VB): Boost's big-win crest is the copper picture. The card is appended to the body, so the Boost stage on the page is what selects it.
    // The check runs on the Boost route: section 14 returns to the base route above, so the route is opened again here
    await page.goto(base + '#/slotsboost', { waitUntil: 'load' });
    await page.waitForSelector('.stage.machine-gem-rush.boost', { timeout: 10000 });
    await page.evaluate(() => {
      const el = document.createElement('div');
      el.className = 'bw gem-tier';
      el.innerHTML = '<div class="bw-rays"></div><div class="bw-glow"></div><div class="bw-inner"><div class="bw-title">MEGA WIN</div><div class="bw-amount">₿80.00</div></div>';
      document.body.append(el);
    });
    await page.waitForTimeout(150);
    const crestBoost = await page.$eval('.bw.gem-tier .bw-inner', (x) => { const s = getComputedStyle(x, '::after'); return [s.backgroundImage, s.filter]; }).catch(() => ['none', 'none']);
    await page.evaluate(() => document.querySelectorAll('.bw.gem-tier').forEach((b) => b.remove()));
    check(/orn-gem-\d+\.webp/.test(crestBoost[0]), `Boost's big-win card shows the gem world's ornament (${crestBoost.join(' / ').slice(0, 160)})`);
    check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  } catch (e) {
    check(false, `the check ran to the end (${e.message.split('\n')[0]})`);
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.log(`\n${failures.length} check(s) failed.`); process.exit(1); }
  console.log('\nGem Rush machine: all checks pass.');
});
