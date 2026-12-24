// Gem Breaker pauses behind a dialog and behind a hidden tab. The round keeps its ball and its lives while "Your numbers" (or any dialog)
// is over the page, or while the tab is hidden: the ball must not move and no life may be lost behind it. The check launches a round,
// waits until the ball is in flight, opens "Your numbers", and samples the play area and the lives. The picture and the lives must stand
// still. It then closes the dialog and checks the ball waits its short beat (still at about 300 ms) and moves again after it (about 1.3 s).
// Last, it hides the tab (document.hidden stubbed to true) and checks the round stands still, then that it moves again once the tab shows.
//
// Usage: node tools/playtest/gembreaker-pause.cjs     (run from the repo root; needs Playwright with Chromium; about ten seconds)
//        Exit 0 when the round holds still under the dialog and the hidden tab, and waits its beat before it moves again. Exit 1 otherwise.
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

    // The beat: after the dialog closes the ball waits about 700 ms before it moves. Sample inside the beat, then after it.
    await page.getByRole('button', { name: 'Close', exact: true }).first().click();
    await page.waitForSelector('.modal-backdrop', { state: 'detached' });
    await page.waitForTimeout(300);
    const beatA = await picture();
    if (beatA !== underB) throw new Error('the ball moved during the beat after the dialog closed');
    await page.waitForTimeout(1000);
    const afterClose = await picture();
    console.log(`after the dialog closes: beat ${beatA === underB ? 'holds' : 'MOVED EARLY'}, picture ${afterClose !== underB ? 'moves again' : 'STILL'}`);
    if (afterClose === underB) throw new Error('the ball did not move again after the dialog closed');

    // A life lost during the play above parks the ball with Launch enabled: relaunch it, so the hidden-tab case has a ball in flight.
    const relaunchIfParked = async () => {
      const btn = page.getByRole('button', { name: 'Launch', exact: true }).first();
      if (await btn.isEnabled()) await btn.click();
    };

    // The hidden tab: stub document.hidden, the round must stand still, then move again once the tab shows.
    await relaunchIfParked();
    await page.waitForTimeout(300);
    const hiddenStart = await hud();
    await page.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }));
    await page.waitForTimeout(300);
    const hiddenA = await picture();
    await page.waitForTimeout(1000);
    const hiddenB = await picture();
    const hudHidden = await hud();
    console.log(`hidden tab: picture ${hiddenA === hiddenB ? 'still' : 'MOVED'}, lives and score ${hudHidden === hiddenStart ? 'same' : 'CHANGED'}`);
    if (hiddenA !== hiddenB) throw new Error('the ball moved while the tab was hidden');
    if (hudHidden !== hiddenStart) throw new Error('the score or a life changed while the tab was hidden');

    await page.evaluate(() => { delete document.hidden; });
    await page.waitForTimeout(300);
    const shownA = await picture();
    if (shownA !== hiddenB) throw new Error('the ball moved during the beat after the tab showed again');
    await relaunchIfParked();
    await page.waitForTimeout(1000);
    const shownB = await picture();
    console.log(`tab shown again: beat ${shownA === hiddenB ? 'holds' : 'MOVED EARLY'}, picture ${shownB !== hiddenB ? 'moves again' : 'STILL'}`);
    if (shownB === hiddenB) throw new Error('the ball did not move again after the tab showed');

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
