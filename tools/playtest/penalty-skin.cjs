// The rendered Penalty Shootout goal and keeper (css/penaltyskin.css, js/keeperart.js, assets/penalty/*.webp, made by tools/assets/penalty-goal.py and penalty-keeper.py; art lane, 2026-12-15).
//
//   node tools/playtest/penalty-skin.cjs            exit 1 on any failure; about 40 seconds
//   CONTROL=1 node tools/playtest/penalty-skin.cjs  blocks the sheet and the pictures; the check must FAIL
//
// It proves, on the real page:
//   - THE GOAL IS TWO PICTURES (queue item 18): the net (.pen-net) paints goal-net-640.webp at 1x and goal-net-960.webp at 2x, and the frame, drawn over it by .pen-goal::before, paints
//     goal-frame-640.webp and goal-frame-960.webp (each came back 200, the other size was not fetched, and the old whole-goal picture is not fetched at all), the pictures have the box's
//     proportion (the box measures 1.558 : 1 on the page at 390 and 1280 px, and each picture within 1%), the frame is above the net and does not take a tap, and the zones still cover
//     the goal exactly.
//   - THE NET RIPPLES on a goal (the box's .goal-scored class): the net element runs penNetRipple for 0.55 s, is off its rest position part-way through and back at rest after, while the
//     frame never moves; a save has no ripple; reduced motion has none.
//   - THE BALL HAS A TRAIL in flight: its ::before holds three copies of the ball picture and plays penTrail for 0.48 s; its direction (--ux, --uy) is the other way from where the ball is
//     actually going, measured on the ball's own movement, for all six zones; it has faded out when the ball lands; it is not drawn under reduced motion; no sideways scroll at 320 px
//     while it shows.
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
    for (const [w, dpr, size1, size2] of [[390, 1, '640', '960'], [1280, 2, '960', '640']]) {
      const page = await open('penalty', w, dpr);
      await page.waitForSelector('.pen-goal');
      await page.waitForTimeout(1200);
      const info = await page.evaluate(() => {
        const g = document.querySelector('.pen-goal');
        const r = g.getBoundingClientRect();
        const net = getComputedStyle(document.querySelector('.pen-net'));
        const before = getComputedStyle(g, '::before');
        const z = document.querySelector('.pen-zones').getBoundingClientRect();
        return { w: r.width, h: r.height, netBg: net.backgroundImage, before: before.display, beforeBg: before.backgroundImage, beforeZ: before.zIndex, beforePe: before.pointerEvents, netZ: net.zIndex, zones: [z.width, z.height] };
      });
      const ratio = info.w / info.h;
      if (Math.abs(ratio - 1.558) > 0.016) fail(`${w}px: the goal box is ${ratio.toFixed(3)} : 1, the picture is 1.558 : 1`);
      else ok(`${w}px: the goal box is ${ratio.toFixed(3)} : 1`);
      for (const [layer, bg] of [['net', info.netBg], ['frame', info.beforeBg]]) {
        const file = `goal-${layer}-${size1}`, other = `goal-${layer}-${size2}`;
        if (!bg.includes(file + '.webp')) fail(`${w}px @${dpr}x: the ${layer} paints ${bg.slice(0, 120)}, expected ${file}.webp`);
        else ok(`${w}px @${dpr}x: the ${layer} paints ${file}.webp`);
        if (page.hits[`/assets/penalty/${file}.webp`] !== 200) fail(`${file}.webp did not load (${page.hits[`/assets/penalty/${file}.webp`]})`);
        if (page.hits[`/assets/penalty/${other}.webp`]) fail(`${other}.webp was fetched as well`);
        const size = await page.evaluate((u) => new Promise((res) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res(null); i.src = u; }), `/assets/penalty/${file}.webp`);
        if (!size || Math.abs(size[0] / size[1] - 1.558) > 0.016) fail(`${file}.webp is ${size && size.join('x')}, not 1.558 : 1`);
        else ok(`${file}.webp is ${size.join('x')}`);
      }
      if (Object.keys(page.hits).some((u) => /\/assets\/penalty\/goal-(640|960)\.webp/.test(u))) fail('the old whole-goal picture was fetched');
      if (info.before !== 'block' || info.beforeZ !== '1' || info.beforePe !== 'none') fail(`${w}px: the frame is not drawn over the net without taking taps (display ${info.before}, z-index ${info.beforeZ}, pointer-events ${info.beforePe})`);
      else ok(`${w}px: the frame is drawn over the net and takes no taps`);
      if (Math.abs(info.zones[0] - info.w) > 1 || Math.abs(info.zones[1] - info.h) > 1) fail(`${w}px: the zones (${info.zones.map(Math.round)}) do not cover the goal (${Math.round(info.w)}x${Math.round(info.h)})`);
      else ok(`${w}px: the six zones cover the goal exactly`);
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

    // the ball: the rendered football is the box's ::after picture (the trail is its ::before) and the drawn circle is hidden, and the box keeps its size (square, 11% of the goal)
    const ball = await page.evaluate(() => {
      const b = document.querySelector('.pen-ball');
      const r = b.getBoundingClientRect();
      const g = document.querySelector('.pen-goal').getBoundingClientRect();
      return { bg: getComputedStyle(b, '::after').backgroundImage, svg: getComputedStyle(b.querySelector('svg')).display, w: r.width, h: r.height, share: r.width / g.width };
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

    // ---- the ball's trail and the net's ripple, in real shots (queue item 18) --------------------------------------------------------------------------------------
    const ZONES = [['left', 'high'], ['centre', 'high'], ['right', 'high'], ['left', 'low'], ['centre', 'low'], ['right', 'low']]; // the game's zones run row by row, high first
    const waitIdle = (pg) => pg.waitForFunction(() => !document.querySelector('button.pen-zone').disabled, null, { timeout: 8000 }).catch(() => {});
    const ballCentre = (pg) => pg.evaluate(() => { const r = document.querySelector('.pen-ball').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const pg1 = await open('penalty', 320, 2);
    await pg1.waitForSelector('.pen-goal');
    await pg1.waitForTimeout(1200);
    let trailBad = 0, trailSeen = 0, wide = 0;
    for (let z = 0; z < 6; z++) {
      await waitIdle(pg1);
      await pg1.locator('button.pen-zone').nth(z).click();
      await pg1.waitForTimeout(170);
      const c1 = await ballCentre(pg1);
      const t = await pg1.evaluate(() => {
        const b = document.querySelector('.pen-ball'), cs = getComputedStyle(b, '::before');
        return { content: cs.content, anim: cs.animationName, dur: cs.animationDuration, bg: cs.backgroundImage, ux: parseFloat(cs.getPropertyValue('--ux')), uy: parseFloat(cs.getPropertyValue('--uy')), scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      await pg1.waitForTimeout(110);
      const c2 = await ballCentre(pg1);
      const mv = [c2[0] - c1[0], c2[1] - c1[1]], len = Math.hypot(mv[0], mv[1]) || 1;
      const [col, row] = ZONES[z];
      const what = `${row} ${col}`;
      if (t.content === 'none' || !/penTrail/.test(t.anim) || t.dur !== '0.48s' || (t.bg.match(/ball\.webp/g) || []).length !== 3) { trailBad++; fail(`${what}: no trail in flight (content ${t.content}, animation ${t.anim} ${t.dur}, ${(t.bg.match(/ball\.webp/g) || []).length} copies)`); continue; }
      trailSeen++;
      const cos = (mv[0] * t.ux + mv[1] * t.uy) / (len * Math.hypot(t.ux, t.uy));
      if (cos > -0.93) { trailBad++; fail(`${what}: the trail points (${t.ux}, ${t.uy}) but the ball moved (${mv.map((v) => v.toFixed(1))}): cosine ${cos.toFixed(2)}, expected below -0.93`); }
      if (t.scroll > 0) wide = Math.max(wide, t.scroll);
      await pg1.waitForTimeout(450);
      const after = await pg1.evaluate(() => { const cs = getComputedStyle(document.querySelector('.pen-ball'), '::before'); return { content: cs.content, display: cs.display, opacity: cs.opacity }; });
      // gone = no pseudo-element at all (the game restyled the ball after the landing) or faded to nothing
      if (after.content !== 'none' && after.display !== 'none' && Number(after.opacity) > 0.02) { trailBad++; fail(`${what}: the trail is still showing after the landing (opacity ${after.opacity})`); }
    }
    if (!trailBad) ok(`all six zones: three ball copies behind the ball for 0.48 s, pointing back along the real flight, gone at the landing`);
    if (wide) fail(`320 px: ${wide} px of sideways scroll while the trail shows`); else ok('320 px: no sideways scroll while the trail shows');
    // the net: shots until a goal and until a save; the ripple on one and not the other
    let goalSeen = false, saveSeen = false;
    for (let i = 0; i < 40 && !(goalSeen && saveSeen); i++) { // a save is about 23% of shots (the keeper picks a column of three, then stops 60 to 80%): 40 shots miss one about 3 times in 100,000
      await waitIdle(pg1);
      await pg1.locator('button.pen-zone').nth(i % 6).click();
      await pg1.waitForFunction(() => document.querySelector('.pen-banner.win, .pen-banner.lose'), null, { timeout: 5000 });
      await pg1.waitForTimeout(90);
      const r = await pg1.evaluate(() => {
        const scored = document.querySelector('.pen-goal').classList.contains('goal-scored');
        const net = document.querySelector('.pen-net'), cs = getComputedStyle(net);
        const fr = getComputedStyle(document.querySelector('.pen-goal'), '::before');
        return { scored, anim: cs.animationName, dur: cs.animationDuration, tf: cs.transform, frameTf: fr.transform };
      });
      if (r.scored && !goalSeen) {
        goalSeen = true;
        if (!/penNetRipple/.test(r.anim) || r.dur !== '0.55s') fail(`a goal: the net runs ${r.anim} ${r.dur}, expected penNetRipple 0.55s`);
        else if (r.tf === 'none' || /^matrix\(1, 0, 0, 1, 0, 0\)$/.test(r.tf)) fail(`a goal: the net is at rest ${r.tf} part-way through the ripple`);
        else ok(`a goal: the net ripples (${r.anim}, ${r.dur}, transform ${r.tf.slice(0, 40)} part-way)`);
        if (r.frameTf !== 'none') fail(`a goal: the frame moved (${r.frameTf})`); else ok('a goal: the frame stays still');
        await pg1.waitForTimeout(700);
        const rest = await pg1.evaluate(() => getComputedStyle(document.querySelector('.pen-net')).transform);
        if (rest !== 'none' && !/^matrix\(1, 0, 0, 1, 0, 0\)$/.test(rest)) fail(`a goal: the net did not settle (${rest})`); else ok('a goal: the net settles back to rest');
      }
      if (!r.scored && !saveSeen) {
        saveSeen = true;
        if (r.anim !== 'none') fail(`a save: the net runs ${r.anim}`); else ok('a save: no ripple');
      }
    }
    if (!goalSeen || !saveSeen) fail(`40 shots gave goal ${goalSeen} and save ${saveSeen}`);
    await pg1.context().close();
    // reduced motion: no trail, no ripple
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      if (CONTROL) await ctx.route(/penaltyskin\.css|assets\/penalty\//, (r) => r.abort());
      const pg = await ctx.newPage();
      await pg.goto(`http://localhost:${port}/#/penalty`);
      await pg.waitForSelector('.pen-goal');
      await pg.waitForTimeout(1200);
      let scored = false, trail = 'n/a', anim = 'n/a';
      for (let i = 0; i < 14 && !scored; i++) {
        await waitIdle(pg);
        await pg.locator('button.pen-zone').nth(i % 6).click();
        await pg.waitForFunction(() => document.querySelector('.pen-banner.win, .pen-banner.lose'), null, { timeout: 5000 });
        const r = await pg.evaluate(() => ({ scored: document.querySelector('.pen-goal').classList.contains('goal-scored'), trail: getComputedStyle(document.querySelector('.pen-ball'), '::before').display, anim: getComputedStyle(document.querySelector('.pen-net')).animationName }));
        scored = r.scored; trail = r.trail; anim = r.anim;
      }
      if (!scored) fail('reduced motion: no goal in 14 shots');
      else if (trail !== 'none' || anim !== 'none') fail(`reduced motion: trail display ${trail}, net animation ${anim}, expected none and none`);
      else ok('reduced motion: no trail and no ripple');
      await ctx.close();
    }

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
