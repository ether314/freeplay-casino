// Text under text: the pairs of visible text on a route whose boxes overlap. The layout audit (tools/ui/audit.cjs) finds what leaves the screen or clips;
// it does not find one line of text lying under another, which is how the Blackjack table's "HIT OR DOUBLE?" read as "D OR DOUBLE?" at 320 px.
//
// Every text node is measured per line (a Range over its text gives one box per line). Two boxes are a finding when they are from different text nodes and
// their overlap is more than a quarter of the smaller box. A text node in a hidden, transparent (opacity under 0.05) or `aria-hidden` subtree is skipped, and so
//
// The route is measured at its start and again after its main action: the first button of Deal, Play, Draw, Roll, Spin or Quick pick that is enabled is pressed
// once, and the screen is measured once its text has stopped changing. A table with cards on it is the state the start screen cannot show.
//
// Usage: node tools/playtest/text-overlap.cjs [--width=320] [--jobs=3] [routeId ...]      (the id - is the lobby; no ids: the lobby and every route linked from it)
// Run it from the repo root. Needs Playwright with Chromium. About a minute for every route at one width.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const width = +flag('width', 320);
const jobs = +flag('jobs', 3);
const given = args.filter((a) => !a.startsWith('--')).map((a) => (a === '-' ? '' : a));
const dir = process.cwd();

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

// measured in the page: every visible text line, and each pair of lines that overlap
function measureFn() {
  // not text on text: an overlay that is meant to sit on the content (a toast, the big-win banner), text that is visually hidden (`.sr`), and the back of a card or coin
  // turned away (backface-visibility: hidden)
  const OVERLAY = '.toast, .bw, .sr, .sr-only, .visually-hidden';
  const visibleChain = (el) => {
    if (el.closest(OVERLAY)) return false;
    // a closed <details> keeps boxes for the content it does not draw: only its summary is on screen
    if (el.closest('details:not([open])') && !el.closest('summary')) return false;
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) return false;
      if (s.backfaceVisibility === 'hidden' && (s.transform !== 'none' || e.closest('[style*="rotate"]'))) return false;
      if (e.getAttribute('aria-hidden') === 'true') return false;
    }
    return true;
  };
  const boxes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const text = node.textContent.replace(/\s+/g, ' ').trim();
    if (!text || !node.parentElement || !visibleChain(node.parentElement)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.width < 3 || r.height < 3) continue;
      // a pill (a hand's label with its total, a button, a chip) is one piece of text: the lines inside it are not overlaps of each other
      const group = node.parentElement.closest('.hand-label, .btn, .bal-num, .badge, .chip, .pm-btn') || node.parentElement;
      boxes.push({ x1: r.left, y1: r.top, x2: r.right, y2: r.bottom, text: text.slice(0, 40), src: node, group, cls: String(node.parentElement.className || node.parentElement.tagName).trim().split(/\s+/).slice(0, 2).join('.') });
    }
  }
  const found = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.src === b.src || a.group === b.group) continue;
    const ix = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1), iy = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
    if (ix <= 0 || iy <= 0) continue;
    const smaller = Math.min((a.x2 - a.x1) * (a.y2 - a.y1), (b.x2 - b.x1) * (b.y2 - b.y1));
    const frac = (ix * iy) / smaller;
    if (frac > 0.25) found.push({ a: a.text, b: b.text, ca: a.cls, cb: b.cls, frac: +frac.toFixed(2) });
  }
  return { boxes: boxes.length, found };
}

// waits until the page's text stops changing for 800 ms (a deal writes 'Dealing…' and then the result), and until the finite animations end, up to 8 s
async function settle(page) {
  let last = '', still = 0;
  for (let t = 0; t < 40 && still < 4; t++) {
    const now = await page.evaluate(() => document.body.innerText);
    still = now === last ? still + 1 : 0;
    last = now;
    await page.waitForTimeout(200);
  }
  // and any finite transition or animation (a text fading out is still visible until it ends); the endless ones (the ambient art) are not waited for
  await page.waitForFunction(() => document.getAnimations().every((x) => x.playState !== 'running' || x.effect.getComputedTiming().iterations === Infinity), null, { timeout: 4000 }).catch(() => {});
}

// the route's main action, once: the first enabled button of these names
async function act(page) {
  return page.evaluate(() => {
    for (const name of ['Deal', 'Play', 'Draw', 'Roll', 'Spin', 'Quick pick']) {
      const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === name && !x.disabled && x.offsetParent);
      if (b) { b.click(); return name; }
    }
    return null;
  });
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let routes = given;
  if (!routes.length) {
    const page = await browser.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    routes = ['', ...(await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)).filter(Boolean))]))];
    await page.close();
  }
  const findings = [];
  let next = 0;
  let measured = 0;
  const worker = async () => {
    while (next < routes.length) {
      const id = routes[next++];
      const ctx = await browser.newContext({ viewport: { width, height: 844 } });
      const page = await ctx.newPage();
      await page.goto(base + (id ? '#/' + id : ''), { waitUntil: 'load' });
      await page.waitForTimeout(1000);
      const label = id || '(lobby)';
      const start = await page.evaluate(measureFn);
      measured += start.boxes;
      for (const f of start.found) findings.push({ route: label, ...f });
      const did = await act(page);
      if (did) {
        await settle(page);
        const after = await page.evaluate(measureFn);
        measured += after.boxes;
        for (const f of after.found) findings.push({ route: `${label} after ${did}`, ...f });
      }
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, routes.length) }, worker));
  await browser.close();
  server.close();

  findings.sort((x, y) => x.route.localeCompare(y.route));
  for (const f of findings) console.log(`OVERLAP ${f.route.padEnd(24)} "${f.a}" (${f.ca}) under "${f.b}" (${f.cb}), ${Math.round(f.frac * 100)}% of the smaller box`);
  console.log(`${findings.length} overlapping pair(s) on ${routes.length} route(s) at ${width} px; ${measured} text box(es) measured`);
  process.exitCode = findings.length ? 1 : 0;
});
