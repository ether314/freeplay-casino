#!/usr/bin/env node
// Paytable contrast (UI-W303). Opens each game's Paytable at a phone width, hides each solid-colour
// text element in the dialog, samples the pixels behind it, and prints the WCAG ratio. Gradient-filled
// and transparent-colour text is reported as exempt (the audit's rule), not measured.
//
// Usage: node tools/ui/paytable-contrast.cjs --ids slots,bellbonus [--width 390]
// Exit 0 when every solid-colour line is at least 4.5:1; 1 when any is below; 2 when a game has no Paytable.
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : dflt; };
const ids = opt('--ids', 'slots').split(',').filter(Boolean);
const width = Number(opt('--width', '390'));
const { chromium } = require('playwright');
const { chromiumOptions } = require('../chromium.cjs');

const lum = (rgb) => { const c = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const hi = Math.max(lum(a), lum(b)), lo = Math.min(lum(a), lum(b)); return (hi + 0.05) / (lo + 0.05); };

(async () => {
  const browser = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  let failing = 0; let noPaytable = 0;
  for (const id of ids) {
    const p = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 1 });
    try {
      await p.goto('http://127.0.0.1:8765/#/' + id, { waitUntil: 'load' });
      await p.waitForTimeout(1200);
      const pt = p.locator('button, a').filter({ hasText: /^paytable$/i }).first();
      if (!(await pt.count())) { console.log(`NOPAYTABLE ${id}`); noPaytable++; await p.close(); continue; }
      await pt.click(); await p.waitForTimeout(700);
      const n = await p.evaluate(() => { const d = document.querySelector('[role="dialog"]'); if (!d) return -1; const els = [...d.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim() && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'); els.forEach((e, i) => e.setAttribute('data-dlg', String(i))); return els.length; });
      if (n < 0) { console.log(`NODIALOG ${id}`); failing++; await p.close(); continue; }
      const rows = [];
      for (let i = 0; i < n; i++) {
        const el = p.locator(`[data-dlg="${i}"]`);
        const info = await el.evaluate(e => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { text: e.textContent.trim().slice(0, 36), color: cs.color, clip: cs.backgroundClip + cs.webkitBackgroundClip, box: { x: r.left, y: r.top, w: r.width, h: r.height } }; });
        if (info.box.w < 2 || info.box.h < 2) continue;
        if (/rgba\(0, 0, 0, 0\)/.test(info.color) || /text/.test(info.clip)) { rows.push({ exempt: true, line: info.text }); continue; }
        await el.evaluate(e => { e.style.color = 'transparent'; e.style.textShadow = 'none'; });
        const png = await p.screenshot({ clip: { x: info.box.x, y: info.box.y, width: info.box.w, height: info.box.h } });
        await el.evaluate(e => { e.style.color = ''; e.style.textShadow = ''; });
        const px = await p.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; const o = []; for (let k = 0; k < d.length; k += 4) o.push([d[k], d[k + 1], d[k + 2]]); return o; }, png.toString('base64'));
        const sorted = px.map(q => [q, lum(q)]).sort((a, c) => a[1] - c[1]);
        const med = sorted[Math.floor(sorted.length / 2)][0];
        const m = info.color.match(/rgba?\(([^)]+)\)/); if (!m) continue;
        const fg = m[1].split(',').map(v => parseFloat(v));
        rows.push({ r: ratio(fg.slice(0, 3), med), line: `${ratio(fg.slice(0, 3), med).toFixed(2)}:1 on rgb(${med.join(',')}) | ${info.text}` });
      }
      const solid = rows.filter(x => !x.exempt).sort((a, c) => a.r - c.r);
      const low = solid.filter(x => x.r < 4.5).length;
      failing += low;
      console.log(`${low ? 'FAIL' : 'PASS'} ${id} paytable: ${solid.length} solid-colour lines, ${rows.length - solid.length} exempt; lowest ${solid[0] ? solid[0].line : 'none'}; highest ${solid[solid.length - 1] ? solid[solid.length - 1].line : 'none'}`);
    } catch (err) {
      console.log(`ERROR ${id}: ${String(err.message).split('\n')[0].slice(0, 100)}`); failing++;
    }
    await p.close();
  }
  await browser.close();
  if (failing) { console.log(`paytable-contrast: ${failing} problem(s)`); process.exit(1); }
  if (noPaytable) { console.log(`paytable-contrast: ${noPaytable} game(s) have no Paytable`); process.exit(2); }
  console.log('paytable-contrast: every solid-colour line at least 4.5:1');
  process.exit(0);
})();
