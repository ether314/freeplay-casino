#!/usr/bin/env node
// A rendered frame (a border-image: wood rim, brass rail, nameplate) must not be covered by what sits inside it. Opens every route, plays one
// round, and reports any child that reaches more than half way into the frame (plus --slack px). The drawn rim is usually thinner than its CSS
// border-image-width, so text a few pixels into that width is still on the felt. A child is measured by what shows of it: an ancestor with a
// hidden overflow (a reel window) cuts it first. Serves the repo itself.
//   node tools/ui/frame-spill.cjs [--widths 320,390,768,1280] [--ids a,b] [--slack 3]     exits 1 on any
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const opt = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

(async () => {
  const server = http.createServer((q, r) => {
    const rel = decodeURIComponent(q.url.split('?')[0]);
    const file = path.join(ROOT, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(ROOT)) return r.writeHead(403).end();
    fs.readFile(file, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(d)));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const main = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  const ids = opt('--ids') ? opt('--ids').split(',') : [...new Set([...main.matchAll(/\bid:\s*'([a-z0-9]+)'/g)].map((m) => m[1]))];
  const slack = Number(opt('--slack', 3));
  const b = await chromium.launch();
  let found = 0;
  for (const w of opt('--widths', '320,390,768,1280').split(',').map(Number)) {
    let next = 0, frames = 0;
    const out = [];
    await Promise.all(Array.from({ length: 5 }, async () => {
      while (next < ids.length) {
        const id = ids[next++];
        const c = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
        const p = await c.newPage();
        try {
          await p.goto(`${base}#/${id}`, { waitUntil: 'load' });
          await p.waitForTimeout(600);
          await p.locator('.game .chips button').nth(1).click({ timeout: 500 }).catch(() => {});
          await p.locator('.game button.btn-primary, .mg button.btn-primary').first().click({ timeout: 500 }).catch(() => {});
          await p.waitForTimeout(1500);
          const r = await p.evaluate((slack) => {
            const px = (v, bw) => (v.endsWith('px') ? parseFloat(v) : v.endsWith('%') ? 0 : parseFloat(v) * bw);
            const sides = (s) => { const a = s.trim().split(/\s+/); return [a[0], a[1] ?? a[0], a[2] ?? a[0], a[3] ?? a[1] ?? a[0]]; }; // top right bottom left
            let frames = 0;
            const hits = [];
            for (const f of document.querySelectorAll('.game *, .mg *')) {
              const cs = getComputedStyle(f);
              if (cs.borderImageSource === 'none' || !cs.borderImageSource.includes('url(') || f.offsetWidth < 40) continue;
              if (!f.children.length) continue;
              frames++;
              const bw = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map(parseFloat);
              const width = sides(cs.borderImageWidth).map((v, i) => px(v, bw[i]));
              const outset = sides(cs.borderImageOutset).map((v, i) => px(v, bw[i]));
              const inset = width.map((v, i) => Math.max(0, v - outset[i]));
              const rr = f.getBoundingClientRect();
              const inner = { top: rr.top + inset[0], right: rr.right - inset[1], bottom: rr.bottom - inset[2], left: rr.left + inset[3] };
              for (const k of f.querySelectorAll('*')) {
                if (k.ownerSVGElement || k.offsetWidth < 10 || k.offsetHeight < 10) continue;
                const ks = getComputedStyle(k);
                if (ks.visibility === 'hidden' || ks.opacity === '0') continue;
                const painted = k.tagName === 'IMG' || k.tagName === 'BUTTON' || ks.backgroundImage !== 'none' || ks.backgroundColor !== 'rgba(0, 0, 0, 0)' || [...k.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
                if (!painted) continue;
                const own = k.getBoundingClientRect();
                if (own.width >= rr.width - 2) continue; // a full-width band is the frame's own furniture
                const r = { left: own.left, right: own.right, top: own.top, bottom: own.bottom };
                for (let a = k.parentElement; a && a !== f; a = a.parentElement) {
                  if (getComputedStyle(a).overflow === 'visible') continue;
                  const ar = a.getBoundingClientRect();
                  Object.assign(r, { left: Math.max(r.left, ar.left), right: Math.min(r.right, ar.right), top: Math.max(r.top, ar.top), bottom: Math.min(r.bottom, ar.bottom) });
                }
                if (r.right <= r.left || r.bottom <= r.top) continue;
                const sidesOver = [inner.top - r.top, r.right - inner.right, r.bottom - inner.bottom, inner.left - r.left];
                const over = Math.max(0, ...sidesOver.map((v, i) => (v > inset[i] / 2 + slack ? v : 0)));
                if (over > 0) hits.push(`${(f.className || f.tagName).toString().split(' ')[0]}>${(k.className || k.tagName).toString().split(' ')[0]} ${Math.round(over)}px`);
              }
            }
            return { frames, hits: [...new Set(hits)].slice(0, 4) };
          }, slack);
          frames += r.frames;
          if (r.hits.length) out.push(`${id}: ${r.hits.join(', ')}`);
        } catch (e) { out.push(`${id}: did not load (${e.message.split('\n')[0]})`); }
        await c.close();
      }
    }));
    found += out.length;
    console.log(`${w}px: ${frames} frames on ${ids.length} routes, ${out.length} with a spill`);
    for (const line of out.sort()) console.log('  ' + line);
  }
  await b.close();
  server.close();
  console.log(found ? `FRAME SPILL: ${found}` : 'FRAME SPILL: clean');
  process.exit(found ? 1 : 0);
})();
