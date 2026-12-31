// The puzzle boards' tray (css/boardtrayskin.css) must move nothing. On every route with one of its boards, at two phone widths, a landscape band and a
// desktop, this plays one round, measures the board and everything in it with the sheet on and off, and checks that the frame lies inside the board's
// padding, that nothing in the board lands on it (offsets, negative margins, scale and rotation included), that it matches the board's rounded corners
// and is not cut off by a parent or the page edge. The four rim boards (SLIM) take a slimmer tray that must stand outside their box; a piece may reach
// only as far as the gap between the box and the tray band. Weighing Scale takes the slim tray too, and its beam must stay inside the box at the widest swing the game sends (14 degrees; css/scaleskin.css scales it to 6).
// Balance Beam's box does not clip, so its beam, post, pans and six chips must stay inside the box with the beam at 15 degrees either way (the game
// sends up to 14, and the swing's easing overshoots by less than 1).
// Tightrope's rope is drawn by a pseudo-element, so its two ends are measured on their own.
// Usage: node tools/playtest/boardtray.cjs     (needs Playwright with Chromium; GAMES=a,b limits the routes, JOBS=6 sets how many run at once)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp' };
const SHEET = fs.readFileSync(path.join(ROOT, 'css', 'boardtrayskin.css'), 'utf8');
// the two stages that are not `-board` classes: Domino Chain's row and Gap Fill's line, framed by their own rule in css/boardtrayskin.css
const STAGES = ['.dm-row', '.gf-line'];
const BOARDS = [...SHEET.match(/^body :is\(([^)]*)\) \{/m)[1].split(',').map((s) => s.trim()), ...STAGES];
const SLIM = SHEET.match(/^html body :is\(([^)]*)\) \{ border-image: url/m)[1].split(',').map((s) => s.trim().slice(1));
// The band reaches 7 px in from the box edge. A board's padding and border give it that room, but Lattice Walk's landscape layout leaves 5 px at the
// bottom. A piece may sit 1 px into the lip (LANDS); Star Pair's row is wider than its board, with or without the tray, and in landscape covers 2.5 px.
const ROOM = { 'lwk-board': 5 };
const BARE = [...SHEET.matchAll(/^html body \.([\w-]+) \{ border-image: none; \}/gm)].map((m) => m[1]);
const LANDS = { 'lwk-board': 5, 'sp-board': 4.5 };
const SIZES = [[320, 640], [390, 844], [844, 390], [1280, 900]];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// the beam at the widest tilt the game sends (css/scaleskin.css scales it): it must stay inside the board box, so the tray outside the box clears it
function beamSwing() {
  const beam = document.querySelector('.wsc-beam'), board = document.querySelector('.wsc-board');
  if (!beam || !board || !beam.getClientRects().length) return [];
  const prior = beam.style.cssText, out = [];
  beam.style.transition = 'none';
  const b = board.getBoundingClientRect();
  for (const deg of ['14deg', '-14deg']) {
    beam.style.setProperty('--tilt', deg);
    const r = beam.getBoundingClientRect();
    const gap = Math.min(r.top - b.top, b.bottom - r.bottom, r.left - b.left, b.right - r.right);
    if (gap < 0) out.push('beam swings ' + (-gap).toFixed(1) + ' px past the board at ' + deg);
  }
  beam.style.cssText = prior;
  return out;
}

// Balance Beam's pieces at a swing just past the widest the game sends: none may leave the board box, which no longer clips them
function balanceSwing() {
  const board = document.querySelector('.bb-board'), beam = board && board.querySelector('.bb-beam');
  if (!beam || !board.getClientRects().length) return [];
  if (board.querySelectorAll('.bb-chip').length !== 6) return ['the six chips never landed on the pans'];
  const prior = beam.style.cssText, out = [];
  beam.style.transition = 'none';
  const b = board.getBoundingClientRect();
  for (const deg of ['15deg', '-15deg']) {
    beam.style.setProperty('--tilt', deg);
    for (const k of board.querySelectorAll('.bb-beam, .bb-post, .bb-pan, .bb-chip')) {
      const r = k.getBoundingClientRect();
      const gap = Math.min(r.top - b.top, b.bottom - r.bottom, r.left - b.left, b.right - r.right);
      if (gap < -0.1) out.push(`${k.classList[0]} swings ${(-gap).toFixed(1)} px past the board at ${deg}`);
    }
  }
  beam.style.cssText = prior;
  return out;
}

