// Plays one Keno round, one Lucky Numbers draw, and a Mines round each way (a mine, and a cash-out) on mines and minesboost, at a phone width, takes screens, and measures the text on the drawn numbers and the result lines.
// The text is measured against the pixels behind it: the element's own text is made transparent, its middle is screenshotted, and the average colour there is the background. A drawn number is
// reported with its contrast ratio (WCAG: 4.5:1 for text under 24 px, 3:1 for larger or bold 18.66 px and up). A mark with no letters (Mines' ◆ and ✸) is a graphic, held to 3:1 as the
// art audit holds letterless punctuation (WCAG 1.4.11). Digits are text. It fails a number under its threshold.
//
// Usage: node tools/playtest/draws-check.cjs [--out=DIR] [--width=390]     (the screens go to --out, default the system temp folder)
// Run it from the repo root. Needs Playwright with Chromium and ImageMagick (`convert`). About a minute.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const out = path.resolve(flag('out', path.join(os.tmpdir(), 'freeplay-draws')));
const width = +flag('width', 390);
// the unrevealed or open cells of a finished round or draw are inactive (disabled): WCAG 1.4.3 exempts text in an inactive component, so they are reported and not failed
const INACTIVE = new Set(['.lt-num:not(.on):not(.drawn)', '.mn-cell:not(.safe):not(.mine)']);

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

