#!/usr/bin/env node
// Result-line contrast (UI-W298-1). Plays one round per fresh browser page at a phone width,
// reads the result line's text colour, hides the text, samples the pixels behind it, and
// prints the WCAG ratio (median background). Repeats rounds until each outcome colour has been
// seen once, or until --tries is used up. A fresh page per round keeps a long run from closing.
//
// Usage: node tools/ui/result-contrast.cjs --ids dice [--width 390] [--tries 8]
// Exit 0 when every measured outcome is at least 4.5:1; 1 when any is below; 2 when an outcome
// could not be reached within --tries.
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : dflt; };
const id = opt('--ids', 'dice');
const width = Number(opt('--width', '390'));
const height = Number(opt('--height', '844')); // UI-W380-3: the viewport height (844 by 390 is a phone held sideways)
// UI-W359-1: the full run defaults to 16 tries, because keno and horses reached only one outcome in 8 tries (both pass at 16).
const tries = Number(opt('--tries', id === 'all' ? '16' : '8'));
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');
const { execFileSync } = require('child_process');
const report = opt('--report', '');
// --ids all runs every game in turn (one child process each) and writes the lines to --report.
if (id === 'all') {
  const games = ['dice','wheel','crash','roulette','sicbo','hilo','craps','pickthree','keno','mines','horses','chuckaluck','twodice','pickcard','penalty','bothblack'];
  const lines = []; let bad = 0;
  for (const g of games) {
    let out = '';
    try { out = execFileSync('node', [__filename, '--ids', g, '--width', String(width), '--tries', String(tries)], { encoding: 'utf8', timeout: 600000 }); }
    catch (e) { out = (e.stdout || '') + (e.message ? '' : ''); bad++; }
    lines.push(...out.trim().split('\n').filter(Boolean));
  }
  lines.push(bad ? 'result-contrast all: ' + bad + ' game(s) with a failure or an unreached outcome' : 'result-contrast all: every game passes');
  const txt = lines.join('\n');
  console.log(txt);
  if (report) require('fs').writeFileSync(report, txt + '\nDONE\n');
  process.exit(bad ? 1 : 0);
}

// Setup and action per game. A setup step runs before the action on each fresh page.
const GAMES = {
  dice: { setup: [['click', '.game button|₿1'], ['wait', 300]], action: [['click', '.game button|roll'], ['wait', 2500]], msg: '.dice-message' },
  wheel: { setup: [], action: [['click', '.game.wheel-game button|spin'], ['wait', 9000]], msg: '.dice-message' },
  crash: { setup: [['click', '.game button|₿1'], ['click', '.game button|1.5×'], ['wait', 300]], action: [['click', '.game button|bet'], ['wait', 12000]], msg: '.crash-message' },
  roulette: { setup: [['click', '.spot[data-key="red"]'], ['wait', 300]], action: [['click', 'button|spin'], ['wait', 35000]], msg: '.rl-msg' },
  // UI-W353: hi-lo deals one card, calls higher, and reads the message; craps passes a line bet and rolls.
  hilo: { setup: [['click', '.game button|₿1'], ['wait', 200]], action: [['click', '.game button|deal'], ['wait', 900], ['click', '.game button|lower*'], ['wait', 1500]], msg: '.dice-message' },
  craps: { setup: [['click', '.game button|₿1'], ['wait', 200]], action: [['click', '.game button|roll'], ['wait', 2500]], msg: '.dice-message' },
  sicbo: { setup: [['click', '.sb-bet'], ['wait', 200]], action: [['click', '.game button|roll'], ['wait', 6000]], msg: '.dice-message' },
  pickthree: { setup: [['click', '.game button|1'], ['click', '.game button|2'], ['click', '.game button|3'], ['click', '.game button|₿1'], ['wait', 200]], action: [['click', '.game button|draw'], ['wait', 6000]], msg: '.dice-message' },
  keno: { setup: [['click', '.game button|quick pick'], ['wait', 200]], action: [['click', '.game button|play'], ['wait', 9000]], msg: '.dice-message' },
  mines: { setup: [['click', '.game button|₿1'], ['click', '.game button|start'], ['wait', 800]], action: [['click', '.mn-cell:not(:disabled)'], ['wait', 600], ['click', '.mn-cell:not(:disabled)'], ['wait', 600], ['click', '.mn-cell:not(:disabled)'], ['wait', 600], ['click', '.mn-cell:not(:disabled)'], ['wait', 1200]], msg: '.dice-message' },
  horses: { setup: [['click', '.hr-pick'], ['click', '.game button|₿1'], ['wait', 200]], action: [['click', '.game button|race'], ['wait', 14000]], msg: '.dice-message' },
  bingo: { setup: [], action: [['click', '.game button|call'], ['wait', 2500]], msg: '.dice-message' },
  chuckaluck: { setup: [['click', '.game button|1'], ['click', '.game button|₿1'], ['wait', 200]], action: [['click', '.game button|roll'], ['wait', 3000]], msg: '.dice-message' },
  twodice: { setup: [['click', '.game button|7'], ['click', '.game button|₿1'], ['wait', 200]], action: [['click', '.game button|roll'], ['wait', 3000]], msg: '.dice-message' },
  pickcard: { setup: [['click', '.game button|₿1'], ['click', '.game button|?'], ['wait', 200]], action: [['click', '.game button|play'], ['wait', 3000]], msg: '.dice-message' },
  penalty: { setup: [], action: [['click', '.pen-zone >> nth=1'], ['wait', 3000]], msg: '.pen-banner' },
  // UI-W358-1: two cards, resolved on Deal; each fresh page is one round, so both outcomes are reached in a few tries.
  bothblack: { setup: [['click', '.game button|₿1'], ['wait', 200]], action: [['click', '.game button|deal'], ['wait', 1500]], msg: '.dice-message' },
};

