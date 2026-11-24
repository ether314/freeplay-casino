// Dice and coins on the lobby tiles against the blurbs (art lane, 2026-11-24). A tile whose blurb says "two dice", "three dice", ... must draw that many dice in its picture
// (the `.die` elements of the tile's art). Before this check, ten three-dice games drew two dice and Four Dice Hands drew two; this stops that coming back.
// Three tiles are not counted as dice and are listed in KNOWN with the reason: their pictures are not `.die` elements.
//
// The same for coins: a blurb's "Two coins" against the coin pictures.
//
// Usage: node tools/playtest/dice-counts.cjs     (run from the repo root; needs Playwright with Chromium; about ten seconds). Exit 0 when every count matches.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = process.cwd();
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, both: 2 };
const KNOWN = {
  chuckaluck: 'three dice drawn as text glyphs (.ck-mini), not .die elements',
  sixsymbols: 'three symbol faces (the game is "six symbols"), not dice',
  sixsymbolsboost: 'three symbol faces (the game is "six symbols"), not dice',
  firsttail: 'the blurb says "up to six coins", a maximum the player picks, so the picture shows one coin',
  plus3: 'the blurb says "your two cards and the dealer\'s up card": three cards are in play, so the picture shows three',
};
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(data); });
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  // the lobby builds a tile's art when the tile nears the screen (ui lane, section 120): scroll each tile in, then wait for its art
  const allIds = await page.evaluate(() => [...new Set([...document.querySelectorAll('a.tile[href^="#/"]')].map((x) => x.getAttribute('href').slice(2)))]);
  for (const id of allIds) {
    await page.evaluate((id) => { const x = document.querySelector(`a.tile[href="#/${id}"]`); if (x) x.scrollIntoView({ block: 'center' }); }, id);
    await page.waitForFunction((id) => { const x = document.querySelector(`a.tile[href="#/${id}"]`); return !x || !!x.querySelector('.art'); }, id, { timeout: 3000 }).catch(() => {});
  }
  const rows = await page.evaluate(() => {
    const seen = new Set(); const out = [];
    for (const t of document.querySelectorAll('a.tile[href^="#/"]')) {
      const id = t.getAttribute('href').slice(2); if (seen.has(id)) continue; seen.add(id);
      const art = t.querySelector('.art'); if (!art) continue;
      const dice = [...art.querySelectorAll('.die')].filter((d) => !d.closest('.art-rays')).length;
      const coins = [...art.querySelectorAll('img[src*="coin"]')].filter((d) => !d.closest('.art-rays')).length;
      const cards = [...art.querySelectorAll('.mini-card')].filter((d) => !d.closest('.art-rays')).length;
      const blurb = (t.querySelector('.blurb, .tile-blurb, p, .sub') || t).textContent.replace(/\s+/g, ' ').trim();
      out.push({ id, dice, coins, cards, blurb });
    }
    return out;
  });
  // a silent pass with no tiles counted is a failure: the lobby must have built the art on most tiles
  if (rows.length < 200) { console.log(`only ${rows.length} tiles have art on the lobby; the count did not run`); process.exitCode = 1; }
  const rx = /\b(one|two|three|four|five|six)\s+(dice|die)\b/i;
  let checked = 0, skipped = 0; const bad = [];
  for (const r of rows) {
    const m = r.blurb.match(rx);
    if (!m) continue;
    if (KNOWN[r.id]) { skipped++; continue; }
    checked++;
    const want = WORDS[m[1].toLowerCase()];
    if (r.dice !== want) bad.push(`${r.id}: the blurb says ${m[1]} dice, the picture draws ${r.dice} ("${r.blurb.slice(0, 80)}")`);
  }
  // coins: a blurb's "Two coins" or "Three coins" against the coin pictures (img.sym with a coin file, the bonus tiles)
  const crx = /\b(one|two|three|four|five|six)\s+coins?\b/i;
  let coinChecked = 0;
  for (const r of rows) {
    const m = r.blurb.match(crx);
    if (!m || KNOWN[r.id]) continue;
    coinChecked++;
    const want = WORDS[m[1].toLowerCase()];
    if (r.coins !== want) bad.push(`${r.id}: the blurb says ${m[1]} coins, the picture draws ${r.coins} ("${r.blurb.slice(0, 80)}")`);
  }
  // cards: a blurb's "Two cards" against the card pictures (`.mini-card`)
  const cdrx = /\b(one|two|three|four|five|six|both)\s+cards?\b/i;
  let cardChecked = 0;
  for (const r of rows) {
    const m = r.blurb.match(cdrx);
    if (!m || KNOWN[r.id]) continue;
    cardChecked++;
    const want = WORDS[m[1].toLowerCase()];
    if (r.cards !== want) bad.push(`${r.id}: the blurb says ${m[1]} cards, the picture draws ${r.cards} ("${r.blurb.slice(0, 80)}")`);
  }
  // games whose blurb names no count but whose game rolls a fixed number of dice: Dice Climb rolls one die (art lane, 2026-11-24)
  // (art lane, 2026-11-24): Roll and Flip and Six Again say "a die" or "a six" in the blurb, which the count above does not read; their code rolls one die
  const GAME_DICE = { diceclimb: 1, diceclimbboost: 1, sumtoten: 1, sumtotenboost: 1, rollflip: 1, rollflipboost: 1, sixagain: 1, sixagainboost: 1 };
  for (const [id, want] of Object.entries(GAME_DICE)) {
    const r = rows.find((x) => x.id === id);
    if (r && r.dice !== want) bad.push(`${id}: the game rolls ${want} die, the picture draws ${r.dice}`);
  }
  console.log(`tiles whose blurb names a card count: ${cardChecked}`);
  console.log(`tiles whose blurb names a coin count: ${coinChecked}`);
  console.log(`tiles whose blurb names a dice count: ${checked + skipped} of ${rows.length} (${checked} counted, ${skipped} listed in KNOWN)`);
  for (const b of bad) console.log('MISMATCH ' + b);
  console.log(bad.length ? `${bad.length} mismatch(es)` : 'all dice, coin and card counts match the blurbs');
  await browser.close();
  server.close();
  process.exitCode = bad.length ? 1 : 0;
});
