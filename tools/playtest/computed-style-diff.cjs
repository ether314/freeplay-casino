// Computed-style diff (art lane, round 252, item UD5): proves that a change to the CSS changed no computed style on the routes.
// It hashes every element's computed style, route by route, at 390 and 1280 px, and diffs two dumps. Used to show that the
// comment-only edit to css/app.css (round 252) left every computed style unchanged on 10 routes.
//
// Two things are left out so the diff is not noise: custom properties (`--name`), which the app sets at run time, and the
// random port in `127.0.0.1:NNNN` URLs. Animations and transitions are switched off in every page, and each route gets its
// own browser context, so one route's stored state cannot change another's. WebGL is off, so the 3D heroes draw their flat
// fallback and the picture is the same on every run.
//
// Usage:
//   node tools/playtest/computed-style-diff.cjs dump OUT.json            (about 2 minutes; ROUTES=a,b to choose routes)
//   node tools/playtest/computed-style-diff.cjs diff BEFORE.json AFTER.json   exits 1 on any differing element
//   ROUTES defaults to ten routes: dice,slots,blackjack,vaultrush,marbles,crash,penalty,roulette,baccarat,sixsymbols
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const mode = process.argv[2];

if (mode === 'diff') {
  const a = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
  const b = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const only = [...keys].filter((k) => !(k in a) || !(k in b));
  const differ = [...keys].filter((k) => k in a && k in b && a[k] !== b[k]);
  console.log(`elements ${Object.keys(a).length} and ${Object.keys(b).length}; only in one: ${only.length}; differing computed styles: ${differ.length}`);
  differ.slice(0, 20).forEach((k) => console.log('  ' + k));
  process.exit(only.length || differ.length ? 1 : 0);
}

if (mode !== 'dump' || !process.argv[3]) {
  console.error('usage: computed-style-diff.cjs dump OUT.json | diff BEFORE.json AFTER.json');
  process.exit(2);
}

const ROUTES = (process.env.ROUTES || 'dice,slots,blackjack,vaultrush,marbles,crash,penalty,roulette,baccarat,sixsymbols').split(',');
const SIZES = [[390, 844], [1280, 800]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const FREEZE = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] });
  const out = {};
  for (const [w, h] of SIZES) {
    for (const route of ROUTES) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.addInitScript((css) => { const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st); }, FREEZE);
      await page.goto(base + '#/' + route, { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const res = await page.evaluate(() => {
        const map = {};
        const walk = (el, p) => {
          const cs = getComputedStyle(el);
          const parts = [];
          for (let i = 0; i < cs.length; i++) {
            const k = cs[i];
            if (k.startsWith('--')) continue;
            parts.push(k + ':' + cs.getPropertyValue(k));
          }
          map[p] = parts.join(';');
          [...el.children].forEach((c, i) => walk(c, p + '/' + c.tagName.toLowerCase() + '[' + i + ']'));
        };
        walk(document.body, 'body');
        return map;
      });
      for (const [k, v] of Object.entries(res)) {
        const norm = v.replace(/127\.0\.0\.1:\d+/g, 'HOST');
        out[`${w}|${route}|${k}`] = crypto.createHash('sha1').update(norm).digest('hex');
      }
      await ctx.close();
    }
  }
  fs.writeFileSync(process.argv[3], JSON.stringify(out));
  console.log(`dumped ${Object.keys(out).length} elements on ${ROUTES.length} routes at ${SIZES.map((s) => s[0]).join(' and ')} px to ${process.argv[3]}`);
  await browser.close();
  server.close();
  process.exit(0);
});
