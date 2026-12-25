// Checks that a plain big-win banner lets a press reach the game button beneath it (css/app.css, .bw:not(.gem-tier):not(.star-card)
// has pointer-events: none), while the gem-tier and star-card banners keep taking the tap: only the gem-tier banner prints TAP TO CONTINUE, a star-card banner (a win with a subtitle) prints no prompt
// (css/scene.css, .bw.gem-tier .bw-amount::after). Each case shows a banner with the game's own winBanner (js/fx.js) on a game route,
// then asks which element is under the centre of the first visible game button, and presses there with the real mouse. The press is
// recorded in the capture phase and stopped before the game's handler runs, so no bet is placed. Exit 0 when every case holds.
//
// Usage: node tools/playtest/bigwin-taps.cjs     (about 10 seconds, headless, one page at a time)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const ROUTE = '#/acehunt';
const VIEWPORT = { width: 390, height: 844 };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// Each case: how the banner is made, and whether a press at the button must still reach the button (plain) or the banner (kept).
const CASES = [
  { name: 'plain banner', mode: 'plain', expectButton: true },
  { name: 'gem-tier banner keeps the tap', mode: 'gem-tier', expectButton: false },
  { name: 'star-card banner keeps the tap', mode: 'star-card', expectButton: false },
];

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  let fails = 0;
  try {
    for (const c of CASES) {
      const page = await browser.newPage({ viewport: VIEWPORT });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${base}${ROUTE}`, { waitUntil: 'load' });
      await page.waitForTimeout(1500);

      // Tag the first visible, enabled game button so the probe can find it again under the banner.
      const tagged = await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find((x) => {
          const r = x.getBoundingClientRect();
          return !x.disabled && x.offsetParent !== null && r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && !x.closest('.bw');
        });
        if (!b) return null;
        b.setAttribute('data-taptest', '1');
        return (b.textContent || b.id || b.className || 'button').trim().slice(0, 40);
      });
      if (!tagged) { fails++; console.log(`${c.name}: no visible game button on ${ROUTE}  FAIL`); await page.close(); continue; }

      // Precondition: with no banner, a press at the button's centre lands on the button.
      const pre = await page.evaluate(() => {
        const b = document.querySelector('[data-taptest="1"]');
        const r = b.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, ok: !!hit && (hit === b || b.contains(hit)) };
      });
      if (!pre.ok) { fails++; console.log(`${c.name}: the button is not hit-testable before any banner  FAIL`); await page.close(); continue; }

      // Show the banner the way a round does, then let the shake settle.
      await page.evaluate(async (mode) => {
        const fx = await import('/js/fx.js');
        if (mode === 'star-card') fx.winBanner('BIG WIN', 500, null, 'Sub line');
        else fx.winBanner('BIG WIN', 500);
        if (mode === 'gem-tier') document.querySelectorAll('.bw')[document.querySelectorAll('.bw').length - 1].classList.add('gem-tier');
      }, c.mode);
      await page.waitForSelector('.bw', { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(700);

      const probe = await page.evaluate(() => {
        const b = document.querySelector('[data-taptest="1"]');
        const r = b.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const hit = document.elementFromPoint(x, y);
        const bw = document.querySelector('.bw');
        return {
          x, y,
          buttonHit: !!hit && (hit === b || b.contains(hit)),
          bannerHit: !!hit && !!bw && (hit === bw || bw.contains(hit)),
          bannerClass: bw ? bw.className : null,
        };
      });
      if (!probe.bannerClass) { fails++; console.log(`${c.name}: no banner appeared  FAIL`); await page.close(); continue; }

      // The real press: record the target in the capture phase and stop it before the game's own handler runs.
      await page.evaluate(() => {
        window.__pressTarget = null;
        document.addEventListener('click', (e) => { window.__pressTarget = e.target; e.stopPropagation(); }, { capture: true, once: true });
      });
      await page.mouse.click(probe.x, probe.y);
      await page.waitForTimeout(150);
      const pressed = await page.evaluate(() => {
        const t = window.__pressTarget;
        const b = document.querySelector('[data-taptest="1"]');
        return !!t && (t === b || b.contains(t));
      });

      const ok = c.expectButton ? (probe.buttonHit && pressed) : (probe.bannerHit && !pressed);
      const detail = `button "${tagged}"; banner class "${probe.bannerClass}"; under centre: button ${probe.buttonHit}, banner ${probe.bannerHit}; press reached button ${pressed}`;
      if (errors.length) { fails++; console.log(`${c.name}: page errors ${errors.join(' | ')}  FAIL`); }
      if (ok) console.log(`${c.name}: ${detail}  PASS`);
      else { fails++; console.log(`${c.name}: ${detail}  FAIL`); }
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(fails ? `bigwin-taps: ${fails} case(s) failed` : 'bigwin-taps: all cases passed');
  process.exit(fails ? 1 : 0);
});
