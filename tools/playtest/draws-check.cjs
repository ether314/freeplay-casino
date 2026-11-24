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

  // the background behind an element's text: its text is made transparent and the middle of the box is averaged
  async function background(el, tmp) {
    // every element in the box: a child glyph (the mines' ✸) has its own colour and would pull the average
    await el.evaluate((e) => { for (const x of [e, ...e.querySelectorAll('*')]) { x.dataset.prevColor = x.style.color; x.style.color = 'transparent'; } });
    const file = path.join(tmp, `bg-${Math.random().toString(36).slice(2)}.png`);
    await el.screenshot({ path: file });
    await el.evaluate((e) => { for (const x of [e, ...e.querySelectorAll('*')]) x.style.color = x.dataset.prevColor; });
    const txt = execFileSync('convert', [file, '-gravity', 'center', '-crop', '50%x50%+0+0', '+repage', '-resize', '1x1', 'txt:-'], { encoding: 'utf8' });
    const m = txt.match(/\(([\d.]+),([\d.]+),([\d.]+)/); // ImageMagick writes the average with decimals
    fs.unlinkSync(file);
    return m ? [+m[1], +m[2], +m[3]] : null;
  }

  // every element matching `sel` on the page, measured: { label, text colour, background, ratio }
  async function measure(page, sel, tmp) {
    const rows = [];
    const els = await page.locator(sel).elementHandles();
    let covered = 0;
    for (const el of els) {
      if (!(await el.isVisible())) continue;
      // a box that another element covers at its middle (a toast, an overlay) is not measured: its background is the cover
      const hidden = await el.evaluate((e) => { const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(top && (top === e || e.contains(top))); });
      if (hidden) { covered++; continue; }
      const info = await el.evaluate((e) => { const s = getComputedStyle(e); return { text: s.color, size: parseFloat(s.fontSize), weight: +s.fontWeight, glyphs: (e.textContent || '').trim(), label: (e.textContent || '').trim() + ' ' + e.className }; });
      const fg = parseCss(info.text);
      const bg = await background(el, tmp);
      if (!fg || !bg) continue;
      const large = info.size >= 24 || (info.weight >= 700 && info.size >= 18.66);
      const letters = /[A-Za-z0-9]/.test(info.glyphs); // the element's own text (digits are text), not its class names
      const need = large || !letters ? 3 : 4.5; // a mark with no letters is a graphic: 3:1
      rows.push({ label: info.label.trim().slice(0, 60), ratio: ratio(fg.rgb, bg), need, fg: fg.rgb, bg, size: info.size });
    }
    if (covered) console.log(`     ${sel}: ${covered} covered by another element, not measured`);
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
  await page.waitForTimeout(400); // 20 balls take about 2.2 s
  await page.locator('.kn-screen').screenshot({ path: path.join(out, `keno-${width}-mid.png`) });
  const midBalls = await page.locator('.kn-ball').count();
  await page.waitForFunction(() => document.querySelectorAll('.kn-ball').length >= 20, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(500);
  const drawn = await page.locator('.kn-cell.drawn').count();
  const hits = await page.locator('.kn-cell.drawn.hit').count();
  const balls = await page.locator('.kn-ball').count();
  check(midBalls < balls, `keno: the screen was taken mid-draw (${midBalls} of ${balls} balls at 400 ms)`);
  check(drawn === 20 && balls === 20, `keno: 20 numbers drawn (${drawn} drawn cells, ${balls} balls)`);
  check(hits === (await page.locator('.kn-ball.hit').count()), `keno: ${hits} hit cells match the hit balls`);
  await page.locator('.kn-screen').screenshot({ path: path.join(out, `keno-${width}-end.png`) });
  for (const sel of ['.kn-cell.drawn.hit', '.kn-cell.drawn.miss', '.kn-cell.pick', '.kn-ball.hit', '.kn-ball:not(.hit)']) {
    const rows = await measure(page, sel, tmp);
    if (!rows.length) { console.log(`     ${sel}: none on the screen`); continue; }
    const worst = rows.reduce((a, b) => (b.ratio < a.ratio ? b : a));
    const ok = worst.ratio >= worst.need;
    check(ok, `keno ${sel}: ${rows.length} measured, lowest ${worst.ratio.toFixed(2)}:1 (needs ${worst.need}:1; ${worst.fg} on ${worst.bg}, text ${worst.size}px)`);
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
  await page.locator('.lt-draw-wrap').screenshot({ path: path.join(out, `lottery-${width}-end.png`) });
  const ltBalls = await page.locator('.lt-ball').count();
  check(ltBalls >= 6, `lottery: ${ltBalls} draw balls on the screen after the draw`);
  await page.evaluate(() => window.scrollTo(0, 0)); // the picks sit under the sticky header once the page has scrolled to the draw
  await page.waitForTimeout(200);
  for (const sel of ['.lt-ball', '.lt-pick.set', '.lt-num.on', '.lt-num.drawn:not(.on)', '.lt-num:not(.on):not(.drawn)']) {
    const rows = await measure(page, sel, tmp);
    if (!rows.length) { console.log(`     ${sel}: none on the screen`); continue; }
    const worst = rows.reduce((a, b) => (b.ratio < a.ratio ? b : a));
    check(worst.ratio >= worst.need, `lottery ${sel}: ${rows.length} measured, lowest ${worst.ratio.toFixed(2)}:1 (needs ${worst.need}:1; ${worst.fg} on ${worst.bg}, text ${worst.size}px)`);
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
        await p.waitForTimeout(400);
        return p;
      }
      await p.close();
    }
    return null;
  }
  for (const route of ['mines', 'minesboost']) for (const [mode, sels] of [['lose', ['.dice-message', '.mn-bomb']], ['cash', ['.dice-message', '.mn-cell.safe', '.mn-cell:not(.safe):not(.mine)']]]) {
    const p = await mineRound(route, mode);
    if (!p) { check(false, `${route} ${mode}: no round of that kind in 10 tries`); continue; }
    await p.locator('.mn-screen').screenshot({ path: path.join(out, `${route}-${width}-${mode}.png`) });
    for (const sel of sels) {
      const rows = await measure(p, sel, tmp);
      if (!rows.length) { console.log(`     ${route} ${mode} ${sel}: none on the screen`); continue; }
      const worst = rows.reduce((a, b) => (b.ratio < a.ratio ? b : a));
      check(worst.ratio >= worst.need, `${route} ${mode} ${sel}: ${rows.length} measured, lowest ${worst.ratio.toFixed(2)}:1 (needs ${worst.need}:1; ${worst.fg} on ${worst.bg}, text ${worst.size}px)`);
    }
    await p.close();
  }

  await browser.close();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(failures ? `${failures} check(s) failed; screens in ${out}` : `all checks passed; screens in ${out}`);
  process.exitCode = failures ? 1 : 0;
});
