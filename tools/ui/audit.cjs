#!/usr/bin/env node
// UI audit for the ui lane (any lane can run it on its own screens). It measures layout problems in a headless
// browser and prints a red or green report. It serves the repo on a free port for the run only, so it needs nothing
// outside the repo except Playwright with Chromium (npm i -g playwright), the same as tools/playtest/smoke.cjs.
//
//   node tools/ui/audit.cjs                       full check: lobby, dialogs and every game screen (about a minute)
//   node tools/ui/audit.cjs --ids keno,roulette   only these game screens (the lobby checks still run)
//   node tools/ui/audit.cjs --ids keno --widths 320,360,390   check a fix at in-between widths too
//   node tools/ui/audit.cjs --quick               lobby and dialogs only
//   node tools/ui/audit.cjs check --control --ids penalty   a red child placed 7px past the gutter must be flagged on each screen (exit 0 only if it is)
//   node tools/ui/audit.cjs --report FILE         also write the report to FILE and end it with "DONE exit=N" (for background runs)
//   node tools/ui/audit.cjs contrast --report FILE  text under WCAG AA on the pixels behind it, at 390 and 1280 px (about 3 min); --widths 320 checks other widths (viewport 844 px tall under 700 px wide)
//   AUDIT_NO_WEBGL=1 node tools/ui/audit.cjs contrast --ids lobby --widths 320   the same check with WebGL off (the flat hero of a 3D hero)
//   node tools/ui/audit.cjs keyboard --report FILE  every control reached with Tab, each with a focus style (about 2 min); --widths 390 checks other widths (default 1280)
//   node tools/ui/audit.cjs all --report FILE       check, contrast, keyboard, the control overlap check (390 by 844) and the odds, header and HUD checks in turn (run it in the background)
//   node tools/ui/audit.cjs list                  every game route id, in lobby order
//   node tools/ui/audit.cjs source --report FILE  money wording in the strings of js/ ("dollar" anywhere; "play money" only in the disclosure); no browser
//   node tools/ui/audit.cjs centre --report FILE  each game's stage at 1280 px within 24 px of the centre of the controls under it (about a minute)
//   node tools/ui/audit.cjs gap --report FILE     the line under each stage at least 8 px from it at 1280 px (about a minute)
//   node tools/ui/audit.cjs pills --report FILE   the rows of pills under a stage at 390 px, with no row left holding one pill alone (about a minute)
//   node tools/ui/audit.cjs header --report FILE   each game title beside its "← Lobby" link at 390 px (UI-1361-1; --widths 320,390 for both phone widths)
//   node tools/ui/audit.cjs shots --after keno --count 6 --out DIR     screenshots for the review loop
//   node tools/ui/audit.cjs shots --ids lobby,slots --widths 390,1280 --out DIR
//   node tools/ui/audit.cjs shots --ids threecard --widths 390 --height 664 --out DIR   (a phone 664 px tall)
//
// What the check measures:
//   overflow  the page scrolls sideways (lobby at six widths, each game screen at 320 and 390 px)
//   tap       a button or link smaller than 44 px on a 390 px phone
//   gutter    the game column or the lobby's hero sits less than 16 px from a viewport edge, at phone widths up to 533 px; and no visible box
//             with paint or text of its own passes the gutter on either side at 390 px (childGutterOf), so a panel bled past the column is seen
//   widow     an odds row (.ck-pays, .kn-pays) or a pick row (.lt-picks, .mb-picks) with three or more picks leaves one alone on its last row, at widths up to 768 px
//   dot       a middle dot ('·') starts a line of text in a visible label, at phone widths up to 533 px (dotStartsOf; tools/ui/dot-start.cjs is the same check)
//   stat      an arcade stat value (.mg-stat strong: Score, Time, Best) wraps onto a second line or is wider than its tile, at phone widths up to 480 px
//   dialog    "Your numbers" or a Paytable that runs past the screen or clips a cell
//   error     a page error while a screen loads
//   contrast  (mode `contrast` only) text under WCAG AA, measured on the pixels behind it; see contrastOf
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
const GUTTER = 16; // the phone side gutter in the goal; the page's side padding is clamp(16px, 3vw, 28px) (css/app.css)
const GUTTER_MAX_WIDTH = 533; // at 533 px and below, 3vw is under 16px, so the gutter is 16px
const CHILD_GUTTER_WIDTH = Number(process.env.CHILD_GUTTER_WIDTH) || 390; // childGutterOf runs at this width (set CHILD_GUTTER_WIDTH=320 for the narrow sweep; its finds are recorded in the lane notes)
const WIDOW_MAX_WIDTH = 768; // the two-column odds rule (css/app.css) applies at 768 px and below
const STAT_MAX_WIDTH = 480; // the one-line stat value rule (css/app.css) applies at 480 px and below
const WORKERS = 8;
const KNOWN_LIMITS = [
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
// Route ids named with --ids must be ones `audit.cjs list` prints, or 'lobby'. An unknown id used to be accepted and counted as a
// screen, so a wrong list printed clean (lane notes, Standing work item 0). An unknown id exits 1 and names it on stderr.
const NON_GAME_ROUTES = ['lobby', 'progress', 'arcade', 'play-money'];
const takeIds = (v, games) => {
  const want = list(v);
  const unknown = want.filter((x) => !games.includes(x) && !NON_GAME_ROUTES.includes(x));
  if (unknown.length) {
    console.error(`unknown route id${unknown.length > 1 ? 's' : ''} for --ids: ${unknown.join(', ')} (audit.cjs list prints the route ids)`);
    process.exit(1);
  }
  return want;
};

// ---- `source`: no browser. The strings in js/ must not say "dollar" (the currency is ₿), and "play money" only where the play-money
// disclosure says it: the footer link, its page and its route. The page checks see rendered text only, so a message that shows rarely
// (for example the one for a bet the balance cannot cover) needs this check too. Comments are skipped.
const SOURCE_ALLOWED = new Set(["'Play money'", "'The crypto tokens on this site are play money. They have no cash value.'", "'#/play-money'", "'play-money'"]);
const sourceFindings = () => {
  const files = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.js')) files.push(p);
    }
  };
  walk(path.join(ROOT, 'js'));
  const hits = [];
  for (const file of files.sort()) {
    fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('/*') || t.startsWith('*')) return;
      for (const s of line.match(/'[^'\n]*'|"[^"\n]*"|`[^`\n]*`/g) || []) {
        if (/dollar/i.test(s) || (/play[ -]?money/i.test(s) && !SOURCE_ALLOWED.has(s))) hits.push(`source   ${path.relative(ROOT, file)}:${i + 1}  ${s}`);
      }
    });
  }
  return { hits, files: files.length };
};
if (mode === 'source') {
  const { hits, files } = sourceFindings();
  const lines = hits.length ? [...hits, `SOURCE: ${hits.length} string(s) with money wording`] : [`SOURCE: clean (${files} files in js/)`];
  lines.forEach((l) => console.log(l));
  const code = hits.length ? 1 : 0;
  if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), lines.join('\n') + `\nDONE exit=${code}\n`);
  process.exit(code);
}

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
const measureTaps = ({ min, known, selectors }) => {
  const small = {};
  const accepted = {};
  for (const el of document.querySelectorAll(selectors || 'button, a, [role="button"]')) {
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
// the play-money wording belongs on the play-money page and in the footer's link only (the owner asked for it there)
const measureCopy = () => {
  const clone = document.body.cloneNode(true);
  clone.querySelectorAll('footer, script, style').forEach((e) => e.remove());
  // the tokens are crypto tokens (₿), never dollars: a dollar amount on a screen is reported too
  // UI-W429-3: the play-money page is the disclosure itself, so the wording belongs there (the comment above says so)
  if (location.hash !== '#/play-money' && /play money/i.test(clone.textContent)) return 'play money in the copy';
  return /\$\s?\d/.test(clone.textContent) ? 'a dollar amount in the copy (the tokens are ₿)' : '';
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
// UI-L552-1: the sound button sits on the top bar's first row (about 10 px). A wrap that moves it to a second row (58 px at 320 wide, set 549) is a finding; set 550's regression passed the audit because nothing measured this row.
const TOPBAR_ROW_MAX = 20;
async function soundTopOf(page) {
  return page.evaluate(() => {
    const s = [...document.querySelectorAll('button')].find((b) => /sound|music/i.test(b.getAttribute('aria-label') || ''));
    return s ? Math.round(s.getBoundingClientRect().top) : null;
  });
}

async function overflowOf(page) {
  let o = await page.evaluate(measureOverflow);
  // the 3D scenes finish mounting after the first paint: a few pixels can move under load, so measure again, twice
  if (o.over > 0) { await page.waitForTimeout(700); o = await page.evaluate(measureOverflow); }
  if (o.over > 0) { await page.waitForTimeout(1500); o = await page.evaluate(measureOverflow); }
  // a 3D scene (the roulette wheel) can finish mounting after the second measure under load; a real overflow persists to the third
  if (o.over > 0) { await page.waitForTimeout(3000); o = await page.evaluate(measureOverflow); }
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

// the nearest distance from a viewport edge to the game column (.game) or the lobby's hero (.hero), in px; null when neither is on the page
async function gutterOf(page) {
  return page.evaluate(() => {
    const e = document.querySelector('.game, .hero');
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return Math.min(Math.round(b.left), Math.round(innerWidth - b.right));
  });
}

// the visible boxes with paint or text of their own that pass the gutter on either side, at phone widths: a panel or pitch bled past the column. The column test above
// never saw the penalty pitch, which ran 7px past each side at 390 px. A box reaching both edges is a full-bleed wrapper and is skipped, and so are hidden,
// screen-reader-only and decorative boxes. Returns up to three, each with its name and its extent.
async function childGutterOf(page, gutter) {
  return page.evaluate((G) => {
    const W = innerWidth;
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      if (out.length >= 3) break;
      if (el.closest('[aria-hidden="true"], .sr, .skip-link, svg, canvas, [data-gutter-ignore]')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.pointerEvents === 'none') continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.right <= 0 || r.left >= W) continue;
      if (r.left <= 0.5 && r.right >= W - 0.5) continue; // full bleed
      if (r.left >= G - 1.5 && r.right <= W - G + 1.5) continue; // inside the gutter, to within 1.5px: a sub-pixel rounding at 390 px is not a bleed
      const paints = cs.backgroundImage !== 'none' || (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent')
        || parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth) > 0 || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!paints && !['BUTTON', 'IMG', 'INPUT', 'SELECT'].includes(el.tagName)) continue;
      const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
      out.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls ? '.' + cls : ''} ${Math.round(r.left)} to ${Math.round(r.right)}px`);
    }
    return out;
  }, gutter);
}

// `dot`: a visible middle dot whose line box is lower than the previous letter's, so the dot starts a line (the same check as tools/ui/dot-start.cjs).
// A dot at a line start reads as a broken label ("Highest 3 / · 9.91 to 1"), so it is a finding. Found in backlog item 4 (Top Die).
async function dotStartsOf(page) {
  return page.evaluate(() => {
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const s = n.nodeValue;
      if (!s.includes('·') || !n.parentElement || n.parentElement.closest('[aria-hidden="true"]')) continue;
      const cs = getComputedStyle(n.parentElement);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      let prevTop = null;
      for (let i = 0; i < s.length; i++) {
        const r = document.createRange();
        r.setStart(n, i); r.setEnd(n, i + 1);
        const rect = r.getClientRects()[0];
        if (!rect || rect.width === 0 || rect.height === 0) continue;
        if (s[i] === '·' && prevTop !== null && Math.abs(rect.top - prevTop.top) > 4) out.push(s.slice(Math.max(0, i - 12), i + 12).trim());
        if (s[i].trim()) prevTop = rect;
      }
    }
    return out.slice(0, 4);
  });
}

// the odds rows (.ck-pays) and the pick rows (.lt-picks, .mb-picks), with three or more items: a last row of one item under rows of two or more. Items are grouped into rows by
// vertical overlap, not by their top edge (pills of different heights in one row are centred, so their tops differ). The odd last pill
// of a two-column box spans both columns on purpose, so it is not a widow.
async function widowsOf(page) {
  return page.evaluate(() => {
    const out = [];
    const sets = [['.ck-pays', ':scope > .ck-pay'], ['.kn-pays', ':scope > .kn-pay'], ['.lt-picks', ':scope > .lt-pick'], ['.mb-picks', ':scope > .mb-pick']];
    for (const [boxSel, itemSel] of sets) for (const box of document.querySelectorAll(boxSel)) {
      const items = [...box.querySelectorAll(itemSel)].filter((e) => e.getBoundingClientRect().height > 0);
      if (items.length < 3) continue;
      const rows = [];
      for (const it of items) {
        const b = it.getBoundingClientRect();
        const row = rows.find((r) => b.top < r.bottom - 2 && b.bottom > r.top + 2);
        if (row) { row.n++; row.top = Math.min(row.top, b.top); row.bottom = Math.max(row.bottom, b.bottom); }
        else rows.push({ n: 1, top: b.top, bottom: b.bottom });
      }
      rows.sort((a, b) => a.top - b.top);
      const last = rows[rows.length - 1];
      const widow = rows.length > 1 && last.n === 1 && Math.max(...rows.slice(0, -1).map((r) => r.n)) >= 2;
      const cols = getComputedStyle(box).gridTemplateColumns;
      // UI-L0A-1: the odd last pill counts as spanned only when it fills the box's width (it is stretched across both columns). A content-width pill
      // centred under the others is a lone pill, so it is a widow.
      const bcs = getComputedStyle(box);
      const inner = box.clientWidth - parseFloat(bcs.paddingLeft) - parseFloat(bcs.paddingRight);
      const spanned = cols !== 'none' && cols.trim().split(/\s+/).length === 2 && items.length % 2 === 1 && items[items.length - 1].getBoundingClientRect().width >= inner - 4;
      if (widow && !spanned) out.push(`${boxSel} ${items.length} items in rows ${rows.map((r) => r.n).join(',')}`);
    }
    return out;
  });
}

// the arcade stat values (.mg-stat strong): a value taller than 1.5 lines wraps; a value wider than its tile overflows it
async function statsOf(page) {
  return page.evaluate(() => {
    const out = [];
    for (const s of document.querySelectorAll('.mg-stat strong')) {
      const b = s.getBoundingClientRect();
      if (b.height === 0) continue;
      const cs = getComputedStyle(s);
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      const par = s.parentElement;
      const pcs = getComputedStyle(par);
      const inner = par.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight);
      const text = s.textContent.trim().slice(0, 16);
      if (b.height > lh * 1.5) out.push(`"${text}" wraps onto ${Math.round(b.height / lh)} lines`);
      else if (b.width > inner + 0.5) out.push(`"${text}" is ${Math.round(b.width - inner)}px wider than its tile`);
    }
    return out;
  });
}

async function check(browser, base) {
  const findings = [];
  const accepted = {};
  const control = { seen: 0, hit: 0 }; // --control: a red child placed 7px past the gutter on each game screen, and how many of those the child check flagged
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
    const soundTop = await soundTopOf(page);
    if (soundTop !== null && soundTop > TOPBAR_ROW_MAX) add('topbar', `lobby@${w}`, `the sound button is at ${soundTop}px, on a second row (the first row is about ${TOPBAR_ROW_MAX}px)`);
    if (w <= GUTTER_MAX_WIDTH) {
      const g = await gutterOf(page);
      if (g !== null && g < GUTTER - 0.5) add('gutter', `lobby@${w}`, `${g}px from the edge, the goal is ${GUTTER}px`);
      if (w === CHILD_GUTTER_WIDTH) for (const d of await childGutterOf(page, GUTTER)) add('gutter', `lobby@${w}`, `${d} past the ${GUTTER}px gutter`);
    }
    const lobbyCopy = await page.evaluate(measureCopy);
    if (lobbyCopy) add('copy', `lobby@${w}`, lobbyCopy);
    // the lobby's tap targets at the two narrow phone widths; .tile-play is the ENTER label (a span, so the generic selector misses it)
    if (w === 320 || w === TAP_WIDTH) {
      const t = await page.evaluate(measureTaps, { min: MIN_TAP, known: KNOWN_LIMITS.map((k) => k.sel), selectors: 'button, a, [role="button"], .tile-play' });
      const small = Object.entries(t.small);
      if (small.length) add('tap', `lobby@${w}`, small.map(([k, n]) => `${k} x${n}`).join(', '));
    }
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
  // the play-money page (#/play-money, linked from the footer on every screen): sideways scroll and tap targets at the lobby widths
  await Promise.all([320, 390, 768, 1024, 1280].map(async (w) => {
    const page = await browser.newPage({ viewport: { width: w, height: 800 } });
    page.on('pageerror', (e) => add('error', `play-money@${w}`, e.message.slice(0, 120)));
    await page.goto(base + '#/play-money', { waitUntil: 'load' });
    await page.waitForSelector('.pm-page', { timeout: 15000 });
    await page.waitForTimeout(300);
    const o = await overflowOf(page);
    if (o.over > 0) add('overflow', `play-money@${w}`, `${o.over}px ${o.worst.join(' | ')}`);
    if (w <= 390) { // the tap rule is for phones (see the header of this file); the tablet top bar is smaller on purpose
      const t = await page.evaluate(measureTaps, { min: MIN_TAP, known: KNOWN_LIMITS.map((k) => k.sel), selectors: 'button, a, [role="button"]' });
      const small = Object.entries(t.small);
      if (small.length) add('tap', `play-money@${w}`, small.map(([k, n]) => `${k} x${n}`).join(', '));
    }
    await page.close();
  }));
  if (opt.quick) return { findings, accepted, screens: 0, control };

  const probe = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  let ids = await gameIds(probe, base);
  await probe.close();
  if (opt.ids) ids = takeIds(opt.ids, ids);

  const sizes0 = opt.widths ? list(opt.widths).map((w) => [Number(w), Number(w) < 700 ? Math.round(Number(w) * 2.16) : 900]) : GAME_SIZES;
  // --height H sets the game screens' height for every width (X1: a phone held sideways is 375 to 390 px high); the default is unchanged
  const sizes = opt.height ? sizes0.map(([w]) => [w, Number(opt.height)]) : sizes0;
  // two widths at a time: four at once (32 pages) overloaded the machine and timed out the page loads
  for (let i = 0; i < sizes.length; i += 2) await Promise.all(sizes.slice(i, i + 2).map(async ([w, h]) => {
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
      const gameTop = await soundTopOf(page);
      if (gameTop !== null && gameTop > TOPBAR_ROW_MAX) add('topbar', `${id}@${w}`, `the sound button is at ${gameTop}px, on a second row (the first row is about ${TOPBAR_ROW_MAX}px)`);
      if (w <= GUTTER_MAX_WIDTH) {
        const g = await gutterOf(page);
        if (g !== null && g < GUTTER - 0.5) add('gutter', `${id}@${w}`, `${g}px from the edge, the goal is ${GUTTER}px`);
        if (w === CHILD_GUTTER_WIDTH && opt.control) {
          await page.evaluate(() => {
            const col = (document.querySelector('.game, .hero') || document.body).getBoundingClientRect().left;
            const d = document.createElement('div');
            d.id = 'gutter-control';
            d.style.cssText = `position:fixed;top:0;left:${col - 7}px;width:120px;height:20px;z-index:99999;background:#f00`;
            document.body.appendChild(d);
          });
          control.seen++;
        }
        if (w === CHILD_GUTTER_WIDTH) for (const d of await childGutterOf(page, GUTTER)) {
          if (d.startsWith('div#gutter-control')) control.hit++;
          else add('gutter', `${id}@${w}`, `${d} past the ${GUTTER}px gutter`);
        }
      }
      if (w <= WIDOW_MAX_WIDTH) {
        for (const d of await widowsOf(page)) add('widow', `${id}@${w}`, d);
      }
      if (w <= 533) {
        for (const d of await dotStartsOf(page)) add('dot', `${id}@${w}`, d);
      }
      if (w <= STAT_MAX_WIDTH) {
        for (const d of await statsOf(page)) add('stat', `${id}@${w}`, d);
      }
      const gameCopy = await page.evaluate(measureCopy);
      if (gameCopy) add('copy', `${id}@${w}`, gameCopy);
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
  return { findings, accepted, screens: ids.length, control };
}

