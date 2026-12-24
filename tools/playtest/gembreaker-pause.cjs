// Gem Breaker pauses behind a dialog. The round keeps its ball and its lives while "Your numbers" (or any dialog) is over the page:
// the ball must not move and no life may be lost behind it. The check launches a round, waits until the ball is in flight, opens
// "Your numbers", and samples the play area and the lives for 1.5 s. The picture and the lives must stand still. It then closes the
// dialog and checks the ball moves again.
//
// Usage: node tools/playtest/gembreaker-pause.cjs     (run from the repo root; needs Playwright with Chromium; about ten seconds)
//        Exit 0 when the round holds still under the dialog and moves again after it closes. Exit 1 otherwise.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let ok = false;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    await page.goto(base + '#/gembreaker', { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Launch', exact: true }).first().waitFor();
    await page.waitForFunction(() => !document.querySelector('.gembreaker .btn-primary')?.disabled, null, { timeout: 20000 });

    const picture = () => page.evaluate(() => document.querySelector('.gs-canvas').toDataURL());
    const hud = () => page.evaluate(() => document.querySelector('.gs-hud').innerText);

    await page.getByRole('button', { name: 'Launch', exact: true }).first().click();
    await page.waitForTimeout(600);
    const flightA = await picture();
    await page.waitForTimeout(300);
    const flightB = await picture();
    if (flightA === flightB) throw new Error('the ball is not in flight before the dialog opens');

    const hudBefore = await hud();
    await page.getByRole('button', { name: 'Your numbers' }).first().click();
    await page.waitForSelector('.modal-backdrop');
    await page.waitForTimeout(300);
    const underA = await picture();
    const hudUnderA = await hud();
    await page.waitForTimeout(1500);
    const underB = await picture();
    const hudUnderB = await hud();
    console.log(`under the dialog: picture ${underA === underB ? 'still' : 'MOVED'}, lives and score ${hudUnderA === hudUnderB ? 'same' : 'CHANGED'}`);
    if (underA !== underB) throw new Error('the ball moved while a dialog was over the round');
    if (hudUnderA !== hudUnderB) throw new Error('the score or a life changed while a dialog was over the round');

    await page.getByRole('button', { name: 'Close', exact: true }).first().click();
    await page.waitForSelector('.modal-backdrop', { state: 'detached' });
    await page.waitForTimeout(1500);
    const afterClose = await picture();
    console.log(`after the dialog closes: picture ${afterClose !== underB ? 'moves again' : 'STILL'}`);
    if (afterClose === underB) throw new Error('the ball did not move again after the dialog closed');

    if (errors.length) throw new Error(`page errors: ${errors.slice(0, 2).join('; ')}`);
    ok = true;
    console.log('OK');
  } catch (e) {
    console.log(`FAIL: ${e.message}`);
  } finally {
    await browser.close();
    server.close();
    process.exit(ok ? 0 : 1);
  }
});