// Tightrope's braided rope is a pseudo-element (css/ropeskin.css), which the piece check cannot see: its ends must stay as far inside the board as a piece
function ropeReach() {
  return [...document.querySelectorAll('.trp-board')].filter((el) => el.getClientRects().length).flatMap((board) => {
    const rope = board.querySelector('.trp-rope');
    const after = rope && getComputedStyle(rope, '::after');
    if (!after || after.content === 'none') return ['the braided rope never showed'];
    const b = board.getBoundingClientRect(), r = rope.getBoundingClientRect();
    const gap = Math.min(r.left + parseFloat(after.left) - b.left, b.right - (r.right - parseFloat(after.right)));
    return gap < 6 - 0.1 ? [`the rope lands on the tray, ${gap.toFixed(1)} px from the edge`] : [];
  });
}

// one synchronous pass, so no animation moves between the two measurements
function measure([sel, roomOf, lands, slimList, bare]) {
  const sheet = [...document.styleSheets].find((s) => (s.href || '').includes('boardtrayskin'));
  return [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length).map((el) => {
    const rects = () => [el, ...el.querySelectorAll('*')].map((n) => { const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => v.toFixed(1)).join(' '); });
    const cs = getComputedStyle(el);
    const source = cs.borderImageSource;
    const on = rects();
    sheet.disabled = true;
    const off = rects();
    sheet.disabled = false;
    const out = { name: el.classList[0], moved: on.filter((r, i) => r !== off[i]).length, framed: source.includes('board-tray'), problems: [] };
    if (el.closest('.game.clusterpop, .game.clusterpopboost')) return out.framed ? { ...out, problems: ['framed twice (the slot stage has its own frame)'] } : out;
        if (bare.includes(el.classList[0])) return out.framed ? { ...out, problems: ['has a tray, but the sheet leaves this board out'] } : out;
    if (!out.framed) return { ...out, problems: ['no tray'] };
    const room = ['Top', 'Right', 'Bottom', 'Left'].map((s) => parseFloat(cs['padding' + s]) + parseFloat(cs['border' + s + 'Width']));
    const name = el.classList[0];
    const slim = slimList.includes(name);
    const outset = parseFloat(cs.borderImageOutset), band = (11 * parseFloat(cs.borderImageWidth)) / 20;
    // the band (11 px at 20 px wide, scaled) must end outside the box: the outset is at least its thickness
    if (slim && !(outset >= band - 0.1)) out.problems.push(`slim tray reaches into the box: outset ${outset} px, band ${band.toFixed(2)} px`);
    if (!slim && Math.min(...room) < (roomOf[name] ?? 7)) out.problems.push(`content lies over the tray: padding and border ${room.join(' ')}`);
    // where the pieces really are: what shows of each painted one (a hidden overflow cuts it first) stays off the band
    for (const k of el.querySelectorAll('*')) {
      if (k.ownerSVGElement || k.offsetWidth < 10 || k.offsetHeight < 10) continue;
      const ks = getComputedStyle(k);
      const painted = k.tagName === 'IMG' || k.tagName === 'BUTTON' || ks.backgroundImage !== 'none' || ks.backgroundColor !== 'rgba(0, 0, 0, 0)' || [...k.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!painted || ks.visibility === 'hidden' || ks.opacity === '0') continue;
      const own = k.getBoundingClientRect();
      if (own.width >= el.getBoundingClientRect().width - 2) continue; // a full-width band is the frame's own furniture
      const r = { left: own.left, right: own.right, top: own.top, bottom: own.bottom };
      for (let a = k.parentElement; a; a = a === el ? null : a.parentElement) {
        if (getComputedStyle(a).overflow === 'visible') continue;
        const c = a.getBoundingClientRect();
        Object.assign(r, { left: Math.max(r.left, c.left), right: Math.min(r.right, c.right), top: Math.max(r.top, c.top), bottom: Math.min(r.bottom, c.bottom) });
      }
      if (r.right <= r.left || r.bottom <= r.top) continue;
      const b = el.getBoundingClientRect();
      const gap = Math.min(r.top - b.top, b.right - r.right, b.bottom - r.bottom, r.left - b.left);
      if (gap < (slim ? -(outset - band) : (lands[el.classList[0]] ?? 6)) - 0.1) out.problems.push(`${k.classList[0] || k.tagName} lands on the tray, ${gap.toFixed(1)} px from the edge`);
    }
    if (cs.borderTopLeftRadius !== '16px') out.problems.push(`corner radius ${cs.borderTopLeftRadius}, the picture is round for 16px`);
    const box = el.getBoundingClientRect();
    if (box.left < (slim ? outset + 1 : 4) || box.right + (slim ? outset + 1 : 4) > document.documentElement.clientWidth) out.problems.push(`cut by the page edge: ${box.left.toFixed(1)} to ${box.right.toFixed(1)} of ${document.documentElement.clientWidth}`);
    // each axis: a parent that clips its overflow on that axis must leave the band room (the slim tray reaches outset px out on every side)
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p), c = p.getBoundingClientRect(), need = slim ? outset + 1 : 4;
      const cutX = ps.overflowX !== 'visible' && (box.left - c.left < need || c.right - box.right < need);
      const cutY = ps.overflowY !== 'visible' && (box.top - c.top < need || c.bottom - box.bottom < need);
      if (cutX || cutY) { out.problems.push(`cut by ${p.className || p.tagName}${cutY ? ' (vertically)' : ''}`); break; }
    }
    return out;
  });
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const sel = BOARDS.join(', ');
  let ids = (process.env.GAMES || '').split(',').filter(Boolean);
  if (!ids.length) {
    const page = await browser.newPage();
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile', { timeout: 15000 });
    ids = await page.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
    await page.close();
  }
  const queue = [...ids];
  const seen = new Set();
  const routes = [];
  const fails = [];
  let boards = 0;
  const work = async () => {
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
      page.on('pageerror', (e) => fails.push(`${id}: pageerror ${e.message}`));
      console.log('route ' + id);
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.locator(sel).first().waitFor({ state: 'attached', timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(300);
      if (await page.locator(sel).count()) {
        routes.push(id);
        await page.locator('.game .chips button').nth(1).click({ timeout: 500 }).catch(() => {});
        await page.locator('.game button.btn-primary, .mg button.btn-primary').first().click({ timeout: 500 }).catch(() => {});
        await page.waitForTimeout(1500);
        await page.waitForFunction(() => [...document.styleSheets].some((s) => (s.href || '').includes('boardtrayskin')), null, { timeout: 5000 })
          .catch(() => fails.push(`${id}: css/boardtrayskin.css never loaded`));
        for (const [width, height] of SIZES) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(250);
          const got = await page.evaluate(measure, [sel, ROOM, LANDS, SLIM, BARE]).catch((e) => [{ name: '?', moved: 0, problems: [e.message.split('\n')[0]] }]);
          for (const p of await page.evaluate(beamSwing).catch(() => [])) fails.push(`${id} ${width}x${height} .wsc-beam: ${p}`);
          for (const p of await page.evaluate(balanceSwing).catch((e) => [e.message.split('\n')[0]])) fails.push(`${id} ${width}x${height} .bb-board: ${p}`);
          for (const p of await page.evaluate(ropeReach).catch((e) => [e.message.split('\n')[0]])) fails.push(`${id} ${width}x${height} .trp-rope: ${p}`);
          for (const b of got) {
            boards++;
            seen.add(b.name);
            if (b.moved) fails.push(`${id} ${width}x${height} .${b.name}: ${b.moved} boxes moved`);
            for (const p of b.problems) fails.push(`${id} ${width}x${height} .${b.name}: ${p}`);
          }
        }
      }
      await page.close();
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.JOBS) || 6 }, work));
  await browser.close();
  server.close();
  for (const f of fails) console.log('FAIL ' + f);
  console.log(`routes with a board (${routes.length} of ${ids.length}): ${routes.sort().join(',')}`);
  console.log(`listed boards never shown: ${BOARDS.map((b) => b.slice(1)).filter((b) => !seen.has(b)).join(' ') || '-'}`);
  console.log(`boardtray layout: ${boards} measurements, ${seen.size} board classes, ${fails.length} failures`);
  process.exit(fails.length || !boards ? 1 : 0);
});
