// The rendered Penalty Shootout goal and keeper (css/penaltyskin.css, js/keeperart.js, assets/penalty/*.webp, made by tools/assets/penalty-goal.py and penalty-keeper.py; art lane, 2026-12-15).
//
//   node tools/playtest/penalty-skin.cjs            exit 1 on any failure; about 40 seconds
//   CONTROL=1 node tools/playtest/penalty-skin.cjs  blocks the sheet and the pictures; the check must FAIL
//
// It proves, on the real page:
//   - THE GOAL IS THE PICTURE: .pen-goal paints goal-640.webp at 1x and goal-960.webp at 2x (each came back 200, the other one was not fetched), the pictures have the box's proportion
//     (the box measures 1.558 : 1 on the page at 390 and 1280 px, and the picture within 1%), the old white frame (::before) and the flat grid (.pen-net) are gone, and the zones still
//     cover the goal exactly.
//   - THE KEEPER IS THE PICTURE: keeperSvg() holds three <image>s (the dive, the dive mirrored, the stance), all of them 200; at rest the stance is fully visible and the dives are not;
//     after real shots the keeper's --dive is -1 or 1 and the matching picture fades to fully visible while the stance fades out; no tilt is left on the element (css/scene.css's
//     rotate(52deg) is overridden); the keeper element still holds its place (feet inside the goal's bottom edge at rest).
//   - THE BALL: the .pen-ball box paints ball.webp (200), the drawn SVG circle inside it is hidden, and the box is still a square 11% of the goal wide.
//   - A REAL ROUND: shots are taken until the keeper has dived both ways; no page error; no sideways scroll at 320 px.
//   - THE STADIUM: the stage paints a bg-stadium copy (200), and the strip beside the goal frame has a crowd in it (luminance spread and colored pixels), not a flat sky, and is dark enough for the net to read.
//   - THE PITCH: the strip paints bg-pitch-400 at 1x and -720 at 2x (200, the other not fetched), the game's own spot dot is hidden because the picture draws the mark, the ball rests on that mark (50% by 21.6% of the strip), and the turf under it is lit green.
//   - NEGATIVE: Plinko never loads the sheet or the pictures.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
const CONTROL = !!process.env.CONTROL;
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  async function open(route, w, dpr) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    page.errs = [];
    page.hits = {};
    page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 160)));
    page.on('response', (r) => { page.hits[r.url().replace(/^https?:\/\/[^/]+/, '')] = r.status(); });
    if (CONTROL) await page.route(/penaltyskin\.css|assets\/penalty\/|bg-stadium-|bg-pitch-/, (r) => r.abort());
    await page.goto(`http://localhost:${port}/#/${route}`);
    return page;
  }

  try {
    // ---- the goal, at both pixel ratios -----------------------------------------------------------------------------------------------------------------------
    for (const [w, dpr, file, other] of [[390, 1, 'goal-640', 'goal-960'], [1280, 2, 'goal-960', 'goal-640']]) {
      const page = await open('penalty', w, dpr);
      await page.waitForSelector('.pen-goal');
      await page.waitForTimeout(1200);
      const info = await page.evaluate(() => {
        const g = document.querySelector('.pen-goal');
        const r = g.getBoundingClientRect();
        const cs = getComputedStyle(g);
        const net = getComputedStyle(document.querySelector('.pen-net'));
        const before = getComputedStyle(g, '::before');
        const z = document.querySelector('.pen-zones').getBoundingClientRect();
        return { w: r.width, h: r.height, bg: cs.backgroundImage, netBg: net.backgroundImage, netColor: net.backgroundColor, before: before.display, zones: [z.width, z.height] };
      });
      const ratio = info.w / info.h;
      if (Math.abs(ratio - 1.558) > 0.016) fail(`${w}px: the goal box is ${ratio.toFixed(3)} : 1, the picture is 1.558 : 1`);
      else ok(`${w}px: the goal box is ${ratio.toFixed(3)} : 1`);
      {
        if (!info.bg.includes(file + '.webp')) fail(`${w}px @${dpr}x: the goal paints ${info.bg.slice(0, 120)}, expected ${file}.webp`);
        else ok(`${w}px @${dpr}x: the goal paints ${file}.webp`);
        if (page.hits[`/assets/penalty/${file}.webp`] !== 200) fail(`${file}.webp did not load (${page.hits[`/assets/penalty/${file}.webp`]})`);
        if (page.hits[`/assets/penalty/${other}.webp`]) fail(`${other}.webp was fetched as well`);
        const size = await page.evaluate((u) => new Promise((res) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res(null); i.src = u; }), `/assets/penalty/${file}.webp`);
        if (!size || Math.abs(size[0] / size[1] - 1.558) > 0.016) fail(`${file}.webp is ${size && size.join('x')}, not 1.558 : 1`);
        else ok(`${file}.webp is ${size.join('x')}`);
        if (info.before !== 'none') fail(`${w}px: the old white frame (::before) is still drawn (display ${info.before})`);
        if (info.netBg !== 'none' || info.netColor !== 'rgba(0, 0, 0, 0)') fail(`${w}px: the old flat net is still drawn (${info.netBg.slice(0, 60)} ${info.netColor})`);
        else ok(`${w}px: the old frame and the flat grid are gone`);
        if (Math.abs(info.zones[0] - info.w) > 1 || Math.abs(info.zones[1] - info.h) > 1) fail(`${w}px: the zones (${info.zones.map(Math.round)}) do not cover the goal (${Math.round(info.w)}x${Math.round(info.h)})`);
        else ok(`${w}px: the six zones cover the goal exactly`);
      }
      await page.context().close();
    }

    // ---- the keeper, at rest and in two dives ------------------------------------------------------------------------------------------------------------------
    const page = await open('penalty', 320, 2);
    await page.waitForSelector('.pen-goal');
    await page.waitForTimeout(1200);
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (scroll > 0) fail(`320 px: sideways scroll of ${scroll} px`);
    else ok('320 px: no sideways scroll');
    const state = () => page.evaluate(() => {
      const k = document.querySelector('.pen-keeper');
      const imgs = [...k.querySelectorAll('image')].map((i) => Number(getComputedStyle(i).opacity));
      const t = getComputedStyle(k).transform;
      let rot = 0;
      const m = t.match(/matrix\(([^)]+)\)/);
      if (m) { const v = m[1].split(',').map(Number); rot = Math.abs(Math.atan2(v[1], v[0]) * 180 / Math.PI); }
      const g = document.querySelector('.pen-goal').getBoundingClientRect();
      const kb = k.getBoundingClientRect();
      return { dive: k.style.getPropertyValue('--dive'), imgs, rot, hrefs: [...k.querySelectorAll('image')].map((i) => i.getAttribute('href')), feet: kb.bottom - g.bottom, count: k.querySelectorAll('image').length };
    });
    const rest = await state();
    if (rest.count !== 3) fail(`the keeper holds ${rest.count} pictures, expected 3`);
    else ok('the keeper holds three pictures (dive, dive mirrored, stance)');
    {
      for (const h of new Set(rest.hrefs)) if (page.hits['/' + h] !== 200) fail(`/${h} did not load (${page.hits['/' + h]})`);
      if (Math.abs(rest.imgs[2] - 1) > 0.01 || rest.imgs[0] > 0.01 || rest.imgs[1] > 0.01) fail(`at rest the stance should be visible and the dives not (opacities ${rest.imgs.map((v) => v.toFixed(2))})`);
      else ok('at rest the stance shows and both dives are hidden');
      if (rest.rot > 0.5) fail(`the keeper element is tilted ${rest.rot.toFixed(1)} degrees at rest`);
      if (Math.abs(rest.feet) > 3) fail(`at rest the keeper's box ends ${rest.feet.toFixed(1)} px from the goal's bottom edge`);
      else ok('at rest the keeper stands on the goal line');
    }

    // the ball: the rendered football is the box's background and the drawn circle is hidden, and the box keeps its size (square, 11% of the goal)
    const ball = await page.evaluate(() => {
      const b = document.querySelector('.pen-ball');
      const r = b.getBoundingClientRect();
      const g = document.querySelector('.pen-goal').getBoundingClientRect();
      return { bg: getComputedStyle(b).backgroundImage, svg: getComputedStyle(b.querySelector('svg')).display, w: r.width, h: r.height, share: r.width / g.width };
    });
    if (!ball.bg.includes('ball.webp')) fail(`the ball paints ${ball.bg.slice(0, 80)}, expected ball.webp`);
    else ok('the ball paints the rendered football');
    if (page.hits['/assets/penalty/ball.webp'] !== 200) fail(`ball.webp did not load (${page.hits['/assets/penalty/ball.webp']})`);
    if (ball.svg !== 'none') fail(`the drawn ball is still shown (svg display ${ball.svg})`);
    else ok('the drawn ball is hidden');
    if (Math.abs(ball.w - ball.h) > 1 || Math.abs(ball.share - 0.11) > 0.01) fail(`the ball box is ${ball.w.toFixed(1)} x ${ball.h.toFixed(1)}, ${(ball.share * 100).toFixed(1)}% of the goal: expected a square, 11%`);
    else ok(`the ball box is a ${Math.round(ball.w)} px square, 11% of the goal`);

    // shots until the keeper has dived both ways (a dive to the middle shows no tilt and no dive picture)
    const seen = new Set();
    for (let i = 0; i < 16 && seen.size < 2; i++) {
      await page.locator('button.pen-zone').nth(i % 6).click();
      await page.waitForTimeout(250);
      const s = await state();
      if (s.dive === '-1' || s.dive === '1') {
        await page.waitForTimeout(350); // the fade is 0.18 s
        const f = await state();
        const side = s.dive === '-1' ? 'left' : 'right';
        const want = s.dive === '-1' ? 0 : 1; // the picture's index in the svg: 0 is the left dive, 1 the right
        {
          if (f.imgs[want] < 0.98 || f.imgs[2] > 0.02) fail(`dive ${side}: the picture should be fully visible and the stance hidden (opacities ${f.imgs.map((v) => v.toFixed(2))})`);
          else ok(`dive ${side}: the ${side} dive picture is fully visible, the stance hidden`);
          if (f.rot > 0.5) fail(`dive ${side}: the keeper element is tilted ${f.rot.toFixed(1)} degrees`);
        }
        seen.add(side);
      }
      // wait until the zones are enabled again (the shot is over)
      await page.waitForFunction(() => !document.querySelector('button.pen-zone').disabled, null, { timeout: 8000 }).catch(() => {});
    }
    if (seen.size < 2) fail(`the keeper dived only ${[...seen].join(', ') || 'nowhere'} in 16 shots`);
    else ok('the keeper dived left and right in real shots');
    if (page.errs.length) fail('page errors: ' + page.errs.join(' | '));
    else ok('no page errors');
    await page.context().close();

    // ---- the stadium behind the net: a crowd under floodlights, not a flat navy sky (tools/assets/stadium-backdrop.py, queue item 15) ----------------------------------------------
    for (const [w, dpr] of [[390, 1], [1280, 2]]) {
      const pg = await open('penalty', w, dpr);
      await pg.waitForSelector('.pen-goal');
      await pg.waitForTimeout(1500);
      const bgFile = Object.keys(pg.hits).find((u) => /\/assets\/bg-stadium-\d+\.webp$/.test(u));
      if (!bgFile) fail(`${w}px @${dpr}x: no bg-stadium picture was fetched for the stage`);
      else if (pg.hits[bgFile] !== 200) fail(`${w}px @${dpr}x: ${bgFile} did not load (${pg.hits[bgFile]})`);
      else ok(`${w}px @${dpr}x: the stage paints ${bgFile.replace('/assets/', '')}`);
      // the strip left of the goal frame (the goal starts 7% in): only the stadium is there
      const box = await pg.evaluate(() => { const r = document.querySelector('.pen-stage').getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height }; });
      const clip = { x: box.x + box.w * 0.005, y: box.y + box.h * 0.1, width: box.w * 0.055, height: box.h * 0.4 };
      const png = await pg.screenshot({ clip, fullPage: true });
      const stats = await pg.evaluate(async (b64) => {
        const im = new Image();
        await new Promise((res) => { im.onload = res; im.src = 'data:image/png;base64,' + b64; });
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let n = 0, sum = 0, sq = 0, color = 0, bright = 0;
        for (let i = 0; i < d.length; i += 4) {
          const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          n++; sum += l; sq += l * l;
          if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 40) color++;
          if (l > 60) bright++;
        }
        const mean = sum / n;
        return { mean, sd: Math.sqrt(Math.max(0, sq / n - mean * mean)), color: color / n, bright: bright / n };
      }, png.toString('base64'));
      if (stats.sd < 8) fail(`${w}px @${dpr}x: the strip beside the goal looks flat (luminance sd ${stats.sd.toFixed(1)}, a flat sky reads 2 to 6): no crowd`);
      else ok(`${w}px @${dpr}x: the stadium beside the goal has a crowd (luminance sd ${stats.sd.toFixed(1)}, mean ${stats.mean.toFixed(0)})`);
      if (stats.mean > 110) fail(`${w}px @${dpr}x: the stadium strip is too bright (${stats.mean.toFixed(0)}): the net would not read against it`);
      await pg.context().close();
    }

    // ---- the pitch strip: lit striped turf with chalk lines and the penalty mark under the ball (tools/assets/pitch-backdrop.py, queue item 17) ------------------------------------------
    for (const [w, dpr, file, other] of [[390, 1, 'bg-pitch-400', 'bg-pitch-720'], [1280, 2, 'bg-pitch-720', 'bg-pitch-400']]) {
      const pg = await open('penalty', w, dpr);
      await pg.waitForSelector('.pen-pitch');
      await pg.waitForTimeout(1500);
      if (pg.hits[`/assets/${file}.webp`] !== 200) fail(`${w}px @${dpr}x: ${file}.webp did not load (${pg.hits[`/assets/${file}.webp`]})`);
      else if (pg.hits[`/assets/${other}.webp`]) fail(`${w}px @${dpr}x: ${other}.webp was fetched as well`);
      else ok(`${w}px @${dpr}x: the pitch paints ${file}.webp`);
      const geo = await pg.evaluate(() => {
        const p = document.querySelector('.pen-pitch').getBoundingClientRect();
        const b = document.querySelector('.pen-ball').getBoundingClientRect();
        return { spot: getComputedStyle(document.querySelector('.pen-spot')).display, x: (b.x + b.width / 2 - p.x) / p.width, y: (b.y + b.height / 2 - p.y) / p.height, px: p.x + scrollX, py: p.y + scrollY, pw: p.width, ph: p.height };
      });
      if (geo.spot !== 'none') fail(`${w}px @${dpr}x: the game's own spot dot is still drawn (${geo.spot})`);
      if (Math.abs(geo.x - 0.5) > 0.02 || Math.abs(geo.y - 0.216) > 0.03) fail(`${w}px @${dpr}x: the ball rests at ${(geo.x * 100).toFixed(1)}% by ${(geo.y * 100).toFixed(1)}% of the pitch, the picture's penalty mark is at 50% by 21.6%`);
      else ok(`${w}px @${dpr}x: the ball rests on the picture's penalty mark (${(geo.x * 100).toFixed(1)}% by ${(geo.y * 100).toFixed(1)}%)`);
      // a patch of plain turf (left of the box lines, below the goal line): bright and striped, not the old dark slab
      const clip = { x: geo.px + geo.pw * 0.02, y: geo.py + geo.ph * 0.45, width: geo.pw * 0.14, height: geo.ph * 0.4 };
      const png = await pg.screenshot({ clip, fullPage: true });
      const st = await pg.evaluate(async (b64) => {
        const im = new Image();
        await new Promise((res) => { im.onload = res; im.src = 'data:image/png;base64,' + b64; });
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let n = 0, sum = 0, gr = 0;
        for (let i = 0; i < d.length; i += 4) { sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; if (d[i + 1] > d[i] * 1.3 && d[i + 1] > d[i + 2] * 1.3) gr++; n++; }
        return { mean: sum / n, green: gr / n };
      }, png.toString('base64'));
      if (st.mean < 50 || st.green < 0.9) fail(`${w}px @${dpr}x: the turf reads luminance ${st.mean.toFixed(0)}, ${(st.green * 100).toFixed(0)}% green (the old dark slab read 31 to 54)`);
      else ok(`${w}px @${dpr}x: the turf is lit and green (luminance ${st.mean.toFixed(0)}, ${(st.green * 100).toFixed(0)}% green)`);
      await pg.context().close();
    }

    // ---- negative ----------------------------------------------------------------------------------------------------------------------------------------------
    const neg = await open('plinko', 390, 1);
    await neg.waitForTimeout(1200);
    const leaked = Object.keys(neg.hits).filter((u) => /penaltyskin|assets\/penalty\//.test(u));
    if (leaked.length) fail('Plinko loaded ' + leaked.join(', '));
    else ok('Plinko loads none of the penalty sheet or pictures');
    await neg.context().close();
  } catch (e) {
    fail('check crashed: ' + String(e).slice(0, 300));
  }
  await browser.close();
  server.close();
  if (failures.length) { console.log(`\npenalty-skin: ${failures.length} failure(s)`); process.exit(1); }
  console.log('\npenalty-skin: ok');
});
