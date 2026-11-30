// The 3D drum textures against the reel they are drawn on (art lane, round one hundred and seventy-eight, items DQ and DR). For each drum
// route (Vault Rush 3D and Gem Rush 3D HD, both mounted by js/games/gem3d.js) at each viewport, this reads the symbol file the page actually
// fetched: `<name>-192.webp` and `<name>-288.webp` for a copy, or the 384 px file (no suffix). The texture is that size. It is compared with
// the reel's device width (the stage's device width over the five reels). A texture under 0.9 times its reel is soft and fails the check,
// unless it is a KNOWN_LIMITS entry, with its reason. A texture over 1.5 times is over-sized (bytes and memory, not sharpness): reported,
// not a failure. A drum that never fetches a symbol file fails, because a silent drum proves nothing. The flat SVG drum (gem3d) names no
// size in its URL, so its rows take the texture from the drum's band rule (bandOf, as sizeFor in js/games/gem3d.js) and say so.
//
// Each drum is also turned: mounted at 390 by 844 and 3x, then turned to 844 by 390 at 3x. The texture after the turn is the last symbol
// file fetched then, or the mount texture when the size band did not change. A turned drum must be at least 0.9 times its landscape reel.
//
// Usage: node tools/playtest/drum-textures.cjs            (exit 0 when no drum is soft outside KNOWN_LIMITS)
//        node tools/playtest/drum-textures.cjs --control  (sets the bar to 1.5 times: 10 of 12 drums are soft and exit 1 is the pass; the two
//                                                          over-sized drums are over-size, not soft, at that bar)
// Headless, a few minutes (one page at a time).
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..', '..');
const CONTROL = process.argv.includes('--control');
const BAR = CONTROL ? 1.5 : 0.9;
const OVER = 1.5;
// DRUM_ROUTES=vaultrush,gem3d runs a part of the list (two parts can run side by side: each prints its own totals)
const ROUTES = (process.env.DRUM_ROUTES || 'vaultrush,gemhd,gem3d,vaultboost').split(',').map((r) => r.trim()).filter(Boolean);
const VIEWPORTS = [
  [390, 844, 3], [844, 390, 3], [320, 568, 2], [768, 1024, 2], [1280, 800, 2], [1920, 1080, 2],
  [568, 320, 1], [1280, 800, 1], // the 1x screens were added in round 190 (item KW)
];
const SYMBOL_FILE = /symbols-3d\/webp\/[a-z]+(?:-(\d+))?\.webp$/;
const SVG_FILE = /assets\/symbols\/[a-z]+\.svg$/;
const LANDSCAPE_LIMIT = 'the landscape phone: the reel is 444 device px and its 384 px texture is 0.86 times it, under the 0.9 ratio. A true 444 px render of the same gem, upscaled from the 384 px render in the same environment, measures 43 dB against the lane\'s 39 dB bar (round one hundred and eighty, item EJ), so the sharpness is within the bar and the limit stands as a ratio only.';
// A soft drum that is known and accepted. Each names its reason; a new soft drum fails the check.
const KNOWN_LIMITS = {
  'vaultrush@844x390@3x': LANDSCAPE_LIMIT,
  'vaultboost@844x390@3x': 'the Vault Rush boost drum, the same 384 px sources and the same landscape reel: ' + LANDSCAPE_LIMIT,
  'rotate:vaultrush@844x390@3x': 'the same texture as the landscape limit, reached by turning a portrait phone: ' + LANDSCAPE_LIMIT,
  'rotate:vaultboost@844x390@3x': 'the same texture as the landscape limit, reached by turning a portrait phone (boost drum): ' + LANDSCAPE_LIMIT,
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  let soft = 0, known = 0, missing = 0, over = 0, drums = 0;

  // one verdict line: the texture the drum drew against its reel
  const report = (label, key, texture, reel, mixed) => {
    const ratio = texture / reel;
    let verdict = '';
    if (ratio < BAR) {
      if (!CONTROL && KNOWN_LIMITS[key]) { known++; verdict = '  KNOWN LIMIT'; }
      else { soft++; verdict = '  SOFT, FAIL'; }
    } else if (ratio > OVER) { over++; verdict = '  over-sized (bytes, not sharpness)'; }
    console.log(`${label}: reel ${Math.round(reel)} device px, texture ${texture} px (${ratio.toFixed(2)} times)${verdict}${mixed}`);
  };
  const stageOf = (page) => page.evaluate(() => {
    const el = document.querySelector('.scene3d');
    if (!el) return null;
    return { css: el.getBoundingClientRect().width, dpr: window.devicePixelRatio || 1 };
  });
  // the drum's band rule (sizeFor in js/games/gem3d.js): a flat SVG symbol names no size in its URL, so its texture is this band
  const bandOf = (css, dpr) => {
    const reel = (css * dpr) / 5;
    return reel <= 200 ? 192 : reel <= 300 ? 288 : 384;
  };
  // records every symbol the drum assigns to an image (the drum's own loads, cache hits included: a flat SVG reloaded from the memory
  // cache makes no request, so a request listener alone would miss a re-pick)
  const INSTRUMENT = () => {
    window.__symbolLoads = [];
    const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, get() { return desc.get.call(this); }, set(v) { if (/symbols(-3d)?\//.test(String(v))) window.__symbolLoads.push({ t: performance.now(), v: String(v) }); desc.set.call(this, v); } });
  };
  const watch = async (page, fetched) => {
    await page.addInitScript(INSTRUMENT);
    page.on('request', (r) => {
      const m = SYMBOL_FILE.exec(r.url());
      if (m) fetched.push({ at: Date.now(), size: m[1] ? Number(m[1]) : 384 });
      else if (SVG_FILE.test(r.url())) fetched.push({ at: Date.now(), size: null });
    });
  };

  for (const route of ROUTES) {
    for (const [w, h, dpr] of VIEWPORTS) {
      const label = `${route} at ${w} by ${h}, ${dpr}x`;
      const key = `${route}@${w}x${h}@${dpr}x`;
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const fetched = [];
      await watch(page, fetched);
      await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
      await page.waitForSelector('.scene3d canvas', { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const stage = await stageOf(page);
      await page.close();
      drums++;
      if (!stage || !fetched.length) {
        missing++;
        console.log(`${label}: the drum did not mount or fetch a symbol file  FAIL`);
        continue;
      }
      const copies = fetched.filter((f) => f.size !== null);
      const texture = copies.length ? copies[0].size : bandOf(stage.css, stage.dpr);
      const mixed = !copies.length ? "  (flat SVG symbols: the drum's band rule)" : copies.some((f) => f.size !== texture) ? '  (mixed sizes fetched)' : '';
      report(`${label}: stage ${Math.round(stage.css)} CSS px`, key, texture, (stage.css * stage.dpr) / 5, mixed);
    }

    // turned: portrait at mount, then landscape, on the same page
    const label = `${route} turned from 390 by 844 to 844 by 390, 3x`;
    const key = `rotate:${route}@844x390@3x`;
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
    const fetched = [];
    await watch(page, fetched);
    await page.goto(`${base}#/${route}`, { waitUntil: 'load' });
    await page.waitForSelector('.scene3d canvas', { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const portrait = await stageOf(page);
    const mountSize = fetched.find((f) => f.size !== null)?.size ?? (portrait ? bandOf(portrait.css, portrait.dpr) : null);
    const cut = Date.now();
    const cutPerf = await page.evaluate(() => performance.now());
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(2500);
    const stage = await stageOf(page);
    const after = fetched.filter((f) => f.at > cut);
    const loads = await page.evaluate((t) => window.__symbolLoads.filter((e) => e.t > t).length, cutPerf);
    await page.close();
    drums++;
    if (!stage || mountSize === null) {
      missing++;
      console.log(`${label}: the drum did not mount or fetch a symbol file  FAIL`);
      continue;
    }
    const copiesAfter = after.filter((f) => f.size !== null);
    const repicked = after.length > 0 || loads > 0;
    const texture = copiesAfter.length ? copiesAfter[copiesAfter.length - 1].size : repicked ? bandOf(stage.css, stage.dpr) : mountSize;
    const mixed = repicked ? `  (texture re-picked after the turn: ${mountSize} px before)` : '  (no new texture after the turn)';
    report(`${label}: stage ${Math.round(stage.css)} CSS px`, key, texture, (stage.css * stage.dpr) / 5, mixed);

    // resized: a desktop window moves through two sizes on one page (1280 by 800 at 2x, then 1920 by 1080, then 1024 by 768). The texture
    // after each step is read from the drum's own loads (a webp copy's size in its name; a flat SVG takes the band), and a page error fails.
    {
      const page2 = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const errors2 = [];
      page2.on('pageerror', (e) => errors2.push(e.message));
      await watch(page2, []);
      await page2.goto(`${base}#/${route}`, { waitUntil: 'load' });
      await page2.waitForSelector('.scene3d canvas', { timeout: 30000 }).catch(() => {});
      await page2.waitForTimeout(1500);
      const stage2 = await stageOf(page2);
      if (!stage2) {
        missing++;
        console.log(`${route} resized: the drum did not mount  FAIL`);
      } else {
        let texture2 = bandOf(stage2.css, stage2.dpr);
        for (const [w, h, dpr] of [[1920, 1080, 2], [1024, 768, 2]]) {
          const label2 = `${route} resized to ${w} by ${h}, ${dpr}x`;
          const key2 = `resize:${route}@${w}x${h}@${dpr}x`;
          const cutPerf2 = await page2.evaluate(() => performance.now());
          await page2.setViewportSize({ width: w, height: h });
          await page2.waitForTimeout(2500);
          const stage3 = await stageOf(page2);
          const loads2 = await page2.evaluate((t) => window.__symbolLoads.filter((e) => e.t > t).map((e) => e.v), cutPerf2);
          drums++;
          if (!stage3) { missing++; console.log(`${label2}: the drum did not mount  FAIL`); continue; }
          const sizes2 = loads2.map((v) => (/-(\d+)\.webp$/.exec(v) ? Number(/-(\d+)\.webp$/.exec(v)[1]) : /\.webp$/.test(v) ? 384 : null)).filter((s) => s !== null);
          const tex2 = sizes2.length ? sizes2[sizes2.length - 1] : loads2.length ? bandOf(stage3.css, stage3.dpr) : texture2;
          const mixed2 = loads2.length ? `  (texture re-picked: ${texture2} px before)` : '  (no new texture)';
          report(`${label2}: stage ${Math.round(stage3.css)} CSS px`, key2, tex2, (stage3.css * stage3.dpr) / 5, mixed2);
          texture2 = tex2;
        }
        if (errors2.length) { soft++; console.log(`${route} resized: page errors ${errors2.join(' | ')}  FAIL`); }
      }
      await page2.close();
    }
  }

  console.log(`\n${drums} drum checks: ${soft} soft (fail), ${known} known limit, ${missing} did not mount, ${over} over-sized. Bar ${BAR} times${CONTROL ? ' (control)' : ''}.`);
  if (Object.keys(KNOWN_LIMITS).length) console.log(`known limits: ${Object.keys(KNOWN_LIMITS).join(', ')}`);
  await browser.close();
  server.close();
  process.exit(soft || missing ? 1 : 0);
});