async function shots(browser, base) {
  if (!opt.out || opt.out === true) throw new Error('shots needs --out DIR');
  const out = path.resolve(String(opt.out));
  fs.mkdirSync(out, { recursive: true });
  const probe = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const all = await gameIds(probe, base);
  await probe.close();
  let ids;
  if (opt.ids) ids = takeIds(opt.ids, all);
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
      const h = opt.height ? Number(opt.height) : phone ? 844 : 800; // --height H sets the viewport height (set 1671); the default is unchanged
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1 });
      // set 1682: --seed-recent stores four game ids in freeplay.recent before the page's scripts run, so the lobby's Recently played chips render.
      if (process.argv.includes('--seed-recent')) await page.addInitScript(() => { try { localStorage.setItem('freeplay.recent', JSON.stringify(['packrip', 'keno', 'dice', 'slots'])); } catch (e) { /* private window */ } });
      await page.goto(base + '#/' + (id === 'lobby' ? '' : id), { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const tall = await page.evaluate(() => document.documentElement.scrollHeight);
      // set 1688: --scroll Y takes one screenshot at scroll position Y (a sticky dock shows only once the page is scrolled); the file name gets -sY
      const at = opt.scroll ? [opt.scroll === 'end' ? await page.evaluate(() => document.documentElement.scrollHeight) : Number(opt.scroll)] : null; // set 1691: --scroll end goes to the real bottom
      for (let f = 0; f < (at ? 1 : folds) && (at ? true : f * h < tall); f++) {
        const y = at ? at[0] : f * h;
        await page.evaluate((yy) => window.scrollTo(0, yy), y);
        await page.waitForTimeout(250);
        const file = path.join(out, at ? `${id}-${w}-s${y}.png` : `${id}-${w}-${f + 1}.png`);
        await page.screenshot({ path: file });
        console.log(file);
      }
      await page.close();
    }
  }
  console.log(`next cursor: ${ids[ids.length - 1]}`);
}

