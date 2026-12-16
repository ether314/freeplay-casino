// Finds animations that run but do not move anything: an animation that a stronger rule (usually an !important declaration) overrides keeps running
// (its currentTime advances) while the property it animates never changes. The dice roll was like that for a day (css/diceskin.css, 2026-12-15).
//
//   node tools/playtest/animations-live.cjs [route ...]        (default: the skinned routes below; about a minute)
//
// For each route it waits for the page to settle, seeks every running animation through one whole iteration (96 points) and reads its animated
// properties on the element (or pseudo-element) it targets, and reports each animation whose properties never changed. Exit 1 on any finding that is not
// in KNOWN_STILL (an animation that is meant to hold a value at the moments it is sampled, with its reason).
// Needs Playwright with Chromium.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const ROUTES = process.argv.slice(2).length ? process.argv.slice(2) : ['triple', 'nudge', 'wildtriple', 'bellbonus', 'stardouble', 'tworeel', 'lucky5', 'cherryscatter', 'clusterpop', 'gumdropfalls', 'craps', 'sicbo', 'keno', 'roulette', 'wheel', 'blackjack'];
// routes whose animations only run after a button press: the roll's tumble (the die that froze on 2026-12-14) runs for under a second
const PRESS = { craps: 'Roll', sicbo: 'Roll' };
// animation name -> why it can hold a value while sampled
const KNOWN_STILL = {};
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const findings = [];
  for (const route of ROUTES) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(base + '#/' + route, { waitUntil: 'load' });
    await page.waitForTimeout(1800);
    if (PRESS[route]) {
      await page.locator('button', { hasText: new RegExp('^\\s*' + PRESS[route] + '\\s*$') }).first().click();
      await page.waitForTimeout(120);
    }
    const r = await page.evaluate(async () => {
      const describe = (el, pseudo) => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + (pseudo || '');
      const skip = new Set(['offset', 'easing', 'composite', 'computedOffset']);
      const anims = document.getAnimations().filter((a) => a.effect && a.effect.target && a.playState === 'running' && a.effect.getTiming().duration > 0 && a.effect.getTiming().iterations > 1);
      const recs = anims.map((a) => {
        const kfs = a.effect.getKeyframes();
        const props = [...new Set(kfs.flatMap((k) => Object.keys(k)).filter((p) => !skip.has(p)))];
        const full = !props.length || props.some((p) => !p || p.startsWith('--'));
        return { a, props: full ? ['(computed style)'] : props, full, name: a.animationName || a.id || '(script)', target: describe(a.effect.target, a.effect.pseudoElement), seen: (full ? [0] : props).map(() => new Set()), inEffect: 0 };
      });
      // seek each animation across one whole iteration (96 points: a flicker that dips for 2 percent of its cycle must be hit) and read what the element really computes there: no waiting, and an animation that rests
      // for most of its cycle (a glint that sweeps in the last quarter) is seen sweeping
      for (const r of recs) {
        const e = r.a.effect, t = e.getTiming(), orig = r.a.currentTime;
        const delay = typeof t.delay === 'number' ? t.delay : 0;
        for (let k = 0; k < 96; k++) {
          r.a.currentTime = delay + (k / 96) * t.duration;
          const cs = getComputedStyle(e.target, e.pseudoElement);
          if (r.full) r.seen[0].add(Array.from(cs, (n) => cs.getPropertyValue(n)).join('|'));  // an animated custom property: what it feeds must change
          else r.props.forEach((p, i) => r.seen[i].add(cs[p] !== undefined ? cs[p] : cs.getPropertyValue(p)));
          r.inEffect++;
        }
        r.a.currentTime = orig;
      }
      return recs.filter((r) => r.seen.every((s) => s.size === 1)).map((r) => ({ name: r.name, target: r.target, props: r.props, value: r.seen.map((s) => [...s][0]).join(' | ').slice(0, 80) }));
    });
    for (const f of r) if (!KNOWN_STILL[f.name]) findings.push({ route, ...f });
    console.log(`${route}: ${r.length ? r.length + ' still' : 'all moving'}`);
    await page.close();
  }
  await browser.close();
  server.close();
  for (const f of findings) console.log(`STILL ${f.route}: animation ${f.name} on ${f.target} runs but ${f.props.join(', ')} never changes (${f.value})`);
  console.log(findings.length ? `\nFAILED: ${findings.length}` : '\nanimations-live: ok');
  process.exit(findings.length ? 1 : 0);
});
