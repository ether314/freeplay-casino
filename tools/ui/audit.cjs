#!/usr/bin/env node
// UI audit for the ui lane (any lane can run it on its own screens). It measures layout problems in a headless
// browser and prints a red or green report. It serves the repo on a free port for the run only, so it needs nothing
// outside the repo except Playwright with Chromium (npm i -g playwright), the same as tools/playtest/smoke.cjs.
//
//   node tools/ui/audit.cjs                       full check: lobby, dialogs and every game screen (about a minute)
//   node tools/ui/audit.cjs --ids keno,roulette   only these game screens (the lobby checks still run)
//   node tools/ui/audit.cjs --ids keno --widths 320,360,390   check a fix at in-between widths too
//   node tools/ui/audit.cjs --quick               lobby and dialogs only
//   node tools/ui/audit.cjs --report FILE         also write the report to FILE and end it with "DONE exit=N" (for background runs)
//   node tools/ui/audit.cjs list                  every game route id, in lobby order
//   node tools/ui/audit.cjs shots --after keno --count 6 --out DIR     screenshots for the review loop
//   node tools/ui/audit.cjs shots --ids lobby,slots --widths 390,1280 --out DIR
//
// What the check measures:
//   overflow  the page scrolls sideways (lobby at six widths, each game screen at 320 and 390 px)
//   tap       a button or link smaller than 44 px on a 390 px phone
//   dialog    "Your numbers" or a Paytable that runs past the screen or clips a cell
//   error     a page error while a screen loads
// Exit code: 0 no findings, 1 findings, 2 the run itself failed.
// Entries in KNOWN_LIMITS are printed but do not fail the run. Each one says why it is accepted.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const LOBBY_SIZES = [[320, 720], [360, 780], [390, 844], [768, 1024], [1024, 900], [1280, 900]];
const GAME_SIZES = [[320, 720], [390, 844]];
const TAP_WIDTH = 390;
const MIN_TAP = 44;
const WORKERS = 8;
const KNOWN_LIMITS = [
  { sel: '.kn-cell', why: 'keno: 80 numbers cannot reach 44 px on a phone without a board that scrolls' },
  { sel: '.lt-num', why: 'lottery: 44 px numbers do not fit a 320 px screen' },
  { sel: '.rt-grid .spot', why: 'roulette: the table is scaled down to fit phones (ui backlog: a vertical phone table)' },
];

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// ---- arguments ----
const argv = process.argv.slice(2);
const mode = argv[0] && !argv[0].startsWith('--') ? argv.shift() : 'check';
const opt = {};
for (let i = 0; i < argv.length; i++) {
  if (!argv[i].startsWith('--')) continue;
  const key = argv[i].slice(2);
  opt[key] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
}
const list = (v) => String(v).split(',').map((x) => x.trim()).filter(Boolean);

// ---- measurements that run inside the page ----
const measureOverflow = () => {
  const W = document.documentElement.clientWidth;
  const over = document.documentElement.scrollWidth - W;
  if (over <= 0) return { over: 0, worst: [] };
  const clipped = (el) => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') return true;
    return false;
  };
  const worst = [...document.querySelectorAll('body *')]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > W + 0.5 && getComputedStyle(el).position !== 'fixed' && !clipped(el); })
    .slice(0, 2)
    .map((el) => `${el.tagName.toLowerCase()}.${String(el.className.baseVal === undefined ? el.className : el.className.baseVal).split(' ')[0]} right=${Math.round(el.getBoundingClientRect().right)}`);
  return { over, worst };
};
const measureTaps = ({ min, known }) => {
  const small = {};
  const accepted = {};
  for (const el of document.querySelectorAll('button, a, [role="button"]')) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (el.tagName === 'A' && cs.display === 'inline') continue; // a link inside running text
    if (r.width >= min && r.height >= min) continue;
    const key = `${String(el.className).split(' ')[0] || el.tagName.toLowerCase()} ${Math.round(r.width)}x${Math.round(r.height)}`;
    const limit = known.find((k) => el.matches(k) || el.closest(k));
    const bucket = limit ? accepted : small;
    bucket[limit || key] = (bucket[limit || key] || 0) + 1;
  }
  return { small, accepted };
};
const measureDialog = () => {
  const m = document.querySelector('.modal');
  if (!m) return { missing: true };
  const W = document.documentElement.clientWidth;
  const r = m.getBoundingClientRect();
  const past = [...m.querySelectorAll('*')].filter((c) => { const b = c.getBoundingClientRect(); return b.width > 0 && b.right > r.right + 1; }).length;
  const clippedCells = [...m.querySelectorAll('td, th')].filter((c) => c.scrollWidth > c.clientWidth + 1).length;
  return { offscreen: r.left < -0.5 || r.right > W + 0.5, past, clippedCells };
};

