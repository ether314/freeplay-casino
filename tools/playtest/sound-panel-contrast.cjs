// The Sound panel's text is readable on the panel's own dark background (css/scene.css .snd-panel): every text node in the open
// panel that is not a disabled control reaches a 4.5:1 contrast ratio (WCAG AA, normal text) at 390 and 1280 px wide, on the lobby and two game routes.
//
//   node tools/playtest/sound-panel-contrast.cjs        (about 20 seconds)
//
// For each route and width it opens the Sound panel (.sound-more) and reads the computed colour of every text node in .snd-panel.
// The background is the panel's own dark gradient: the colour stops of its first linear-gradient are read from the computed style,
// and a translucent background of the text's own element (the Next song button) is blended over each stop. The text is checked
// against every stop and the worst ratio counts. A disabled control is exempt (WCAG 1.4.3 exempts inactive components).
// The site has one theme (CLAUDE.md: no dark-mode switch). The check reads the panel's real background as it renders, so a restyled
// panel is measured as it is drawn; no theme is asserted. Only the island placement is asserted: the panel must sit outside any
// game island ([data-isle]), and a panel inside one fails here.
// Serves the repo on a free port for the run only. Exit 1 on any failure.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const ROUTES = ['#/', '#/roulette', '#/blackjack'];
const WIDTHS = [390, 1280];
const MIN_RATIO = 4.5;
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

// parse "rgb(r, g, b)" or "rgba(r, g, b, a)" into [r, g, b, a]
function parseColor(str) {
  const m = str.match(/rgba?\(([^)]*)\)/);
  if (!m) return null;
  const v = m[1].split(',').map((x) => parseFloat(x));
  return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
}
// place a translucent colour over an opaque one
function over(top, bottom) {
  const a = top[3];
  return [top[0] * a + bottom[0] * (1 - a), top[1] * a + bottom[1] * (1 - a), top[2] * a + bottom[2] * (1 - a), 1];
}
function luminance([r, g, b]) {
  const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function ratio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errs = [];
  try {
    for (const width of WIDTHS) {
      for (const route of ROUTES) {
        const label = `${route} at ${width}px`;
        const page = await browser.newPage({ viewport: { width, height: 844 } });
        page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
        try {
          await page.goto(base + route, { waitUntil: 'load' });
          await page.waitForSelector('.sound-more', { timeout: 10000 });
          await page.click('.sound-more');
          await page.waitForSelector('.snd-panel:not([hidden])', { timeout: 5000 });
          const rows = await page.evaluate(() => {
            const panel = document.querySelector('.snd-panel');
            const panelCs = getComputedStyle(panel);
            const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
            const seen = new Set();
            const out = [];
            let n;
            while ((n = walker.nextNode())) {
              const text = n.textContent.trim();
              if (!text) continue;
              const el = n.parentElement;
              if (seen.has(el)) continue;
              seen.add(el);
              const cs = getComputedStyle(el);
              out.push({ text: text.slice(0, 40), color: cs.color, ownBg: cs.backgroundColor, disabled: !!el.disabled, inIsle: !!el.closest('[data-isle]') });
            }
            return { panelBg: panelCs.backgroundImage, panelInIsle: !!panel.closest('[data-isle]'), rows: out };
          });
          if (rows.panelInIsle) fail(`${label}: the Sound panel sits inside a game island`);
          // the panel's dark colour stops: the first gradient of the padding box (the second paints the gold border)
          const stops = (rows.panelBg.split('), linear-gradient(')[0].match(/rgba?\([^)]*\)/g) || []).map(parseColor);
          if (stops.length < 2 || stops.some((s) => !s)) { fail(`${label}: cannot read the panel's background stops from "${rows.panelBg.slice(0, 120)}"`); continue; }
          let checked = 0;
          let worst = { ratio: Infinity, text: '' };
          for (const row of rows.rows) {
            if (row.disabled) { console.log(`skip ${label}: "${row.text}" is a disabled control (exempt)`); continue; }
            const fg = parseColor(row.color);
            const own = parseColor(row.ownBg);
            for (const stop of stops) {
              const bg = own && own[3] > 0 ? over(own, stop) : stop;
              const text = over(fg, bg);
              const r = ratio(text, bg);
              checked++;
              if (r < worst.ratio) worst = { ratio: r, text: row.text, color: row.color };
            }
          }
          if (checked === 0) fail(`${label}: no text found in the open Sound panel`);
          else if (worst.ratio < MIN_RATIO) fail(`${label}: "${worst.text}" is ${worst.ratio.toFixed(2)}:1 (${worst.color}), under ${MIN_RATIO}:1`);
          else ok(`${label}: ${rows.rows.length} text nodes, worst ${worst.ratio.toFixed(2)}:1 ("${worst.text}")`);
        } catch (e) {
          fail(`${label}: ${String(e.message || e).split('\n')[0].slice(0, 200)}`);
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (errs.length) console.log(`note: ${errs.length} page error(s) during the run, first: ${errs[0]}`);
  if (failures.length) { console.log(`${failures.length} failure(s)`); process.exit(1); }
  console.log(`all ${ROUTES.length * WIDTHS.length} route and width checks pass`);
});
