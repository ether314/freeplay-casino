// Picture sizes against their drawn boxes: for each route, every raster picture (WebP or PNG, not SVG) that is drawn, with its
// file's real width (decoded in the page, so a srcset density does not change it) against its drawn width in device pixels
// (the box's CSS width times the density). A picture is flagged when its file is over 1.5 times its drawn size. Exits 1 on any.
// A border image (`border-image` on an element or on its ::before or ::after, queue 428 item 10) is read too: its whole picture is drawn at
// the border width times the zoom times the density, over the slice. The zoom is the element's rendered width over its layout width (the
// stage zooms on short windows), so the bezel's 480 px copy reads 3.9 times its drawn size at 1x and 6 times at 0.65 zoom.
//
// Usage: node tools/playtest/picture-sizes.cjs [route ...]        (default: the lobby, which is route "lobby")
//        WIDTH=390 DPR=3 node tools/playtest/picture-sizes.cjs girls sinpride slots
// Route ids are the hash routes (#/girls); "lobby" is the front page. Images that have not loaded are counted as skipped.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..');
const routes = process.argv.slice(2).length ? process.argv.slice(2) : ['lobby'];
const width = Number(process.env.WIDTH || 390);
const dpr = Number(process.env.DPR || 3);
const height = Number(process.env.HEIGHT || 844);
const LIMIT = 1.5;
// Accepted limits, each with its reason (the way the audit tool keeps its KNOWN_LIMITS). The die family is drawn at a range of sizes
// that one file cannot fit under 1.5 times: the lobby's dice draw at 186 to 327 device px (RA, 2026-11-30) and the play faces at
// 180 to 330 (RC). A 384 px set serves the largest box at 1.17 times; a 256 px set would fit the smallest but be upscaled 1.28 times
// on the largest. Decided: keep 384 px, no change.
const ACCEPTED = [{ match: /^assets\/dice\//, reason: 'die family: 192 px at 1x and 2x (1.0 to 1.1 times, but the smallest four-dice box is 1.55), 384 px at 3x, where the smallest box is 2.06 times (RA, RC, PM)' },
  { match: /^assets\/machine\/spin-gem(-boost)?\.webp$/, reason: 'the SPIN pill (base and Boost) at 1x draws at 97 to 138 device px, where 256 px is 1.85 to 2.65 times; a 144 px copy would fit, but its media query is the ui lane\'s css/scene.css for about 6 KB (SE, not done)' },
  { match: /^assets\/machine\/logo-gem-rush\.webp$/, reason: 'the Gem Rush logo draws at 269 to 493 device px; 480 px never upscales it, and the HD route at 1280 by 800 (2x) is 1.78 times (RS)' }];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let flagged = 0;
  for (const id of routes) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    const url = id === 'lobby' ? base : `${base}#/${id}`;
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    if (id === 'lobby') {
      // the lobby draws its tiles in steps and lazy-loads the pictures: scroll the whole page once
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
      await page.waitForTimeout(1500);
    }
    const rows = await page.evaluate(async () => {
      const out = [];
      for (const img of [...document.querySelectorAll('img')]) {
        const src = img.currentSrc || img.src;
        if (!src || /\.svg(\?|$)/i.test(src)) continue;
        const box = img.getBoundingClientRect();
        if (box.width < 2 || box.height < 2) continue;
        const style = getComputedStyle(img);
        if (style.visibility === 'hidden' || style.display === 'none') continue;
        if (!img.complete || img.naturalWidth === 0) { out.push({ src, skipped: true }); continue; }
        let fileW = 0;
        try {
          const bmp = await createImageBitmap(await (await fetch(src)).blob());
          fileW = bmp.width;
          bmp.close();
        } catch (e) { out.push({ src, skipped: true }); continue; }
        out.push({ src: src.replace(location.origin + '/', ''), fileW, drawnDevice: Math.round(box.width * window.devicePixelRatio), ratio: +(fileW / (box.width * window.devicePixelRatio)).toFixed(2) });
      }
      // CSS background pictures (the art is often a background, and ::before and ::after too): the drawn width is the box, or the
      // tile's own size when background-size is a length (a repeated pattern). A pseudo-element is drawn in its element's box.
      const urlOf = (v) => { const m = /url\(["']?([^"')]+)["']?\)/.exec(v || ''); return m ? m[1] : null; };
      // an image-set lists one picture per density: the browser takes the lowest density at least the device's, else the highest (the sweep does the same)
      const pickUrl = (v) => {
        if (!v || v.indexOf('image-set(') < 0) return urlOf(v);
        const re = /([^\s,"'()]+\.(?:webp|png|jpe?g))["']?\)?\s*([\d.]+)(?:x|dppx)/g;
        const c = []; let m;
        while ((m = re.exec(v))) c.push({ u: m[1], d: +m[2] });
        if (!c.length) return urlOf(v);
        const dpr = window.devicePixelRatio || 1;
        const ok = c.filter((x) => x.d >= dpr).sort((a, b) => a.d - b.d);
        return (ok.length ? ok[0] : c.sort((a, b) => b.d - a.d)[0]).u;
      };
      const seenBg = new Set();
      const bgs = [];
      const seenBorder = new Set();
      const borders = [];
      for (const el of document.querySelectorAll('body *')) {
        const box = el.getBoundingClientRect();
        if (box.width < 2 || box.height < 2) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        for (const pseudo of ['', '::before', '::after']) {
          const ps = pseudo ? getComputedStyle(el, pseudo) : cs;
          if (pseudo && (ps.content === 'none' || ps.content === 'normal')) continue;
          // a border image: its slice is in the picture's own px, and its border width (border-image-width, unzoomed) is drawn at the zoom
          const bu = ps.borderImageSource && ps.borderImageSource !== 'none' ? urlOf(ps.borderImageSource) : null;
          if (bu && /\.(webp|png|jpe?g)(\?|$)/i.test(bu)) {
            const slice = parseFloat(ps.borderImageSlice);
            const bw = parseFloat(ps.borderImageWidth);
            const zoom = el.offsetWidth > 0 ? box.width / el.offsetWidth : 1;
            if (slice > 0 && bw > 0) borders.push({ abs: new URL(bu, location.href).href, slice, thick: bw * zoom * window.devicePixelRatio });
          }
          const u = pickUrl(ps.backgroundImage);
          if (!u || !/\.(webp|png|jpe?g)(\?|$)/i.test(u)) continue;
          const abs = new URL(u, location.href).href;
          const sizeMatch = /^([\d.]+)px/.exec(ps.backgroundSize || '');
          // a pseudo-element's resolved width is the box it is drawn in (its own width, or its parent's plus a negative inset), so use it
          const pseudoW = pseudo ? parseFloat(ps.width) : NaN;
          // a background drawn at a px size is drawn at the zoom too (queue 430 item 13): the stage zooms on short windows, so a 30 px background is drawn at 21 device px at 0.7
          const bgZoom = el.offsetWidth > 0 ? box.width / el.offsetWidth : 1;
          const drawnCss = sizeMatch ? +sizeMatch[1] * bgZoom : (pseudo && pseudoW > 0 ? pseudoW * bgZoom : box.width);
          // a cover or contain background keeps the picture's aspect ratio, so its drawn width also follows the box's height (queue 430 item 34d): the
          // stage's 1280 by 800 copy is drawn 1.07 times its width at 601 by 340, where the box is 856 px tall, not at the 565 px box width
          // the size is per layer ("cover, auto" when a second layer is a none); the picture's own layer is the first one
          const layerSize = (ps.backgroundSize || '').split(',')[0].trim();
          const fit = /^(cover|contain)$/.test(layerSize) ? layerSize : null;
          const boxH = pseudo && parseFloat(ps.height) > 0 ? parseFloat(ps.height) * bgZoom : box.height;
          bgs.push({ abs, drawnCss, bg: true, fit, boxH });
        }
      }
      for (const b of bgs) {
        const key = b.abs + '@' + (b.fit ? `${b.fit}:${b.drawnCss.toFixed(2)}x${b.boxH.toFixed(2)}` : b.drawnCss);
        if (seenBg.has(key)) continue;
        seenBg.add(key);
        let fileW = 0, fileH = 0;
        try {
          const bmp = await createImageBitmap(await (await fetch(b.abs)).blob());
          fileW = bmp.width;
          fileH = bmp.height;
          bmp.close();
        } catch (e) { out.push({ src: b.abs.replace(location.origin + '/', ''), skipped: true }); continue; }
        // a cover picture is scaled by the larger of its box's two ratios, a contain picture by the smaller: its drawn width follows that scale
        const scale = b.fit === 'cover' ? Math.max(b.drawnCss / fileW, b.boxH / fileH) : b.fit === 'contain' ? Math.min(b.drawnCss / fileW, b.boxH / fileH) : 1;
        const drawn = b.fit ? fileW * scale : b.drawnCss;
        const drawnDevice = Math.round(drawn * window.devicePixelRatio);
        out.push({ src: b.abs.replace(location.origin + '/', ''), fileW, drawnDevice, ratio: +(fileW / (drawn * window.devicePixelRatio)).toFixed(2), bg: true });
      }
      for (const b of borders) {
        const key = b.abs + '@' + b.thick.toFixed(2) + '/' + b.slice;
        if (seenBorder.has(key)) continue;
        seenBorder.add(key);
        let fileW = 0;
        try {
          const bmp = await createImageBitmap(await (await fetch(b.abs)).blob());
          fileW = bmp.width;
          bmp.close();
        } catch (e) { out.push({ src: b.abs.replace(location.origin + '/', ''), skipped: true }); continue; }
        // the whole picture draws at fileW times the border's thickness over the slice; the ratio is file over drawn: slice over thickness
        out.push({ src: b.abs.replace(location.origin + '/', ''), fileW, drawnDevice: Math.round(fileW * b.thick / b.slice), ratio: +(b.slice / b.thick).toFixed(2), border: true });
      }
      return out;
    });
    const seen = new Map();
    for (const r of rows) {
      // one row per file: the worst ratio, so a file drawn small in one place and large in another is judged by its largest ratio
      const prev = seen.get(r.src);
      if (!prev || (r.ratio || 0) > (prev.ratio || 0)) seen.set(r.src, r);
    }
    const pictures = [...seen.values()];
    const accepted = (r) => ACCEPTED.some((a) => a.match.test(r.src));
    const over = pictures.filter((r) => !r.skipped && r.ratio > LIMIT && !accepted(r));
    // queue 427 item 3 (art lane, shared tooling): an accepted note is printed only beside the pictures it covers, each with its measured
    // ratio, so a note cannot outlive the picture it describes. The summary's count and the exit code are unchanged.
    const acceptedRows = pictures.filter((r) => !r.skipped && r.ratio > LIMIT && accepted(r));
    const skipped = pictures.filter((r) => r.skipped).length;
    flagged += over.length;
    console.log(`${id} at ${width} px, ${dpr}x: ${pictures.length - skipped} pictures measured, ${skipped} skipped, ${over.length} over ${LIMIT} times their drawn size, ${acceptedRows.length} accepted`);
    for (const r of over) console.log(`  OVER ${r.ratio}x  file ${r.fileW} px, drawn ${r.drawnDevice} device px  ${r.src}`);
    for (const r of acceptedRows) {
      const note = ACCEPTED.find((a) => a.match.test(r.src));
      console.log(`  ACCEPTED ${r.ratio}x  file ${r.fileW} px, drawn ${r.drawnDevice} device px  ${r.src}: ${note.reason}`);
    }
    // SHOW=all prints every measured picture (the ratio is file over drawn: under 1 is upscaled, over 1.5 is oversized)
    if (process.env.SHOW === 'all') for (const r of pictures) if (!r.skipped) console.log(`  ${r.ratio}x  file ${r.fileW} px, drawn ${r.drawnDevice} device px  ${r.src}${r.bg ? ' (background)' : ''}${r.border ? ' (border image)' : ''}`);
    await ctx.close();
  }
  await browser.close();
  server.close();
  process.exit(flagged ? 1 : 0);
});
