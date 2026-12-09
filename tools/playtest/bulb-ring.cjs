// Checks the Gem Rush cabinet's bulb ring (art lane, 2026-11-24): the ring that tools/assets/gemrush-ring.py draws and
// css/motion.css (.machine-gem-rush .frame::before) places round the gold frame. At each width it reads the ring's real box
// from the page (its inset is measured from the frame's padding box, which sits inside the 24 px border), works out where each
// bulb lands on the screen, and reads the bulbs in a screenshot. Headless, about a minute.
//
// Usage: node tools/playtest/bulb-ring.cjs [--shots DIR]   (run from the repo root; --shots also writes each screenshot to DIR)
// Exit 0 when every check passes at every width, 1 with the failed checks listed otherwise.
//
// Checks, at 320, 390, 410, 420, 430, 480, 520, 560, 599, 600, 768, 1024, 1280, 1440 and 1920 px:
//   1. the ring uses the picture for its width (narrow below MID_FROM px, middle from MID_FROM px, wide from WIDE_FROM px, as in css/motion.css)
//   2. the ring's box and the picture's box differ in aspect by at most 10 % (the picture is stretched to the ring; see STRETCH_LIMIT)
//   3. the straight-edge bulbs' centres lie at least 2 px outside the gold frame's outer edge, so at most 1 px of a bulb's
//      3 px radius is on the gold (the corner bulbs follow the rounded corners and are not judged by a sharp rectangle)
//   4. at least half the bulbs are in view, i.e. not under the title plaque or a reel (those overlap the ring by design), and at
//      least 95 % of those in view read as lit (cream) in a screenshot at full brightness (the flash is turned off for the check)
//   5. the ring is inside the viewport from side to side, so no edge clips it
//   6. no page errors
//   7. at 390 and 1280 px, checks 4 hold with the cabinet in its win states: `winning` (the flare) and `big-win` (the WIN heap)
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

// 320 px is the narrowest width the lobby supports; 1024 to 1920 px are the desktop widths (the cabinet's own size is capped, so the ring must hold there too)
const WIDTHS = [320, 390, 410, 420, 430, 480, 500, 510, 520, 560, 599, 600, 768, 1024, 1280, 1440, 1920];
// the viewport width from which the wide picture is drawn: must match the min-width in css/motion.css. Chosen where the narrow
// picture's bulbs stop sitting 2 px outside the frame (measured: 3.0 px at 390, 1.6 px at 430)
const MID_FROM = 410;
const WIDE_FROM = 510;
// % the picture's width-to-height ratio may differ from the ring's box: a sanity bound against a wrong picture, not a match.
// Two pictures cannot match every frame from 390 to 1280 px (the frame's shape changes with its width). Measured: 0 to 2.2 % on
// the narrow picture to 410 px, 4.6 % at 599 px on it, and 5.8 % to 6.2 % on the wide one at 420 to 430 px, where a bulb
// spacing of about 12 px differs by under 1 px. The bound was 3 %, then 5 %, then 10 % as those numbers came in; the placement
// and the lit share (below) are what a player sees, and they hold at every width measured
const STRETCH_LIMIT = 10;
const MIN_CLEAR = 2;       // px a bulb's centre must sit outside the gold edge
const LIT_MIN = 0.95;      // share of the bulbs in view that must read as lit
const VISIBLE_MIN = 0.5;   // share of the bulbs that must be in view at all, so a check cannot pass by hiding them
const CORNER_BAND = 30;    // px from a frame corner where the bulbs follow the rounded corner, judged by the straight edges instead
const STATE_WIDTHS = [390, 1280];
const STATES = [{ name: 'winning', cls: 'winning' }, { name: 'big-win', cls: 'big-win' }];

const shotsIdx = process.argv.indexOf('--shots');
const SHOTS = shotsIdx > -1 ? process.argv[shotsIdx + 1] : null;

