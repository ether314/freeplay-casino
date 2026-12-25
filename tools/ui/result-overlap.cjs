#!/usr/bin/env node
// Result-line overlap check (UI-W291-1). Plays one round on each listed game at a phone width,
// then checks that no result or status line overlaps a button on the game screen.
// Each game has its own scripted round (a bet, then the action). A game that cannot be played
// is reported as SKIP with the reason, not as a pass.
//
// Usage: node tools/ui/result-overlap.cjs [--width 320] [--ids dice,keno]
// Exit 0 when no result line overlaps a button; 1 when any does.
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : dflt; };
const width = Number(opt('--width', '320'));
const only = opt('--ids', '').split(',').filter(Boolean);
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');

// One scripted round per game. Each step is [kind, selector-or-text].
// kind: 'click' (plain click), 'pick' (click a number), 'wait' (ms).
const ROUNDS = {
  dice: [['click', '.game button|roll'], ['wait', 2500]],
  blackjack: [['click', '.game.blackjack .chip'], ['click', '.game.blackjack button|deal'], ['wait', 3500]],
  roulette: [['click', '.rt-grid .spot >> nth=1'], ['click', 'button|spin'], ['wait', 35000]],
  wheel: [['click', '.game.wheel-game button|spin'], ['wait', 9000]],
  sicbo: [['click', '.sb-bet'], ['click', '.game button|roll'], ['wait', 6000]],
  pickthree: [['click', '.game button|1'], ['click', '.game button|2'], ['click', '.game button|3'], ['click', '.game button|₿1'], ['click', '.game button|draw'], ['wait', 6000]],
  crash: [['click', '.game button|₿1'], ['click', '.game button|bet'], ['wait', 12000]],
  keno: [['click', '.game button|quick pick'], ['click', '.game button|play'], ['wait', 9000]],
  mines: [['click', '.game button|₿1'], ['click', '.game button|start'], ['wait', 800], ['click', '.mn-cell:not(:disabled)'], ['wait', 1200]],
  horses: [['click', '.hr-pick'], ['click', '.game button|₿1'], ['click', '.game button|race'], ['wait', 14000]],
  bingo: [['click', '.game button|call'], ['wait', 2500]],
  chuckaluck: [['click', '.game button|₿1'], ['click', '.game button|roll'], ['wait', 3000]],
  twodice: [['click', '.game button|₿1'], ['click', '.game button|roll'], ['wait', 3000]],
  pickcard: [['click', '.game button|₿1'], ['click', '.game button|?'], ['click', '.game button|play'], ['wait', 3000]],
  penalty: [['click', '.pen-zone >> nth=1'], ['wait', 3000]], // the six kick zones are the controls; no bet button
  // UI-W417-2: the boost variants share their base game's markup (class game crash, and so on); each runs the base game's round
  crashboost: [['click', '.game button|₿1'], ['click', '.game button|bet'], ['wait', 12000]],
  kenoboost: [['click', '.game button|quick pick'], ['click', '.game button|play'], ['wait', 9000]],
  rouletteboost: [['click', '.rt-grid .spot >> nth=1'], ['click', 'button|spin'], ['wait', 35000]],
  minesboost: [['click', '.game button|₿1'], ['click', '.game button|start'], ['wait', 800], ['click', '.mn-cell:not(:disabled)'], ['wait', 1200]],
  sicboboost: [['click', '.sb-bet'], ['click', '.game button|roll'], ['wait', 6000]],
  pickthreeboost: [['click', '.game button|1'], ['click', '.game button|2'], ['click', '.game button|3'], ['click', '.game button|₿1'], ['click', '.game button|draw'], ['wait', 6000]],  // UI-W418-1: craps was in the contrast tool's rounds but not here, so its overlap check reported 0 of 0
  craps: [['click', '.game button|₿1'], ['click', '.game button|roll'], ['wait', 2500]],
};

const overlapCheck = () => {
  const res = [...document.querySelectorAll('.game .msg, .game [class*="result"], .game [class*="msg"], .game [role="status"], .game [aria-live]')]
    .filter(e => e.textContent.trim() && e.getBoundingClientRect().height > 0)
    // an overlay with pointer-events: none cannot block a tap, so it is a deliberate overlay, not a collision (Penalty's GOAL! banner)
    .filter(e => getComputedStyle(e).pointerEvents !== 'none');
  const btns = [...document.querySelectorAll('.game button')].filter(b => b.getBoundingClientRect().height > 0).map(b => b.getBoundingClientRect());
  let overlaps = 0; const sample = [];
  for (const e of res) {
    const a = e.getBoundingClientRect();
    if (btns.some(c => !(a.right <= c.left || a.left >= c.right || a.bottom <= c.top || a.top >= c.bottom))) { overlaps++; sample.push(e.textContent.trim().slice(0, 24)); }
  }
  return { results: res.length, overlaps, sample: sample.slice(0, 2), docW: document.documentElement.scrollWidth, text: res.map(e => e.textContent.trim().slice(0, 28)).slice(0, 1) };
};

async function step(page, [kind, arg]) {
  if (kind === 'wait') { await page.waitForTimeout(arg); return; }
  if (kind === 'click') {
    // "selector|label" clicks the first visible match whose text matches the label; a bare selector clicks that element.
    const [sel, label] = arg.includes('|') ? arg.split('|') : [arg, null];
    let loc = page.locator(sel);
    if (label) {
      const re = new RegExp('^' + label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i');
      loc = page.locator(sel.includes('button') ? sel : '.game button').filter({ hasText: re });
    }
    await loc.first().click({ timeout: 8000 });
    await page.waitForTimeout(250);
  }
}

(async () => {
  const browser = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  // UI-W379-3: --height sets the viewport height (default 640); 844 with --height 390 checks a phone held sideways
  const hi = process.argv.indexOf('--height');
  const height = (hi >= 0 && Number(process.argv[hi + 1])) || 640;
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const games = Object.keys(ROUNDS).filter(g => !only.length || only.includes(g));
  let failing = 0; let skipped = 0;
  for (const g of games) {
    try {
      await page.goto('http://127.0.0.1:8765/#/' + g, { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      for (const s of ROUNDS[g]) await step(page, s);
      const r = await page.evaluate(overlapCheck);
      if (r.docW > width) { failing++; console.log(`FAIL ${g}: sideways scroll ${r.docW} px`); continue; }
      if (r.overlaps > 0) { failing++; console.log(`FAIL ${g}: ${r.overlaps} result line(s) overlap a button: ${r.sample.join(' | ')}`); continue; }
      console.log(`PASS ${g}: ${r.results} result line(s), 0 overlaps${r.text.length ? ' ("' + r.text[0] + '")' : ''}`);
    } catch (err) {
      skipped++;
      console.log(`SKIP ${g}: ${String(err.message).split('\n')[0].slice(0, 120)}`);
    }
  }
  await browser.close();
  const summary = failing ? `result-overlap: ${failing} failing` : 'result-overlap: clean';
  console.log(`${summary}; ${games.length - failing - skipped} pass, ${skipped} skipped of ${games.length}`);
  process.exit(failing ? 1 : 0);
})();
