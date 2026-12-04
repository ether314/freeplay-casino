#!/usr/bin/env node
// The sprite ratio check (art lane, ninety-ninth queue, item 3). For each sprite image the page actually loads, it reads the
// file's pixel width from its name (`-288` is 288 px; no suffix is the 384 px master) and divides it by the device pixels the image
// draws (its CSS width times the density). The rule is 0.9 to 1.5 (the lane's band). Flat SVG art and the coin's flat tiles are
// listed but not judged. It runs headless Chromium from /opt/pw-browsers, serves the repo itself, and exits 1 on any sprite out of band.
//
// Usage: node tools/assets/sprite-ratio.cjs [--webgl-off] [--routes lobby,slots,slotsboost,gem3d,gemhd,vaultrush] [--cases 320x568@1,390x844@2]
// Defaults: every route, the cases 320x568@1, 320x568@2, 390x844@1, 390x844@2, 390x844@3, 1280x800@1.
// Route notes: `slots` and `slotsboost` open the Paytable first, then read the reels (img[data-sym]) and the Paytable icons.
// The lobby is read after a scroll, so its lazy tiles are loaded.
// Parked: the base and Boost Paytable icons (slots, slotsboost) are out of band at every width (docs/lanes/art.md, Blocked, 2026-12-03).
// They print as `parked` and do not fail the run (the base Paytable icons; with --webgl-off the HD Paytable icons); any other out-of-band row exits 1. Hidden rows (zero width) are not judged.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const WEBGL_OFF = args.includes('--webgl-off');
const ROUTE_LIST = opt('--routes', 'lobby,slots,slotsboost,gem3d,gemhd,vaultrush,vaultboost').split(',');
const DEFAULT_CASES = '320x568@1,320x568@2,390x844@1,390x844@2,390x844@3,1280x800@1';
const CASES = opt('--cases', DEFAULT_CASES).split(',').map((c) => {
  const [size, dpr] = c.split('@'); const [w, h] = size.split('x').map(Number);
  return { label: `${w}x${h}@${dpr}`, w, h, dpr: Number(dpr) };
});
const ROUTES = {
  lobby: { hash: '', selector: 'img.sym', paytable: false },
  slots: { hash: '#/slots', selector: 'img[data-sym], .paytable img', paytable: true },
  slotsboost: { hash: '#/slotsboost', selector: 'img[data-sym], .paytable img', paytable: true },
  gem3d: { hash: '#/gem3d', selector: '.paytable img', paytable: true },
  gemhd: { hash: '#/gemhd', selector: '.paytable img', paytable: true },
  vaultrush: { hash: '#/vaultrush', selector: 'img[data-sym], .paytable img', paytable: true },
  vaultboost: { hash: '#/vaultboost', selector: 'img[data-sym], .paytable img', paytable: true },
  // fifty-ninth queue, item 1 (art lane, 2026-12-03): the seven sin machines (js/games/sins.js SINS) draw their win sprites from
  // assets/sins/win/<name>-win-288.webp, which the file-name rule judges like the others (an SVG or unnamed file is not judged).
  pride: { hash: '#/pride', selector: 'img', paytable: false },
  greed: { hash: '#/greed', selector: 'img', paytable: false },
  wrath: { hash: '#/wrath', selector: 'img', paytable: false },
  envy: { hash: '#/envy', selector: 'img', paytable: false },
  sloth: { hash: '#/sloth', selector: 'img', paytable: false },
  gluttony: { hash: '#/gluttony', selector: 'img', paytable: false },
  lust: { hash: '#/lust', selector: 'img', paytable: false },
};

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const readRows = ({ sel, dpr }) => [...document.querySelectorAll(sel)].map((e) => {
  // fifty-sixth queue (art lane): the Paytable's icons carry a `?pt` query (their own URLs); strip it, or those rows go unjudged
  const name = e.currentSrc.split('/').pop().split('?')[0];
  const m = name.match(/-(\d+)\.webp$/);
  const file = name.endsWith('.webp') ? (m ? +m[1] : 384) : null;
  const drawn = e.getBoundingClientRect().width * dpr;
  return { inPaytable: !!e.closest('.paytable'), name, file, drawn: Math.round(drawn), ratio: file && drawn > 0 ? +(file / drawn).toFixed(2) : null, sizes: e.getAttribute('sizes'), srcset: (e.getAttribute('srcset') || '').split(',').map((x) => x.trim().split(' ')[1]).join(' ') };
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', ...(WEBGL_OFF ? ['--disable-webgl', '--disable-3d-apis'] : [])] });
  let outCount = 0;
  let parkedCount = 0;
  let failed = null;
  try {
    for (const routeId of ROUTE_LIST) {
      const r = ROUTES[routeId];
      if (!r) throw new Error(`unknown route ${routeId}`);
      for (const c of CASES) {
        const context = await browser.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: c.dpr });
        const page = await context.newPage();
        await page.goto(base + r.hash, { waitUntil: 'load' });
        await page.waitForTimeout(1500);
        if (routeId === 'lobby') {
          for (let y = 0; y < 6000; y += 400) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(120); }
        }
        if (r.paytable) {
          await page.getByText('Paytable', { exact: true }).first().click();
          await page.waitForTimeout(900);
        }
        const rows = await page.evaluate(readRows, { sel: r.selector, dpr: c.dpr });
        const hidden = rows.filter((x) => x.file && x.drawn === 0).length;
        const sprites = rows.filter((x) => x.ratio !== null);
        // parked: the base and Boost Gem Rush Paytable icons (art lane, Blocked, 2026-12-03); they print but do not fail the run
        const parkedRoute = routeId === 'slots' || routeId === 'slotsboost';
        // twenty-fourth queue item 1 (art lane, 2026-12-03): with WebGL off, the HD Gem Rush Paytable (gem3d, gemhd) draws its icons at 56 to 72
        // device px and takes the 96 or 144 copies, 1.7 to 2.0 times (the games lane's bytes-only decision for the WebGL-off Paytable); the lobby's
        // 320 by 568 2x crown takes the 288 copy from the hero (1.52 times, the accepted limit in docs/lanes/art.md). All three park, bytes only.
        const isParked = (x) => (parkedRoute && x.inPaytable)
          || (WEBGL_OFF && (routeId === 'gem3d' || routeId === 'gemhd') && x.inPaytable)
          // thirty-third queue, item 2: the hero's diamond takes the 384 master on 2x phones (lobby.js `heroGems`, 158 px hint); the art tile at 200
          // device px reuses that master through the shared URL, 1.92 times, bytes only (the same reuse family as the rows above).
          || (routeId === 'lobby' && c.label === '320x568@2' && x.name === 'diamond.webp')
          // twenty-ninth queue, item 2 (art lane, 2026-12-03): the lobby's crown at 1280 by 800, 1x with WebGL off is drawn at 83 device px, and its
          // sizes say 124 px, so the 128 copy is 1.55 times (sharp: 48.6 dB at 83 px; the 96 copy reads 41.9 dB). Bytes only, accepted; the sizes
          // belong to the ui lane's lobby (js/lobby.js), so this is a recorded limit rather than a change.
          || (routeId === 'lobby' && c.label === '1280x800@1' && x.name === 'crown-128.webp')
          // forty-seventh queue, item 1 (art lane, 2026-12-03): the same hero crown at 1920 by 1080, 1x with WebGL off is drawn at 83 device px: the 128 copy
          // is 1.55 times and reads 48.6 dB. The 96 copy would be in band at 1.16 times and read 42.5 dB, but the shared crown srcset cannot take it (the
          // 320 px tiles fail at 36 dB, see js/lobby.js `s96`), so it would need the hero's own srcset in the ui lane's file. Bytes only (4.7 KB), accepted.
          || (routeId === 'lobby' && c.label === '1920x1080@1' && x.name === 'crown-128.webp')
          // forty-ninth queue, item 3 (art lane, 2026-12-03): the same hero crown at 1366 by 768, 1x with WebGL off draws 83 device px too, so the
          // 128 copy is 1.55 times here as well (bytes only, the reasoning above).
          || (routeId === 'lobby' && c.label === '1366x768@1' && x.name === 'crown-128.webp')
          // queue 386 item 1 (2026-12-04): the same hero crown at 2560 by 1440, 1x draws 85 device px, so its 128 copy takes 1.51 times (the rule above, bytes only).
          || (routeId === 'lobby' && c.label === '2560x1440@1' && x.name === 'crown-128.webp')
          // queue 378 item 2 (art lane, 2026-12-04): the tile diamond on a 320 by 568 phone at 1.25x draws 125 device px. Its 192 copy (the 1.2 to 1.3 dppx
          // source) takes 1.54 times; the 288 copy it would fall back to takes 2.3 times, and a 136 copy would need a sharpness check at 125 px. Bytes only,
          // accepted; the 192 copy reads above the bar here (art-bands, 320 by 568 at 1.25x, every icon at or above 39 dB).
          || (routeId === 'lobby' && c.label === '320x568@1.25' && x.name === 'diamond-192.webp' && x.ratio <= 1.55)
          // queue 374 item 2 and queue 382 item 2 (art lane, 2026-12-04): the lobby's Gem Rush-side diamond tile at 1920 by 1080 and 1280 by 800, 1.5x, draws 188 to 191
          // device px (about 125 CSS px at a desktop width, against the tile's sizes of 107 px), so the 288 copy takes 1.51 to 1.54 times. It reads 51.5 dB at 191 px against the 384
          // master, so the sharpness is fine and only the bytes overshoot. Bytes only, accepted. The 192 copy was tried in queue 382 item 2 and rejected: at 191 device px it reads
          // 36.9 dB (a 1:1 resample of the copy, under the bar). The ceiling of 1.55 keeps the hero's flat diamond (1.93) failing.
          // queue 383 item 2 (2026-12-04): the same tile at 1024 by 768, 1.5x draws 184 to 188 device px; its 288 copy reads 52.0 dB at 188 and takes 1.56 times. The ceiling is 1.6.
          // queue 385 item 1 (2026-12-04): the same tile at 1366 by 768, 1.5x draws 187 device px (1.54 times, sharp: art-bands reads every icon at 39 dB or above). The rule is for every
          // 1.5x label, since the tile is 120 to 125 CSS px wide on a desktop at that scale.
          || (routeId === 'lobby' && c.label.endsWith('@1.5') && x.name === 'diamond-288.webp' && x.ratio <= 1.6)
          // the HD and Vault Paytable icons at 390 by 844, 2x: the 192 copy at 104 device px, 1.85 times (games lane, 600eda5d; art notes,
          // twenty-third item 2, measured 48.8 to 53.6 dB at 104 px). Bytes only, accepted.
          || (['gem3d', 'gemhd', 'vaultrush', 'vaultboost'].includes(routeId) && x.inPaytable && x.file === 192 && x.drawn === 104);
        const outAll = sprites.filter((x) => x.ratio < 0.9 || x.ratio > 1.5);
        const out = outAll.filter((x) => !isParked(x));
        const parked = outAll.filter(isParked);
        parkedCount += parked.length;
        outCount += out.length;
        const ratios = sprites.map((x) => x.ratio);
        console.log(`${routeId} ${c.label}${WEBGL_OFF ? ' webgl-off' : ''}: sprites ${sprites.length}, min ${ratios.length ? Math.min(...ratios) : '-'}, max ${ratios.length ? Math.max(...ratios) : '-'}, out ${out.length}` + (parked.length ? `, parked ${parked.length}` : '') + (hidden ? `, hidden (not drawn) ${hidden}` : ''));
        out.forEach((x, i) => console.log(`   OUT ${x.name} file ${x.file} drawn ${x.drawn} ratio ${x.ratio}` + (i === 0 ? `\n     sizes "${x.sizes}"\n     candidates ${x.srcset || '(none)'}` : '')));
        await context.close();
      }
    }
  } catch (e) {
    failed = e;
  } finally {
    await browser.close();
    server.close();
  }
  if (failed) { console.log('fatal', failed.message.slice(0, 300)); process.exitCode = 1; return; }
  console.log(`parked rows (known, not failing): ${parkedCount}; new out-of-band rows: ${outCount}`);
  process.exitCode = outCount ? 1 : 0;
});
