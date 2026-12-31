// Checks that every visible button and link has an accessible name: its text, its aria-label, its title, or an
// image's alt text. A name that is empty, or a single symbol with no letters or digits (a lone "×" or "+" with no
// aria-label), is listed as ROW. It runs on the lobby and every game screen at 390 px.
// Usage: node tools/ui/sr-names.cjs [--ids a,b] [--report FILE]    It exits 1 when any row is listed.
// The lobby filter tabs and the game screens are the ones a screen reader reaches first, so they are the target.
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { repoServer, listen } = require('./serve.cjs');

const ROOT = path.resolve(__dirname, '../..');
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const srv = repoServer(ROOT);
let ids = execFileSync(process.execPath, [path.join(__dirname, 'audit.cjs'), 'list'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').map((s) => s.trim()).filter(Boolean);
ids = ['lobby', ...ids];  // the lobby is the root route, not in the audit's list
if (arg('--ids')) { ids = arg('--ids').split(',').map((x) => (x.trim() === 'lobby' ? '' : x.trim())); } // the named routes, page routes included

const NAMES = `(() => {
  const out = [];
  const vis = (e) => e.offsetParent !== null || e.getBoundingClientRect().width > 0 && getComputedStyle(e).position === 'fixed';
  for (const e of document.querySelectorAll('button, a[href], [role="button"], [role="tab"]')) {
    if (e.closest('[aria-hidden="true"]') || !vis(e)) continue;
    const labelled = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.getAttribute('title') || '';
    const img = [...e.querySelectorAll('img')].map((i) => i.getAttribute('alt') || '').join(' ');
    const text = (e.textContent || '').replace(/\\s+/g, ' ').trim();
    const name = (labelled || text || img).trim();
    if (!/[\\p{L}\\p{N}]/u.test(name)) out.push({ tag: e.tagName.toLowerCase(), cls: String(e.className).split(' ')[0].slice(0, 30), name: name.slice(0, 20) });
  }
  return out;
})()`;

(async () => {
  await listen(srv);
  const port = srv.address().port;
  const b = await chromium.launch();
  const WIDTH = Number(arg('--width')) || 390;
  const pg = await b.newPage({ viewport: { width: WIDTH, height: 844 } });
  const rows = [];
  for (const id of ids) {
    await pg.goto(`http://127.0.0.1:${port}/#/${id === 'lobby' ? '' : id}`, { waitUntil: 'load' });
    await pg.waitForTimeout(300);
    for (const r of await pg.evaluate(NAMES)) rows.push(`ROW ${id.padEnd(20)} <${r.tag}.${r.cls}> name ${JSON.stringify(r.name)}`);
  }
  await b.close();
  srv.close();
  const report = rows.length ? rows.join('\n') : `SR-NAMES: clean (${ids.length} routes at ${WIDTH} px, every visible control has a name)`;
  console.log(report);
  if (arg('--report')) fs.writeFileSync(arg('--report'), report + '\n');
  process.exit(rows.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