// WCAG relative luminance and contrast ratio of two sRGB colours
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const parseCss = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { rgb: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
  let failures = 0;
  const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };

  // the average colour of the middle of a box, from a screenshot of the box as it is
  async function middle(el, tmp, mode) {
    // every element in the box: a child glyph (the mines' ✸) has its own colour and would pull the average
    await el.evaluate((e) => { for (const x of [e, ...e.querySelectorAll('*')]) { x.dataset.prevColor = x.style.color; x.style.color = 'transparent'; } });
    const file = path.join(tmp, `bg-${Math.random().toString(36).slice(2)}.png`);
    if (mode === 'hidden') await el.evaluate((e) => { e.dataset.prevOpacity = e.style.opacity; e.style.opacity = '0'; });
    await el.screenshot({ path: file });
    if (mode === 'hidden') await el.evaluate((e) => { e.style.opacity = e.dataset.prevOpacity; });
    await el.evaluate((e) => { for (const x of [e, ...e.querySelectorAll('*')]) x.style.color = x.dataset.prevColor; });
    const txt = execFileSync('convert', [file, '-gravity', 'center', '-crop', '50%x50%+0+0', '+repage', '-resize', '1x1', 'txt:-'], { encoding: 'utf8' });
    const m = txt.match(/\(([\d.]+),([\d.]+),([\d.]+)/); // ImageMagick writes the average with decimals
    fs.unlinkSync(file);
    return m ? [+m[1], +m[2], +m[3]] : null;
  }
  // the background behind an element's text: its text is made transparent and the middle of the box is averaged
  const background = (el, tmp) => middle(el, tmp, 'text-hidden');

  // a picture piece (transparent text, painted by a background image) has no text colour to score: its own pixels are scored against the colour showing
  // round it (WCAG 1.4.11 compares a graphic with what is adjacent; what lies under an opaque piece is never seen). Painted pixels are those that change
  // when the piece is hidden; the rest of its box is the surround. The ratio reported is the one the best quarter of the painted pixels reach, so at
  // least a quarter of the piece stands 3:1 apart. A bomb darkened to a quarter of its brightness fails (tried 2026-12-24).
  async function picture(el, tmp) {
    const shot = async (name) => { const file = path.join(tmp, `${name}-${Math.random().toString(36).slice(2)}.png`); await el.screenshot({ path: file, animations: 'disabled' }); const txt = execFileSync('convert', [file, '-depth', '8', 'txt:-'], { encoding: 'utf8', maxBuffer: 1 << 26 }); fs.unlinkSync(file); return txt.split('\n').map((l) => l.match(/^\d+,\d+: \((\d+),(\d+),(\d+)/)).filter(Boolean).map((m) => [+m[1], +m[2], +m[3]]); };
    const on = await shot('on');
    await el.evaluate((e) => { e.dataset.prevVis = e.style.opacity; e.style.opacity = '0'; });
    const off = await shot('off');
    await el.evaluate((e) => { e.style.opacity = e.dataset.prevVis; });
    const mask = on.map((p, i) => !!off[i] && p.some((c, k) => Math.abs(c - off[i][k]) > 12));
    const painted = on.filter((p, i) => mask[i]);
    // adjacent: the unpainted pixels within 6 px (3 CSS px at the check's 2x) of a painted one
    const side = Math.round(Math.sqrt(on.length));
    const near = (i) => { const x = i % side, y = Math.floor(i / side); for (let dy = -6; dy <= 6; dy += 2) for (let dx = -6; dx <= 6; dx += 2) if (x + dx >= 0 && x + dx < side && mask[(y + dy) * side + x + dx]) return true; return false; };
    const around = on.filter((p, i) => !mask[i] && near(i));
    if (!painted.length || !around.length) return { ratio: 1, bg: [0, 0, 0] };
    const bg = [0, 1, 2].map((k) => around.reduce((s, q) => s + q[k], 0) / around.length);
    const rs = painted.map((p) => ratio(p, bg)).sort((a, b) => b - a);
    return { ratio: rs[Math.floor(rs.length / 4)], bg };
  }

  // every element matching `sel` on the page, measured: { label, text colour, background, ratio }
  async function measure(page, sel, tmp) {
    const rows = [];
    const els = await page.locator(sel).elementHandles();
    let covered = 0;
    const coverers = new Set();
    for (const el of els) {
      if (!(await el.isVisible())) continue;
      // a box that another element covers at its middle (a toast, an overlay) is not measured: its background is the cover. The box is centred first, so the sticky bars do not cover it by position
      const hidden = await el.evaluate((e) => { e.scrollIntoView({ block: 'center', inline: 'nearest' }); const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const ok = top && (top === e || e.contains(top)); return ok ? null : (top ? `${top.tagName.toLowerCase()}.${String(top.className).trim().split(/\s+/).join('.')}` : 'nothing'); });
      if (hidden) { covered++; coverers.add(hidden); continue; }
      const info = await el.evaluate((e) => { const s = getComputedStyle(e); return { text: s.color, size: parseFloat(s.fontSize), weight: +s.fontWeight, glyphs: (e.textContent || '').trim(), label: (e.textContent || '').trim() + ' ' + e.className }; });
      const fg0 = parseCss(info.text);
      if (fg0 && fg0.a === 0 && await el.evaluate((e) => getComputedStyle(e).backgroundImage !== 'none')) {
        const pic = await picture(el, tmp);
        rows.push({ label: info.label.trim().slice(0, 60), ratio: pic.ratio, need: 3, fg: 'picture', bg: pic.bg, size: 0, alpha: 1 });
        continue;
      }
      const bg = await background(el, tmp);
      if (!fg0 || !bg) continue;
      // a faded element (a disabled button is half transparent) shows its text and its background over the panel behind it
      const alpha = await el.evaluate((e) => { let a = 1; for (let x = e; x && x !== document.body; x = x.parentElement) a *= parseFloat(getComputedStyle(x).opacity); return a; });
      let fg = fg0.rgb;
      if (alpha < 0.999) {
        const under = await middle(el, tmp, 'hidden');
        if (under) fg = fg0.rgb.map((c, i) => alpha * c + (1 - alpha) * under[i]);
      }
      const large = info.size >= 24 || (info.weight >= 700 && info.size >= 18.66);
      const letters = /[A-Za-z0-9]/.test(info.glyphs); // the element's own text (digits are text), not its class names
      const need = large || !letters ? 3 : 4.5; // a mark with no letters is a graphic: 3:1
      rows.push({ label: info.label.trim().slice(0, 60), ratio: ratio(fg, bg), need, fg: fg.map(Math.round), bg, size: info.size, alpha: +alpha.toFixed(2) });
    }
    if (covered) console.log(`     ${sel}: ${covered} covered by another element, not measured (by ${[...coverers].slice(0, 3).join(', ')})`);
    return rows;
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'draws-'));
  const page = await ctx.newPage();

  // Keno: quick pick, then play; the screen mid-draw, then at the end
  await page.goto(base + '#/keno', { waitUntil: 'load' });
  await page.waitForSelector('.kn-cell');
  await page.getByRole('button', { name: 'Quick pick', exact: true }).click();
  await page.waitForTimeout(150);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.waitForFunction(() => document.querySelectorAll('.kn-ball').length >= 3, null, { timeout: 15000 }).catch(() => {}); // a few balls in: the draw is still running
  const midBalls = await page.locator('.kn-ball').count();
  await page.locator('.kn-screen').screenshot({ path: path.join(out, `keno-${width}-mid.png`) });
  await page.waitForFunction(() => document.querySelectorAll('.kn-ball').length >= 20, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(500);
  const drawn = await page.locator('.kn-cell.drawn').count();
  const hits = await page.locator('.kn-cell.drawn.hit').count();
  const balls = await page.locator('.kn-ball').count();
  check(midBalls < balls, `keno: the screen was taken mid-draw (${midBalls} of ${balls} balls)`);
  check(drawn === 20 && balls === 20, `keno: 20 numbers drawn (${drawn} drawn cells, ${balls} balls)`);
  check(hits === (await page.locator('.kn-ball.hit').count()), `keno: ${hits} hit cells match the hit balls`);
  // the achievement toast (the features lane's) slides over the bottom of the board for a few seconds: wait for it to clear
  await page.waitForTimeout(4500);
  await page.locator('.kn-screen').screenshot({ path: path.join(out, `keno-${width}-end.png`) });
  for (const sel of ['.kn-cell.drawn.hit', '.kn-cell.drawn.miss', '.kn-cell.pick', '.kn-cell:not(.pick):not(.drawn)', '.kn-ball.hit', '.kn-ball:not(.hit)']) {
    const rows = await measure(page, sel, tmp);
    if (!rows.length) { console.log(`     ${sel}: none on the screen`); continue; }
    const worst = rows.reduce((a, b) => (b.ratio < a.ratio ? b : a));
    const ok = worst.ratio >= worst.need;
    check(ok, `keno ${sel}: ${rows.length} measured, lowest ${worst.ratio.toFixed(2)}:1 (needs ${worst.need}:1; ${worst.fg} on ${worst.bg}, text ${worst.size}px${worst.alpha < 1 ? `, faded to ${worst.alpha}` : ''})`);
  }

  // Lucky Numbers: quick pick, then the draw; the screen mid-draw and at the end
  await page.goto(base + '#/lottery', { waitUntil: 'load' });
  await page.waitForSelector('.lt-num');
  await page.getByRole('button', { name: 'Quick pick', exact: true }).click();
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: 'Draw', exact: true }).click();
  await page.waitForTimeout(700);
  await page.locator('.lt-panel').first().screenshot({ path: path.join(out, `lottery-${width}-mid.png`) }).catch(() => {});
  // the picks are disabled (half faded) while the draw runs: measure once the Draw button is enabled again
  await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Draw'); return b && !b.disabled; }, null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(300);
  await page.locator('.lt-panel').screenshot({ path: path.join(out, `lottery-${width}-panel.png`) });
  await page.locator('.lt-draw-wrap').screenshot({ path: path.join(out, `lottery-${width}-end.png`) });
  const ltBalls = await page.locator('.lt-ball').count();
  check(ltBalls >= 6, `lottery: ${ltBalls} draw balls on the screen after the draw`);
  await page.waitForTimeout(4500); // the same toast may still be up
  await page.evaluate(() => window.scrollTo(0, 0)); // the picks sit under the sticky header once the page has scrolled to the draw
  await page.waitForTimeout(1500); // the picks fade and pulse for a moment after the draw: measure once they have settled
  for (const sel of ['.lt-ball', '.lt-pick.set', '.lt-num.on', '.lt-num.drawn:not(.on)', '.lt-num:not(.on):not(.drawn)']) {
    const rows = await measure(page, sel, tmp);
    if (!rows.length) { console.log(`     ${sel}: none on the screen`); continue; }
    const worst = rows.reduce((a, b) => (b.ratio < a.ratio ? b : a));
    check(worst.ratio >= worst.need || INACTIVE.has(sel), `lottery ${sel}: ${rows.length} measured, lowest ${worst.ratio.toFixed(2)}:1 (needs ${worst.need}:1; ${worst.fg} on ${worst.bg}, text ${worst.size}px${worst.alpha < 1 ? `, faded to ${worst.alpha}` : ''})`);
  }

  // Mines: a round that hits a mine and a round cashed out, measured on the result line and the revealed cells
  async function mineRound(route, mode) {
    for (let t = 0; t < 10; t++) {
      const p = await ctx.newPage();
      await p.goto(base + '#/' + route, { waitUntil: 'load' });
      await p.waitForSelector('.mn-cell');
      await p.getByRole('button', { name: 'Start', exact: true }).click();
      await p.waitForTimeout(200);
      for (let i = 0; i < 25; i++) {
        if (await p.locator('.mn-cell').nth(i).isDisabled()) break;
        await p.locator('.mn-cell').nth(i).click();
        await p.waitForTimeout(160);
        const cls = await p.evaluate(() => document.querySelector('.dice-message')?.className || '');
        if (cls.includes('lose')) break;
        if (mode === 'cash' && (await p.locator('.mn-cell.safe').count()) >= 1) break;
      }
      await p.waitForTimeout(1500); // the reveal animates for about a second: measure the settled screen
      const cls = await p.evaluate(() => document.querySelector('.dice-message')?.className || '');
      if (mode === 'lose' && cls.includes('lose')) return p;
      if (mode === 'cash' && !cls.includes('lose') && (await p.locator('.mn-cell.safe').count()) >= 1) {
        await p.getByRole('button', { name: 'Cash out', exact: true }).click();
        await p.waitForTimeout(1500); // the result glow fades over about a second: measure the settled screen
        return p;
      }
      await p.close();
    }
    return null;
  }
  for (const route of ['mines', 'minesboost']) for (const [mode, sels] of [['lose', ['.dice-message', '.mn-bomb']], ['cash', ['.dice-message', '.mn-gem', '.mn-cell:not(.safe):not(.mine)']]]) {
    const p = await mineRound(route, mode);
    if (!p) { check(false, `${route} ${mode}: no round of that kind in 10 tries`); continue; }
    await p.locator('.mn-screen').screenshot({ path: path.join(out, `${route}-${width}-${mode}.png`) });
    for (const sel of sels) {
      const rows = await measure(p, sel, tmp);
      if (!rows.length) { console.log(`     ${route} ${mode} ${sel}: none on the screen`); continue; }
      const worst = rows.reduce((a, b) => (b.ratio < a.ratio ? b : a));
      check(worst.ratio >= worst.need || INACTIVE.has(sel), `${route} ${mode} ${sel}: ${rows.length} measured, lowest ${worst.ratio.toFixed(2)}:1 (needs ${worst.need}:1; ${worst.fg} on ${worst.bg}, text ${worst.size}px${worst.alpha < 1 ? `, faded to ${worst.alpha}` : ''})`);
    }
    await p.close();
  }

  // Gem Rush: a forced win (three sevens across the middle line), measured after the big-win celebration clears: the line text and the WIN amount
  {
    const gp = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
    await gp.goto(base + '#/slots', { waitUntil: 'load' });
    await gp.waitForSelector('.machine-gem-rush .strip img', { timeout: 15000 });
    await gp.waitForTimeout(600);
    for (let k = 0; k < 2; k++) await gp.click('.machine-gem-rush button.step[aria-label="Lower bet"]');
    await gp.evaluate(async () => {
      const m = await import('/js/games/slots-math.js');
      const s = [0, 1, 2].map((r) => { for (let k = 0; k < m.STRIP_LENGTH; k++) if (m.gridAt(Array(5).fill(k))[r][1] === 'seven') return k; return 0; });
      const queue = [...s, 0, 0];
      const orig = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (buf) => { if (queue.length) { buf[0] = queue.shift(); return buf; } return orig(buf); };
    });
    await gp.click('.machine-gem-rush .btn-spin');
    await gp.waitForFunction(() => !document.querySelector('.machine-gem-rush .btn-spin')?.disabled && !/Spinning/.test(document.querySelector('.machine-gem-rush .win-lines')?.textContent || ''), null, { timeout: 30000 });
    await gp.waitForTimeout(6000); // the big-win celebration (the banner and the coin shower) clears
    await gp.evaluate(() => document.querySelector('.machine-gem-rush .win-lines').scrollIntoView({ block: 'center' }));
    await gp.waitForTimeout(300);
    await gp.locator('.machine-gem-rush .cabinet').screenshot({ path: path.join(out, `gemrush-win-${width}.png`) });
    // the line text is a plain colour: measured as usual
    const lineRows = await measure(gp, '.machine-gem-rush .win-lines', tmp);
    if (!lineRows.length) console.log('     gem rush .win-lines: none measured');
    else { const w = lineRows.reduce((a, b) => (b.ratio < a.ratio ? b : a)); check(w.ratio >= w.need, `gem rush .win-lines: ${lineRows.length} measured, lowest ${w.ratio.toFixed(2)}:1 (needs ${w.need}:1; ${w.fg} on ${w.bg}, text ${w.size}px)`); }
    // the WIN amount is gradient-filled text (a transparent colour, clipped to the glyphs), which measure() reads as black. So its gold stops
    // (the --gold-text gradient in css/app.css) are measured against the background behind it, which measure() samples
    // the amount is hidden while its backdrop is sampled: its gradient fill is painted inside the glyphs and would be averaged in as gold
    await gp.$eval('.machine-gem-rush .hud-cell.win .win-amount', (e) => { e.style.visibility = 'hidden'; });
    const amountRows = await measure(gp, '.machine-gem-rush .hud-cell.win', tmp);
    await gp.$eval('.machine-gem-rush .hud-cell.win .win-amount', (e) => { e.style.visibility = ''; });
    if (!amountRows.length) console.log('     gem rush WIN amount: none measured');
    else {
      const bgc = amountRows[0].bg;
      const stops = [[255, 248, 226], [246, 220, 142], [207, 154, 58], [244, 214, 134], [160, 109, 28]];
      const low = Math.min(...stops.map((c) => ratio(c, bgc)));
      check(low >= 4.5, `gem rush WIN amount: gold stops on ${bgc.map((v) => Math.round(v)).join(',')}, lowest ${low.toFixed(2)}:1 (needs 4.5:1)`);
    }
    await gp.close();
  }

  await browser.close();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(failures ? `${failures} check(s) failed; screens in ${out}` : `all checks passed; screens in ${out}`);
  process.exitCode = failures ? 1 : 0;
});
