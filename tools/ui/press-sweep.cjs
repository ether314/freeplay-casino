#!/usr/bin/env node
// UI press-state sweep (UI-W272-1). For each route, opens the screen at a phone width,
// presses each visible enabled control inside the game column with the mouse, reads its
// computed transform and box-shadow while pressed, then releases the pointer OFF the control
// so no click fires (no bets placed, no rounds started). A control whose transform and
// box-shadow do not change while pressed is reported as a press gap for review.
//
// Usage:
//   node tools/ui/press-sweep.cjs [--ids a,b,c] [--width 390] [--max 12] [--report FILE]
// Exit 0 when no gaps are found, 1 when any are found. Controls that are disabled at rest
// are skipped (a disabled control correctly does not press).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
};
const width = Number(opt('--width', '390'));
const max = Number(opt('--max', '12'));
const report = opt('--report', '');
let ids = opt('--ids', '');
const root = path.resolve(__dirname, '..', '..');

if (!ids) {
  ids = execFileSync('node', [path.join(root, 'tools/ui/audit.cjs'), 'list'], { cwd: root })
    .toString().split('\n').map(s => s.trim()).filter(Boolean).join(',');
}
const routes = ids.split(',').filter(Boolean);

const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');

(async () => {
  const browser = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width, height: Number(opt('--height', '844')) }, deviceScaleFactor: 1 });

  async function recheck(route, index) {
    await page.goto('http://127.0.0.1:8765/#/' + route, { waitUntil: 'load' });
    await page.waitForTimeout(700);
    const tagged = await page.evaluate(idx => {
      const scope = document.querySelector('.game') || document.querySelector('main') || document.body;
      const els = [...scope.querySelectorAll('button, [role="button"]')].filter(el => {
        const r = el.getBoundingClientRect(); const st = getComputedStyle(el);
        if (r.width < 8 || r.height < 8 || st.visibility === 'hidden' || st.display === 'none') return false;
        if (el.disabled || el.closest('[hidden], [aria-hidden="true"]')) return false;
        if (/(^|\s)link(\s|$)/.test(String(el.className))) return false;
        return !(r.bottom < 0 || r.top > window.innerHeight * 4);
      });
      const el = els[idx];
      if (!el) return false;
      el.setAttribute('data-press-probe', 'recheck');
      return true;
    }, index);
    if (!tagged) return false;
    const loc = page.locator('[data-press-probe="recheck"]');
    await loc.scrollIntoViewIfNeeded().catch(() => {});
    const box = await loc.boundingBox().catch(() => null);
    if (!box) return false;
    const read = () => loc.evaluate(e => { const s = getComputedStyle(e); return s.transform + '|' + s.boxShadow; });
    const rest = await read();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(200);
    const pressed = await read();
    await page.mouse.move(2, 2);
    await page.mouse.up();
    await page.waitForTimeout(350);
    return rest !== pressed;
  }
  const gaps = [];
  let tested = 0;
  let covered = 0;
  for (const id of routes) {
    try {
      await page.goto('http://127.0.0.1:8765/#/' + id, { waitUntil: 'load' });
      await page.waitForTimeout(700);
      const controls = await page.evaluate(max => {
        const out = [];
        const scope = document.querySelector('.game') || document.querySelector('main') || document.body;
        const els = scope.querySelectorAll('button, [role="button"]');
        for (const el of els) {
          if (out.length >= max) break;
          const r = el.getBoundingClientRect();
          const st = getComputedStyle(el);
          if (r.width < 8 || r.height < 8 || st.visibility === 'hidden' || st.display === 'none') continue;
          if (el.disabled || el.closest('[hidden], [aria-hidden="true"]')) continue;
          // Text links styled as links (for example "Paytable") are not pressed by design; they are not controls.
          if (/(^|\s)link(\s|$)/.test(String(el.className))) continue;
          if (r.bottom < 0 || r.top > window.innerHeight * 4) continue;
          el.setAttribute('data-press-probe', String(out.length));
          out.push({ i: out.length, cls: String(el.className).slice(0, 40), text: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 18) });
        }
        return out;
      }, max);
      for (const c of controls) {
        const loc = page.locator(`[data-press-probe="${c.i}"]`);
        await loc.scrollIntoViewIfNeeded().catch(() => {});
        const box = await loc.boundingBox().catch(() => null);
        if (!box) continue;
        // A control under a sticky panel or an overlay cannot be pressed by a pointer: skip it, and say so.
        const hit = await loc.evaluate((e, pt) => { const h = document.elementFromPoint(pt.x, pt.y); return !!h && (h === e || e.contains(h)); }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
        if (!hit) { covered++; continue; }
        const read = () => loc.evaluate(e => { const s = getComputedStyle(e); return s.transform + '|' + s.boxShadow; });
        const rest = await read();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(200);
        const pressed = await read();
        // Release off the control: the click does not fire, so the sweep changes no state.
        await page.mouse.move(2, 2);
        await page.mouse.up();
        await page.waitForTimeout(350); // let the release transition finish before the next control's rest read
        tested++;
        if (rest === pressed) {
          // Re-check once on a freshly loaded page: a control measured right after another control's
          // release can read a transition still in progress. Only a gap that fails twice is reported.
          if (await recheck(id, c.i)) continue;
          gaps.push({ route: id, cls: c.cls, text: c.text, rest, pressed });
        }
      }
    } catch (err) {
      gaps.push({ route: id, cls: 'ERROR', text: String(err.message).slice(0, 80) });
    }
  }
  await browser.close();
  const lines = [`press-sweep at ${width} px: ${routes.length} routes, ${tested} controls pressed, ${covered} covered (skipped), ${gaps.length} gap(s).`];
  for (const g of gaps) lines.push(`GAP ${g.route} | ${g.cls} | ${g.text}${g.rest !== undefined ? ' | rest ' + g.rest + ' | pressed ' + g.pressed : ''}`);
  const out = lines.join('\n');
  console.log(out);
  if (report) fs.writeFileSync(report, out + '\nDONE\n');
  process.exit(gaps.length ? 1 : 0);
})();
