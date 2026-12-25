#!/usr/bin/env node
// Pixel contrast of the text matched by a selector (UI-W305). Opens a route at a phone width, hides each
// matched leaf's text, samples the pixels behind it, and prints the WCAG ratio. Gradient-filled and
// transparent-colour text is exempt (the audit's rule) and reported as such.
//
// Usage: node tools/ui/text-contrast.cjs --route lobby --sel ".tile-title" [--width 390] [--visit dice,slots] [--unclaimed]
// Exit 0 when every measured line is at least 4.5:1; 1 when any is below; 2 when nothing matched.
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : dflt; };
const route = opt('--route', 'lobby');
const sel = opt('--sel', '');
const width = Number(opt('--width', '390'));
const height = Number(opt('--height', '844')); // UI-W382-2: the viewport height (844 by 390 is a phone held sideways)
const hover = args.includes('--hover'); // hover each element before sampling (desktop hover state, UI-W318)
const hoverWait = Number(opt('--hover-wait', '0')); // UI-W368-1: ms to wait after the hover before sampling (lets a 0.9 s shine sweep finish)
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');
const lum = (rgb) => { const c = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const hi = Math.max(lum(a), lum(b)), lo = Math.min(lum(a), lum(b)); return (hi + 0.05) / (lo + 0.05); };

(async () => {
  if (!sel) { console.log('need --sel'); process.exit(2); }
  const browser = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  // --unclaimed: seed the store as unclaimed today (the lobby shows its Collect card), before any page loads (UI-W368)
  if (args.includes('--unclaimed')) await p.addInitScript(() => { try { localStorage.setItem('freeplay.v1', JSON.stringify({ claimedDay: '2000-01-01', balance: 0 })); } catch (e) {} });
  // --visit a,b: open these game routes first, so the lobby shows recently played state (the jump chips, UI-W348)
  const visit = opt('--visit', '');
  for (const id of visit ? visit.split(',').filter(Boolean) : []) { await p.goto('http://127.0.0.1:8765/#/' + id, { waitUntil: 'load' }); await p.waitForTimeout(300); }
  await p.goto('http://127.0.0.1:8765/#/' + route, { waitUntil: 'load' });
  await p.waitForTimeout(1200);
  // --open "Label": click the button whose text contains the label first (for example, a dialog)
  const openLabel = opt('--open', '');
  if (openLabel) { await p.locator('button').filter({ hasText: openLabel }).first().click({ timeout: 8000 }); await p.waitForTimeout(700); }
  // --type "text": fill the lobby search (.game-search) before measuring, for states that only show while a query is typed
  const typeText = opt('--type', '');
  if (typeText) { await p.locator('.game-search').first().fill(typeText, { timeout: 8000 }); await p.waitForTimeout(500); }
  const n = await p.evaluate(s => { const els = [...document.querySelectorAll(s)].filter(e => e.offsetParent && e.textContent.trim()); els.forEach((e, i) => e.setAttribute('data-tc', String(i))); return els.length; }, sel);
  if (!n) { console.log(`NOMATCH ${route} ${sel}`); await browser.close(); process.exit(2); }
  const rows = [];
  for (let i = 0; i < n; i++) {
    const el = p.locator(`[data-tc="${i}"]`);
    const info = await el.evaluate(e => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { text: e.textContent.trim().slice(0, 36), color: cs.color, clip: cs.backgroundClip + cs.webkitBackgroundClip, box: { x: r.left, y: r.top, w: r.width, h: r.height } }; });
    if (info.box.w < 2 || info.box.h < 2) continue;
    if (hover) {
      await el.hover({ timeout: 4000 }).catch(() => {});
      if (hoverWait) await p.waitForTimeout(hoverWait);
      // UI-W371-1: hovering can scroll or lift the element, so the sampled box is read again after the hover
      const bb = await el.boundingBox().catch(() => null);
      if (bb) info.box = { x: bb.x, y: bb.y, w: bb.width, h: bb.height };
    }
    if (/rgba\(0, 0, 0, 0\)/.test(info.color) || /text/.test(info.clip)) { rows.push({ exempt: true, line: info.text }); continue; }
    await el.evaluate(e => { e.style.color = 'transparent'; e.style.textShadow = 'none'; });
    const png = await p.screenshot({ clip: { x: info.box.x, y: info.box.y, width: info.box.w, height: info.box.h } });
    await el.evaluate(e => { e.style.color = ''; e.style.textShadow = ''; });
    const px = await p.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; const o = []; for (let k = 0; k < d.length; k += 4) o.push([d[k], d[k + 1], d[k + 2]]); return o; }, png.toString('base64'));
    const sorted = px.map(q => [q, lum(q)]).sort((a, c) => a[1] - c[1]);
    const med = sorted[Math.floor(sorted.length / 2)][0];
    const m = info.color.match(/rgba?\(([^)]+)\)/); if (!m) continue;
    const fg = m[1].split(',').map(v => parseFloat(v));
    const r = ratio(fg.slice(0, 3), med);
    rows.push({ r, line: `${r.toFixed(2)}:1 on rgb(${med.join(',')}) | ${info.text}` });
  }
  await browser.close();
  const solid = rows.filter(x => !x.exempt).sort((a, c) => a.r - c.r);
  if (process.env.LIST_LOW) for (const x of solid) if (x.r < 4.5) console.log('  below 4.5: ' + x.line);
  const low = solid.filter(x => x.r < 4.5).length;
  console.log(`${low ? 'FAIL' : 'PASS'} ${route} ${sel}: ${solid.length} measured, ${rows.length - solid.length} exempt; lowest ${solid[0] ? solid[0].line : 'none'}; highest ${solid[solid.length - 1] ? solid[solid.length - 1].line : 'none'}`);
  process.exit(low ? 1 : 0);
})();
