// Shared by the leave checks (stinger-leave, leave-quiet, slots-leave-quiet): a static server for the repo root on a free port,
// and a page that records every sfx call in window.__sfxLog (js/audio.js). Nothing is paid or posted; the sandbox serves the repo.
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };

function serve() {
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function newPage(browser, report) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  await context.addInitScript(() => { window.__sfxLog = []; });
  const page = await context.newPage();
  page.on('pageerror', (e) => report.errors.push(String(e.message)));
  return page;
}

// the sfx names logged after a moment: a left screen must add none of the listed names
const namesSince = (page, t) => page.evaluate((t0) => window.__sfxLog.filter((e) => e.t >= t0).map((e) => e.name), t);
const now = (page) => page.evaluate(() => performance.now());

module.exports = { serve, newPage, namesSince, now };
