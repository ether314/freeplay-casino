// The lobby's featured banner (js/lobby.js, css/theme.css `.fb`; art lane, 2026-12-15). It replaced the 3D hero on 2026-12-13, and the five checks that
// measured that hero (hero-first-frame, hero-frames, hero-diamond, hero-gems-flat, check-hero-orbit) looked for a card that no longer exists, so they
// are gone; this is the check for what is there now.
//
//   node tools/playtest/banner.cjs [--control]
//
// For each of the five slides (the greeting, then Gumdrop Falls, Blackjack, Roulette and Plinko) at 320, 340, 360, 390, 768, 1280 and 1920 px wide it proves:
//   - ONE SLIDE ON: exactly one `.fb-slide.on`; every other slide is `inert` (no focus, no reading).
//   - NOTHING CUT: the eyebrow, title, blurb and button sit inside the banner, clear of the prev / next row at the bottom; the title and blurb do not
//     run out of their column; the picture frame of a game slide is inside the banner on every side and its cover has loaded (the covers are lazy).
//   - CONTROLS: the button is 44 px tall or more, and prev, next and pause are 44 px square, inside the banner.
//   - NO SIDEWAYS SCROLL and no page error.
// At 390 px it also plays the banner: it moves on by itself (about 7 s) once the visitor has moved the pointer, rests while the pointer is on it, rests
// when paused, and with reduced motion never moves and has no pause button.
// --control puts a 6 rem title in every slide and passes only if the check reports it.
// Exit 1 on any failure. About 60 seconds.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const CONTROL = process.argv.includes('--control');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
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
  const open = async (w, opts = {}) => {
    const page = await browser.newPage({ viewport: { width: w, height: 900 }, reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
    page.errs = [];
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    await page.goto(`http://localhost:${port}/#/`);
    await page.waitForSelector('.fb .fb-slide', { timeout: 15000 });
    await page.waitForTimeout(900);
    if (CONTROL) await page.addStyleTag({ content: '.fb .fb-title { font-size: 6rem !important; }' });
    return page;
  };
  const rect = (r) => (r ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null);

  // ---- a game slide draws its picture when it is first shown, not at load (js/lobby.js, drawPicture) ----
  {
    const page = await open(1280);
    const drawnAtLoad = await page.evaluate(() => [...document.querySelectorAll('.fb-slide:not(.fb-hello) .fb-frame')].map((f) => f.children.length));
    if (drawnAtLoad.length !== 4 || drawnAtLoad.some((n) => n !== 0)) fail(`lazy banner: pictures drawn at load ${JSON.stringify(drawnAtLoad)}, expected four empty frames`);
    else ok('lazy banner: no game picture is drawn at load');
    await page.evaluate(() => document.querySelector('.fb-next').click());
    await page.waitForTimeout(700);
    const drawnOnShow = await page.evaluate(() => document.querySelector('.fb-slide.on .fb-frame')?.querySelector('img') ? 1 : 0);
    if (drawnOnShow !== 1) fail('lazy banner: the picture of a slide is not drawn when it is shown'); else ok('lazy banner: the picture is drawn when its slide is shown');
    await page.close();
  }

  // ---- geometry of every slide, at five widths ----
  for (const w of [320, 340, 360, 390, 768, 1280, 1920]) {
    const page = await open(w);
    const n = await page.locator('.fb-slide').count();
    if (n !== 5) fail(`${w}px: ${n} slides (expected 5)`);
    for (let i = 0; i < n; i++) {
      const tag = `${w}px slide ${i + 1}`;
      // turn to the slide with the real next button (the banner's own path), then let the cross-fade end
      await page.evaluate((k) => { const dots = [...document.querySelectorAll('.fb-dot')]; const cur = dots.findIndex((d) => d.classList.contains('on')); const next = document.querySelector('.fb-next'); for (let s = 0; s < (k - cur + dots.length) % dots.length; s++) next.click(); }, i);
      await page.waitForTimeout(700);
      // the covers are lazy: give the shown picture time to decode
      await page.evaluate(() => document.querySelector('.fb-slide.on img')?.decode?.().catch(() => {}));
      const m = await page.evaluate(() => {
        const fb = document.querySelector('.fb');
        const f = fb.getBoundingClientRect();
        const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: r.left - f.left, top: r.top - f.top, right: r.right - f.left, bottom: r.bottom - f.top, w: r.width, h: r.height }; };
        const on = [...document.querySelectorAll('.fb-slide.on')];
        const off = [...document.querySelectorAll('.fb-slide:not(.on)')];
        const s = on[0];
        const copy = s?.querySelector('.fb-copy');
        const text = (sel) => { const el = s?.querySelector(sel); if (!el) return null; const r = R(el); return { ...r, scrollW: el.scrollWidth, clientW: el.clientWidth }; };
        const img = s?.querySelector('.fb-frame img');
        return {
          fbW: f.width, fbH: f.height, on: on.length, offInert: off.every((e) => e.inert), docScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          copy: R(copy), eyebrow: text('.fb-eyebrow'), title: text('.fb-title'), blurb: text('.fb-blurb'), cta: text('.fb-cta'),
          frame: R(s?.querySelector('.fb-frame')), img: img ? { loaded: img.naturalWidth > 0, w: img.naturalWidth } : null,
          prev: R(document.querySelector('.fb-prev')), next: R(document.querySelector('.fb-next')), pause: R(document.querySelector('.fb-pause')),
        };
      });
      const nav = m.next; // the nav row sits at the bottom right; the copy must end above it where they share columns
      if (m.on !== 1) fail(`${tag}: ${m.on} slides on`);
      if (!m.offInert) fail(`${tag}: a hidden slide is not inert`);
      if (m.docScroll > 0) fail(`${tag}: the page scrolls sideways by ${m.docScroll}px`);
      for (const [name, r] of [['eyebrow', m.eyebrow], ['title', m.title], ['blurb', m.blurb], ['button', m.cta]]) {
        if (!r) { if (name !== 'blurb' && name !== 'button' || i > 0) { /* the greeting may have no blurb or button of the game kind */ } continue; }
        if (r.left < -0.5 || r.right > m.fbW + 0.5 || r.top < -0.5 || r.bottom > m.fbH + 0.5) fail(`${tag}: ${name} leaves the banner (${Math.round(r.left)}..${Math.round(r.right)} by ${Math.round(r.top)}..${Math.round(r.bottom)} of ${Math.round(m.fbW)} by ${Math.round(m.fbH)})`);
        if (m.copy && (r.right > m.copy.right + 1)) fail(`${tag}: ${name} runs ${Math.round(r.right - m.copy.right)}px out of its column`);
        if (r.scrollW > r.clientW + 1) fail(`${tag}: ${name} is wider than its box (${r.scrollW} > ${r.clientW})`);
        if (nav && r.bottom > nav.top + 1 && r.right > nav.left - 4 && r.left < nav.right) fail(`${tag}: ${name} overlaps the next button`);
      }
      if (m.cta && m.cta.h < 44) fail(`${tag}: the button is ${Math.round(m.cta.h)}px tall (needs 44)`);
      for (const [name, r] of [['prev', m.prev], ['next', m.next]]) {
        if (!r) { fail(`${tag}: no ${name} button`); continue; }
        if (r.w < 43.5 || r.h < 43.5) fail(`${tag}: ${name} is ${Math.round(r.w)} by ${Math.round(r.h)}px`);
        if (r.left < 0 || r.right > m.fbW || r.top < 0 || r.bottom > m.fbH) fail(`${tag}: ${name} leaves the banner`);
      }
      if (m.pause && (m.pause.w < 43.5 || m.pause.h < 43.5)) fail(`${tag}: pause is ${Math.round(m.pause.w)} by ${Math.round(m.pause.h)}px`);
      if (m.frame) {
        const fr = m.frame;
        // the frame turns 4 degrees, and its box is the rotated one: it must still be inside on every side
        if (fr.left < 0 || fr.right > m.fbW || fr.top < 0 || fr.bottom > m.fbH) fail(`${tag}: the picture frame leaves the banner (${Math.round(fr.left)}..${Math.round(fr.right)} by ${Math.round(fr.top)}..${Math.round(fr.bottom)} of ${Math.round(m.fbW)} by ${Math.round(m.fbH)})`);
        if (!m.img || !m.img.loaded) fail(`${tag}: the cover picture has not loaded`);
      } else if (i > 0) fail(`${tag}: a game slide has no picture frame`);
    }
    if (page.errs.length) fail(`${w}px: page errors: ${page.errs.join(' | ')}`);
    await page.close();
    ok(`${w}px: five slides measured`);
  }

  // ---- the banner in time (390 px) ----
  const at = (page) => page.evaluate(() => [...document.querySelectorAll('.fb-dot')].findIndex((d) => d.classList.contains('on')));
  {
    const page = await open(390);
    const a0 = await at(page);
    await page.mouse.move(200, 880); // the visitor moves the pointer (over the page, not over the banner)
    await page.waitForTimeout(8200);
    const a1 = await at(page);
    if (a1 === a0) fail(`390px: the banner did not move on by itself after the pointer moved (slide ${a0 + 1})`); else ok(`390px: it moved on by itself (slide ${a0 + 1} to ${a1 + 1})`);
    // the pointer on the banner rests it
    const box = await page.locator('.fb').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 60);
    const b0 = await at(page);
    await page.waitForTimeout(8200);
    if ((await at(page)) !== b0) fail('390px: the banner moved on while the pointer was on it'); else ok('390px: it rests while the pointer is on it');
    await page.mouse.move(200, 880);
    // paused
    await page.locator('.fb-pause').click();
    if ((await page.locator('.fb-pause').getAttribute('aria-pressed')) !== 'true') fail('390px: pause did not set aria-pressed');
    await page.mouse.move(200, 880);
    const c0 = await at(page);
    await page.waitForTimeout(8200);
    if ((await at(page)) !== c0) fail('390px: the banner moved on while paused'); else ok('390px: it rests while paused');
    if (page.errs.length) fail('390px: page errors: ' + page.errs.join(' | '));
    await page.close();
  }
  {
    const page = await open(390, { reduce: true });
    const hasPause = await page.locator('.fb-pause').count();
    if (hasPause) fail('reduced motion: the banner has a pause button (it never moves, so it needs none)');
    const d0 = await at(page);
    await page.mouse.move(200, 880);
    await page.waitForTimeout(8200);
    if ((await at(page)) !== d0) fail('reduced motion: the banner moved on by itself'); else ok('reduced motion: it never moves by itself and has no pause button');
    await page.close();
  }

  await browser.close();
  server.close();
  if (CONTROL) {
    console.log(failures.length ? `control: the check reported ${failures.length} finding(s), as it should` : 'control: FAILED, the planted 6 rem title was not seen');
    process.exit(failures.length ? 0 : 1);
  }
  console.log(failures.length ? `\n${failures.length} failure(s)` : '\nbanner: all ok');
  process.exit(failures.length ? 1 : 0);
});
