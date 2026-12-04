// Counts the tap targets under 44 px on every route at 390 px. A target is an element with the pointer cursor (a control
// the page marks as clickable); for each small one, the element a tap at its centre would land on is checked, and the
// innermost pointer element there is the target. A child that merely inherits the pointer cursor from a larger parent
// can be counted here too (the roulette spans in the first run): read the list with that in mind.
// Usage: node tools/ui/tap-size.cjs [--width N] [--ids a,b] [route ids...]    (no ids: every route; --width defaults to 390)
// Measures only; it exits 0. The lane's own controls are fixed in css/app.css; other files are handed to their lane.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = '/home/user/freeplay-casino';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
});
// --width N sets the viewport (default 390); the other arguments are route ids
const WIDTH = Number((process.argv.includes('--width') && process.argv[process.argv.indexOf('--width') + 1]) || 390);
// --height N sets the viewport height (default 844; 640 for a short phone, the twenty-eighth set item 1)
const HEIGHT = Number((process.argv.includes('--height') && process.argv[process.argv.indexOf('--height') + 1]) || 844);
// --ids a,b is accepted as well as positional ids (an earlier run took '--ids' for a route name and measured nothing extra)
// --json FILE writes the findings as JSON (UI-V9cx-2); its value is not a route id
const JSON_OUT = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null;
const argv = process.argv.slice(2).filter((a, i, all) => a !== '--width' && all[i - 1] !== '--width' && a !== '--height' && all[i - 1] !== '--height' && a !== '--ids' && all[i - 1] !== '--ids' && a !== '--json' && all[i - 1] !== '--json')
  .concat(process.argv.includes('--ids') ? [process.argv[process.argv.indexOf('--ids') + 1]] : []);
const ids = argv.length ? argv.join(',').split(',').filter(Boolean) : [''].concat(execFileSync(process.execPath, ['/home/user/freeplay-casino/tools/ui/audit.cjs', 'list'], { cwd: ROOT, encoding: 'utf8' }).split('\n').map((s) => s.trim()).filter(Boolean));
(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const port = srv.address().port;
  const b = await chromium.launch();
  const rows = [];
  let next = 0; let checked = 0; let cancelChecked = 0;
  async function worker() {
    const pg = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    while (next < ids.length) {
      const id = ids[next++];
      await pg.goto(`http://localhost:${port}/#/${id}`, { waitUntil: 'load' });
      await pg.waitForTimeout(900); // the boards fade and scale in; measure them settled
      const r = await pg.evaluate(() => {
        const out = []; let n = 0;
        const innerPointer = (el) => { for (let a = el; a && a !== document.body; a = a.parentElement) { if (getComputedStyle(a).cursor === 'pointer') return a; } return null; };
        for (const e of document.querySelectorAll('body *')) {
          if (e.closest('[aria-hidden="true"], .topbar, .skip-link')) continue;
          // a label or icon inside a link or button is part of that control, not a target of its own (UI-W285-2)
          if (e.parentElement && e.parentElement.closest('a[href], button, [role="button"]')) continue;
          if (getComputedStyle(e).cursor !== 'pointer') continue;
          const rc = e.getBoundingClientRect();
          if (rc.width === 0 || rc.height === 0) continue;
          if (rc.bottom < 0 || rc.top > window.innerHeight * 6) continue;
          if (rc.width >= 44 && rc.height >= 44) { n++; continue; }
          // what a tap at the centre of this element would land on: the innermost pointer element there
          const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
          if (cx < 0 || cy < 0 || cx > window.innerWidth || cy > window.innerHeight) { n++; continue; }
          const hit = document.elementFromPoint(cx, cy);
          // covered by an unrelated overlay (a start card, a dialog): a tap there never reaches this element, so it is not measured here
          if (hit && !e.contains(hit) && !hit.contains(e)) { n++; continue; }
          // a link or button at the point is the target (its text is part of it); otherwise the innermost pointer element
          const target = (hit && hit.closest('a[href], button, [role="button"]')) || innerPointer(hit) || e;
          const tr = target.getBoundingClientRect();
          n++;
          if (tr.width < 44 || tr.height < 44) out.push(`${target.tagName.toLowerCase()}.${String(target.getAttribute('class') || '').split(' ')[0].slice(0, 18)} ${Math.round(tr.width)}x${Math.round(tr.height)} "${(target.textContent || '').trim().slice(0, 10)}"`);
        }
        // UI-W89-1: selects and text inputs are tap targets too (a select has the default cursor, so the loop above missed a 33 px select)
        for (const s of document.querySelectorAll('select, input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range])')) {
          if (s.closest('[aria-hidden="true"]')) continue;
          const rc = s.getBoundingClientRect();
          if (rc.width === 0 || rc.height === 0 || s.getClientRects().length === 0) continue; // not offsetParent: it is null for a fixed element
          n++;
          if (rc.height < 44) out.push(`${s.tagName.toLowerCase()}.${String(s.getAttribute('class') || '').split(' ')[0].slice(0, 18)} ${Math.round(rc.width)}x${Math.round(rc.height)} ""`);
        }
        // UI-V9cw-1: the search field's clear button is a pseudo-element (::-webkit-search-cancel-button). getComputedStyle does not
        // return its size, so the declared width and height are read from the stylesheet rules (the last one wins, as in the cascade).
        const declared = {};
        const walk = (rules) => { for (const r of rules) { if (r.selectorText) { if (r.selectorText.includes('search-cancel-button')) { if (r.style.width) declared.w = r.style.width; if (r.style.height) declared.h = r.style.height; } } else if (r.cssRules) walk(r.cssRules); } };
        for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch (e) { /* a sheet from another origin cannot be read */ } }
        let cancel = 0;
        const cw = parseFloat(declared.w), ch = parseFloat(declared.h);
        for (const s of document.querySelectorAll('input[type=search]')) {
          if (s.closest('[aria-hidden="true"]') || s.getBoundingClientRect().width === 0) continue;
          if (!cw || !ch) continue;
          cancel++;
          if (cw < 44 || ch < 44) out.push(`input.${String(s.getAttribute('class') || '').split(' ')[0].slice(0, 18)} cancel-button ${Math.round(cw)}x${Math.round(ch)} ""`);
        }
        return { n, cancel, small: [...new Set(out)] };
      });
      checked += r.n; cancelChecked += r.cancel;
      for (const s of r.small) rows.push(`${id || 'lobby'} ${s}`);
    }
    await pg.close();
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  await b.close(); srv.close();
  const byRoute = {}; for (const r of rows) { const id = r.split(' ')[0]; byRoute[id] = (byRoute[id] || 0) + 1; }
  const byKind = {}; for (const r of rows) { const k = r.split(' ').slice(1).join(' ').replace(/"[^"]*"/, '').trim(); byKind[k] = (byKind[k] || 0) + 1; }
  console.log(`pointer targets checked ${checked}; search clear buttons checked ${cancelChecked}; a tap lands on a target under 44 px: ${rows.length}`);
  console.log('by size and kind: ' + Object.entries(byKind).sort((a, c) => c[1] - a[1]).slice(0, 12).map(([k, v]) => `${v} x ${k}`).join('; '));
  console.log('by route: ' + Object.entries(byRoute).sort((a, c) => c[1] - a[1]).slice(0, 30).map(([k, v]) => `${k} ${v}`).join(', '));
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ width: WIDTH, checked, searchClearButtons: cancelChecked, under44: rows.length, findings: rows }, null, 1) + '\n');
  process.exit(0);
})();
