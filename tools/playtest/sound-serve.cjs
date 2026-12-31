// What the sound checks share: a server for the repo on a free port, a Chromium that lets audio start without a gesture, and the report.
//   run(async ({ browser, base, check }) => { ... check(ok, 'what was seen') })
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };

exports.run = (body) => {
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  server.listen(0, '127.0.0.1', async () => {
    const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    let failed = 0;
    const check = (ok, what) => {
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
      if (!ok) failed++;
    };
    try {
      await body({ browser, base: `http://127.0.0.1:${server.address().port}/`, check });
    } catch (e) {
      check(false, 'crashed: ' + e.message.split('\n')[0]);
    } finally {
      await browser.close();
      server.close();
    }
    console.log(failed ? `FAILED: ${failed}` : 'passed');
    process.exitCode = failed ? 1 : 0;
  });
};
