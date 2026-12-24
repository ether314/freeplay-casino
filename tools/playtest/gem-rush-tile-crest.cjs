// The Gem Rush lobby tiles' corner crest (art lane, round one hundred and two, item V102-E): the Gem Rush tile shows the gold crest
// (crest-gem.webp) and the Boost tile shows the copper crest (crest-gem-boost.webp), as the big-win card does. It reads each tile's
// computed ::before at 390 px, checks the two differ, and writes a crop of both tiles to the scratchpad when it is given a directory.
// Exit 0 when both tiles show their own crest.
//
// Usage (from the repo root): node tools/playtest/gem-rush-tile-crest.cjs [--shots=DIR]
const http = require('http');
const fs = require('fs');
const path = require('path');

let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const shotsArg = process.argv.find((a) => a.startsWith('--shots='));
const SHOTS = shotsArg ? shotsArg.slice(8) : null;

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let bad = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const GEM = '.art-machine:not(.art-boost):has(> img[src*="tile-gem-rush"])';
    const BOOST = '.art-machine.art-boost:has(> img[src*="tile-gem-rush"])';
    const read = async (sel) => page.evaluate((s) => {
      const art = document.querySelector('.tile ' + s);
      if (!art) return null;
      return { crest: getComputedStyle(art, '::before').backgroundImage };
    }, sel);
    // the lobby builds a tile's picture when the tile comes into view, so each grid tile is scrolled to before it is read (the shelves above link to the same games)
    await page.locator('a.tile[href="#/slots"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const gem = await read(GEM);
    await page.locator('a.tile[href="#/slotsboost"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const boost = await read(BOOST);
    // the tile crests are size-suffixed copies (crest-gem-128, -288, -320; crest-gem-boost-128, -288, -320); the gold check excludes the copper ones
    const ok = (t, want, not) => !!t && t.crest.includes(want) && !t.crest.includes(not);
    const gemOk = ok(gem, 'crest-gem-', 'crest-gem-boost');
    const boostOk = ok(boost, 'crest-gem-boost-', 'never-matches-this');
    if (!gemOk) bad++;
    if (!boostOk) bad++;
    console.log(`${gemOk ? 'ok  ' : 'FAIL'} the Gem Rush tile's corner crest is the gold crest (${gem ? gem.crest.slice(0, 90) : 'no tile'})`);
    console.log(`${boostOk ? 'ok  ' : 'FAIL'} the Boost tile's corner crest is the copper crest (${boost ? boost.crest.slice(0, 90) : 'no tile'})`);
    if (SHOTS && gem && boost) {
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.locator(GEM).scrollIntoViewIfNeeded();
      await page.locator(GEM).screenshot({ path: path.join(SHOTS, 'tile-slots-390.png') });
      await page.locator(BOOST).scrollIntoViewIfNeeded();
      await page.locator(BOOST).screenshot({ path: path.join(SHOTS, 'tile-slotsboost-390.png') });
    }
  } catch (e) {
    bad++;
    console.log(`FAIL the check ran to the end (${e.message.split('\n')[0]})`);
  } finally {
    await browser.close();
    server.close();
  }
  if (bad) { console.log(`\n${bad} case(s) show the wrong crest.`); process.exit(1); }
  console.log('\nBoth Gem Rush tiles show their own crest.');
});
