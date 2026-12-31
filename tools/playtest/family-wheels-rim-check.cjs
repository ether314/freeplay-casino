// The wheel family's rim and pointer (css/families/wheels.css, js/games/respinwheel.js, tools/assets/family_wheels.py). One family
// picture per wheel, checked on the real pages under the hosted headers:
//   - the rim is drawn round Orbit Match and Compass Pick and inside Respin Wheel's SVG, and it covers no symbol, no direction button
//     and no control beside the stage;
//   - the pointer is drawn over Ring Echo and Twin Wheels, its tip on the middle line of the wheel; on Ring Echo the tip lies on the
//     segments (below the rim's band, above the label), and after a spin the paid segment's label is straight under it;
//   - the drawn fallback under each pointer is wholly hidden by the picture, and shows when the picture does not load; Respin Wheel
//     falls back to the Money Wheel's rim, Compass Pick to its drawn gold ring (compared pixel by pixel with the marker hidden);
//   - the Lucky Wheel keeps its own pointer, and the lobby asks for neither picture.
// Usage: node tools/playtest/family-wheels-rim-check.cjs      (needs Playwright with Chromium; exit 0 when every check passes)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const HEADERS = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8')).hosting.headers.filter((b) => b.source === '**').flatMap((b) => b.headers.map((h) => [h.key, h.value])));
const RIM = '/assets/families/wheels/rim.webp';
const POINTER = '/assets/families/wheels/pointer.webp';
const SIZES = [[320, 700], [390, 844], [667, 375], [844, 390], [1280, 800]];

const problems = [];
const fail = (m) => { if (problems.length < 40) problems.push(m); };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// In the page: how many pixels of two screenshots (base64 PNG) differ by more than a shade or two, and by how much at most.
async function differ([a, b]) {
  const read = async (data) => {
    const img = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: 'image/png' }));
    const g = new OffscreenCanvas(img.width, img.height).getContext('2d');
    g.drawImage(img, 0, 0);
    return g.getImageData(0, 0, img.width, img.height).data;
  };
  const [p, q] = [await read(a), await read(b)];
  let count = p.length === q.length ? 0 : -1;
  let most = 0;
  for (let i = 0; i < p.length; i += 4) {
    const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]));
    if (d > most) most = d;
    if (d > 8) count++;
  }
  return { count, most };
}