// contrast: text against the pixels it sits on, at WCAG AA (4.5:1, or 3:1 for large text). The text is hidden for the
// screenshots, so the background is what is really behind it: gradients, art and drifting particles included. Each screen
// is walked in screen-high slices that overlap, so a line under the sticky top bar is judged where it is clear. A line
// scores its 10th-percentile pixel, so a few particles do not decide it; the median pixel is reported as the background.
// Exempt: art and decoration (anything under aria-hidden, punctuation with no letters or digits, gradient-filled text, and a
// `.logo` drawn as its own background picture with transparent text).
const SLICE_OVERLAP = 160;
const readTextLines = () => {
  const bar = document.querySelector('.topbar');
  const top = bar ? bar.getBoundingClientRect().bottom : 0;
  const covers = [...document.querySelectorAll('.mg-overlay:not([hidden]), .modal-backdrop, .bw')];
  // an opaque sticky bar (a flat background at 0.9 alpha or more: the Roulette bet panel at phone widths, UI-W196-1) covers the text
  // beneath it as an overlay does; a gradient background does not count, so the topbar and the modal's action row are unchanged
  const bars = [...document.querySelectorAll('*')].filter((b) => {
    const cs = getComputedStyle(b);
    if (cs.position !== 'sticky') return false;
    const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
    if (!m) return false;
    const parts = m[1].split(',');
    return parts.length < 4 || parseFloat(parts[3]) >= 0.9;
  }).map((b) => ({ el: b, box: b.getBoundingClientRect() }));
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent.trim();
    if (!text || !/[\p{L}\p{N}]/u.test(text)) continue;
    const el = n.parentElement;
    if (!el || el.closest('script,style,svg,canvas,noscript,[aria-hidden="true"]')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    // visually hidden text (a 1 px box with a clip, the sr-only pattern, set 1676): no pixels to judge
    { const br = el.getBoundingClientRect(); if (br.width <= 1 && br.height <= 1) continue; }
    let op = 1;
    for (let p = el; p; p = p.parentElement) op *= parseFloat(getComputedStyle(p).opacity);
    if (op < 0.99) continue;
    if (cs.webkitBackgroundClip === 'text' && cs.color === 'rgba(0, 0, 0, 0)') continue;
    // a logo drawn as the element's own background picture (the 3D Gem Rush plaque, scene.css `.machine-gem-rush .logo`): the text
    // is transparent and the letters are pixels in the picture, which the art lane checks (UI lane, 2026-11-29: the four `.logo`
    // lines on gem3d and gemhd were false findings, read as 1:1 because the DOM text is transparent; the crop shows gold on dark;
    // the picture may also be an image-set (the art lane's 2x and 3x copies, 2026-11-30: the 1:1 findings on gem3d and gemhd at 1280 and 390 px came back)
    if (cs.color === 'rgba(0, 0, 0, 0)' && /^(url|image-set)\(/.test(cs.backgroundImage) && cs.backgroundClip === 'border-box' && el.classList.contains('logo')) continue;
    // text under an open overlay (an intro or result card, a modal) is covered and cannot be used until the overlay closes:
    // only the text inside the overlay counts
    if (covers.some((c) => !c.contains(el))) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter((r) => r.width > 2 && r.height > 2);
    if (!rects.length || rects.some((r) => r.top < top || r.bottom > innerHeight)) continue;
    // text fully inside an opaque sticky bar is covered: the bar's own chips and Spin are sampled instead of the text, and the text
    // cannot be seen (laps 953: board numbers 22 to 26 and 32 at 390 px sat under the Roulette bet panel). Text that shows past the
    // bar's edge is still judged.
    if (bars.some((b) => !b.el.contains(el) && rects.every((r) => r.left >= b.box.left - 0.5 && r.right <= b.box.right + 0.5 && r.top >= b.box.top - 0.5 && r.bottom <= b.box.bottom + 0.5))) continue;
    out.push({
      text: text.slice(0, 48), cls: String(el.getAttribute('class') || el.tagName).split(' ')[0], fg: cs.color,
      size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight, 10) || 400, abs: Math.round(rects[0].top + scrollY),
      rects: rects.map((r) => ({ x: r.left, y: r.top, w: r.width, h: r.height })),
    });
  }
  return out;
};
const hideText = () => {
  for (const el of document.querySelectorAll('body *')) {
    el.style.setProperty('color', 'transparent', 'important');
    el.style.setProperty('text-shadow', 'none', 'important');
    el.style.setProperty('-webkit-text-stroke', '0', 'important');
    el.style.setProperty('caret-color', 'transparent', 'important');
  }
};
const judgeLines = async ({ dataUrl, items, normal, large: needLarge }) => {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const cx = c.getContext('2d');
  cx.drawImage(img, 0, 0);
  const data = cx.getImageData(0, 0, c.width, c.height).data;
  const rgba = (s) => { const v = s.match(/[\d.]+/g).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const lin = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const out = [];
  for (const it of items) {
    const fg = rgba(it.fg);
    const large = it.size >= 24 || (it.size >= 18.66 && it.weight >= 700);
    const need = large ? needLarge : normal;
    const R = [], G = [], B = [], ratios = [];
    for (const rc of it.rects) {
      const x0 = Math.max(0, Math.floor(rc.x)), x1 = Math.min(c.width - 1, Math.floor(rc.x + rc.w));
      const y0 = Math.max(0, Math.floor(rc.y)), y1 = Math.min(c.height - 1, Math.floor(rc.y + rc.h));
      for (let y = y0; y <= y1; y += 2) for (let x = x0; x <= x1; x += 2) {
        const i = (y * c.width + x) * 4;
        R.push(data[i]); G.push(data[i + 1]); B.push(data[i + 2]);
      }
    }
    if (!R.length) continue;
    for (let k = 0; k < R.length; k++) {
      const l1 = lum(fg.a * fg.r + (1 - fg.a) * R[k], fg.a * fg.g + (1 - fg.a) * G[k], fg.a * fg.b + (1 - fg.a) * B[k]);
      const l2 = lum(R[k], G[k], B[k]);
      ratios.push((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05));
    }
    ratios.sort((x, y) => x - y);
    const ratio = ratios[Math.floor(ratios.length * 0.1)];
    const bg = [median(R), median(G), median(B)];
    out.push({ text: it.text, cls: it.cls, ratio: Math.round(ratio * 100) / 100, need, size: it.size, fg: it.fg, bg: `rgb(${bg.join(', ')})` });
  }
  return out;
};
// Accepted contrast exceptions, by the element's first class. Each one says why it is not a finding.
const CONTRAST_EXEMPT = [
  { cls: 'hr-horse', why: 'horse numbers sit on the horse art: the sampled box takes in the art\'s dark outline, but the digit stands on its own fill (gold, cyan or red: 5.7:1 or more)' },
];
const CONTRAST_NORMAL = 4.5;
const CONTRAST_LARGE = 3;
async function scrollTo(page, y) {
  // instant, and wait until the position is really y: smooth scrolling would move the text after it was read
  await page.evaluate((yy) => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo({ top: yy, left: 0, behavior: 'instant' }); }, y);
  await page.waitForFunction((yy) => Math.abs(scrollY - yy) < 1, y, { timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(40);
}
// the element on top at each point, for a failing contrast line (see contrastOf): its tag and class, its background and its opacity
const topmostAt = (points) => points.map((p) => {
  const el = document.elementFromPoint(p.x, p.y);
  if (!el) return { top: 'none', bg: '', image: '', opacity: 1 };
  const cs = getComputedStyle(el);
  let op = 1;
  for (let q = el; q; q = q.parentElement) op *= parseFloat(getComputedStyle(q).opacity);
  const b = el.getBoundingClientRect();
  return {
    top: `${el.tagName.toLowerCase()}.${String(el.getAttribute('class') || '-').split(' ')[0] || '-'}`, bg: cs.backgroundColor,
    image: cs.backgroundImage === 'none' ? 'none' : cs.backgroundImage.slice(0, 40), opacity: Math.round(op * 100) / 100,
    box: `${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)}`,
  };
});
async function contrastOf(page, where, within) {
  const found = [];
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const vh = await page.evaluate(() => innerHeight);
  const step = Math.max(200, vh - SLICE_OVERLAP);
  const seen = new Set();
  const slices = [];
  for (let y = 0; ; y += step) {
    const at = Math.min(y, Math.max(0, total - vh));
    await scrollTo(page, at);
    const items = (await page.evaluate(readTextLines)).filter((it) => {
      const k = `${it.text}|${it.abs}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    if (items.length) slices.push({ at, items });
    if (at >= total - vh) break;
  }
  await page.evaluate(hideText);
  for (const s of slices) {
    await scrollTo(page, s.at);
    // the layout can move between the two passes, so the text is read again just before its screenshot; a line keeps the
    // new place only if it is where it was, to within 4px, and is otherwise judged where the first pass saw it
    const fresh = await page.evaluate(readTextLines);
    const items = s.items.map((it) => {
      const m = fresh.find((f) => f.text === it.text && Math.abs(f.abs - it.abs) < 4);
      return m ? { ...it, rects: m.rects } : it;
    });
    const png = await page.screenshot({ type: 'png' });
    // --dialogs (set 1742): only the text inside the dialog's own box counts; the table below a scrolling dialog is clipped, not shown
    const box = within ? await page.evaluate((sel) => { const r = document.querySelector(sel) && document.querySelector(sel).getBoundingClientRect(); return r ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; }, within) : null;
    // a line is judged only when all of it lies inside the dialog's box, six pixels in from its border: a line cut by the dialog's bottom edge
    // is sampled on the gold border, which read 2.9:1 on a clear row (Stable Match, Paytable, 390 by 844)
    const inBox = (it) => !box || it.rects.every((r) => r.x >= box.l + 6 && r.x + r.w <= box.r - 6 && r.y >= box.t + 6 && r.y + r.h <= box.b - 6);
    const judged = items.filter((it) => !CONTRAST_EXEMPT.some((e) => e.cls === it.cls) && inBox(it));
    const res = await page.evaluate(judgeLines, { dataUrl: 'data:image/png;base64,' + png.toString('base64'), items: judged, normal: CONTRAST_NORMAL, large: CONTRAST_LARGE });
    for (const r of res) {
      if (r.ratio >= r.need) continue;
      // a failing line names the layer on top of its text at that moment (the Blackjack flake, Section 24 item 1): the topmost element
      // at the line's centre, its background and its opacity. The text is still hidden here; the layers above it are not.
      const it = judged.find((j) => j.text === r.text);
      const at = it && it.rects[0] ? [{ x: it.rects[0].x + it.rects[0].w / 2, y: it.rects[0].y + it.rects[0].h / 2 }] : null;
      const top = at ? (await page.evaluate(topmostAt, at))[0] : null;
      const layer = top ? `  top ${top.top} box ${top.box} at ${Math.round(at[0].x)},${Math.round(at[0].y)}, bg ${top.bg}, image ${top.image}, opacity ${top.opacity}` : '';
      found.push({ key: `${r.text}|${r.cls}`, line: `contrast ${where.padEnd(24)} ${r.ratio}:1, needs ${r.need}  "${r.text}"  ${r.fg} on ${r.bg}  ${r.size}px .${r.cls}${layer}` });
    }
  }
  return found;
}
// a screen is measured once its web fonts have loaded and its finite animations (the 0.35 s view fade) have finished. Under
// eight workers a fresh page can still be fading in after 700 ms, and a colour read then is the page behind the text, not the screen.
async function settle(page) {
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity), null, { timeout: 4000 }).catch(() => {});
}
let dialogRuns = 0; // --dialogs (set 1742): how many dialogs were opened and measured, printed so a clean run is not an empty one
async function contrast(browser, base) {
  const widths = opt.widths ? list(opt.widths).map(Number) : [390, 1280];
  const probe = await browser.newPage();
  // the lobby, every game, the Progress and Arcade pages, and the play-money page (linked from the footer on every screen)
  const ids = opt.ids ? takeIds(opt.ids, await gameIds(probe, base)).map((x) => (x === 'lobby' ? '' : x)) : [''].concat(await gameIds(probe, base), ['progress', 'arcade', 'play-money']);
  await probe.close();
  const findings = [];
  let screens = 0;
  for (const w of widths) {
    const h = opt.height ? Number(opt.height) : w < 700 ? 844 : 900; // set 1685: --height H sets the viewport height in contrast too (it was ignored)
    await workers(ids, WORKERS, async () => {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      // set 1685: --seed-recent in contrast too (the set 1682 seed was added to shots by mistake)
      if (process.argv.includes('--seed-recent')) await page.addInitScript(() => { try { localStorage.setItem('freeplay.recent', JSON.stringify(['packrip', 'keno', 'dice', 'slots'])); } catch (e) { /* private window */ } });
      // AUDIT_MEDIA_CONTRAST=more measures the lobby as a person who asks for more contrast sees it (UI-V460-5); unset, nothing changes
      if (process.env.AUDIT_MEDIA_CONTRAST) await page.emulateMedia({ contrast: process.env.AUDIT_MEDIA_CONTRAST });
      const ctx = { page, id: 'lobby' };
      page.on('pageerror', (e) => findings.push(`error    ${ctx.id}@${w} ${e.message.slice(0, 120)}`));
      await page.goto(base + '#/', { waitUntil: 'load' });
      return ctx;
    }, async (id, ctx) => {
      ctx.id = id || 'lobby';
      // a fresh document for every screen: the text is hidden inline during the scan, and a hash change would keep that
      await ctx.page.goto('about:blank');
      await ctx.page.goto(base + '#/' + id, { waitUntil: 'load' });
      await ctx.page.waitForTimeout(700);
      await settle(ctx.page);
      screens++;
      // a line counts only if it also fails on a second, fresh measurement: a particle or a shifting tile can fool one pass
      const first = await contrastOf(ctx.page, `${ctx.id}@${w}`);
      if (first.length) {
        await ctx.page.goto('about:blank');
        await ctx.page.goto(base + '#/' + id, { waitUntil: 'load' });
        await ctx.page.waitForTimeout(700);
        await settle(ctx.page);
        const again = await contrastOf(ctx.page, `${ctx.id}@${w}`);
        for (const f of first) if (again.some((g) => g.key === f.key)) findings.push(f.line);
      }
      // --dialogs (set 1742): the screen's "Your numbers" and its Paytable are opened and measured too; their text was never sampled before
      if (process.argv.includes('--dialogs')) {
        for (const name of [/^\s*Your numbers\s*$/, /paytable/i]) {
          const btn = ctx.page.locator('button, a', { hasText: name }).first();
          if (!(await btn.isVisible().catch(() => false))) continue;
          await btn.click().catch(() => {});
          await ctx.page.waitForTimeout(400);
          const label = name.source.includes('Your') ? 'numbers' : 'paytable';
          const opened = await ctx.page.locator('[role="dialog"], .modal').first().isVisible().catch(() => false);
          if (!opened) continue;
          const dl = await contrastOf(ctx.page, `${ctx.id}@${w} ${label}`, '.modal');
          dialogRuns++;
          for (const f of dl) findings.push(f.line);
          await ctx.page.keyboard.press('Escape');
          await ctx.page.waitForTimeout(250);
        }
      }
    });
  }
  return { findings, screens };
}

// keyboard: every visible control reachable with Tab, and each one showing a visible outline when it has keyboard focus. The
// Tab key is pressed from the top of each screen until every control has been visited or the screen runs out of Tab stops.
// A focused control with no outline (the global focus ring is removed or overridden) is reported; so is one Tab never reaches.
const markControls = () => {
  const sel = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"]), [role="button"], [role="link"]';
  const found = [];
  for (const el of document.querySelectorAll(sel)) {
    if (el.disabled || el.closest('[hidden],[inert],[aria-hidden="true"]')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || !el.getClientRects().length) continue;
    const n = found.length;
    el.setAttribute('data-kbd', String(n));
    found.push({ n, roving: (el.getAttribute('role') === 'tab' && !!el.closest('[role="tablist"]')) || (el.getAttribute('role') === 'radio' && !!el.closest('[role="radiogroup"]')), tag: el.tagName.toLowerCase(), text: (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.id || '').trim().replace(/\s+/g, ' ').slice(0, 40) });
  }
  return found;
};
const focusLook = () => {
  const el = document.activeElement;
  const cs = getComputedStyle(el);
  return { k: el.getAttribute('data-kbd'), ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 };
};
async function keyboardOf(page, where) {
  const found = [];
  const controls = await page.evaluate(markControls);
  if (!controls.length) return found;
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const reached = new Map();
  for (let i = 0; i < controls.length + 8; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(focusLook);
    if (f.k === null) continue; // focus is outside the controls (the browser chrome or the body)
    const k = Number(f.k);
    if (!reached.has(k)) reached.set(k, f.ring);
    else if (f.ring) reached.set(k, true);
    if (reached.size === controls.length && i > controls.length) break;
  }
  // A roving tablist or radio group is one Tab stop (those patterns: the selected item has tabindex 0 and the others are reached
  // with the arrow keys), so a Tab pass cannot reach its other items. From each such stop, ArrowRight is pressed once per item,
  // which visits every item of that group in turn; an item reached that way counts as reached, with its own focus style check.
  // A control no key reaches is still reported.
  const groups = controls.some((c) => c.roving && !reached.has(c.n)) ? await page.evaluate(() => {
    const out = [];
    for (const [list, item] of [['tablist', 'tab'], ['radiogroup', 'radio']]) {
      document.querySelectorAll(`[role="${list}"]`).forEach((g, i) => {
        const items = [...g.querySelectorAll(`[role="${item}"]`)];
        if (items.some((x) => x.getAttribute('tabindex') === '0')) out.push({ list, item, i, ids: items.map((x) => x.getAttribute('data-kbd')) });
      });
    }
    return out;
  }) : [];
  for (const g of groups) {
    await page.evaluate(({ list, item, i }) => document.querySelectorAll(`[role="${list}"]`)[i]?.querySelector(`[role="${item}"][tabindex="0"]`)?.focus(), g);
    for (let step = 0; step < g.ids.length; step++) {
      await page.keyboard.press('ArrowRight');
      const look = await page.evaluate(({ list, item }) => {
        const a = document.activeElement;
        const group = a.closest(`[role="${list}"]`);
        const cs = getComputedStyle(a);
        return { idx: group ? [...group.querySelectorAll(`[role="${item}"]`)].indexOf(a) : -1, ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 };
      }, g);
      const raw = look.idx >= 0 ? g.ids[look.idx] : null; // the item's control number, as marked before the arrow keys re-rendered it
      if (raw === null || raw === undefined) continue;
      const k = Number(raw);
      if (!reached.has(k)) reached.set(k, look.ring);
      else if (look.ring) reached.set(k, true);
    }
  }
  const tag = (c) => `${c.tag} "${c.text}"`;
  const unreached = controls.filter((c) => !reached.has(c.n));
  for (const c of unreached.slice(0, 6)) found.push(`keyboard ${where.padEnd(24)} Tab never reaches ${tag(c)}`);
  if (unreached.length > 6) found.push(`keyboard ${where.padEnd(24)} ... and ${unreached.length - 6} more not reached`);
  const noRing = controls.filter((c) => reached.has(c.n) && !reached.get(c.n));
  for (const c of noRing.slice(0, 6)) found.push(`keyboard ${where.padEnd(24)} no focus style on ${tag(c)}`);
  if (noRing.length > 6) found.push(`keyboard ${where.padEnd(24)} ... and ${noRing.length - 6} more with no focus style`);
  return found;
}
async function keyboard(browser, base) {
  const widths = opt.widths ? list(opt.widths).map(Number) : [1280];
  const probe = await browser.newPage();
  const ids = opt.ids ? takeIds(opt.ids, await gameIds(probe, base)).map((x) => (x === 'lobby' ? '' : x)) : [''].concat(await gameIds(probe, base));
  await probe.close();
  const findings = [];
  let screens = 0;
  // UI-W378-3: --height sets the viewport height (default 900); 390 with --height 390 checks a phone held sideways
  const kbHeight = opt.height && opt.height !== true ? Number(opt.height) : 900;
  for (const w of widths) {
    await workers(ids, WORKERS, async () => {
      const page = await browser.newPage({ viewport: { width: w, height: kbHeight } });
      const ctx = { page, id: 'lobby' };
      page.on('pageerror', (e) => findings.push(`error    ${ctx.id}@${w} ${e.message.slice(0, 120)}`));
      await page.goto(base + '#/', { waitUntil: 'load' });
      return ctx;
    }, async (id, ctx) => {
      ctx.id = id || 'lobby';
      await ctx.page.goto('about:blank');
      await ctx.page.goto(base + '#/' + id, { waitUntil: 'load' });
      await ctx.page.waitForTimeout(700);
      screens++;
      findings.push(...await keyboardOf(ctx.page, `${ctx.id}@${w}`));
    });
  }
  return { findings, screens };
}

// ---- `centre`: each game's stage at 1280 px against the centre of the controls under it (.bj-panel). A stage left in the left column
// reads as a fault: Pick a Box and the dice pays panels did until Section 42. CENTRE_EXEMPT names a route whose stage is meant to sit
// to one side, with the reason; it is empty today.
const CENTRE_EXEMPT = {};
const CENTRE_SELECTORS = ['.dice-panel', '.pb-grid', '.sc-grid', '.ck-screen', '.gs-screen', '.gs-hud'];
const centreOf = (selectors) => {
  // the controls under the stage; a screen without them is measured against its game column (the section's own box, which holds the title row)
  const ref = document.querySelector('.game .bj-panel') || document.querySelector('section.game');
  if (!ref) {
    // the mini-games (Catch, Dig, Echo, Lockpick, Memory, Reaction, Stack, Strike, Whack) have a .mg root, measured against the view column
    const mg = document.querySelector('.mg');
    const view = document.querySelector('.view');
    if (!mg || !view) return { ref: false, off: [], fallback: false };
    const a = mg.getBoundingClientRect();
    const v = view.getBoundingClientRect();
    const d = (a.left + a.right) / 2 - (v.left + v.right) / 2;
    return { ref: true, fallback: true, off: Math.abs(d) > 24 ? [`.mg centre ${Math.round((a.left + a.right) / 2)}, view ${Math.round((v.left + v.right) / 2)}`] : [] };
  }
  const fallback = !document.querySelector('.game .bj-panel');
  const rb = ref.getBoundingClientRect();
  const rc = (rb.left + rb.right) / 2;
  const off = [];
  for (const s of selectors) {
    const el = document.querySelector('.game ' + s);
    if (!el) continue;
    const b = el.getBoundingClientRect();
    if (b.width === 0) continue;
    const cx = (b.left + b.right) / 2;
    if (Math.abs(cx - rc) > 24) off.push(`${s} centre ${Math.round(cx)}, controls ${Math.round(rc)}`);
  }
  return { ref: true, off, fallback };
};
async function centre(browser, base) {
  const findings = [];
  let screens = 0;
  let noRef = 0;
  const noRefIds = [];
  let fallbacks = 0;
  const probe = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  let ids = await gameIds(probe, base);
  await probe.close();
  if (opt.ids) ids = takeIds(opt.ids, ids);
  await workers(ids, WORKERS, async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    return { page };
  }, async (id, ctx) => {
    const { page } = ctx;
    await page.goto(base + '#/' + id, { waitUntil: 'load' });
    await page.waitForTimeout(500);
    const r = await page.evaluate(centreOf, CENTRE_SELECTORS);
    screens++;
    if (!r.ref) { noRef++; noRefIds.push(id); return; }
    if (r.fallback) fallbacks++;
    if (CENTRE_EXEMPT[id] || !r.off.length) return;
    findings.push(`centre   ${id.padEnd(24)} ${r.off.join('; ')}`);
  });
  return { findings, screens, noRef, fallbacks, noRefIds: noRefIds.sort() };
}

// ---- `gap`: the line under a game's stage (its .dice-message) at 1280 px, against the lowest visible part of the stage above it. A line
// under 8px from the stage reads as cramped; the card games had theirs 2px into the cards until Section 45 gave them 14px. GAP_EXEMPT names
// a route whose line is clear of its stage although the measure reads 0 (the stage's own box touches the line): each reason was read by eye
// on a 1280px screenshot in Section 46.
const GAP_MIN = 8;
const GAP_EXEMPT = {
  gembreaker: 'read by eye at 1280px: about 10px from the canvas frame to the line; the canvas box is what touches it',
  coinpusher: 'read by eye at 1280px: about 12px from the shelf frame to the line',
  pachinko: 'the count boxes sit between the board and the line; the line is about 18px below them',
  ladder: 'read by eye at 1280px: about 14px from the last rung to the line',
  ladderboost: 'read by eye at 1280px: about 14px from the last rung to the line',
  coinstreak: 'read by eye at 1280px: about 14px from the last rung to the line',
  coinstreakboost: 'read by eye at 1280px: about 14px from the last rung to the line',
  walk: 'read by eye at 1280px: about 18px from the three cards to "Ends at ?"',
  walkboost: 'read by eye at 1280px: about 18px from the three cards to "Ends at ?"',
};
const gapOf = () => {
  const msg = document.querySelector('.game .dice-message');
  if (!msg) return null;
  const prev = msg.previousElementSibling;
  if (!prev) return null;
  let bottom = prev.getBoundingClientRect().bottom;
  for (const el of prev.querySelectorAll('*')) {
    const b = el.getBoundingClientRect();
    if (b.height > 0 && b.width > 0 && getComputedStyle(el).visibility !== 'hidden') bottom = Math.max(bottom, b.bottom);
  }
  return { gap: Math.round(msg.getBoundingClientRect().top - bottom), prev: (prev.getAttribute('class') || '').split(' ')[0] };
};
async function gap(browser, base) {
  const findings = [];
  let screens = 0;
  let none = 0;
  const probe = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  let ids = await gameIds(probe, base);
  await probe.close();
  if (opt.ids) ids = takeIds(opt.ids, ids);
  await workers(ids, WORKERS, async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    return { page };
  }, async (id, ctx) => {
    const { page } = ctx;
    await page.goto(base + '#/' + id, { waitUntil: 'load' });
    // the stage can draw after the load event, so wait for its message line (up to 3 s, attached as gapOf reads it), then two frames, before the read
    await page.waitForSelector('.game .dice-message', { state: 'attached', timeout: 3000 }).catch(() => {});
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const r = await page.evaluate(gapOf);
    screens++;
    if (!r) { none++; return; }
    if (GAP_EXEMPT[id] || r.gap >= GAP_MIN) return;
    findings.push(`gap      ${id.padEnd(24)} the line is ${r.gap}px under its stage (${r.prev}); needs ${GAP_MIN}px`);
  });
  return { findings, screens, none };
}

// ---- `pills`: the rows of pills under a stage (.ck-pays: the odds and rules chips) at 390 px. A set reads as a paragraph when its rows
// narrow downward (full rows, then a shorter last one, or single pills stacked). A row that holds more pills than the one above it
// (1, 1, 2, 2, 2) is reported: a shorter row sits above a fuller one. PILLS_ACCEPTED names a route with the reason.
const PILLS_ACCEPTED = {};
const pillsOf = () => {
  const out = [];
  for (const box of document.querySelectorAll('.game .ck-pays')) {
    // a pill joins a row when its vertical centre is within half a pill's height of the row's first pill (a two-line pill sits a little off)
    const rows = [];
    for (const p of box.querySelectorAll(':scope > .ck-pay')) {
      const b = p.getBoundingClientRect();
      if (b.width === 0) continue;
      const cy = (b.top + b.bottom) / 2;
      const row = rows.find((r) => Math.abs(r.cy - cy) < b.height / 2);
      if (row) row.n++;
      else rows.push({ cy, n: 1 });
    }
    const counts = rows.sort((a, b) => a.cy - b.cy).map((r) => r.n);
    if (counts.some((c, i) => i > 0 && c > counts[i - 1])) out.push(counts.join('+'));
  }
  return out;
};
async function pills(browser, base) {
  // --widths 320,390 (default 390): the narrowest phone is 320, where a row of pills breaks differently
  const widths = opt.widths ? list(opt.widths).map(Number) : [390];
  const findings = [];
  let screens = 0;
  for (const w of widths) {
    const h = Math.round(w * 2.16);
    const probe = await browser.newPage({ viewport: { width: w, height: h } });
    let ids = await gameIds(probe, base);
    await probe.close();
    if (opt.ids) ids = takeIds(opt.ids, ids);
    await workers(ids, WORKERS, async () => {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      return { page };
    }, async (id, ctx) => {
      const { page } = ctx;
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(400);
      const r = await page.evaluate(pillsOf);
      screens++;
      if (!r.length || PILLS_ACCEPTED[id]) return;
      findings.push(`pills    ${(id + '@' + w).padEnd(24)} rows of pills ${r.join(', ')} (a shorter row above a fuller one)`);
    });
  }
  return { findings, screens };
}

// ---- `header`: the game title sits beside its "← Lobby" link at a phone width (UI-1361-1). A title wider than the row used to drop
// onto its own line below the link. Beside means the title's top is within 20 px of the link's top (they share a row). HEADER_ACCEPTED
// names a route with the reason. Only the phone widths are checked: the rule that keeps the title beside the link is phone-only.
const HEADER_ACCEPTED = {
  // item 1486: the title takes its own row on purpose (UI-O1168-1, css/app.css: flex-basis 100%), so the status and the Paytable link do not squeeze it into three lines
  cyclecount: 'UI-O1168-1: the title takes its own row',
  cyclecountboost: 'UI-O1168-1: the title takes its own row',
};
const headerOf = () => {
  const head = document.querySelector('.game-head');
  const back = head && head.querySelector('a.back');
  const h = head && head.querySelector('h1:not(.sr)');
  if (!back || !h) return null;
  const b = back.getBoundingClientRect();
  const t = h.getBoundingClientRect();
  // beside = the two share a row: their vertical extents overlap (a two-line title centred on the link can start a little above it)
  return { gap: Math.round(t.top - b.top), beside: t.top < b.bottom && t.bottom > b.top };
};
async function header(browser, base) {
  // --widths 320,390 (default 390): the two phone widths, where the title is widest against the link
  const widths = opt.widths ? list(opt.widths).map(Number) : [390];
  const findings = [];
  let screens = 0;
  for (const w of widths) {
    const h = Math.round(w * 2.16);
    const probe = await browser.newPage({ viewport: { width: w, height: h } });
    let ids = await gameIds(probe, base);
    await probe.close();
    if (opt.ids) ids = takeIds(opt.ids, ids);
    await workers(ids, WORKERS, async () => {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      return { page };
    }, async (id, ctx) => {
      const { page } = ctx;
      await page.goto(base + '#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(400);
      const r = await page.evaluate(headerOf);
      if (!r) return; // a game without a game header is not measured here
      screens++;
      if (r.beside || HEADER_ACCEPTED[id]) return;
      findings.push(`header   ${(id + '@' + w).padEnd(24)} the title sits ${r.gap}px below the Lobby link's top, not beside it (a title wider than the row drops under the link)`);
    });
  }
  return { findings, screens };
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  let code = 0;
  let browser;
  try {
    // AUDIT_NO_WEBGL=1 turns WebGL off, so the flat fallback of a 3D hero is what gets measured (art lane, round 250, LY3)
    browser = await chromium.launch({ args: ['--no-sandbox', ...(process.env.AUDIT_NO_WEBGL ? ['--disable-webgl', '--disable-3d-apis'] : [])] });
    if (mode === 'list') {
      const page = await browser.newPage();
      // UI-W429-6: the non-game pages are listed too, so the tools that read this list cover them; the audit's own run is unchanged
      console.log([...(await gameIds(page, base)), 'progress', 'arcade', 'play-money'].join('\n'));
    } else if (mode === 'shots') {
      await shots(browser, base);
    } else if (mode === 'all') {
      let halfNote = null; // item 1439: which part of the routes a --halves run covered, printed before the ALL line
      // item 1430: --halves k/n runs only the k-th of n parts of the game routes (in order), in every check; the lobby and the non-game pages are not in a part, so the whole run covers them
      if (opt.halves) {
        const [k, n] = String(opt.halves).split('/').map(Number);
        if (!(n >= 1 && k >= 1 && k <= n)) { console.error(`--halves wants k/n with 1 <= k <= n, got ${opt.halves}`); process.exit(2); }
        const games = await gameIds(await browser.newPage(), base);
        const size = Math.ceil(games.length / n);
        opt.ids = games.slice((k - 1) * size, k * size).join(',');
        halfNote = `part ${k}/${n}: ${games.slice((k - 1) * size, k * size).length} of ${games.length} game routes`;
      }
      // the three checks in turn, on one browser, then the arcade stat boxes (tools/ui/arcade-hud.cjs, its own browser).
      // About eight minutes: run it in the background with --report.
      const layout = await check(browser, base);
      const contrasts = await contrast(browser, base);
      const keys = await keyboard(browser, base);
      const headers = await header(browser, base); // UI-1361-1: each game title beside its Lobby link at 320 and 390 px
      // the arcade HUD check prints each problem on its own line, indented by two spaces, after its "problems:" line
      const hud = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'arcade-hud.cjs')], { encoding: 'utf8' });
      const hudFindings = hud.status === 0 ? [] : (hud.stdout || '').split('\n').filter((l) => /^ {2}\S/.test(l)).map((l) => `hud      ${l.trim()}`);
      if (hud.status !== 0 && !hudFindings.length) hudFindings.push(`hud      arcade-hud.cjs exited ${hud.status}: ${(hud.stderr || hud.stdout || '').trim().slice(0, 200)}`);
      // the odds sweep (tools/ui/odds-split.cjs) at 390 px: each "split" line is a finding; its DONE and summary lines are not
      const oddsArgs = [path.join(__dirname, 'odds-split.cjs'), '--widths', '390', ...(opt.ids ? ['--ids', String(opt.ids)] : [])];
      // and the same check on each Paytable dialog (--paytable, set 1381); both print "split" lines as findings
      const payArgs = [path.join(__dirname, 'odds-split.cjs'), '--paytable', '--widths', '390', ...(opt.ids ? ['--ids', String(opt.ids)] : [])];
      const oddsFindings = [];
      // item 1426: the NO-ODDS counts (a screen or dialog with no "N to M" phrase at all) are information, printed before the ALL line, never a finding
      const oddsInfo = [];
      // set 1618: odds-split knows game screens only, so the non-game pages (lobby, progress, arcade, play-money) are not passed to it; an --ids list with only those skips the odds checks
      const NON_GAME = ['lobby', 'progress', 'arcade', 'play-money'];
      const oddsIds = opt.ids ? String(opt.ids).split(',').map((x) => x.trim()).filter((x) => x && !NON_GAME.includes(x)) : null;
      if (oddsIds) { oddsArgs.splice(oddsArgs.indexOf('--ids'), 2, '--ids', oddsIds.join(',')); payArgs.splice(payArgs.indexOf('--ids'), 2, '--ids', oddsIds.join(',')); }
      for (const args of (oddsIds && !oddsIds.length ? [] : [oddsArgs, payArgs])) {
        const r = require('child_process').spawnSync(process.execPath, args, { encoding: 'utf8' });
        for (const l of (r.stdout || '').split('\n')) { const m = /^NO-ODDS: (\d+) of (\d+) (game screens|Paytable dialogs)/.exec(l); if (m) oddsInfo.push(`info     odds: ${m[1]} of ${m[2]} ${m[3]} have no "N to M" phrase`); }
        oddsFindings.push(...(r.stdout || '').split('\n').filter((l) => /^split /.test(l)).map((l) => `odds     ${l.replace(/^split\s+/, '').trim()}`));
        if (r.status !== 0 && !oddsFindings.some((f) => f.includes('exited'))) oddsFindings.push(`odds     odds-split.cjs exited ${r.status}: ${(r.stderr || r.stdout || '').trim().slice(0, 200)}`);
      }
      // the control overlap check (tools/ui/overlap-check.cjs) at 390 by 844 px: each OVERLAP line is a finding; the accepted pairs print as "known" and are not
      const ovArgs = [path.join(__dirname, 'overlap-check.cjs'), ...(opt.ids ? ['--ids', String(opt.ids)] : [])];
      const ov = require('child_process').spawnSync(process.execPath, ovArgs, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
      const overlapFindings = (ov.stdout || '').split('\n').filter((l) => /^OVERLAP /.test(l)).map((l) => `overlap  ${l.replace(/^OVERLAP\s+/, '').trim()}`);
      if (ov.status !== 0 && !overlapFindings.length) overlapFindings.push(`overlap  overlap-check.cjs exited ${ov.status}: ${(ov.stderr || ov.stdout || '').trim().slice(0, 200)}`);
      const lines = [...layout.findings, ...contrasts.findings, ...keys.findings, ...headers.findings, ...oddsFindings, ...hudFindings, ...overlapFindings].sort();
      for (const k of KNOWN_LIMITS) if (layout.accepted[k.sel]) lines.push(`known    ${k.sel.padEnd(24)} x${layout.accepted[k.sel]}  ${k.why}`);
      const total = layout.findings.length + contrasts.findings.length + keys.findings.length + headers.findings.length + oddsFindings.length + hudFindings.length + overlapFindings.length;
      lines.push(...oddsInfo);
      if (halfNote) lines.push('info     ' + halfNote);
      lines.push(total ? `ALL: ${total} finding(s): layout ${layout.findings.length}, contrast ${contrasts.findings.length}, keyboard ${keys.findings.length}, header ${headers.findings.length}, odds ${oddsFindings.length}, arcade HUD ${hudFindings.length}` :`ALL: clean (layout ${layout.screens} screens, contrast ${contrasts.screens} screens, keyboard ${keys.screens} screens, arcade HUD 9 routes)`);
      lines.forEach((l) => console.log(l));
      code = total ? 1 : 0;
      if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), lines.join('\n') + `\nDONE exit=${code}\n`);
    } else if (mode === 'keyboard') {
      const { findings, screens } = await keyboard(browser, base);
      const lines = [...findings].sort();
      lines.push(findings.length ? `KEYBOARD: ${findings.length} line(s) on ${screens} screens` : `KEYBOARD: clean (${screens} screens)`);
      lines.forEach((l) => console.log(l));
      code = findings.length ? 1 : 0;
      if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), lines.join('\n') + `\nDONE exit=${code}\n`);
    } else if (mode === 'pills') {
      const { findings, screens } = await pills(browser, base);
      const lines = [...findings].sort();
      lines.push(findings.length ? `PILLS: ${findings.length} set(s) of pills have a shorter row above a fuller one, on ${screens} screens at ${opt.widths ? list(opt.widths).join(', ') : '390'} px` : `PILLS: clean (${screens} screens at ${opt.widths ? list(opt.widths).join(', ') : '390'} px)`);
      lines.forEach((l) => console.log(l));
      code = findings.length ? 1 : 0;
      if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), lines.join('\n') + `\nDONE exit=${code}\n`);
    } else if (mode === 'header') {
      const { findings, screens } = await header(browser, base);
      const lines = [...findings].sort();
      const at = opt.widths ? list(opt.widths).join(', ') : '390';
      lines.push(findings.length ? `HEADER: ${findings.length} game title(s) sit below their Lobby link on ${screens} screens at ${at} px` : `HEADER: clean (${screens} game screens at ${at} px; each title beside its Lobby link)`);
      lines.forEach((l) => console.log(l));
      code = findings.length ? 1 : 0;
      if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), lines.join('\n') + `\nDONE exit=${code}\n`);
    } else if (mode === 'gap') {
      const { findings, screens, none } = await gap(browser, base);
      const lines = [...findings].sort();
      lines.push(findings.length ? `GAP: ${findings.length} line(s) under ${GAP_MIN}px from their stage on ${screens} screens` : `GAP: clean (${screens} screens at 1280 px; ${screens - none} with a line under a stage, ${none} with no line)`);
      lines.forEach((l) => console.log(l));
      code = findings.length ? 1 : 0;
      if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), lines.join('\n') + `\nDONE exit=${code}\n`);
    } else if (mode === 'centre') {
      const { findings, screens, noRef, fallbacks, noRefIds } = await centre(browser, base);
      const lines = [...findings].sort();
      if (noRefIds.length) lines.push(`not measured (no game section): ${noRefIds.join(', ')}`);
      lines.push(findings.length ? `CENTRE: ${findings.length} stage(s) off-centre on ${screens} screens` : `CENTRE: clean (${screens} screens at 1280 px; ${screens - noRef - fallbacks} against their controls, ${fallbacks} against their game column, ${noRef} not measured: no game section)`);
      lines.forEach((l) => console.log(l));
      code = findings.length ? 1 : 0;
      if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), lines.join('\n') + `\nDONE exit=${code}\n`);
    } else if (mode === 'contrast') {
      const { findings, screens } = await contrast(browser, base);
      const lines = [...findings].sort();
      if (process.argv.includes('--dialogs')) lines.push(`dialogs measured: ${dialogRuns}`);
      lines.push(findings.length ? `CONTRAST: ${findings.length} line(s) under WCAG AA on ${screens} screens` : `CONTRAST: clean (${screens} screens at ${opt.widths ? list(opt.widths).join(', ') : '390, 1280'} px)`);
      lines.forEach((l) => console.log(l));
      code = findings.length ? 1 : 0;
      if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), lines.join('\n') + `\nDONE exit=${code}\n`);
    } else if (mode === 'check') {
      const { findings, accepted, screens, control } = await check(browser, base);
      const lines = [...findings].sort(); // a copy: the known-limit lines below must not count as findings
      for (const k of KNOWN_LIMITS) if (accepted[k.sel]) lines.push(`known    ${k.sel.padEnd(24)} x${accepted[k.sel]}  ${k.why}`);
      const controlOk = !opt.control || (control.seen > 0 && control.hit === control.seen);
      if (opt.control) lines.push(controlOk ? `CONTROL: a child 7px past the gutter was flagged on all ${control.seen} screens` : `CONTROL: missed on ${control.seen - control.hit} of ${control.seen} screens`);
      lines.push(findings.length ? `AUDIT: ${findings.length} finding(s) on ${screens} game screens and the lobby` : `AUDIT: clean (${screens} game screens and the lobby)`);
      lines.forEach((l) => console.log(l));
      code = (findings.length || !controlOk) ? 1 : 0;
      if (opt.report && opt.report !== true) fs.writeFileSync(String(opt.report), lines.join('\n') + `\nDONE exit=${code}\n`);
    } else {
      throw new Error(`unknown mode "${mode}" (use check, list, shots, contrast, keyboard, centre, gap, pills, header, source or all)`);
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
