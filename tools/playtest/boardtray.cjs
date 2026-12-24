// The puzzle boards' tray (css/boardtrayskin.css) must move nothing. On every route with one of its boards, at two phone widths, a landscape band and a
// desktop, this measures the board and everything in it with the sheet on and off, and checks that the frame lies inside the board's padding, matches
// its rounded corners and is not cut off by a parent or the page edge.
// Usage: node tools/playtest/boardtray.cjs     (needs Playwright with Chromium; GAMES=a,b limits the routes, JOBS=6 sets how many run at once)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp' };
const BOARDS = fs.readFileSync(path.join(ROOT, 'css', 'boardtrayskin.css'), 'utf8').match(/^body :is\(([^)]*)\) \{/m)[1].split(',').map((s) => s.trim());
// Room (padding and border) a board may have under the frame's 7 px, checked by eye: Balance Beam's board has no padding and its column stands on the
// bottom rim; Lattice Walk's landscape layout leaves 5 px at the bottom, so its grid's foot covers 2 px of the brass lip.
const UNDER = { 'bb-board': 1, 'lwk-board': 5 };
const SIZES = [[320, 640], [390, 844], [844, 390], [1280, 900]];
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// one synchronous pass, so no animation moves between the two measurements
function measure([sel, under]) {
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
    if (!out.framed) return { ...out, problems: ['no tray'] };
    // the band reaches 7 px in from the box edge
    const room = ['Top', 'Right', 'Bottom', 'Left'].map((s) => parseFloat(cs['padding' + s]) + parseFloat(cs['border' + s + 'Width']));
    if (Math.min(...room) < (under[el.classList[0]] || 7)) out.problems.push(`content lies over the tray: padding and border ${room.join(' ')}`);
    if (cs.borderTopLeftRadius !== '16px') out.problems.push(`corner radius ${cs.borderTopLeftRadius}, the picture is round for 16px`);
    const box = el.getBoundingClientRect();
    if (box.left < 4 || box.right + 4 > document.documentElement.clientWidth) out.problems.push(`cut by the page edge: ${box.left.toFixed(1)} to ${box.right.toFixed(1)} of ${document.documentElement.clientWidth}`);
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowX === 'visible') continue;
      const c = p.getBoundingClientRect();
      if (box.left - c.left < 4 || c.right - box.right < 4) { out.problems.push(`cut by ${p.className || p.tagName}`); break; }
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
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      page.on('pageerror', (e) => fails.push(`${id}: pageerror ${e.message}`));
      console.log('route ' + id);
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.locator(sel).first().waitFor({ state: 'attached', timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(300);
      if (await page.locator(sel).count()) {
        routes.push(id);
        await page.waitForFunction(() => [...document.styleSheets].some((s) => (s.href || '').includes('boardtrayskin')), null, { timeout: 5000 })
          .catch(() => fails.push(`${id}: css/boardtrayskin.css never loaded`));
        for (const [width, height] of SIZES) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(250);
          const got = await page.evaluate(measure, [sel, UNDER]).catch((e) => [{ name: '?', moved: 0, problems: [e.message.split('\n')[0]] }]);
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
