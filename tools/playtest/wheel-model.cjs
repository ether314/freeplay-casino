// The Roulette wheel modeled in Blender (tools/assets/roulette-model.py): on #/roulette and #/rouletteboost the 3D wheel appears with no error, its
// own files (the shape, the rotor picture, the studio map) come back 200 and weigh under 100 KB together; and a shape file whose numbers do not
// match the game's order (served altered) leaves the flat wheel in place instead of showing wrong numbers under the ball. Exits 1 on any finding.
// (art lane, 2026-12-22)
//   node tools/playtest/wheel-model.cjs
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');

const ROOT = path.resolve(__dirname, '../..');
const OWN = ['assets/roulette/wheel.json', 'assets/roulette/wheel-rotor.webp', 'assets/roulette/wheel-studio.webp'];
const LIMIT = 100 * 1024;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => {
    if (e) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' });
    s.end(d);
  });
});

srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const url = (route) => `http://127.0.0.1:${srv.address().port}/#/${route}`;
  let bad = 0;
  const fail = (m) => { bad++; console.log(m); };
  const webgl = await (async () => {
    const p = await b.newPage();
    const ok = await p.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
    await p.close();
    return ok;
  })();
  if (!webgl) {
    console.log('RESULT wheel-model: 1 finding (no WebGL in this browser, so nothing was checked)');
    await b.close(); srv.close(); process.exit(1);
  }
  for (const route of ['roulette', 'rouletteboost']) {
    const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errs = [];
    const size = {};
    page.on('pageerror', (e) => errs.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    page.on('response', (r) => {
      const hit = OWN.find((f) => r.url().endsWith('/' + f));
      if (hit) size[hit] = r.status() === 200 ? fs.statSync(path.join(ROOT, hit)).size : -r.status();
    });
    await page.goto(url(route));
    await page.waitForSelector('.wheel-wrap.is3d canvas', { timeout: 60000 }).catch(() => fail(`${route}: the 3D wheel never appeared`));
    await page.waitForTimeout(500);
    for (const f of OWN) if (!(size[f] > 0)) fail(`${route}: ${f} was not served (${size[f] ?? 'not asked for'})`);
    const total = OWN.reduce((a, f) => a + Math.max(0, size[f] || 0), 0);
    if (total > LIMIT) fail(`${route}: the wheel's own files are ${total} bytes, over ${LIMIT}`);
    else console.log(`${route}: the 3D wheel is up, its own files ${total} bytes`);
    if (errs.length) fail(`${route}: ${errs[0]}`);
    await page.close();
  }
  // the control: the same shape with two numbers swapped must be refused
  const page = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.route('**/assets/roulette/wheel.json', (route) => {
    const shape = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/roulette/wheel.json'), 'utf8'));
    [shape.order[1], shape.order[2]] = [shape.order[2], shape.order[1]];
    route.fulfill({ contentType: 'application/json', body: JSON.stringify(shape) });
  });
  await page.goto(url('roulette'));
  await page.waitForTimeout(6000);
  if (await page.$('.wheel-wrap.is3d')) fail('control: a shape with the wrong order was accepted');
  else if (!errs.some((e) => e.includes('does not match the game wheel'))) fail(`control: the flat wheel stayed but not for the order (${errs[0] || 'no error logged'})`);
  else if (!(await page.$('.wheel-wrap svg.wheel'))) fail('control: no flat wheel on the page');
  else console.log('control: a shape with the wrong order is refused and the flat wheel stays');
  console.log(`RESULT wheel-model: ${bad} findings`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