const lum = (rgb) => { const c = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const hi = Math.max(lum(a), lum(b)), lo = Math.min(lum(a), lum(b)); return (hi + 0.05) / (lo + 0.05); };

async function step(page, [kind, arg]) {
  if (kind === 'wait') { await page.waitForTimeout(arg); return; }
  const [sel, label] = arg.includes('|') ? arg.split('|') : [arg, null];
  let loc = page.locator(sel);
  if (label) {
    // a trailing * makes the label a prefix match (for example 'lower*' for the button 'Lower ▼0.96×', UI-W353)
    const prefix = label.endsWith('*');
    const txt = prefix ? label.slice(0, -1) : label;
    const re = new RegExp('^' + txt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (prefix ? '' : '$'), 'i');
    loc = page.locator(sel.includes('button') ? sel : '.game button').filter({ hasText: re });
  }
  await loc.first().click({ timeout: 8000 });
  await page.waitForTimeout(250);
}

(async () => {
  const game = GAMES[id];
  if (!game) { console.log(`SKIP ${id}: no round defined`); process.exit(2); }
  const browser = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const seen = new Map();
  let failing = 0;
  for (let n = 0; n < tries && seen.size < 2; n++) {
    // UI-W380-3: --height sets the viewport height (default 844); 844 with --height 390 checks a phone held sideways
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    try {
      await page.goto('http://127.0.0.1:8765/#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(1000);
      for (const s of [...game.setup, ...game.action]) await step(page, s);
      const el = page.locator(game.msg).filter({ hasText: /\S/ }).first();
      if (!(await el.count())) { await page.close(); continue; }
      const info = await el.evaluate(e => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { text: e.textContent.trim().slice(0, 48), color: getComputedStyle(e).color, box: { x: r.left, y: r.top, w: r.width, h: r.height } }; });
      const outcome = /no win|no prize|nothing this|not this|not this time|before you cashed|lost|loses|lose\b|saved!|was blank/i.test(info.text) ? 'lose' : 'win';
      const key = outcome + ' ' + info.color;
      if (seen.has(key)) { await page.close(); continue; }
      await el.evaluate(e => { e.style.color = 'transparent'; e.style.textShadow = 'none'; });
      const png = await page.screenshot({ clip: { x: info.box.x, y: info.box.y, width: info.box.w, height: info.box.h } });
      const px = await page.evaluate(async (b64) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data; const out = [];
        for (let i = 0; i < d.length; i += 4) out.push([d[i], d[i + 1], d[i + 2]]);
        return out;
      }, png.toString('base64'));
      const sorted = px.map(q => [q, lum(q)]).sort((a, c) => a[1] - c[1]);
      const med = sorted[Math.floor(sorted.length / 2)][0];
      const fg = info.color.match(/rgba?\(([^)]+)\)/)[1].split(',').map(v => parseFloat(v));
      const r = ratio(fg.slice(0, 3), med);
      seen.set(key, r);
      if (r < 4.5) failing++;
      console.log(`${r >= 4.5 ? 'PASS' : 'FAIL'} ${id} ${outcome} ${info.color} ${r.toFixed(2)}:1 on rgb(${med.join(',')}) | "${info.text}"`);
    } catch (err) {
      console.log(`ERROR ${id} try ${n + 1}: ${String(err.message).split('\n')[0].slice(0, 100)}`);
    }
    await page.close();
  }
  await browser.close();
  if (failing) { console.log(`result-contrast ${id}: ${failing} below 4.5:1`); process.exit(1); }
  if (seen.size < 2) { console.log(`result-contrast ${id}: only ${seen.size} outcome colour(s) in ${tries} tries`); process.exit(2); }
  console.log(`result-contrast ${id}: ${seen.size} outcome colours, all at least 4.5:1`);
  process.exit(0);
})();