// ---- helpers ----
// A page that is still mounting (a 3D scene, a font) can overflow for a moment. Measure again after a short settle and
// report only an overflow that is still there.
async function overflowOf(page) {
  let o = await page.evaluate(measureOverflow);
  if (o.over > 0) { await page.waitForTimeout(700); o = await page.evaluate(measureOverflow); }
  return o;
}
async function gameIds(page, base) {
  await page.goto(base + '#/', { waitUntil: 'load' });
  await page.waitForSelector('a.tile', { timeout: 15000 });
  return page.$$eval('a.tile[href^="#/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href').slice(2)))]);
}
async function workers(items, n, start, each) {
  const queue = items.slice();
  await Promise.all(Array.from({ length: Math.min(n, queue.length) }, async () => {
    const ctx = await start();
    for (;;) {
      const item = queue.shift();
      if (item === undefined) break;
      await each(item, ctx);
    }
    await ctx.page.close();
  }));
}

async function check(browser, base) {
  const findings = [];
  const accepted = {};
  const add = (kind, where, detail) => findings.push(`${kind.padEnd(8)} ${where.padEnd(24)} ${detail}`);

  // lobby: sideways scroll at every width, then the "Your numbers" dialog on the two phone widths
  await Promise.all(LOBBY_SIZES.map(async ([w, h]) => {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on('pageerror', (e) => add('error', `lobby@${w}`, e.message.slice(0, 120)));
    await page.goto(base + '#/', { waitUntil: 'load' });
    await page.waitForSelector('a.tile', { timeout: 15000 });
    await page.waitForTimeout(500);
    const o = await overflowOf(page);
    if (o.over > 0) add('overflow', `lobby@${w}`, `${o.over}px ${o.worst.join(' | ')}`);
    if (w <= 390) {
      const btn = page.locator('button', { hasText: /^\s*Your numbers\s*$/ }).first();
      if (await btn.isVisible().catch(() => false)) {
        await btn.click();
        await page.waitForTimeout(300);
        const d = await page.evaluate(measureDialog);
        if (d.missing) add('dialog', `numbers@${w}`, 'the dialog did not open');
        else if (d.offscreen || d.past) add('dialog', `numbers@${w}`, `offscreen=${d.offscreen} children past the edge=${d.past}`);
      } else add('dialog', `numbers@${w}`, '"Your numbers" is not reachable');
    }
    await page.close();
    }));
  if (opt.quick) return { findings, accepted, screens: 0 };

  const probe = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  let ids = await gameIds(probe, base);
  await probe.close();
  if (opt.ids) ids = list(opt.ids);

  const sizes = opt.widths ? list(opt.widths).map((w) => [Number(w), Number(w) < 700 ? Math.round(Number(w) * 2.16) : 900]) : GAME_SIZES;
  await Promise.all(sizes.map(async ([w, h]) => {
    await workers(ids, WORKERS, async () => {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      const ctx = { page, id: 'lobby' };
      page.on('pageerror', (e) => add('error', `${ctx.id}@${w}`, e.message.slice(0, 120)));
      await page.goto(base + '#/', { waitUntil: 'load' });
      return ctx;
    }, async (id, ctx) => {
      const { page } = ctx;
      ctx.id = id;
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(500);
      const o = await overflowOf(page);
      if (o.over > 0) add('overflow', `${id}@${w}`, `${o.over}px ${o.worst.join(' | ')}`);
      if (w === TAP_WIDTH) {
        const t = await page.evaluate(measureTaps, { min: MIN_TAP, known: KNOWN_LIMITS.map((k) => k.sel) });
        const small = Object.entries(t.small);
        if (small.length) add('tap', `${id}@${w}`, small.map(([k, n]) => `${k} x${n}`).join(', '));
        for (const [sel, n] of Object.entries(t.accepted)) accepted[sel] = (accepted[sel] || 0) + n;
      }
      const paytable = page.locator('button, a', { hasText: /^\s*Paytable\s*$/ }).first();
      if (await paytable.isVisible().catch(() => false)) {
        await paytable.click().catch(() => {});
        await page.waitForTimeout(300);
        const d = await page.evaluate(measureDialog);
        if (!d.missing && (d.offscreen || d.past || d.clippedCells)) add('dialog', `paytable ${id}@${w}`, `offscreen=${d.offscreen} past the edge=${d.past} clipped cells=${d.clippedCells}`);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(100);
      }
    });
  }));
  return { findings, accepted, screens: ids.length };
}

