// Finds CSS 3D transforms that have been flattened by accident.
//
// An element with `transform-style: preserve-3d` is silently flattened to `flat` if it also has any of: a `filter`, an `opacity` below 1, an
// `overflow` other than visible, a `clip-path`, a `mask`, a `backdrop-filter`, a `mix-blend-mode` or `isolation: isolate`. The browser still reports
// `preserve-3d` in the computed style, so nothing looks wrong until a flipped card or coin shows the wrong face (a Coin Flip tails result showed the heads
// face, and matched Gem Pairs cards showed their backs, before this was checked for). This visits every route and lists any such element.
//
// Usage: node tools/assets/check-3d-flat.cjs [routeId ...]     (no ids: every route linked from the lobby)
// Exit code 1 if anything is found. It sees the state a page loads in; a rule that only applies after an action (a class added on a match, say) needs
// that action played first, so also read the CSS when adding a class to a 3D element. Needs Playwright with Chromium (npm i -g playwright).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const root = process.cwd();
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

function findFlattened() {
  const why = (cs) => {
    const reasons = [];
    if (cs.filter !== 'none') reasons.push('filter: ' + cs.filter);
    if (parseFloat(cs.opacity) < 1) reasons.push('opacity: ' + cs.opacity);
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') reasons.push('overflow: ' + cs.overflowX + '/' + cs.overflowY);
    if (cs.clipPath !== 'none') reasons.push('clip-path');
    if (cs.maskImage && cs.maskImage !== 'none') reasons.push('mask');
    if (cs.backdropFilter && cs.backdropFilter !== 'none') reasons.push('backdrop-filter');
    if (cs.mixBlendMode !== 'normal') reasons.push('mix-blend-mode: ' + cs.mixBlendMode);
    if (cs.isolation === 'isolate') reasons.push('isolation');
    return reasons;
  };
  const found = [];
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.transformStyle !== 'preserve-3d') continue;
    const reasons = why(cs);
    if (reasons.length) found.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''}  ${reasons.join(', ')}`);
  }
  return found;
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  let routes = process.argv.slice(2);
  if (!routes.length) {
    const page = await browser.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    routes = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href').slice(2)).filter(Boolean))]);
    await page.close();
  }
  let bad = 0;
  let with3d = 0;
  for (const id of routes) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    await page.goto(base + '#/' + id, { waitUntil: 'load' });
    await page.waitForTimeout(700);
    const count3d = await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => getComputedStyle(e).transformStyle === 'preserve-3d').length);
    if (count3d) with3d++;
    const found = await page.evaluate(findFlattened);
    for (const f of found) { bad++; console.log(`FLATTENED  #/${id}  ${f}`); }
    await page.close();
  }
  console.log(`${routes.length} routes checked, ${with3d} with preserve-3d elements, ${bad} flattened`);
  await browser.close();
  server.close();
  process.exit(bad ? 1 : 0);
});
