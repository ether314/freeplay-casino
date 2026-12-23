// Pack Rip playtest (games lane, 2026-12-08). Plays the real screen in a headless browser, about a minute:
//   1. 390 px: the tear by dragging across the pack, then five flips; the wallet must change by exactly the pack's payout (stake times the
//      sum of the five cards' multiples, read off the revealed cards), rarest card last, no page errors.
//   2. reduced motion: a tap opens the pack, Reveal all turns every card, and the wallet is settled the same way.
//   3. leaving mid-reveal still pays the pack. The Paytable and the Binder open and close with Escape.
//   4. every button and tier choice is at least 44 px tall.
// Usage: node tools/playtest/packrip.cjs [screenshotDir]      (run from the repo root; needs Playwright with Chromium)
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});
const outDir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'packrip-'));
const RANK = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legend: 4, Mythic: 5 };
const X = { Common: 5, Uncommon: 12, Rare: 35, Epic: 150, Legend: 800, Mythic: 10000 };

// the wallet in units, read from the game's own saved state
const balance = (page) => page.evaluate(() => (() => { const r = localStorage.getItem('freeplay.v1'); return r ? JSON.parse(r).balance : 10000; })());

async function revealed(page) {
  // the rarity words and multiples shown in the row of revealed cards, in order
  return page.$$eval('.pr-pip.on .pr-face', (els) => els.map((e) => ({ rarity: e.dataset.rarity })));
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  const errors = [];
  const check = (cond, msg) => { if (!cond) throw new Error(msg); console.log('ok: ' + msg); };
  try {
    // ---- 1. a drag tear and five flips ----
    const ctx1 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: false });
    const page = await ctx1.newPage();
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base + '#/packrip', { waitUntil: 'load' });
    await page.waitForSelector('.pr-pack', { timeout: 10000 });
    await page.waitForTimeout(500);
    const before = await balance(page);
    fs.mkdirSync(outDir, { recursive: true });
    await page.screenshot({ path: path.join(outDir, 'packrip-sealed-390.png') });
    // choose Ember, then drag across the top strip
    await page.locator('.pr-tier[data-tier="ember"]').click();
    const box = await page.locator('.pr-pack').boundingBox();
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 100, box.y + 24, { steps: 6 });
    await page.screenshot({ path: path.join(outDir, 'packrip-tearing-390.png') });
    await page.mouse.move(box.x + 185, box.y + 28, { steps: 6 });
    await page.mouse.up();
    await page.waitForSelector('.pr-card', { timeout: 5000 });
    const afterPay = await balance(page);
    check(afterPay === before - 500, `the Ember stake (₿5.00) left the wallet when the pack tore: ${before} to ${afterPay}`);
    await page.screenshot({ path: path.join(outDir, 'packrip-deck-390.png') });
    for (let i = 0; i < 5; i++) {
      check(await page.locator('.pr-card').getAttribute('data-last') === String(i === 4) && (i < 4 || (await page.$eval('.pr-card', (el) => getComputedStyle(el).getPropertyValue('--bimg'))).includes('back-gold.webp')), `card ${i + 1} ${i === 4 ? 'wears the gold back' : 'keeps the tier back'}`);
      await page.getByRole('button', { name: 'Flip', exact: true }).click();
      await page.waitForFunction((n) => document.querySelectorAll('.pr-pip.on').length >= n, i + 1, { timeout: 12000 });
      if (i === 4) await page.screenshot({ path: path.join(outDir, 'packrip-done-390.png') });
      await page.waitForTimeout(150);
    }
    await page.waitForFunction(() => /Rip another/.test(document.querySelector('.pr-actions .btn-primary').textContent), null, { timeout: 8000 });
    const cards = await revealed(page);
    check(cards.length === 5, 'five cards are in the row');
    const labels = await page.$$eval('.pr-pip.on', (els) => els.map((e) => e.getAttribute('aria-label')));
    check(labels.every((l) => /^View .+, (Common|Uncommon|Rare|Epic|Legend|Mythic), pays [\d.]+ times$/.test(l)), 'each revealed card names itself, its rarity and its pay to a screen reader');
    await page.locator('.pr-pip.on').first().click();
    check(/^Binder \d+\/81$/.test((await page.getByRole('button', { name: 'Binder' }).innerText()).trim()), 'the Binder button shows the found count');
    check(/You hold (1 copy|\d+ copies)\./.test(await page.locator('.modal').innerText()), 'the card viewer says how many copies you hold');
    const t0 = await page.locator('.modal h2, .modal .modal-title, [role="dialog"] h2').first().innerText();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    const t1 = await page.locator('.modal h2, .modal .modal-title, [role="dialog"] h2').first().innerText();
    await page.getByRole('button', { name: 'Previous', exact: true }).click();
    const t2 = await page.locator('.modal h2, .modal .modal-title, [role="dialog"] h2').first().innerText();
    check(t1 !== '' && t2 === t0 && (t1 !== t0 || cards.length > 1), 'the card viewer steps Next and Previous through the pack: ' + [t0, t1, t2].join(' | '));
    await page.keyboard.press('Escape');
    check(/pays|Pack total/.test(await page.locator('.dice-message').getAttribute('aria-live') === 'polite' ? await page.locator('.dice-message').innerText() : ''), 'the result line is a polite live region');
    const order = cards.map((c) => RANK[c.rarity[0].toUpperCase() + c.rarity.slice(1)]);
    check(order.every((v, i) => i === 0 || v >= order[i - 1]), `rarest last: ${cards.map((c) => c.rarity).join(', ')}`);
    const expected = Math.round((500 * cards.reduce((s, c) => s + X[c.rarity[0].toUpperCase() + c.rarity.slice(1)], 0)) / 100);
    const end = await balance(page);
    check(end === afterPay + expected, `the wallet changed by exactly the pack's pay (${expected}): ${afterPay} to ${end}`);

    // tap targets
    const small = await page.$$eval('.packrip button, .packrip a.back, .pr-pack, .pr-card', (els) => els.filter((e) => e.offsetParent !== null).map((e) => ({ t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24), h: Math.round(e.getBoundingClientRect().height), w: Math.round(e.getBoundingClientRect().width) })).filter((e) => e.h < 44));
    check(small.length === 0, `every control is at least 44 px tall${small.length ? ' (' + JSON.stringify(small) + ')' : ''}`);

    // a revealed card opens full size
    await page.locator('.pr-pip.on').last().click();
    await page.waitForSelector('[role="dialog"] .pr-face.big');
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(outDir, 'packrip-view-390.png') });
    // the card follows the trading-card layout: name bar, orb, level stars, picture, set code, type line, text and ATK / DEF, in its rarity's frame
    const face = await page.evaluate(() => {
      const f = document.querySelector('[role="dialog"] .pr-face.big');
      const q = (s) => f.querySelector(s);
      const loaded = (img) => !!img && img.complete && img.naturalWidth > 0;
      return { name: q('.pr-name').textContent, stars: f.querySelectorAll('.pr-lv i').length, code: q('.pr-code').textContent, type: q('.pr-type').textContent, stats: q('.pr-stats').textContent, lore: q('.pr-lore').textContent.length, pay: q('.pr-pay').textContent, frame: loaded(q('.pr-frame')), art: loaded(q('.pr-art img')), orb: !!q('.pr-orb'), el: f.dataset.element, ratio: Math.round((f.getBoundingClientRect().height / f.getBoundingClientRect().width) * 100) / 100 };
    });
    check(face.name.length > 2 && face.stars >= 1 && face.stars <= 12 && /^GLF-\d{3}$/.test(face.code) && /^\[\w+ \/ [\w ]+\]$/.test(face.type) && /^ATK \d+ \/ DEF \d+$/.test(face.stats) && face.lore > 20 && /^Pays ×[\d.]+$/.test(face.pay) && face.orb, 'the viewer card has a name bar, orb, ' + face.stars + ' level stars, set code ' + face.code + ', type line ' + face.type + ', text and ' + face.stats);
    check(face.frame && face.art, 'the card\'s frame and picture files load');
    check(face.ratio === 1.4, 'the card keeps the 5 by 7 shape (' + face.ratio + ')');
    await page.keyboard.press('Escape');
    check(await page.locator('[role="dialog"]').count() === 0, 'a tapped card opens in a viewer and Escape closes it');

    // dialogs
    await page.getByRole('button', { name: 'Paytable' }).click();
    await page.waitForSelector('[role="dialog"]');
    const pt = await page.locator('[role="dialog"]').innerText();
    check((pt.match(/Chance a pack pays back at least its stake: \d+\.\d%/g) || []).length === 3 && (pt.match(/The middle pack pays ×\d+\.\d\d/g) || []).length === 3, 'the Paytable states, per tier, the chance a pack pays back its stake and the middle pack');
    check(/Long-run return is 102%/.test(pt) && /Mythic/.test(pt), 'the Paytable states the 102% return and the rarities');
    check(await page.locator('[role="dialog"] .pr-spread').count() === 3 && await page.locator('[role="dialog"] .pr-band').count() === 21, 'the Paytable draws the spread of pack totals for each tier');
    check((pt.match(/Opened this visit: \d+\./g) || []).length === 3 && (pt.match(/Opened this visit: [1-9]/g) || []).length === 1, 'the Paytable counts packs opened this visit per tier (one tier has one)');
    await page.locator('[role="dialog"] .pr-jump').getByRole('button', { name: 'Prism' }).click();
    check(await page.evaluate(() => document.activeElement && document.activeElement.closest('#pr-odds-prism') !== null), 'the Paytable jump button moves to the Prism odds');
    // honest odds: every percentage in the Paytable equals the weight the game draws from
    const { TIERS } = await import(require('url').pathToFileURL(path.join(process.cwd(), 'js/games/packrip-math.js')).href);
    const tables = await page.$$eval('[role="dialog"] .pr-odds table', (ts) => ts.map((tb) => [...tb.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].slice(1).map((td) => td.textContent.trim()))));
    check(tables.length === TIERS.length, 'the Paytable has one odds table per tier');
    TIERS.forEach((tier, n) => {
      const cols = [tier.slots[0], tier.slots[3], tier.slots[4]];
      tables[n].forEach((row, rarity) => row.forEach((cell, c) => {
        const shown = cell === '·' ? 0 : parseFloat(cell);
        if (Math.abs(shown - cols[c][rarity] / 100) > 0.0051) throw new Error(`${tier.id} rarity ${rarity} column ${c}: Paytable says ${cell}, the game draws ${cols[c][rarity] / 100}%`);
      }));
    });
    console.log('ok: every Paytable percentage equals the weight the game draws from');
    await page.screenshot({ path: path.join(outDir, 'packrip-paytable-390.png') });
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Binder' }).click();
    await page.waitForSelector('[role="dialog"]');
    const bt = await page.locator('[role="dialog"]').getAttribute('aria-label');
    check(/Binder: \d+ of 81 found/.test(bt), `the Binder counts found cards: ${bt}`);
    check(/Your best pack in this browser: ×\d+\.\d\d · Most pulled: .+ ×\d+/.test(await page.locator('.pr-best').innerText()), 'the Binder shows the best pack and the most pulled card');
    check(/Common \d+\/28 · Uncommon \d+\/21/.test(await page.locator('.pr-progress').innerText()), 'the Binder shows progress by rarity');
    check(/This visit: [1-9]\d* packs?, wagered .+, returned .+ \([+-].+\)\./.test(await page.locator('.pr-visit').innerText()), 'the Binder totals this visit: ' + await page.locator('.pr-visit').innerText());
    check(/Rarest card found: .+, (Common|Uncommon|Rare|Epic|Legend|Mythic)\./.test(await page.locator('.pr-rarest').innerText()), 'the Binder names the rarest card found: ' + await page.locator('.pr-rarest').innerText());
    await page.getByRole('button', { name: 'Epic', exact: true }).click();
    check(await page.locator('.pr-bind:not([hidden])').count() === 9, 'the Binder filter shows only the nine epic cards');
    await page.getByRole('button', { name: 'All', exact: true }).click();
    check(await page.locator('.pr-bind:not([hidden])').count() === 81, 'All shows all 81');
    await page.getByRole('button', { name: 'Missing only' }).click();
    const missShown = await page.locator('.pr-bind:not([hidden])').count();
    const haveShown = await page.locator('.pr-bind.have:not([hidden])').count();
    check(haveShown === 0 && missShown === 81 - Number((/(\d+) of 81/.exec(bt) || [])[1]), 'Missing only hides every found card: ' + missShown + ' shown');
    await page.getByRole('button', { name: 'Missing only' }).click();
    check(await page.locator('.pr-bind:not(.have)[aria-label^="Not found yet, "]').count() === 81 - Number((/(\d+) of 81/.exec(bt) || [])[1]), 'each unfound Binder slot is labeled for a screen reader');
    await page.getByRole('button', { name: 'Most pulled', exact: true }).click();
    const sortOk = await page.evaluate(() => { const cs = [...document.querySelectorAll('.pr-bind')]; const n = (c) => Number((c.querySelector('i') || {}).textContent?.slice(1)) || (c.classList.contains('have') ? 1 : 0); const first = cs.find((c) => c.style.order === '0'); return !!first && cs.every((c) => n(first) >= n(c)); });
    check(sortOk, 'Most pulled puts a most-pulled card first');
    await page.getByRole('button', { name: 'Most pulled', exact: true }).click();
    await page.screenshot({ path: path.join(outDir, 'packrip-binder-390.png') });
    await page.keyboard.press('Escape');

    // the lobby lists it under Player-favored. No NEW badge: since 2026-12-23 NEW marks only the New games shelf (js/lobby.js NEWEST), and later games have moved Pack Rip off it
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile');
    const tile = await page.$$eval('a.tile[href="#/packrip"]', (els) => els.map((e) => e.innerText));
    check(tile.length === 1 && !/NEW/.test(tile[0]) && /102%\s+return/.test(tile[0]), 'the lobby tile shows its 102% return and no NEW badge');
    await page.goto(base + '#/packrip', { waitUntil: 'load' });
    await page.waitForSelector('.pr-pack');

    // ---- 3. leaving mid-reveal pays the pack ----
    await page.locator('.pr-tier[data-tier="sprout"]').click();
    await page.keyboard.press('ArrowRight');
    check(await page.locator('.pr-tier[aria-checked="true"]').getAttribute('data-tier') === 'ember' && await page.evaluate(() => document.activeElement.dataset.tier) === 'ember', 'ArrowRight selects and focuses the next tier');
    await page.keyboard.press('End');
    check(await page.locator('.pr-tier[aria-checked="true"]').getAttribute('data-tier') === 'prism', 'End selects the last tier');
    await page.keyboard.press('ArrowRight');
    check(await page.locator('.pr-tier[aria-checked="true"]').getAttribute('data-tier') === 'sprout', 'ArrowRight wraps to the first tier');
    await page.locator('.pr-tier[data-tier="sprout"]').click();
    const b3 = await balance(page);
    await page.locator('.pr-pack').click();
    await page.waitForSelector('.pr-card', { timeout: 5000 });
    const mid = await balance(page);
    check(mid === b3 - 100, 'a tap tears the Sprout pack and takes its stake');
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const after3 = await balance(page);
    const rec = await page.evaluate(() => JSON.parse(localStorage.getItem('freeplay.v1')).games);
    check(rec.packrip && rec.packrip.rounds >= 2 && !Object.keys(rec).some((k) => k !== 'packrip' && rec[k].rounds > 0), 'every pack, including the one paid on leaving, is counted under Pack Rip in the stats');
    check(after3 >= mid, `leaving mid-reveal settles the pack (wallet ${mid} to ${after3}, never lower)`);
    await ctx1.close();

    // ---- 2. reduced motion: tap, Reveal all ----
    const ctx2 = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    const p2 = await ctx2.newPage();
    p2.on('pageerror', (e) => errors.push(String(e.message)));
    await p2.goto(base + '#/packrip', { waitUntil: 'load' });
    await p2.waitForSelector('.pr-pack');
    await p2.waitForTimeout(400);
    const b2 = await balance(p2);
    check(/Tap to open/.test(await p2.locator('.pr-swipe').innerText()), 'reduced motion: the pack says "Tap to open", no swipe');
    await p2.keyboard.press('Space'); // Space rips the pack, as the hint says
    await p2.waitForSelector('.pr-card', { timeout: 5000 });
    await p2.getByRole('button', { name: 'Reveal all' }).click();
    await p2.waitForFunction(() => document.querySelectorAll('.pr-pip.on').length === 5, null, { timeout: 8000 });
    await p2.waitForTimeout(200);
    const c2 = await revealed(p2);
    const exp2 = Math.round((100 * c2.reduce((s, c) => s + X[c.rarity[0].toUpperCase() + c.rarity.slice(1)], 0)) / 100);
    const e2 = await balance(p2);
    check(e2 === b2 - 100 + exp2, `reduced motion: Reveal all settles the pack (${b2} to ${e2}, pay ${exp2})`);
    await p2.screenshot({ path: path.join(outDir, 'packrip-reduced-320.png') });
    await ctx2.close();

    // ---- 4. Turbo halves the pauses ----
    const timeRip = async (turbo) => {
      const c = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const p = await c.newPage();
      await p.goto(base + '#/packrip', { waitUntil: 'load' });
      await p.waitForSelector('.pr-pack');
      await p.locator('.pr-pack').click(); // the first rip creates the saved state
      await p.waitForSelector('.pr-card');
      await p.close();
      // a new page of the same browser reads the saved state: set the Turbo flags before the app's own scripts run
      const p2 = await c.newPage();
      await p2.addInitScript((on) => { try { const k = 'freeplay.v1'; const r = localStorage.getItem(k); if (r) { const s = JSON.parse(r); s.quickAllowed = on; s.turbo = on; localStorage.setItem(k, JSON.stringify(s)); } } catch { /* none */ } }, turbo);
      await p2.goto(base + '#/packrip', { waitUntil: 'load' });
      await p2.waitForSelector('.pr-pack');
      // timed inside the page (a tap, then the card in hand), so the automation's own click time is not counted
      const ms = await p2.evaluate(() => new Promise((ok) => {
        const el = document.querySelector('.pr-pack');
        const mo = new MutationObserver(() => { if (document.querySelector('.pr-card')) { mo.disconnect(); ok(Math.round(performance.now() - t0)); } });
        mo.observe(document.querySelector('.pr-stage'), { childList: true });
        const t0 = performance.now();
        const r = el.getBoundingClientRect();
        const o = { bubbles: true, clientX: r.x + 20, clientY: r.y + 20, pointerId: 1 };
        el.dispatchEvent(new PointerEvent('pointerdown', o));
        el.dispatchEvent(new PointerEvent('pointerup', o));
      }));
      await c.close();
      return ms;
    };
    const slow = await timeRip(false);
    const fast = await timeRip(true);
    check(fast < slow * 0.75, `Turbo shortens the tear (${slow} ms normal, ${fast} ms turbo)`);

    // ---- 5. a pack the wallet cannot pay for is refused, and nothing is taken ----
    const pc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const poor = await pc.newPage();
    await poor.goto(base + '#/packrip', { waitUntil: 'load' });
    await poor.waitForSelector('.pr-pack');
    await poor.locator('.pr-pack').click(); // creates the saved state
    await poor.waitForSelector('.pr-card');
    await poor.close();
    const poor2 = await pc.newPage();
    await poor2.addInitScript(() => { try { const k = 'freeplay.v1'; const r = localStorage.getItem(k); if (r) { const s = JSON.parse(r); s.balance = 300; localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem('freeplay.packrip.tier.v1', 'prism'); } } catch { /* none */ } });
    await poor2.goto(base + '#/packrip', { waitUntil: 'load' });
    await poor2.waitForSelector('.pr-pack');
    await poor2.locator('.pr-pack').click();
    await poor2.waitForTimeout(600);
    check(await poor2.locator('.pr-pack.torn').count() === 0 && await poor2.locator('.pr-card').count() === 0 && (await balance(poor2)) === 300, 'a Prism pack (₿25) with ₿3 in the wallet is refused and nothing is taken');
    await pc.close();

    const dc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await dc.addInitScript(() => localStorage.setItem('freeplay.packrip.binder.v1', JSON.stringify(Object.fromEntries(Array.from({ length: 28 }, (_, i) => [i, 1])))));
    const dp = await dc.newPage();
    await dp.goto(base + '#/packrip', { waitUntil: 'load' });
    await dp.waitForSelector('.pr-pack');
    await dp.getByRole('button', { name: 'Binder' }).click();
    check(await dp.locator('.pr-filter.done').count() === 1 && await dp.getByRole('button', { name: 'Common, complete' }).count() === 1, 'a complete rarity gets a tick on its Binder filter (only Common was seeded)');
    check(await dp.locator('.pr-banner').count() === 1 && await dp.locator('.pr-complete').count() === 0, 'the Binder opens on its set banner, and with 28 of 81 found there is no set-complete seal');
    await dc.close();
    // every card of the set found: the seal is stamped on the banner, inside the dialog, and both pictures load
    const fc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await fc.addInitScript(() => localStorage.setItem('freeplay.packrip.binder.v1', JSON.stringify(Object.fromEntries(Array.from({ length: 81 }, (_, i) => [i, 1])))));
    const fp = await fc.newPage();
    await fp.goto(base + '#/packrip', { waitUntil: 'load' });
    await fp.waitForSelector('.pr-pack');
    await fp.getByRole('button', { name: 'Binder' }).click();
    await fp.waitForSelector('.pr-complete');
    await fp.waitForTimeout(400);
    const seal2 = await fp.evaluate(() => { const s = document.querySelector('.pr-complete').getBoundingClientRect(); const b = document.querySelector('.pr-banner'); const m = document.querySelector('[role="dialog"]').getBoundingClientRect(); return { sealIn: s.left >= m.left && s.right <= m.right, ok: document.querySelector('.pr-complete').naturalWidth > 0 && b.naturalWidth > 0, alt: document.querySelector('.pr-complete').alt }; });
    check(seal2.ok && seal2.sealIn && seal2.alt === 'Set complete', 'with all 81 found the banner wears the set-complete seal, inside the dialog, and both pictures load');
    await fp.screenshot({ path: path.join(outDir, 'packrip-binder-complete-390.png') });
    await fc.close();
    // blocked storage (a private window): the game still plays and nothing throws
    const bc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await bc.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
    const bp = await bc.newPage();
    const berrors = [];
    bp.on('pageerror', (e) => berrors.push(e.message));
    await bp.goto(base + '#/packrip', { waitUntil: 'load' });
    await bp.waitForSelector('.pr-pack');
    await bp.locator('.pr-pack').click();
    await bp.waitForSelector('.pr-card', { timeout: 5000 });
    await bp.getByRole('button', { name: 'Reveal all' }).click();
    await bp.waitForFunction(() => /Rip another/.test(document.querySelector('.pr-actions .btn-primary').textContent), null, { timeout: 8000 });
    await bp.getByRole('button', { name: 'Binder' }).click();
    check(berrors.length === 0 && await bp.locator('.pr-binder').count() === 1, 'with storage blocked the pack plays and the Binder opens' + (berrors.length ? ': ' + berrors[0] : ''));
    await bc.close();
    // a card you already own says how many you now have (all 81 seeded once, so every pull is a repeat)
    const rc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await rc.addInitScript(() => localStorage.setItem('freeplay.packrip.binder.v1', JSON.stringify(Object.fromEntries(Array.from({ length: 81 }, (_, i) => [i, 1])))));
    const rp = await rc.newPage();
    await rp.goto(base + '#/packrip', { waitUntil: 'load' });
    await rp.waitForSelector('.pr-pack');
    await rp.locator('.pr-pack').click();
    await rp.waitForSelector('.pr-card', { timeout: 5000 });
    await rp.locator('.pr-card').click();
    await rp.waitForSelector('.pr-card .pr-dupe', { timeout: 5000 });
    check(/^×2 owned$/.test(await rp.locator('.pr-card .pr-dupe').innerText()) && await rp.locator('.pr-card .pr-new:not(.pr-dupe)').count() === 0, 'a repeat card shows "×2 owned" and no NEW tag');
    await rc.close();

    // ---- 6. the other sets: Starfall (54 cards, STF), Frostveil (45, FRV), Tidepool (45, TDP), Cindervale (45, CDV) and Cloudreach (45, CLR), each with its own Binder and the same 102% math ----
    const OTHER = [{ id: 'starfall', name: 'Starfall', code: 'STF', n: 54, c: 18, u: 14 }, { id: 'frostveil', name: 'Frostveil', code: 'FRV', n: 45, c: 15, u: 12 }, { id: 'tidepool', name: 'Tidepool', code: 'TDP', n: 45, c: 15, u: 12 }, { id: 'cindervale', name: 'Cindervale', code: 'CDV', n: 45, c: 15, u: 12 }, { id: 'cloudreach', name: 'Cloudreach', code: 'CLR', n: 45, c: 15, u: 12 }, { id: 'gearwick', name: 'Gearwick', code: 'GWK', n: 45, c: 15, u: 12 }, { id: 'sandmere', name: 'Sandmere', code: 'SMD', n: 45, c: 15, u: 12 }, { id: 'gloomwood', name: 'Gloomwood', code: 'GLM', n: 45, c: 15, u: 12 }, { id: 'dawnpetal', name: 'Dawnpetal', code: 'DWP', n: 45, c: 15, u: 12 }, { id: 'sweetmoor', name: 'Sweetmoor', code: 'SWT', n: 45, c: 15, u: 12 }, { id: 'gemhollow', name: 'Gemhollow', code: 'GMH', n: 45, c: 15, u: 12 }, { id: 'stormcrest', name: 'Stormcrest', code: 'STC', n: 45, c: 15, u: 12 }, { id: 'hollowmoon', name: 'Hollowmoon', code: 'HLM', n: 45, c: 15, u: 12 }, { id: 'neonvale', name: 'Neonvale', code: 'NNV', n: 45, c: 15, u: 12 }, { id: 'papermere', name: 'Papermere', code: 'PPM', n: 45, c: 15, u: 12 }, { id: 'fairgleam', name: 'Fairgleam', code: 'FGL', n: 45, c: 15, u: 12 }, { id: 'glasshouse', name: 'Glasshouse', code: 'GLH', n: 45, c: 15, u: 12 }, { id: 'rainshrine', name: 'Rainshrine', code: 'RNS', n: 45, c: 15, u: 12 }, { id: 'archivale', name: 'Archivale', code: 'ARV', n: 45, c: 15, u: 12 }, { id: 'rootholm', name: 'Rootholm', code: 'RTH', n: 45, c: 15, u: 12 }, { id: 'playmoor', name: 'Playmoor', code: 'PLM', n: 45, c: 15, u: 12 }, { id: 'honeyglen', name: 'Honeyglen', code: 'HNG', n: 45, c: 15, u: 12 }, { id: 'sailhaven', name: 'Sailhaven', code: 'SLH', n: 45, c: 15, u: 12 }, { id: 'millstead', name: 'Millstead', code: 'MLS', n: 45, c: 15, u: 12 }, { id: 'palmshore', name: 'Palmshore', code: 'PLS', n: 45, c: 15, u: 12 }];
    const LAST = OTHER[OTHER.length - 1].id, NSETS = OTHER.length + 1; // the last set in the rack and how many sets there are (the first, Glowfen, plus the others)
    // past ten sets the rack holds nine chips and an All chip that opens a sheet (round 42): a set that is not a chip is chosen from the sheet
    const MANY = NSETS > 10, SHOWN = MANY ? 9 : NSETS;
    const pickSet = async (pg, id) => {
      const chip = pg.locator(`.pr-setchip[data-set="${id}"]`);
      if (await chip.count()) { await chip.click(); return; }
      await pg.locator('.pr-more').click();
      await pg.waitForSelector('[role="dialog"] .pr-picker');
      await pg.locator(`[role="dialog"] .pr-picktile[data-set="${id}"]`).click();
      await pg.waitForTimeout(300);
    };
    // is this set the chosen one on the rack: its own chip is checked, or the All chip wears its code
    const chosenOnRack = (pg, S) => pg.evaluate((s) => { const c = document.querySelector(`.pr-setchip[data-set="${s.id}"]`); return c ? c.getAttribute('aria-checked') === 'true' : !!document.querySelector('.pr-more.on') && document.querySelector('.pr-more .pr-chipcode').textContent === s.code; }, S);
    const sc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const sp = await sc.newPage();
    const serrors = [];
    sp.on('pageerror', (e) => serrors.push(String(e.message)));
    sp.on('console', (m) => { if (m.type() === 'error') serrors.push(m.text()); });
    await sp.goto(base + '#/packrip', { waitUntil: 'load' });
    await sp.waitForSelector('.pr-pack');
    check(await sp.locator('.pr-pack').getAttribute('data-set') === 'glowfen' && /Glowfen set/.test(await sp.locator('.game-head .muted').innerText()), 'the first visit starts on the Glowfen set');
    for (const S of OTHER) {
      await pickSet(sp, S.id);
      check(await sp.locator('.pr-pack').getAttribute('data-set') === S.id && new RegExp(S.name + ' set').test(await sp.locator('.game-head .muted').innerText()) && (await chosenOnRack(sp, S)), `the ${S.name} pack on the rack switches to it, the header names it and the chip is checked`);
      await sp.waitForTimeout(500);
      await sp.screenshot({ path: path.join(outDir, `packrip-${S.id}-sealed-390.png`) });
      for (const t of ['sprout', 'ember', 'prism']) {
        await sp.locator(`.pr-tier[data-tier="${t}"]`).click();
        const img = await sp.$eval('.pr-pack', (el) => getComputedStyle(el).getPropertyValue('--pimg'));
        check(img.includes(`${S.id}/pack-${t}.webp`), `the ${S.name} ${t} pack wears its own foil art`);
      }
      await sp.locator('.pr-tier[data-tier="sprout"]').click();
      const sb = await balance(sp);
      await sp.locator('.pr-pack').click();
      await sp.waitForSelector('.pr-card', { timeout: 5000 });
      check((await sp.$eval('.pr-card', (el) => getComputedStyle(el).getPropertyValue('--bimg'))).includes(`${S.id}/back-sprout.webp`), `a ${S.name} card is dealt face down on its own back`);
      await sp.getByRole('button', { name: 'Reveal all' }).click();
      await sp.waitForFunction(() => /Rip another/.test(document.querySelector('.pr-actions .btn-primary').textContent), null, { timeout: 8000 });
      const sCards = await revealed(sp);
      const sExp = Math.round((100 * sCards.reduce((s, c) => s + X[c.rarity[0].toUpperCase() + c.rarity.slice(1)], 0)) / 100);
      check((await balance(sp)) === sb - 100 + sExp, `a ${S.name} pack pays by the same table (${sExp}): the wallet is exact`);
      await sp.locator('.pr-pip.on').last().click();
      await sp.waitForSelector('[role="dialog"] .pr-face.big');
      await sp.waitForTimeout(400);
      // wait for the card's art and frame to finish loading (a busy machine took longer than 400 ms); a picture that never loads still fails the check below after 6 s
      await sp.waitForFunction(() => { const f = document.querySelector('[role="dialog"] .pr-face.big'); const ok = (i) => !!i && i.complete && i.naturalWidth > 0; return !!f && ok(f.querySelector('.pr-art img')) && ok(f.querySelector('.pr-frame')); }, null, { timeout: 6000 }).catch(() => {});
      const sface = await sp.evaluate(() => { const f = document.querySelector('[role="dialog"] .pr-face.big'); const ok = (i) => !!i && i.complete && i.naturalWidth > 0; return { code: f.querySelector('.pr-code').textContent, set: f.dataset.set, art: ok(f.querySelector('.pr-art img')), frame: ok(f.querySelector('.pr-frame')) }; });
      check(new RegExp(`^${S.code}-\\d{3}$`).test(sface.code) && sface.set === S.id && sface.art && sface.frame, `a ${S.name} card carries its own code (${sface.code}) and its art and frame load`);
      await sp.screenshot({ path: path.join(outDir, `packrip-${S.id}-view-390.png`) });
      await sp.keyboard.press('Escape');
      await sp.getByRole('button', { name: 'Binder' }).click();
      await sp.waitForSelector('[role="dialog"]');
      check(new RegExp(`Binder: \\d+ of ${S.n} found`).test(await sp.locator('[role="dialog"]').getAttribute('aria-label')) && await sp.locator('.pr-bind').count() === S.n && new RegExp(`Common \\d+/${S.c} · Uncommon \\d+/${S.u}`).test(await sp.locator('.pr-progress').innerText()), `the ${S.name} Binder has ${S.n} slots and counts its own progress`);
      const stored = await sp.evaluate((id) => ({ glowfen: localStorage.getItem('freeplay.packrip.binder.v1'), own: localStorage.getItem(`freeplay.packrip.binder.${id}.v1`) }), S.id);
      check(!stored.glowfen && !!stored.own && Object.keys(JSON.parse(stored.own)).length >= 1, `the ${S.name} cards are kept apart from the Glowfen Binder`);
      await sp.keyboard.press('Escape');
      await sp.reload({ waitUntil: 'load' });
      await sp.waitForSelector('.pr-pack');
      check(await sp.locator('.pr-pack').getAttribute('data-set') === S.id, `${S.name} is remembered on the next visit`);
    }
    // the rack: every set at once, one checked, each chip 44 px or larger and named, the keys walk the ring
    const chips = await sp.$$eval('.pr-rack [role="radio"]', (els) => els.map((e) => ({ id: e.dataset.set, on: e.getAttribute('aria-checked'), label: e.getAttribute('aria-label'), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height), img: e.querySelector('img').complete && e.querySelector('img').naturalWidth > 0, code: e.querySelector('.pr-chipcode').textContent })));
    const moreChip = MANY ? await sp.evaluate(() => { const m = document.querySelector('.pr-more'); return m ? { on: m.classList.contains('on'), code: m.querySelector('.pr-chipcode').textContent, w: Math.round(m.getBoundingClientRect().width), h: Math.round(m.getBoundingClientRect().height) } : null; }) : null;
    if (MANY) check(chips.length === SHOWN && chips.every((c) => c.on === 'false') && !!moreChip && moreChip.on && moreChip.code === OTHER[OTHER.length - 1].code, `the rack shows ${SHOWN} sets and an All chip that wears the chosen last set (${OTHER[OTHER.length - 1].code}): ` + chips.map((c) => c.code).join(' ') + ' ' + (moreChip ? moreChip.code : 'none'));
    else check(chips.length === NSETS && chips.filter((c) => c.on === 'true').length === 1 && chips.find((c) => c.on === 'true').id === LAST, `the rack shows all ${NSETS} sets with exactly one checked: ` + chips.map((c) => c.code + (c.on === 'true' ? '*' : '')).join(' '));
    check(chips.every((c) => c.img && /set, \d+ cards, [A-Z]{3}$/.test(c.label)) && new Set(chips.map((c) => c.label)).size === SHOWN, 'every chip shows its own pack picture and names its set and card count');
    check(chips.every((c) => c.w >= 44 && c.h >= 44) && (!moreChip || (moreChip.w >= 44 && moreChip.h >= 44)), 'every rack chip is at least 44 px: ' + chips.map((c) => c.w + 'x' + c.h).join(' ') + (moreChip ? ' ' + moreChip.w + 'x' + moreChip.h : ''));
    const overlap = await sp.evaluate(() => { const pk = document.querySelector('.pr-pack').getBoundingClientRect(); return [...document.querySelectorAll('.pr-setchip')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > pk.left + 2 && r.left < pk.right - 2; }).length; });
    check(overlap === 0, 'no rack chip covers the pack');
    const inside = async () => sp.evaluate(() => { const st = document.querySelector('.pr-stage').getBoundingClientRect(); return [...document.querySelectorAll('.pr-setchip')].filter((e) => { const r = e.getBoundingClientRect(); return r.top < st.top - 1 || r.bottom > st.bottom + 1 || r.left < 0 || r.right > window.innerWidth; }).length; });
    check((await inside()) === 0, 'at 390 px every rack chip sits inside the stage and the window');
    await sp.setViewportSize({ width: 320, height: 568 });
    await sp.waitForTimeout(200);
    check((await inside()) === 0 && (await sp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)), 'at 320 px (the shortest stage) every rack chip still sits inside the stage and there is no sideways scroll');
    if (MANY) check(await sp.evaluate(() => { const m = document.querySelector('.pr-more'); const r = m.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t === m || m.contains(t); }), 'at 320 by 568 the All chip is not covered by the sticky action panel (it is the way to the sets that do not fit)');
    await sp.setViewportSize({ width: 390, height: 844 });
    // from the last set (a chip, or the All chip when it is hidden) the right key wraps to Glowfen; from Glowfen the left key wraps back, and the focus follows the chosen set
    if (MANY) { await sp.locator('.pr-setchip[data-set="glowfen"]').click(); await sp.waitForTimeout(150); await sp.locator('.pr-setchip[data-set="glowfen"]').focus(); await sp.keyboard.press('ArrowLeft'); await sp.waitForTimeout(150); check(await sp.locator('.pr-pack').getAttribute('data-set') === LAST && await sp.evaluate(() => document.activeElement.classList.contains('pr-more')), 'the left key wraps from Glowfen to the last set and the focus lands on the All chip that wears it'); await sp.locator('.pr-setchip[data-set="glowfen"]').click(); await sp.waitForTimeout(150); await sp.locator('.pr-setchip[data-set="glowfen"]').focus(); await sp.keyboard.press('ArrowRight'); }
    else { await sp.locator('.pr-setchip[aria-checked="true"]').focus(); await sp.keyboard.press('ArrowRight'); }
    await sp.waitForTimeout(100);
    check(await sp.locator('.pr-pack').getAttribute('data-set') === (MANY ? OTHER[0].id : 'glowfen') && await sp.evaluate(() => document.activeElement.dataset.set) === (MANY ? OTHER[0].id : 'glowfen'), MANY ? 'the right key moves from Glowfen to the next set and keeps the focus on its chip' : 'the right key wraps from the last set to Glowfen and keeps the focus on its chip');
    if (!MANY) { await sp.keyboard.press('ArrowLeft'); check(await sp.locator('.pr-pack').getAttribute('data-set') === LAST, 'the left key wraps back to the last set'); }
    await sp.keyboard.press('Home');
    check(await sp.locator('.pr-pack').getAttribute('data-set') === 'glowfen', 'Home chooses the first set');
    await sp.keyboard.press('End');
    check(await sp.locator('.pr-pack').getAttribute('data-set') === LAST, 'End chooses the last set');
    await sp.locator('.pr-tier[data-tier="prism"]').click();
    check(await sp.$$eval('img.pr-chipimg', (els, n) => els.length >= n && els.every((e) => /pack-prism-200\.webp$/.test(e.getAttribute('src'))), SHOWN), 'the rack follows the chosen tier: every chip shows the Prism pack');
    await sp.locator('.pr-tier[data-tier="sprout"]').click();
    check(serrors.length === 0, 'the extra sets load with no page errors or missing files' + (serrors.length ? ': ' + serrors.slice(0, 2).join('; ') : ''));
    await sc.close();

    // ---- 7. glitter: epic and legend pictures get the speck texture, common and mythic do not; the Mythic picture wears the holo seal and no other rarity does ----
    const gc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await gc.addInitScript(() => localStorage.setItem('freeplay.packrip.binder.v1', JSON.stringify(Object.fromEntries(Array.from({ length: 81 }, (_, i) => [i, 1])))));
    const gp = await gc.newPage();
    const gerrors = [];
    gp.on('console', (m) => { if (m.type() === 'error') gerrors.push(m.text()); });
    await gp.goto(base + '#/packrip', { waitUntil: 'load' });
    await gp.waitForSelector('.pr-pack');
    const glitter = {};
    const seal = {};
    for (const rar of ['Common', 'Epic', 'Legend', 'Mythic']) {
      if (!(await gp.locator('.pr-binder').count())) { await gp.getByRole('button', { name: 'Binder' }).click(); await gp.waitForSelector('.pr-binder'); }
      await gp.locator('.pr-filter', { hasText: rar }).first().click();
      await gp.locator('.pr-bind:not([hidden])').first().click();
      await gp.waitForSelector('[role="dialog"] .pr-face.big');
      glitter[rar] = await gp.$eval('[role="dialog"] .pr-face.big .pr-art', (el) => getComputedStyle(el, '::after').backgroundImage);
      seal[rar] = await gp.$eval('[role="dialog"] .pr-face.big .pr-art', (el) => { const a = getComputedStyle(el, '::after'); const box = el.getBoundingClientRect(); const w = parseFloat(a.width), h = parseFloat(a.height); const g = getComputedStyle(el, '::before'); return { img: a.backgroundImage, anim: a.animationName, w, h, ratio: w / box.width, left: parseFloat(a.left), bottom: parseFloat(a.bottom), box: [box.width, box.height], glint: g.animationName, glintBox: [parseFloat(g.width) / box.width, parseFloat(g.height) / box.height], orn: (() => { const n = el.closest('.pr-face').querySelector('.pr-name'); const b = getComputedStyle(n, '::before'), a = getComputedStyle(n, '::after'); return { before: b.animationName, after: a.animationName, delay: a.animationDelay, shown: b.content !== 'none' && a.content !== 'none' }; })() }; });
      await gp.keyboard.press('Escape');
    }
    check(/foil-glitter\.webp/.test(glitter.Epic) && /foil-glitter\.webp/.test(glitter.Legend) && !/foil-glitter/.test(glitter.Common), 'epic and legend pictures carry the glitter, a common one does not');
    check(!/foil-glitter/.test(glitter.Mythic), 'the Mythic picture has no glitter (its foil is the crosshatch and the seal)');
    check(/foil-stamp\.webp/.test(seal.Mythic.img) && !/foil-stamp/.test(seal.Common.img + seal.Epic.img + seal.Legend.img), 'the Mythic picture wears the holo seal and no other rarity does');
    check(Math.abs(seal.Mythic.w - seal.Mythic.h) < 1 && seal.Mythic.ratio > 0.12 && seal.Mythic.ratio < 0.24 && seal.Mythic.left >= 0 && seal.Mythic.bottom >= 0 && seal.Mythic.w + seal.Mythic.left < seal.Mythic.box[0], `the seal is round, ${Math.round(seal.Mythic.ratio * 100)}% of the picture's width, and inside the picture`);
    check(seal.Mythic.anim === 'pr-seal', 'the seal turns its colors (pr-seal)');
    check(seal.Mythic.glint === 'pr-crown-glint' && seal.Mythic.glintBox[0] > 0.95 && seal.Mythic.glintBox[1] > 0.4 && seal.Mythic.glintBox[1] < 0.7 && !/pr-crown-glint/.test(seal.Common.glint + seal.Epic.glint + seal.Legend.glint), 'the Mythic picture has a glint across its upper part (pr-crown-glint), and no other rarity does');
    check(['Legend', 'Mythic'].every((r) => seal[r].orn.shown && seal[r].orn.before === 'pr-orn-glint' && seal[r].orn.after === 'pr-orn-glint' && seal[r].orn.delay === '0.4s') && ['Common', 'Epic'].every((r) => seal[r].orn.before === 'none' && seal[r].orn.after === 'none'), 'the Legend and Mythic name ornaments twinkle (pr-orn-glint, the right one 0.4 s after the left); the Common and Epic ones sit still');
    await gp.emulateMedia({ reducedMotion: 'reduce' });
    await gp.getByRole('button', { name: 'Binder' }).click().catch(() => {});
    if (!(await gp.locator('.pr-binder').count())) { await gp.getByRole('button', { name: 'Binder' }).click(); }
    await gp.waitForSelector('.pr-binder');
    await gp.locator('.pr-filter', { hasText: 'Mythic' }).first().click();
    await gp.locator('.pr-bind:not([hidden])').first().click();
    await gp.waitForSelector('[role="dialog"] .pr-face.big');
    const still = await gp.$eval('[role="dialog"] .pr-face.big .pr-art', (el) => { const a = getComputedStyle(el, '::after'); return { anim: a.animationName, img: a.backgroundImage, glint: getComputedStyle(el, '::before').display, orn: (() => { const n = el.closest('.pr-face').querySelector('.pr-name'); return { before: getComputedStyle(n, '::before').animationName, after: getComputedStyle(n, '::after').animationName }; })() }; });
    check(/foil-stamp/.test(still.img) && still.anim === 'none', 'with reduced motion the seal stays and stops turning');
    check(still.glint === 'none', 'with reduced motion the glint is gone');
    check(still.orn.before === 'none' && still.orn.after === 'none', 'with reduced motion the name ornaments stop twinkling');
    check(gerrors.length === 0, 'the glitter tile and the seal load' + (gerrors.length ? ': ' + gerrors[0] : ''));
    await gc.close();

    // desktop width: a revealed pack keeps the page inside the window and the main button in view
    const wc = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const wp = await wc.newPage();
    await wp.goto(base + '#/packrip', { waitUntil: 'load' });
    await wp.waitForSelector('.pr-pack');
    await wp.locator('.pr-pack').click();
    await wp.waitForSelector('.pr-card', { timeout: 5000 });
    await wp.getByRole('button', { name: 'Reveal all' }).click();
    await wp.waitForFunction(() => /Rip another/.test(document.querySelector('.pr-actions .btn-primary').textContent), null, { timeout: 8000 });
    await wp.waitForTimeout(600);
    await wp.screenshot({ path: path.join(outDir, 'packrip-done-1280.png') });
    const wide = await wp.evaluate(() => { const r = document.querySelector('.pr-actions .btn-primary').getBoundingClientRect(); return { sideways: document.documentElement.scrollWidth > window.innerWidth, inView: r.bottom <= window.innerHeight && r.top >= 0 }; });
    check(!wide.sideways && wide.inView, 'at 1280 px a revealed pack has no sideways scroll and Rip another is in view');
    await wc.close();
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 2).join('; ') : ''));
    console.log('screenshots: ' + outDir);
    ok = true;
  } catch (e) {
    console.log('FAIL: ' + e.message + (errors.length ? '\npage errors: ' + errors.slice(0, 3).join('; ') : ''));
  } finally {
    await browser.close();
    server.close();
    process.exit(ok ? 0 : 1);
  }
});
