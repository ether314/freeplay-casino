// The big-win crest's ring against the title (art lane, round 253, item WH5; the measurement behind item VY5). The crest is a
// CSS pseudo-element lifted by --crest-lift; its opaque ring fills a fixed share of its box (measured on the crest copy each
// width loads, alpha at 8 or more). This prints, for each width, where the ring's visible bottom sits against the title's
// box top, and exits 1 when the ring reaches the title at any width measured here (phones, tablets and desktop; the desktop
// cases were added in art lane round 253, item WJ5). The title's box top sits above its ink, so a gap of 0 or more here also
// clears the letters. Headless, about a minute.
//
// Usage: node tools/playtest/crest-geometry.cjs            (run from the repo root; CONTROL=1 forces the old -62% lift, which must fail)
// A positive gap means the ring ends above the title's box; a negative gap means the ring reaches into it.
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const CONTROL = process.env.CONTROL === '1';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
// [width, height, device pixel ratio, Boost (copper crest)]: the phone copies, the 2x and 1x phones, the desktop widths at 1x, and the
// 2x desktops (the 2x desktop copy is 384 px wide; art lane, round 255, item YC5)
const CASES = [[320, 568, 2, false], [320, 568, 2, true], [390, 844, 2, false], [390, 844, 2, true], [390, 844, 1, false], [421, 900, 1, false], [768, 900, 1, false], [1280, 800, 1, false], [1280, 800, 2, false], [1920, 1080, 2, false]];

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  let failed = 0;
  for (const [w, h, dpr, boost] of CASES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    if (CONTROL) await page.addStyleTag({ content: '.bw.gem-tier .bw-inner::after { --crest-lift: -62% !important; }' });
    const r = await page.evaluate(async (boost) => {
      if (boost) { const s = document.createElement('div'); s.className = 'stage machine-gem-rush boost'; s.style.display = 'none'; document.body.append(s); }
      const m = await import('./js/fx.js');
      m.winBanner('BIG WIN', 250, null, null);
      [...document.querySelectorAll('.bw')].pop()?.classList.add('gem-tier');
      const bw = [...document.querySelectorAll('.bw.gem-tier')].pop();
      // the title starts about 17 px lower at 1x and its entrance transform runs for up to about 2.5 s there (art lane, WJ5): wait
      // until the transform is back to none and the top holds still, so a half-settled title is never measured
      let last = null, still = 0;
      for (let i = 0; i < 90 && still < 3; i++) {
        await new Promise((res) => setTimeout(res, 100));
        const t = bw.querySelector('.bw-title');
        const top = t.getBoundingClientRect().top;
        still = top === last && getComputedStyle(t).transform === 'none' ? still + 1 : 0;
        last = top;
      }
      const inner = bw.querySelector('.bw-inner');
      const cs = getComputedStyle(inner, '::after');
      const url = (/url\("?([^")]+)"?\)/.exec(cs.backgroundImage) || [])[1];
      const bbox = await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
          const g = c.getContext('2d'); g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, c.width, c.height).data;
          let top = c.height, bottom = -1;
          for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] >= 8) { if (y < top) top = y; bottom = y; }
          resolve({ top: top / c.height, bottom: (bottom + 1) / c.height, px: c.width });
        };
        img.onerror = () => resolve(null);
        img.src = url;
      });
      const inRect = inner.getBoundingClientRect();
      const tf = /matrix\(([^)]+)\)/.exec(cs.transform);
      const ty = tf ? parseFloat(tf[1].split(',')[5]) : 0;
      const hgt = parseFloat(cs.height);
      const crestTop = inRect.top + ty;
      const titleTop = bw.querySelector('.bw-title').getBoundingClientRect().top;
      return { copy: bbox && bbox.px, bottomFrac: bbox && bbox.bottom, lift: ty / hgt, crestTop, visibleBottom: bbox ? crestTop + bbox.bottom * hgt : null, titleTop, height: hgt };
    }, boost);
    const label = `${w}x${h} ${dpr}x ${boost ? 'Boost' : 'gold '}`;
    if (!r.visibleBottom && r.visibleBottom !== 0) { console.log(`${label} FAIL the crest image did not load (${r.copy})`); failed++; await ctx.close(); continue; }
    const gap = r.titleTop - r.visibleBottom;
    const phone = w <= 420;
    const bad = gap < 0;
    if (bad) failed++;
    console.log(`${label} copy ${r.copy} px, ring ends at ${(r.bottomFrac * 100).toFixed(1)}%, lift ${(r.lift * 100).toFixed(1)}%, gap to title ${gap.toFixed(1)} px ${bad ? 'FAIL' : 'ok'}${phone ? '' : ' (wider than a phone)'}`);
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(failed ? `${failed} check(s) failed` : 'the crest clears the title at every width measured');
  process.exit(failed ? 1 : 0);
});
