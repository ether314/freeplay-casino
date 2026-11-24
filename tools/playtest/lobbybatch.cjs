// Runs the whole lobby in batches, so that each batch fits inside the ten-minute limit of one foreground call (item 175).
// The lobby's ids are read from its tiles, as tools/playtest/smoke.cjs reads them; batch N of M runs its slice through
// smoke.cjs with SMOKE_STRICT=1 and SMOKE_JOBS=12. A full lobby is M calls, one per batch, e.g.
//   node tools/playtest/lobbybatch.cjs 1 2     then     node tools/playtest/lobbybatch.cjs 2 2
// The progress of each batch goes to $OUT (default: a lobbybatch folder in the OS temp directory). Exits 1 when a route has an
// error, a route is missing from the batch's report, or the batch runs past its time limit (BATCH_TIMEOUT_S, default 560).
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const [batchArg, ofArg] = process.argv.slice(2);
const batch = Number(batchArg);
const of = Number(ofArg);
if (!(Number.isInteger(batch) && Number.isInteger(of) && of >= 1 && batch >= 1 && batch <= of)) {
  console.error('Usage: node tools/playtest/lobbybatch.cjs <batch> <of>   (for example 1 2, then 2 2)');
  process.exit(2);
}
const OUT = process.env.OUT || path.join(os.tmpdir(), 'lobbybatch');
const LIMIT_MS = Number(process.env.BATCH_TIMEOUT_S || 560) * 1000;
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let code = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile', { timeout: 15000 });
    const ids = await page.$$eval('a.tile', (els) => [...new Set(els.map((e) => (e.getAttribute('href') || '').replace(/^#\//, '')).filter(Boolean))]);
    await page.close();
    const size = Math.ceil(ids.length / of);
    const slice = ids.slice((batch - 1) * size, batch * size);
    console.log(`lobby: ${ids.length} routes in ${of} batches; batch ${batch} runs ${slice.length}`);
    fs.mkdirSync(OUT, { recursive: true });
    const progress = path.join(OUT, `batch-${batch}-of-${of}.jsonl`);
    fs.rmSync(progress, { force: true });
    const t0 = Date.now();
    const run = spawnSync(process.execPath, [path.join(__dirname, 'smoke.cjs')], {
      cwd: ROOT,
      env: { ...process.env, GAMES: slice.join(','), SMOKE_JOBS: '12', SMOKE_STRICT: '1', PROGRESS: progress },
      encoding: 'utf8',
      timeout: LIMIT_MS,
      maxBuffer: 64 * 1024 * 1024,
    });
    const secs = Math.round((Date.now() - t0) / 1000);
    if (run.error) {
      console.log(`batch ${batch}/${of}: stopped at the time limit after ${secs} s; ${progress} has the routes that finished`);
      code = 1;
    } else {
      let report = {};
      try { report = JSON.parse(run.stdout); } catch (e) { report = { fatal: 'could not read the smoke report' }; }
      const clean = slice.filter((id) => report[id] && report[id].errors === 'none');
      const bad = slice.filter((id) => !report[id] || report[id].errors !== 'none');
      console.log(`batch ${batch}/${of}: ${clean.length} of ${slice.length} routes clean in ${secs} s`);
      for (const id of bad) console.log(`  ${id}: ${report[id] ? String(report[id].errors).slice(0, 200) : 'missing from the report'}`);
      if (report.fatal) console.log(`  fatal: ${String(report.fatal).slice(0, 200)}`);
      code = bad.length || report.fatal ? 1 : 0;
    }
  } catch (e) {
    console.log(`fatal: ${e.message}`);
    code = 1;
  } finally {
    await browser.close();
    server.close();
    process.exitCode = code;
  }
});