async function shots(browser, base) {
  if (!opt.out || opt.out === true) throw new Error('shots needs --out DIR');
  const out = path.resolve(String(opt.out));
  fs.mkdirSync(out, { recursive: true });
  const probe = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const all = await gameIds(probe, base);
  await probe.close();
  let ids;
  if (opt.ids) ids = list(opt.ids);
  else {
    const count = Number(opt.count || 6);
    const from = opt.after && opt.after !== true ? all.indexOf(String(opt.after)) + 1 : 0; // an unknown id starts from the top
    ids = Array.from({ length: Math.min(count, all.length) }, (_, i) => all[(from + i) % all.length]);
  }
  const widths = opt.widths ? list(opt.widths).map(Number) : [390, 1280];
  const folds = Number(opt.folds || 2);
  for (const id of ids) {
    for (const w of widths) {
      const phone = w < 700;
      const h = phone ? 844 : 800;
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1 });
      await page.goto(base + '#/' + (id === 'lobby' ? '' : id), { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const tall = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let f = 0; f < folds && f * h < tall; f++) {
        await page.evaluate((y) => window.scrollTo(0, y), f * h);
        await page.waitForTimeout(250);
        const file = path.join(out, `${id}-${w}-${f + 1}.png`);
        await page.screenshot({ path: file });
        console.log(file);
      }
      await page.close();
    }
  }
  console.log(`next cursor: ${ids[ids.length - 1]}`);
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  let code = 0;
  let browser;
  try {
    browser = await chromium.launch({ args: ['--no-sandbox'] });
    if (mode === 'list') {
      const page = await browser.newPage();
      console.log((await gameIds(page, base)).join('\n'));
    } else if (mode === 'shots') {
      await shots(browser, base);
    } else if (mode === 'check') {
      const { findings, accepted, screens } = await check(browser, base);
      const lines = [...findings].sort(); // a copy: the known-limit lines below must not count as findings
      for (const k of KNOWN_LIMITS) if (accepted[k.sel]) lines.push(`known    ${k.sel.padEnd(24)} x${accepted[k.sel]}  ${k.why}`);
      lines.push(findings.length ? `AUDIT: ${findings.length} finding(s) on ${screens} game screens and the lobby` : `AUDIT: clean (${screens} game screens and the lobby)`);
      lines.forEach((l) => console.log(l));
      code = findings.length ? 1 : 0;
      if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), lines.join('\n') + `\nDONE exit=${code}\n`);
    } else {
      throw new Error(`unknown mode "${mode}" (use check, list or shots)`);
    }
  } catch (e) {
    console.error('AUDIT failed to run: ' + e.message);
    code = 2;
    if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), `AUDIT failed to run: ${e.message}\nDONE exit=2\n`);
  } finally {
    if (browser) await browser.close();
    server.close();
    process.exit(code);
  }
});
