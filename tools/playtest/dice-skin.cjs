// The rendered dice (js/dice-skin.js, css/diceskin.css, assets/dice/casino-*.webp; art lane, 2026-12-14, the owner's goal "use the same skills like
// blender or gimp to make the dice games way more hyper realistic").
//
//   node tools/playtest/dice-skin.cjs
//
// It proves, on the real pages:
//   - REAL ROLLS: Craps and Sic Bo (nine pips as children), Two Dice and Chuck-a-Luck (a face picture) are rolled; every die the game shows is marked
//     (`data-ds`, `data-dv` = the value the game itself shows, `data-dr`), paints the rendered sprite (it came back 200), keeps its box size, and keeps
//     its original content in the page (the pips, the picture) for screen readers; Craps and Sic Bo dice are the red set, Repeat Roll, Dice Race and Dice Climb the green set, the others the ivory set.
//   - ROLLING DIE (`rollingdie`, `rollingdieboost`): no die before the deal; after it six roll cards, each showing the red die whose top is the digit the game prints.
//   - EVERY FAMILY: a die of each kind the games draw (`.craps-die`, `.ck-die.has-face`, `.td-die`, `.rr-die`, `.dr-die`, `.dc-die`, `.st-die`, `.sa-die`, `.rdc-die`, `.mir-die`, `.sed-die`, `.gap-die`, `.spd-die`, `.dfd-die`, `.dor-die`, `.dhd-die`,
//     `.cpn-die`) is put in the page the way its game does, and the skin reads its value; a die whose game then changes it (a digit, a class, a pip,
//     a face) is read again; a die with no value yet (`?`, `empty`) shows the die in the air; a die the game redraws by replacing its whole style
//     attribute keeps its picture.
//   - ROLLING: a Craps die marked `rolling` plays the tumble frames (animation `ds-flip`) and, with reduced motion, does not.
//   - NEGATIVE: a page with no dice (Plinko) never loads the dice script or sheet.
// Exit 1 on any failure. About a minute.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, opts = {}) {
    const page = await browser.newPage({ viewport: { width: opts.w || 1000, height: opts.h || 900 }, reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    await page.goto(`http://localhost:${port}/#/${route}`);
    await page.waitForTimeout(1600);
    return page;
  }
  const info = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((el) => {
    const cs = getComputedStyle(el);
    return {
      ds: el.dataset.ds, dv: el.dataset.dv, dr: el.dataset.dr, img: cs.backgroundImage, size: cs.backgroundSize, w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height),
      pips: el.querySelectorAll('.pip.on').length, lit: el.querySelectorAll('i.on').length, face: el.dataset.face || null, text: (el.textContent || '').trim(), hasContent: el.children.length > 0 || (el.textContent || '').trim().length > 0, anim: cs.animationName,
    };
  }), sel);

  // ---- real rolls ----
  const REAL = [
    ['craps', '.craps-die', 'red', (d) => String(d.pips)],
    ['yacht', '.yht-face', 'ivory', (d) => String(d.lit)],
    ['shutbox', '.sbx-die', 'ivory', (d) => String(d.lit)],
    ['sicbo', '.craps-die', 'red', (d) => String(d.pips)],
    ['twodice', '.ck-die', 'ivory', (d) => d.face],
    ['chuckaluck', '.ck-die', 'ivory', (d) => d.face],
    // the tile games added 2026-12-15 (the face is in the tile's class and in data-face) and the digit games (a digit in a square)
    ['rundice', '.rdc-die', 'ivory', (d) => d.face],
    ['mirrordice', '.mir-die', 'ivory', (d) => d.face],
    ['gapdice', '.gap-die', 'ivory', (d) => d.face],
    ['sumedge', '.sed-die', 'ivory', (d) => d.face],
    ['sumtoten', '.st-die', 'ivory', (d) => (/^[1-6]$/.test(d.text) ? d.text : '0'), ['button:has-text("2 rolls")', '.chip.c500']], // these two want a prediction (and Sum to Ten a stake) before they roll
    ['sixagain', '.sa-die', 'ivory', (d) => (/^[1-6]$/.test(d.text) ? d.text : '0'), ['button:has-text("Reaches 10")']],
    // the green set (2026-12-15)
    ['repeatroll', '.rr-die', 'green', (d) => (/^[1-6]$/.test(d.text) ? d.text : '0'), ['.rr-pick', '.chip.c500']],   // each wants a pick and a stake before it rolls
    ['dicerace', '.dr-die', 'green', (d) => (/^[1-6]$/.test(d.text) ? d.text : '0'), ['.dr-pick', '.chip.c500', 'button.btn-primary.big']],   // its button says "Race"
    ['diceclimb', '.dc-die', 'green', (d) => (/^[1-6]$/.test(d.text) ? d.text : '0'), ['.dc-pick', '.chip.c500']],
  ];
  for (const [route, sel, color, expect, pick] of REAL) {
    const page = await open(route);
    const before = await info(page, sel);
    for (const sel2 of [].concat(pick || [])) await page.locator(sel2).first().click();
    await page.evaluate(() => { const all = [...document.querySelectorAll('button.btn-primary')].filter((x) => !x.disabled); const b = all.find((x) => /^(roll|deal|play)$/i.test(x.textContent.trim())) || all.find((x) => /roll|play|bet|go|deal/i.test(x.textContent)); b && b.click(); }); // the exact word first: a chosen prediction ("2 rolls") is a btn-primary too
    await page.waitForTimeout(3200);
    const dice = await info(page, sel);
    if (!dice.length) fail(`${route}: no ${sel} on the page`);
    for (const d of dice) {
      if (d.ds !== color) fail(`${route}: a die is "${d.ds}", expected "${color}"`);
      const want = expect(d);
      if (want && want !== '0' && d.dv !== want) fail(`${route}: a die shows ${want} but the skin read ${d.dv}`);
      if (!/^[1-6]$/.test(d.dv || '') && want && want !== '0') fail(`${route}: a rolled die has no value (${d.dv})`);
      if (!d.img.includes(`casino-${color}-`)) fail(`${route}: a die does not paint the ${color} sprite (${d.img.slice(0, 80)})`);
      if (!d.hasContent) fail(`${route}: a die lost its original content`);
    }
    for (const [i, d] of dice.entries()) if (before[i] && (before[i].w !== d.w || before[i].h !== d.h)) fail(`${route}: die ${i} changed size ${before[i].w}x${before[i].h} -> ${d.w}x${d.h}`);
    if (page.hits[`/assets/dice/casino-${color}-rest.webp`] !== 200) fail(`${route}: casino-${color}-rest.webp came back ${page.hits[`/assets/dice/casino-${color}-rest.webp`]}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    console.log(`     ${route}: ${dice.length} dice, values ${dice.map((d) => d.dv).join(',')}`);
    await page.close();
  }
  ok(`real rolls: ${REAL.length} routes`);

  // ---- Rolling Die: the big digit of each roll card becomes the die ----
  for (const route of ['rollingdie', 'rollingdieboost']) {
    const page = await open(route, { w: 390, h: 844 });
    const empty = await page.evaluate(() => [...document.querySelectorAll('.rdl-card.empty .rdl-top')].map((b) => ({ vis: getComputedStyle(b).visibility, ds: b.dataset.ds })));
    if (empty.length !== 6 || empty.some((e) => e.vis !== 'hidden')) fail(`${route}: an unrolled card shows a die (${JSON.stringify(empty.slice(0, 2))})`);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button.btn-primary')].find((x) => /deal/i.test(x.textContent) && !x.disabled); b && b.click(); });
    await page.waitForTimeout(3600);
    const cards = await page.evaluate(() => [...document.querySelectorAll('.rdl-card:not(.empty) .rdl-top')].map((b) => {
      const cs = getComputedStyle(b); const r = b.getBoundingClientRect(); const card = b.closest('.rdl-card').getBoundingClientRect();
      return { text: b.textContent, ds: b.dataset.ds, dv: b.dataset.dv, img: cs.backgroundImage, vis: cs.visibility, w: Math.round(r.width), cardW: Math.round(card.width) };
    }));
    if (cards.length !== 6) fail(`${route}: ${cards.length} rolled cards, expected 6`);
    for (const c of cards) {
      if (c.ds !== 'red') fail(`${route}: a roll card's die is "${c.ds}", expected red`);
      if (c.dv !== c.text) fail(`${route}: a card says ${c.text} but its die shows ${c.dv}`);
      if (!c.img.includes('casino-red-rest')) fail(`${route}: a roll card does not paint the red die (${c.img.slice(0, 60)})`);
      if (c.vis !== 'visible') fail(`${route}: a rolled card's die is hidden`);
      if (c.w < c.cardW) fail(`${route}: the die (${c.w}px) is narrower than its card (${c.cardW}px)`);
    }
    if (page.hits['/assets/dice/casino-red-rest.webp'] !== 200) fail(`${route}: casino-red-rest.webp came back ${page.hits['/assets/dice/casino-red-rest.webp']}`);
    if (page.errs.length) fail(`${route}: page error ${page.errs[0]}`);
    console.log(`     ${route}: tops ${cards.map((c) => c.dv).join(',')}`);
    await page.close();
  }
  ok('rolling die: six roll cards show the die, none before the deal');

  // ---- every family, and the games changing a die ----
  {
    const page = await open('dice'); // a page whose own dice are not skinned; the skin starts when the first die is drawn, so draw one of each
    const r = await page.evaluate(async () => {
      const out = [];
      const add = (html) => { const w = document.createElement('div'); w.innerHTML = html; const el = w.firstElementChild; document.body.appendChild(el); return el; };
      const wait = () => new Promise((res) => setTimeout(res, 80));
      const dv = (el) => el.dataset.dv;
      // the first die starts the skin
      const td = add('<div class="td-die" style="width:60px;height:60px;display:grid;background:#2a2740;color:#6a648e">?</div>');
      await wait(); await wait();
      out.push(['td ? is no value', dv(td) === '0' && td.dataset.ds === 'ivory']);
      td.textContent = '4'; await wait(); out.push(['td 4', dv(td) === '4']);
      td.setAttribute('style', 'width:60px;height:60px;display:grid;background:#f4f1e8;color:#1b1630;outline:3px solid #e0a92a'); await wait(); out.push(['td keeps its mark when the game rewrites the style', td.dataset.ds === 'ivory' && dv(td) === '4']);
      td.textContent = '6'; await wait(); out.push(['td 6', dv(td) === '6']);
      const rr = add('<div class="rr-die">2</div>'); const dr = add('<div class="dr-die">5</div>'); const dc = add('<div class="dc-die">?</div>'); await wait();
      out.push(['rr 2', dv(rr) === '2']); out.push(['dr 5', dv(dr) === '5']); out.push(['dc ? ', dv(dc) === '0']);
      out.push(['rr, dr and dc are the green set', [rr, dr, dc].every((e) => e.dataset.ds === 'green')]);
      const dhd = add('<div class="dhd-die empty"><b></b><small></small></div>'); await wait();
      out.push(['dhd empty is no value', dv(dhd) === '0' && dhd.dataset.ds === 'ivory']);
      dhd.className = 'dhd-die f3'; await wait(); out.push(['dhd f3', dv(dhd) === '3']);
      dhd.className = 'dhd-die f5 scoring'; await wait(); out.push(['dhd f5 scoring', dv(dhd) === '5' && getComputedStyle(dhd).filter.includes('drop-shadow')]);
      const cpn = add('<div class="cpn-die f1"><b>⚀</b><small>1</small></div>'); await wait(); out.push(['cpn f1', dv(cpn) === '1']);
      // the nine families of 2026-12-15: seven tile games (face in the class) and two digit games
      for (const c of ['rdc', 'mir', 'sed', 'gap', 'spd', 'dfd', 'dor']) {
        const t = add(`<div class="${c}-die empty"><b></b><small></small></div>`); await wait();
        out.push([`${c} empty is no value`, dv(t) === '0' && t.dataset.ds === 'ivory']);
        t.className = `${c}-die f4`; await wait(); out.push([`${c} f4`, dv(t) === '4']);
        t.className = `${c}-die f2 scoring`; await wait(); out.push([`${c} f2 scoring`, dv(t) === '2' && getComputedStyle(t).filter.includes('drop-shadow')]);
      }
      for (const c of ['st', 'sa']) {
        const t = add(`<div class="${c}-die">?</div>`); await wait();
        out.push([`${c} ? is no value`, dv(t) === '0' && t.dataset.ds === 'ivory']);
        out.push([`${c} ? stays dim (an unrolled slot is not a die in the air)`, parseFloat(getComputedStyle(t).opacity) < 0.5]);
        t.textContent = '5'; await wait(); out.push([`${c} 5`, dv(t) === '5' && getComputedStyle(t).opacity === '1']);
      }
      const ck = add('<div class="ck-die has-face" data-face="2"><img class="die-face" alt=""></div>'); await wait(); out.push(['ck 2', dv(ck) === '2']);
      ck.setAttribute('data-face', '6'); await wait(); out.push(['ck face changed to 6', dv(ck) === '6']);
      const cr = add('<div class="craps-die"><span class="pip"></span><span class="pip"></span><span class="pip"></span><span class="pip"></span><span class="pip"></span><span class="pip"></span><span class="pip"></span><span class="pip"></span><span class="pip"></span></div>'); await wait();
      out.push(['craps with no pips is no value', dv(cr) === '0' && cr.dataset.ds === 'red']);
      const pips = cr.querySelectorAll('.pip'); [0, 2, 4, 6, 8].forEach((i) => pips[i].classList.add('on')); await wait(); out.push(['craps five pips', dv(cr) === '5']);
      pips[4].classList.remove('on'); await wait(); out.push(['craps a pip off: four', dv(cr) === '4']);
      cr.classList.add('rolling'); await wait();
      const rolling = getComputedStyle(cr).animationName;
      return { out, rolling, sizes: [getComputedStyle(td).backgroundSize, getComputedStyle(dhd).backgroundSize] };
    });
    for (const [name, pass] of r.out) if (!pass) fail(`family check "${name}"`);
    if (r.rolling !== 'ds-flip') fail(`a rolling Craps die does not play the tumble frames (animation ${r.rolling})`);
    if (page.errs.length) fail(`families: page error ${page.errs[0]}`);
    await page.close();
    ok(`families: ${r.out.length} checks, rolling = ${r.rolling}`);
  }

  // ---- reduced motion: no tumble animation ----
  {
    const page = await open('craps', { reduce: true });
    const anim = await page.evaluate(async () => {
      const d = document.querySelector('.craps-die'); d.classList.add('rolling');
      await new Promise((r) => setTimeout(r, 120));
      return getComputedStyle(d).animationName;
    });
    if (anim === 'ds-flip') fail('with reduced motion a rolling die still plays the tumble frames');
    await page.close();
    ok('reduced motion: no tumble frames');
  }

  // ---- the roll plays the tumble frames ----
  // From 2026-12-14 to 2026-12-15 the roll showed one frozen, wrongly offset slice of the tumble sheet (two half dice side by side): the base rule pins
  // background-position with !important and an animation cannot beat that. The frames now come from an animated number, --ds-f, which the important
  // position reads. A rolling die must visit at least six of the eight frames, each at an exact multiple of 1/7 of the sheet.
  {
    const page = await open('craps', { w: 1280, h: 900 });
    await page.evaluate(() => {
      window.__pos = [];
      const d = document.querySelector('.craps-die');
      const tick = () => {
        if (d.classList.contains('rolling')) window.__pos.push(getComputedStyle(d).backgroundPositionX);
        if (window.__pos.length < 200) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.locator('button', { hasText: /^\s*Roll\s*$/ }).first().click();
    await page.waitForTimeout(2500);
    const pos = await page.evaluate(() => window.__pos);
    const frames = new Set(pos.map((v) => Math.round(parseFloat(v) * 7 / 100 * 1000) / 1000));
    const bad = [...frames].filter((f) => Math.abs(f - Math.round(f)) > 0.01 || f < 0 || f > 7);
    if (frames.size < 6) fail(`a rolling die visited ${frames.size} tumble frames (${[...new Set(pos)].join(', ')}), not at least 6: the roll is not playing`);
    if (bad.length) fail(`a rolling die rests between tumble frames at ${bad.join(', ')} (in sevenths of the sheet): it shows half of two dice`);
    await page.close();
    ok(`the roll plays the tumble frames (${frames.size} of 8 seen, each on a frame boundary)`);
  }

  // ---- the sheets' cell borders ----
  // The soft shadow of a die in the air used to run to the cell border at a quarter of full strength, and the cell showed as a rectangle on a dark felt
  // (found on Craps, 2026-12-15). tools/assets/dice-sprites.py now fades it over 52 px; every cell's outer 6 px must be (almost) clear.
  {
    const page = await open('craps');
    const res = await page.evaluate(async () => {
      const out = [];
      for (const [name, cols, rows] of [['casino-red-rest', 6, 3], ['casino-ivory-rest', 6, 3], ['casino-green-rest', 6, 3], ['casino-red-tumble', 8, 1], ['casino-ivory-tumble', 8, 1], ['casino-green-tumble', 8, 1]]) {
        const img = new Image();
        img.src = `assets/dice/${name}.webp`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        const cw = img.width / cols, ch = img.height / rows;
        let worst = 0, where = '';
        for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
          for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
            if (Math.min(x, y, cw - 1 - x, ch - 1 - y) >= 6) continue;
            const a = d[((r * ch + y) * img.width + k * cw + x) * 4 + 3];
            if (a > worst) { worst = a; where = `row ${r} column ${k}`; }
          }
        }
        out.push({ name, worst, where });
      }
      return out;
    });
    for (const r of res) {
      if (r.worst > 8) fail(`${r.name}: a cell's border is ${r.worst}/255 opaque at ${r.where}, so the cell shows as a rectangle on the felt (the shadow must fade out, 8 at most)`);
    }
    await page.close();
    ok('the four dice sheets: every cell border (outer 6 px) is clear, so no cell shows as a rectangle');
  }

  // ---- negative ----
  {
    const page = await open('plinko');
    const loaded = await page.evaluate(() => !!document.querySelector('link[href="css/diceskin.css"]'));
    if (loaded || page.hits['/js/dice-skin.js'] || page.hits['/assets/dice/casino-red-rest.webp']) fail('plinko loaded the dice skin');
    await page.close();
    ok('negative: plinko loads no dice skin');
  }

  await browser.close();
  server.close();
  console.log(failures.length ? `\nFAILED: ${failures.length}` : '\ndice-skin: ok');
  process.exit(failures.length ? 1 : 0);
});
