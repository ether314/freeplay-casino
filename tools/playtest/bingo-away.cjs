// Checks that Bingo's auto caller stops when a dialog opens or the tab is hidden (item casino-bingo-autocall). A dialog or a hidden tab
// must stop the caller before its next ball, and it must not start from behind a dialog. The check turns Auto call on, opens a
// modal-backdrop over the page, and waits two ball intervals: the ball count must not move and the button must read "Auto call" again.
// It then closes the dialog, starts again, and hides the tab (document.visibilityState reported as 'hidden'): the count must stop too.
// Serves the repo on a free port for the run only. Usage: node tools/playtest/bingo-away.cjs   (about 15 seconds)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const report = { errors: [] };
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    await page.goto(base + '#/bingo', { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    const result = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const count = () => Number(document.querySelector('.gs-score')?.textContent || -1);
      const autoBtn = () => [...document.querySelectorAll('button')].find((b) => /^(Auto call|Stop auto)$/.test(b.textContent.trim()));
      const out = {};
      // 1. a dialog is already open: Auto call must not start
      const dialog = document.createElement('div');
      dialog.className = 'modal-backdrop';
      document.body.appendChild(dialog);
      autoBtn().click();
      await wait(1500);
      out.startBehindDialog = { count: count(), label: autoBtn().textContent.trim() };
      dialog.remove();
      // 2. start, then a dialog opens mid-run: the caller must stop and call no more balls
      autoBtn().click();
      await wait(1300);
      const before = count();
      const dialog2 = document.createElement('div');
      dialog2.className = 'modal-backdrop';
      document.body.appendChild(dialog2);
      await wait(2600);
      out.dialogMidRun = { before, after: count(), label: autoBtn().textContent.trim() };
      dialog2.remove();
      // 3. start again, then the tab is hidden: the caller must stop
      autoBtn().click();
      await wait(1300);
      const hiddenBefore = count();
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      await wait(2600);
      out.hiddenMidRun = { before: hiddenBefore, after: count(), label: autoBtn().textContent.trim() };
      delete document.visibilityState;
      return out;
    });
    Object.assign(report, result);
    const stoppedOnDialog = (r) => r.before > 0 && r.after === r.before && r.label === 'Auto call';
    report.ok = result.startBehindDialog.count === 0 && result.startBehindDialog.label === 'Auto call'
      && stoppedOnDialog(result.dialogMidRun) && stoppedOnDialog(result.hiddenMidRun) && report.errors.length === 0;
    console.log(JSON.stringify(report, null, 1));
    if (!report.ok) process.exitCode = 1;
    await context.close();
  } catch (e) {
    console.log(JSON.stringify({ fatal: e.message, errors: report.errors }));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
});
