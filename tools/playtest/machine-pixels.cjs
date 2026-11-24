// Measures how far each picture of the Gem Rush cabinet is enlarged on a 3x phone (art lane, 2026-11-24): the device pixels per
// image pixel, read from the page's computed styles and the picture's own size. 1.00 is one device pixel per image pixel; above
// 1.25 the picture is enlarged enough to look soft. Headless, a few seconds.
//
// Usage: node tools/playtest/machine-pixels.cjs [--width=390] [--dpr=3] [--max=1.25]   (run from the repo root)
// Exit 0 always, unless --max is given and a picture is enlarged past it (exit 1, with the list).
//
// How each one is worked out:
//   a border-image (the frame, the plaque, the window bezel): its border width in CSS px times the device pixel ratio, over its slice
//     (the slice is in image pixels, and a border is drawn at its CSS width), so 24 px of border with a slice of 46 is 24 x 3 / 46 = 1.57
//   a background (the glass, the velvet, the spin button, the stage, the logo): the element's box in device pixels over the image,
//     with the background-size the page uses (100% 100% stretches, cover takes the larger ratio, contain the smaller)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const WIDTH = Number(arg('width', 390));
const DPR = Number(arg('dpr', 3));
const MAX = arg('max', null) === null ? null : Number(arg('max', null));
// the route: slots (the Gem Rush cabinet, the default) or - (the lobby, for the Gem Rush velvet tile)
const ROUTE = arg('route', 'slots');

// runs in the page: each picture of the cabinet, with the box it is drawn in (CSS px) and its source
function pictures(route) {
  const out = [];
  // every url in a value, with its density when it is an image-set() candidate (a plain url is 1x)
  const cands = (s) => {
    const list = [];
    const re = /url\("?([^")]+)"?\)(?:\s*(\d+(?:\.\d+)?)x)?/g;
    let m;
    while ((m = re.exec(s || ''))) list.push({ src: m[1], x: m[2] ? Number(m[2]) : 1 });
    return list;
  };
  const border = (name, el, pseudo) => {
    if (!el) return;
    const cs = getComputedStyle(el, pseudo || null);
    const list = cands(cs.borderImageSource);
    if (!list.length) return;
    out.push({ name, cands: list, kind: 'border', css: parseFloat(cs.borderLeftWidth), slice: parseFloat(cs.borderImageSlice) });
  };
  const bg = (name, el, size, pseudo) => {
    if (!el) return;
    const cs = getComputedStyle(el, pseudo || null);
    const list = cands(cs.backgroundImage);
    if (!list.length) return;
    const r = el.getBoundingClientRect();
    out.push({ name, cands: list, kind: 'bg', box: [r.width, r.height], size: size || cs.backgroundSize });
  };
  if (route === '-') {
    // the lobby's Gem Rush tile: its velvet is the tile's own background (css/scene.css, .art.art-slots.art-machine)
    bg('lobby velvet tile', document.querySelector('.art.art-slots.art-machine'));
    return out;
  }
  const frame = document.querySelector('.machine-gem-rush .frame');
  border('cabinet frame', frame);
  border('window bezel', frame, '::after');
  border('title plaque', document.querySelector('.machine-gem-rush .plaque'));
  bg('reel glass', document.querySelector('.machine-gem-rush .reels-wrap'), null, '::before');
  bg('reel velvet', document.querySelector('.machine-gem-rush .reels'));
  bg('spin button', document.querySelector('.machine-gem-rush .btn-spin'));
  bg('logo', document.querySelector('.machine-gem-rush .logo'));
  bg('stage', document.querySelector('.stage.machine-gem-rush'));
  return out;
}

// the candidate the browser draws at this device pixel ratio: the smallest density that covers it, else the largest
const pick = (list, dpr) => {
  const s = [...list].sort((a, b) => a.x - b.x);
  return (s.find((c) => c.x >= dpr) || s[s.length - 1]).src;
};

async function sizes(page, srcs) {
  return page.evaluate(async (list) => {
    const res = {};
    for (const s of list) {
      const i = new Image();
      i.src = s;
      await i.decode().catch(() => {});
      res[s] = [i.naturalWidth, i.naturalHeight];
    }
    return res;
  }, srcs);
}

const failures = [];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 844 }, deviceScaleFactor: DPR });
  try {
    await page.goto(base + (ROUTE === '-' ? '#/' : '#/' + ROUTE), { waitUntil: 'load' });
    await page.waitForSelector(ROUTE === '-' ? '.art.art-slots.art-machine' : '.machine-gem-rush .frame', { timeout: 15000 });
    await page.waitForLoadState('networkidle');
    const items = await page.evaluate(pictures, ROUTE);
    for (const it of items) it.src = pick(it.cands, DPR);
    const dims = await sizes(page, [...new Set(items.flatMap((i) => i.cands.map((c) => c.src)))].map((s) => new URL(s, base).href));
    console.log(`${ROUTE === '-' ? 'Lobby' : 'Gem Rush cabinet'} at ${WIDTH} px, device pixel ratio ${DPR}: device pixels per image pixel (1.00 = sharp)`);
    console.log(`${'picture'.padEnd(16)} ${'image'.padEnd(30)} ${'image px'.padEnd(12)} ${'drawn at (CSS px)'.padEnd(20)} ratio`);
    for (const it of items) {
      const [iw, ih] = dims[new URL(it.src, base).href] || [0, 0];
      let ratio;
      let drawn;
      if (it.kind === 'border') {
        ratio = (it.css * DPR) / it.slice;
        drawn = `border ${it.css} px, slice ${it.slice}`;
      } else {
        const [bw, bh] = it.box;
        const sx = bw / iw;
        const sy = bh / ih;
        const s = it.size.includes('cover') ? Math.max(sx, sy) : it.size.includes('contain') ? Math.min(sx, sy) : Math.max(sx, sy);
        ratio = s * DPR;
        drawn = `${bw.toFixed(0)} x ${bh.toFixed(0)} (${it.size})`;
      }
      const flag = MAX !== null && ratio > MAX ? '  ABOVE ' + MAX : '';
      console.log(`${it.name.padEnd(16)} ${path.basename(it.src).padEnd(30)} ${(iw + ' x ' + ih).padEnd(12)} ${drawn.padEnd(20)} ${ratio.toFixed(2)}${flag}`);
      if (MAX !== null && ratio > MAX) failures.push(`${it.name} (${path.basename(it.src)}): ${ratio.toFixed(2)}`);
    }
  } catch (e) {
    console.log('could not run: ' + e.message);
    failures.push('could not run');
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.log('\nabove the limit: ' + failures.join('; ')); process.exit(1); }
});