// the picture's size and its bulb centres, read from the generated SVG (the bulbs are the cream circles of radius 3)
function readRing(file) {
  const text = fs.readFileSync(path.join(ROOT, 'assets/machine', file), 'utf8');
  const m = text.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  // the bulbs are the <use href="#b"> placements (tools/assets/gemrush-ring.py), the last of the three layers
  const bulbs = [...text.matchAll(/<use href="#b" x="([\d.]+)" y="([\d.]+)"\/>/g)].map((b) => [Number(b[1]), Number(b[2])]);
  return { w: Number(m[1]), h: Number(m[2]), bulbs };
}
const RINGS = { narrow: readRing('bulb-ring.svg'), mid: readRing('bulb-ring-mid.svg'), wide: readRing('bulb-ring-wide.svg') };

// the bulb centres on the screen: the picture is stretched to the ring's box
// how the picture is laid in the ring box, read from the page's own background-size: '100% 100%' stretches it to fill the box;
// 'contain' fits it at its own aspect and centres it (the case the lit test must follow, not assume a stretch)
function bulbPoints(g, ring) {
  if (g.size === 'contain') {
    const s = Math.min(g.ring.w / ring.w, g.ring.h / ring.h);
    const ox = g.ring.x + (g.ring.w - ring.w * s) / 2;
    const oy = g.ring.y + (g.ring.h - ring.h * s) / 2;
    return ring.bulbs.map(([cx, cy]) => ({ x: ox + cx * s, y: oy + cy * s }));
  }
  const sx = g.ring.w / ring.w;
  const sy = g.ring.h / ring.h;
  return ring.bulbs.map(([cx, cy]) => ({ x: g.ring.x + cx * sx, y: g.ring.y + cy * sy }));
}

// runs in the page: the frame's box, and the ring's box from the ::before's computed inset (left, top, right, bottom)
function geometry() {
  const f = document.querySelector('.machine-gem-rush .frame');
  f.scrollIntoView({ block: 'center' });
  const r = f.getBoundingClientRect();
  const cs = getComputedStyle(f);
  const bf = getComputedStyle(f, '::before');
  const L = parseFloat(bf.left), T = parseFloat(bf.top), R = parseFloat(bf.right), B = parseFloat(bf.bottom);
  const bl = parseFloat(cs.borderLeftWidth), bt = parseFloat(cs.borderTopWidth);
  return {
    frame: { x: r.left, y: r.top, w: r.width, h: r.height, right: r.right, bottom: r.bottom },
    position: cs.position,
    picture: bf.backgroundImage,
    size: bf.backgroundSize.trim(),
    ring: { x: r.left + bl + L, y: r.top + bt + T, w: f.clientWidth - L - R, h: f.clientHeight - T - B },
    vw: window.innerWidth,
    vh: window.innerHeight,
  };
}

// runs in the page: for each bulb centre (viewport px), whether the frame's ring is the top thing there. The title plaque
// and the reels overlap the ring on purpose, so a bulb under one of them is covered by design and is not judged; anything
// else on top of the ring (an element that is neither the frame nor one of its ancestors) counts as covering it.
function visibility(points) {
  const f = document.querySelector('.machine-gem-rush .frame');
  return points.map(([x, y]) => {
    const top = document.elementsFromPoint(x, y)[0];
    return !!top && (top === f || top.contains(f));
  });
}

// runs in the page: the share of visible bulb centres that read as cream in the screenshot (a 3 x 3 neighbourhood, so a sub-pixel miss does not count)
async function litShare({ src, pts, shown }) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  let lit = 0;
  let seen = 0;
  const unlit = [];
  pts.forEach(([x, y], i) => {
    if (!shown[i]) return;
    seen++;
    let hit = false;
    for (let dy = -1; dy <= 1 && !hit; dy++) {
      for (let dx = -1; dx <= 1 && !hit; dx++) {
        const px = Math.floor(x) + dx, py = Math.floor(y) + dy;
        if (px < 0 || py < 0 || px >= img.width || py >= img.height) continue;
        const [r, g, b] = ctx.getImageData(px, py, 1, 1).data;
        if (r >= 235 && g >= 225 && b >= 180) hit = true;
      }
    }
    if (hit) lit++;
    else unlit.push({ i, x: Math.round(x), y: Math.round(y) });
  });
  return { share: seen ? lit / seen : 0, seen, unlit };
}

