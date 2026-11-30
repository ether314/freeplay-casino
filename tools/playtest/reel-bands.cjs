// Checks that every Gem Rush reel picture is drawn from a file at least as large as it is drawn, at each height band and density (art lane,
// round one hundred and sixty-two, item ZF). It complements tools/playtest/reel-sharp.cjs (the widths 390, 768 and 1280 at 2x, with a looser bar):
// this one covers the 720, 800 and 900 px high bands at 2x, the 1280 by 720 band at 1x, and a 390 by 844 phone at 3x. The reel picture is an <img> with a srcset, so its naturalWidth is the size the candidate
// was meant for, not the file's pixel width: the file's width is read here by decoding the chosen file itself (currentSrc). A picture
// drawn from a smaller file is soft (a failure). A picture drawn at more than 1.5 times its file is reported (bytes, not sharpness).
// Headless, about a minute.
//
// Usage: node tools/playtest/reel-bands.cjs     (run from the repo root). Exit 0 when no reel picture is drawn from a smaller file.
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

const CONFIGS = [
  ['1280 by 720 at 2x', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 }],
  ['1280 by 800 at 2x', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }],
  ['1280 by 900 at 2x', { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }],
  ['1280 by 720 at 1x', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }],
  ['390 by 844 at 3x (a phone)', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true }],
];

const failures = [];
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    for (const [label, opts] of CONFIGS) {
      const ctx = await browser.newContext(opts);
      const page = await ctx.newPage();
      await page.goto(`${base}#/slots`, { waitUntil: 'load' });
      await page.waitForSelector('.machine-gem-rush .strip img', { timeout: 15000 });
      await page.waitForTimeout(1200);
      const files = await page.evaluate(async () => {
        const dpr = window.devicePixelRatio;
        const out = new Map();
        for (const img of document.querySelectorAll('.machine-gem-rush .strip img')) {
          const r = img.getBoundingClientRect();
          const src = img.currentSrc;
          if (!out.has(src)) out.set(src, { src, drawn: Math.round(r.width * dpr), count: 0 });
          out.get(src).count++;
        }
        const result = [];
        for (const f of out.values()) {
          const probe = new Image();
          probe.src = f.src;
          await probe.decode();
          result.push({ name: f.src.split('/').pop(), file: probe.naturalWidth, drawn: f.drawn, count: f.count });
        }
        return result;
      });
      console.log(`--- ${label}: ${files.length} distinct reel files`);
      for (const f of files) {
        // the file's width over the drawn width: under 0.95 the file is smaller than the picture is drawn (soft); over 1.5 it is bytes, not sharpness
        const ratio = f.file / f.drawn;
        const soft = ratio < 0.95;
        if (soft) failures.push(`${label} ${f.name}`);
        const note = soft ? 'SOFT (the file is smaller than the picture is drawn)' : ratio > 1.5 ? 'over 1.5 times (bytes, not sharpness)' : 'ok';
        console.log(`  ${f.name.padEnd(24)} file ${String(f.file).padStart(4)} px, drawn ${String(f.drawn).padStart(4)} device px, file is ${ratio.toFixed(2)} times the drawn size, x${f.count}: ${note}`);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.log(`FAIL: ${failures.length} reel file(s) drawn from a smaller file: ${failures.join('; ')}`); process.exit(1); }
  console.log('ok: no reel picture is drawn from a file smaller than its drawn size');
  process.exit(0);
});