// In the page: what the open route draws.
function measure(id) {
  const box = (el) => el.getBoundingClientRect();
  const mid = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const px = parseFloat;
  // the box of an absolutely placed ::before or ::after, from its computed style (a centring transform is not used by these two)
  const pseudo = (el, which) => {
    const s = getComputedStyle(el, which);
    const r = box(el);
    const border = px(getComputedStyle(el).borderLeftWidth);
    return { image: s.backgroundImage, left: r.left + border + px(s.left) + (px(s.marginLeft) || 0), width: px(s.width), height: px(s.height) };
  };
  // how far the pieces that sit inside a rim reach from the wheel's middle
  const reach = (stage, pieces) => {
    const c = mid(box(stage));
    return Math.max(...[...stage.querySelectorAll(pieces)].map((p) => { const r = box(p); const m = mid(r); return Math.hypot(m.x - c.x, m.y - c.y) + r.width / 2; }));
  };
  if (id.startsWith('orbitmatch') || id === 'compasspick') {
    const orbit = id !== 'compasspick';
    const stage = document.querySelector(orbit ? '.ob-stage' : '.cp2-compass');
    const rim = pseudo(stage, '::before');
    const r = box(stage);
    // how deep the round rim lies over each control that is not part of the stage
    const c = mid(r);
    const covered = [...document.querySelectorAll('button, a[href], input, select')].filter((el) => !stage.contains(el) && el.getClientRects().length).map((el) => {
      const b = box(el);
      const deep = rim.width / 2 - Math.hypot(c.x - Math.max(b.left, Math.min(c.x, b.right)), c.y - Math.max(b.top, Math.min(c.y, b.bottom)));
      return { name: el.textContent.trim().slice(0, 20), deep };
    }).filter((v) => v.deep > 0.5);
    return { covered, image: rim.image, rimMiddle: rim.left + rim.width / 2 - mid(r).x, inner: 0.875 * rim.width / 2, reach: reach(stage, orbit ? '.ob-slot' : '.cp2-dir'), stageRadius: r.width / 2, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  }
  if (id === 'respinwheel') {
    const rim = document.querySelector('.rsw-svg image.rsw-rim');
    // the face is 176 of the SVG's 200 units wide, and the hub cap in the middle stays
    const cap = document.querySelector('.rsw-svg image.rsw-cap');
    return { image: rim.getAttribute('href'), shown: getComputedStyle(rim).display !== 'none', gap: 0.875 * Number(rim.getAttribute('width')) / 2 - 88,
      cap: !!cap && getComputedStyle(cap).display !== 'none' && getComputedStyle(cap).clipPath.startsWith('circle(') };
  }
  if (id === 'ringecho') {
    const p = document.querySelector('.rg-pointer');
    const ring = box(document.querySelector('.rg-ring'));
    const r = box(p);
    const label = box(document.querySelector('.rg-seg span'));
    return { image: getComputedStyle(p).backgroundImage, glyph: getComputedStyle(p).color, off: mid(r).x - mid(ring).x, tip: r.top + r.height * (187 / 192) - ring.top,
      band: (ring.width / 2) * (1 - 0.836), label: label.top - ring.top, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  }
  const wheels = [...document.querySelectorAll(id === 'twinwheels' ? '.twn-wheel' : '.wheel-pointer')];
  if (id === 'twinwheels') {
    return { images: wheels.map((w) => pseudo(w, '::after').image), off: wheels.map((w) => { const a = pseudo(w, '::after'); return a.left + a.width / 2 - mid(box(w)).x; }) };
  }
  return { image: getComputedStyle(wheels[0]).backgroundImage };
}

const STAGE = { orbitmatch: '.ob-stage', orbitmatchboost: '.ob-stage', compasspick: '.cp2-compass', respinwheel: '.rsw-svg.has-art', ringecho: '.rg-pointer', twinwheels: '.twn-wheel', wheel: '.wheel-pointer' };
const WANT = { orbitmatch: RIM, orbitmatchboost: RIM, compasspick: RIM, respinwheel: RIM, ringecho: POINTER, twinwheels: POINTER };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const openPage = async (viewport, block) => {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    page.seen = [];
    page.on('response', (r) => page.seen.push([new URL(r.url()).pathname, r.status()]));
    page.on('pageerror', (e) => fail('pageerror: ' + e.message));
    if (block) await page.route('**' + block, (route) => route.fulfill({ status: 404, body: '' }));
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile', { timeout: 15000 });
    return page;
  };
  const open = async (page, id) => {
    await page.evaluate((id) => { location.hash = '#/' + id; }, id);
    await page.waitForSelector(STAGE[id], { state: 'attached', timeout: 15000 });
    await page.waitForLoadState('networkidle');
  };
  // The marker's own pixels: two shots taken the same way, over one whole-pixel clip, with the marker shown and then hidden.
  const drawnShows = async (page, id, marker) => {
    const [selector, pseudo] = marker.split('::');
    const host = page.locator(selector).first();
    await host.scrollIntoViewIfNeeded();
    const r = await host.boundingBox();
    const clip = { x: Math.floor(r.x), y: Math.floor(r.y), width: Math.ceil(r.width), height: Math.ceil(r.height) };
    const shown = await page.screenshot({ clip });
    const style = await page.addStyleTag({ content: `main.view ${selector}${pseudo ? '::' + pseudo : ''} { visibility: hidden !important; }` });
    const hidden = await page.screenshot({ clip });
    await style.evaluate((el) => el.remove());
    const d = await page.evaluate(differ, [shown.toString('base64'), hidden.toString('base64')]);
    if (!(d.count > 100)) fail(`${id}: nothing is drawn for the marker when its picture is missing (${d.count} pixels)`);
  };
  try {
    for (const [width, height] of SIZES) {
      const page = await openPage({ width, height });
      const at = `${width}x${height}`;
      if (width === 320 && page.seen.some(([u]) => u === RIM || u === POINTER)) fail('the lobby asks for the wheel rim or pointer');
      for (const id of Object.keys(STAGE)) {
        try {
          await open(page, id);
          // Orbit Match's short landscape grid: engines share the stage's spare height among its rows differently, so measure the
          // tightest case, the stage at the bottom of its rows with only the row gap and the risk row's own margin under it
          if (id.startsWith('orbitmatch') && width > height && height <= 430) await page.addStyleTag({ content: '.orbitmatch .ob-stage { align-self: end !important; }' });
          const m = await page.evaluate(measure, id);
          const want = WANT[id];
          const images = m.images || [m.image];
          if (want) {
            if (!images.every((v) => v.includes(want.slice(1)))) { fail(`${id} at ${at}: the family picture is not drawn (${String(images[0]).slice(0, 80)})`); continue; }
          } else {
            if (!m.image.includes('/assets/wheel/pointer.webp')) fail(`${id} at ${at}: the Lucky Wheel lost its own pointer`);
            continue;
          }
          if (id.startsWith('orbitmatch') || id === 'compasspick') {
            for (const v of m.covered) fail(`${id} at ${at}: the rim covers "${v.name}" by ${v.deep.toFixed(1)}px`);
            if (Math.abs(m.rimMiddle) > 0.6) fail(`${id} at ${at}: the rim is ${m.rimMiddle.toFixed(1)}px off the middle`);
            // the pieces are painted over the rim; Orbit Match's outer symbols may rest on its thin inner lip (at most 5 px)
            if (m.reach - m.inner > (id === 'compasspick' ? 0.5 : 5)) fail(`${id} at ${at}: the pieces reach ${(m.reach - m.inner).toFixed(1)}px onto the rim`);
            if (m.inner > m.stageRadius + 0.5) fail(`${id} at ${at}: a gap between the stage and the rim`);
            if (m.wide > 0) fail(`${id} at ${at}: the page is ${m.wide}px too wide`);
          }
          if (id === 'respinwheel') {
            if (!m.shown) fail(`${id} at ${at}: the rim is hidden`);
            if (Math.abs(m.gap) > 0.5) fail(`${id} at ${at}: the rim's inner edge misses the face's edge by ${m.gap.toFixed(1)} units`);
            if (!m.cap) fail(`${id} at ${at}: the wheel has no hub cap`);
          }
          if (id === 'twinwheels' && m.off.some((v) => Math.abs(v) > 0.6)) fail(`${id} at ${at}: a pointer is off the middle: ${m.off.join(', ')}`);
          if (id === 'ringecho') {
            if (m.glyph !== 'rgba(0, 0, 0, 0)') fail(`${id} at ${at}: the text arrow still shows under the pointer`);
            if (Math.abs(m.off) > 0.6) fail(`${id} at ${at}: the pointer is ${m.off.toFixed(1)}px off the middle`);
            if (!(m.tip > m.band && m.tip < m.label)) fail(`${id} at ${at}: the tip is at ${m.tip.toFixed(1)}px, the segments start at ${m.band.toFixed(1)} and the label at ${m.label.toFixed(1)}`);
            if (m.wide > 0) fail(`${id} at ${at}: the page is ${m.wide}px too wide`);
          }
        } catch (e) { fail(`${id} at ${at}: ${String(e.message || e).split('\n')[0]}`); }
      }
      for (const u of [RIM, POINTER]) if (!page.seen.some(([p, s]) => p === u && s === 200)) fail(`${at}: ${u} did not load`);
      await page.close();
    }

    // Ring Echo, three spins: the segment the game marks as paid stops straight under the tip
    let page = await openPage({ width: 390, height: 844 });
    await open(page, 'ringecho');
    for (let i = 0; i < 3; i++) {
      await page.locator('.btn-primary.big').click();
      await page.waitForFunction(() => document.querySelector('.rg-seg.hit') && !document.querySelector('.btn-primary.big').disabled, null, { timeout: 15000 });
      const off = await page.evaluate(() => {
        const x = (el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
        return x(document.querySelector('.rg-seg.hit span')) - x(document.querySelector('.rg-pointer'));
      });
      if (Math.abs(off) > 2) fail(`ringecho spin ${i + 1}: the paid segment is ${off.toFixed(1)}px beside the pointer`);
    }
    await page.close();

    // the drawn fallback is wholly behind the picture: taking it away changes no pixel
    for (const [width, height] of [[390, 844], [844, 390]]) {
      page = await openPage({ width, height });
      await open(page, 'ringecho');
      const el = page.locator('.rg-pointer');
      const withFallback = await el.screenshot();
      await page.addStyleTag({ content: `main.view[data-family='wheels'] .rg-pointer { background-image: url('${POINTER.slice(1)}') !important; background-size: contain !important; background-position: 50% 0 !important; }` });
      await page.waitForLoadState('networkidle');
      const d = await page.evaluate(differ, [withFallback.toString('base64'), (await el.screenshot()).toString('base64')]);
      if (d.count !== 0) fail(`ringecho at ${width}x${height}: the drawn fallback shows round the pointer picture (${d.count} pixels, by up to ${d.most})`);
      await page.close();
    }

    // the pictures missing: a drawn pointer stays, and Respin Wheel takes the Money Wheel's rim
    page = await openPage({ width: 390, height: 844 }, POINTER);
    for (const id of ['ringecho', 'twinwheels']) {
      await open(page, id);
      const m = await page.evaluate(measure, id);
      if (!(m.images || [m.image]).every((v) => v.includes('conic-gradient'))) fail(`${id}: no drawn pointer behind the picture`);
    }
    for (const [id, marker] of [['ringecho', '.rg-pointer'], ['twinwheels', '.twn-wheel::after']]) {
      await open(page, id);
      await drawnShows(page, id, marker);
    }
    await page.close();
    page = await openPage({ width: 390, height: 844 }, RIM);
    await open(page, 'compasspick');
    await drawnShows(page, 'compasspick', '.cp2-compass::before');
    await open(page, 'respinwheel');
    await page.waitForFunction(() => document.querySelector('.rsw-rim').getAttribute('href') === 'assets/wheel/rim.webp', null, { timeout: 5000 }).catch(() => fail('respinwheel: no fallback rim when the family rim is missing'));
    await page.close();
  } catch (e) {
    fail(String(e.stack || e).split('\n').slice(0, 3).join(' '));
  }
  await browser.close();
  server.close();
  for (const p of problems) console.log('FAIL  ' + p);
  console.log(problems.length ? `family wheels rim check: ${problems.length} problem(s)` : 'family wheels rim check passed');
  process.exit(problems.length ? 1 : 0);
});