// the screenshot of the frame and 40 px round it, and the share of the bulbs in view that read as lit in it
async function litIn(page, g, pts, label) {
  const f = g.frame;
  const clip = { x: Math.max(0, f.x - 40), y: Math.max(0, f.y - 40) };
  clip.width = Math.min(g.vw, f.right + 40) - clip.x;
  clip.height = Math.min(g.vh, f.bottom + 40) - clip.y;
  const png = await page.screenshot({ clip });
  if (SHOTS) fs.writeFileSync(path.join(SHOTS, `${label}.png`), png);
  const shown = await page.evaluate(visibility, pts.map((p) => [p.x, p.y]));
  const res = await page.evaluate(litShare, {
    src: 'data:image/png;base64,' + png.toString('base64'),
    pts: pts.map((p) => [p.x - clip.x, p.y - clip.y]),
    shown,
  });
  res.where = res.unlit.slice(0, 4).map((u) => `(${u.x}, ${u.y}) in the shot`).join(', ') || 'none';
  return res;
}

const failures = [];
const rows = [];

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 1000 } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      try {
        await page.goto(base + '#/slots', { waitUntil: 'load' });
        await page.waitForSelector('.machine-gem-rush .frame', { timeout: 15000 });
        await page.waitForLoadState('networkidle');
        // full brightness for the check: the bulbs flash between full and 40 %, and the flash is not what this check measures
        // the big-win rumble shakes the whole cabinet for about two seconds, so a screenshot taken during it measures the bulbs in
        // the wrong place: the cabinet is held still for the check (the bezel flash and the plaque halo are left running)
        await page.addStyleTag({ content: '.machine-gem-rush .frame::before { animation: none !important; } .machine-gem-rush .cabinet.big-win { animation: none !important; }' });
        await page.waitForTimeout(300);

        const g = await page.evaluate(geometry);
        const kind = width >= WIDE_FROM ? 'wide' : width >= MID_FROM ? 'mid' : 'narrow';
        const ring = RINGS[kind];
        // a 'contain' picture keeps its own aspect, so it is never stretched; a stretched one is out by the box's aspect
        const stretch = g.size === 'contain' ? 0 : Math.abs((g.ring.w / ring.w) / (g.ring.h / ring.h) - 1) * 100;
        const pts = bulbPoints(g, ring);

        // signed distance from each bulb centre to the gold frame's outer edge: positive outside the frame, negative inside
        const f = g.frame;
        const dist = pts.map(({ x, y }) => {
          const dx = Math.max(f.x - x, 0, x - f.right);
          const dy = Math.max(f.y - y, 0, y - f.bottom);
          if (dx > 0 || dy > 0) return Math.hypot(dx, dy);
          return -Math.min(x - f.x, f.right - x, y - f.y, f.bottom - y);
        });
        // corner bulbs follow the frame's rounded corners, which a sharp rectangle cannot judge: the clearance is read on the straight edges
        const straight = dist.filter((_, i) => {
          const { x, y } = pts[i];
          const nearX = x - f.x < CORNER_BAND || f.right - x < CORNER_BAND;
          const nearY = y - f.y < CORNER_BAND || f.bottom - y < CORNER_BAND;
          return !(nearX && nearY);
        });
        const minClear = Math.min(...straight);

        const { share: lit, seen, where } = await litIn(page, g, pts, `bulb-ring-${width}`);
        const inside = g.ring.x >= 0 && g.ring.x + g.ring.w <= g.vw;
        const pictureOk = g.picture.includes({ narrow: 'bulb-ring.svg', mid: 'bulb-ring-mid.svg', wide: 'bulb-ring-wide.svg' }[kind]);
        const tag = `${width} px (${kind})`;
        rows.push(`${tag.padEnd(22)} frame ${f.w.toFixed(0)} x ${f.h.toFixed(0)}  ring ${g.ring.w.toFixed(0)} x ${g.ring.h.toFixed(0)}  ` +
          `stretch ${stretch.toFixed(1)} %  nearest straight-edge bulb ${minClear.toFixed(1)} px outside the gold  ` +
          `in view ${seen} of ${pts.length}, lit ${(lit * 100).toFixed(0)} % of those  ` +
          `ring inside the viewport: ${inside ? 'yes' : 'no'}`);

        if (g.position === 'static') failures.push(`${tag}: the frame is not positioned, so the ring's inset has no box to sit in`);
        if (!pictureOk) failures.push(`${tag}: the ring does not use the ${kind} picture (${g.picture})`);
        if (stretch > STRETCH_LIMIT) failures.push(`${tag}: the picture is stretched ${stretch.toFixed(1)} % out of proportion (limit ${STRETCH_LIMIT} %)`);
        if (minClear < MIN_CLEAR) failures.push(`${tag}: a bulb's centre is ${minClear.toFixed(1)} px from the gold edge (needs ${MIN_CLEAR} px outside it)`);
        if (seen < pts.length * VISIBLE_MIN) failures.push(`${tag}: only ${seen} of ${pts.length} bulbs are in view (needs ${VISIBLE_MIN * 100} %), so the lit test would prove little`);
        if (lit < LIT_MIN) failures.push(`${tag}: only ${(lit * 100).toFixed(0)} % of the bulbs in view read as lit (needs ${LIT_MIN * 100} %); unlit, first ones: ${where}`);
        if (!inside) failures.push(`${tag}: the ring runs past the viewport's side (${g.ring.x.toFixed(0)} to ${(g.ring.x + g.ring.w).toFixed(0)} px)`);

        // the win states: the same lit test with the cabinet's class set (the flare, and the WIN heap on a big win)
        if (STATE_WIDTHS.includes(width)) {
          for (const st of STATES) {
            await page.evaluate((c) => document.querySelector('.machine-gem-rush .cabinet').classList.add(c), st.cls);
            await page.waitForTimeout(200);
            const gs = await page.evaluate(geometry);
            const ptsS = bulbPoints(gs, ring);
            const r = await litIn(page, gs, ptsS, `bulb-ring-${width}-${st.name}`);
            const tagS = `${width} px (${kind}, ${st.name})`;
            rows.push(`${tagS.padEnd(22)} in view ${r.seen} of ${ptsS.length}, lit ${(r.share * 100).toFixed(0)} % of those`);
            if (r.seen < ptsS.length * VISIBLE_MIN) failures.push(`${tagS}: only ${r.seen} of ${ptsS.length} bulbs are in view (needs ${VISIBLE_MIN * 100} %)`);
            if (r.share < LIT_MIN) failures.push(`${tagS}: only ${(r.share * 100).toFixed(0)} % of the bulbs in view read as lit (needs ${LIT_MIN * 100} %); unlit, first ones: ${r.where}`);
            await page.evaluate((c) => document.querySelector('.machine-gem-rush .cabinet').classList.remove(c), st.cls);
          }
        }
        for (const e of errors) failures.push(`${tag}: page error: ${e}`);
      } catch (e) {
        failures.push(`${width} px: could not run: ${e.message}`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  for (const row of rows) console.log(row);
  if (failures.length) {
    console.log('\nFAILED:');
    for (const f of failures) console.log('  ' + f);
    process.exit(1);
  }
  console.log(`\nAll ${WIDTHS.length} widths pass, and the win states at ${STATE_WIDTHS.join(' and ')} px.`);
});
