// Repeats the three-crown line win that section 8 of gem-rush-machine.cjs checks, RUNS times (5 by default) in one page,
// and reads the cells that do not pay: they dim to 0.7 during a win. It prints each reading and exits 1 if a run reads no
// cell at 0.7. Round-thirty-two item BA: the dim check read "0 dimmed" in some runs, and this finds how often and what it saw.
// Run from the repo root: node tools/playtest/dim-repeat.cjs   (RUNS=10 for more)
const http = require('http');
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = process.cwd();
const RUNS = Number(process.env.RUNS || 5);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  let failed = 0;
  try {
    await page.goto(base + '#/slots', { waitUntil: 'load' });
    await page.waitForSelector('.machine-gem-rush .btn-spin', { timeout: 15000 });
    await page.waitForTimeout(800);
    for (let run = 1; run <= RUNS; run++) {
      await page.waitForFunction(() => { const b = document.querySelector('.btn-spin'); return !!b && !b.disabled; }, null, { timeout: 15000 }).catch(() => {});
      await page.evaluate(async () => {
        const m = await import('/js/games/slots-math.js');
        const s = [0, 1, 2].map((r) => { for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'crown') return k; return -1; });
        const queue = [...s, 0, 0];
        const orig = crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
        document.querySelector('.btn-spin')?.click();
      });
      const t0 = Date.now();
      await page.waitForFunction(() => !!document.querySelector('.machine-gem-rush .cabinet.winning .strip img.win'), null, { timeout: 8000 }).catch(() => {});
      const settledMs = await page.waitForFunction(() => [...document.querySelectorAll('.machine-gem-rush .cabinet.winning .strip img:not(.win)')].some((i) => getComputedStyle(i).opacity === '0.7'), null, { timeout: 4000 }).then(() => Date.now() - t0).catch(() => null);
      const read = await page.$$eval('.machine-gem-rush .cabinet.winning .strip img:not(.win)', (els) => els.map((e) => getComputedStyle(e).opacity));
      const dimmed = read.filter((o) => o === '0.7').length;
      const ok = dimmed > 0;
      if (!ok) failed++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} run ${run}: ${dimmed} of ${read.length} non-paying cells at 0.7; values ${JSON.stringify([...new Set(read)])}; 0.7 seen ${settledMs ?? 'never'} ms after the click (the spin takes about 3 s of that)`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `${failed} of ${RUNS} runs read no cell at 0.7.` : `All ${RUNS} runs dimmed the non-paying cells.`);
  process.exitCode = failed ? 1 : 0;
});
