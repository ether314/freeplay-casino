#!/usr/bin/env node
// Which stylesheets in index.html could load with their own game instead of with every page?
//
//   node tools/assets/sheet-owners.cjs                 one line per linked sheet, largest first
//   node tools/assets/sheet-owners.cjs --sheet css/x.css   the detail for one sheet
//   node tools/assets/sheet-owners.cjs --json
//
// Every route downloads every sheet index.html links. A sheet can move to js/style-on-demand.js (the modules that draw its markup
// `await needStyle('css/x.css')`, and the <link> goes) when two things hold, and this script reads them from the files:
//   1. every selector in it carries a class of the sheet's own: one that only modules the router loads on demand write, never a
//      module the page loads at the start (js/main.js and what it imports: the lobby, the tile pictures, the shared kit), so no
//      rule of it can match before one of those modules has run;
//   2. no other sheet uses its @keyframes.
// A sheet that fails a test is listed with the reason: UNSCOPED (selectors with no such class, usually a lobby tile's picture:
// split those rules into a small sheet that stays linked) or KEYFRAMES.
// The detail lists each game's entry module with how many of the sheet's selectors can match on its screens. Every entry listed
// needs the sheet: one that is not the sheet's own game is two games sharing class names (css/packrip.css reaches the five pick
// games through .pr-card and .pr-back), and it must await the sheet too, or the names must part, before the link goes.
// It is a reading of the source, not a proof: a class built from parts ('pr-' + kind, `gdf-${k}`) is matched by its prefix, and a
// class name that is also an ordinary word in a module counts as a use. Both err toward keeping a sheet linked. After moving a
// sheet, compare computed styles on its routes with tools/ui/style-diff.cjs: the sheet's place in the cascade changes.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const root = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const only = args.includes('--sheet') ? args[args.indexOf('--sheet') + 1] : null;
const asJson = args.includes('--json');
// the base sheets: the page, the kit and the theme. They are never candidates, and a class they mention is not a game's own.
const BASE = new Set(['css/app.css', 'css/motion.css', 'css/scene.css', 'css/play.css', 'css/theme.css']);

const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);

/** The selectors and @keyframes names of a stylesheet. */
function parseCss(src) {
  src = src.replace(/\/\*[\s\S]*?\*\//g, '');
  const selectors = [];
  const keyframes = [];
  let fontFace = false;
  const walk = (text) => {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i);
      if (open < 0) break;
      const prelude = text.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < text.length && depth) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
      const body = text.slice(open + 1, j - 1);
      if (/^@(-webkit-)?keyframes\b/.test(prelude)) keyframes.push(prelude.split(/\s+/)[1]);
      else if (/^@font-face\b/.test(prelude)) fontFace = true;
      else if (/^@(media|supports|container|layer)\b/.test(prelude)) walk(body);
      else if (!prelude.startsWith('@')) {
        // split the selector list on commas outside brackets
        let d = 0;
        let cur = '';
        for (const ch of prelude) {
          if (ch === '(' || ch === '[') d++;
          else if (ch === ')' || ch === ']') d--;
          if (ch === ',' && d === 0) { selectors.push(cur.trim()); cur = ''; } else cur += ch;
        }
        if (cur.trim()) selectors.push(cur.trim());
      }
      i = j;
    }
  };
  walk(src);
  return { selectors, keyframes, fontFace, text: src };
}
const classesOf = (sel) => [...sel.replace(/\[[^\]]*\]/g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);

// ---- the modules: what each mentions, and which load at the start
const jsFiles = [];
(function list(dir) {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const p = dir + '/' + e.name;
    if (e.isDirectory()) list(p);
    else if (/\.m?js$/.test(e.name)) jsFiles.push(p);
  }
})('js');
const mods = new Map();
for (const f of jsFiles) {
  const src = read(f);
  // class names are written in strings: the words of every string literal, split on spaces
  const tokens = new Set();
  for (const m of src.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
    // a word after a dot is a selector being read ('.mines .chip'), not a class being written: only bare words count
    for (const w of (m[1] || m[2] || m[3] || '').split(/\s+/)) if (/^-?[A-Za-z_][\w-]*$/.test(w)) tokens.add(w);
  }
  // a class built from parts: 'pr-' + kind, "art-ga-" + name, `gdf-${k}`
  const prefixes = new Set([...src.matchAll(/([A-Za-z_][\w-]*-)(?:['"`]\s*\+|\$\{)/g)].map((m) => m[1]));
  const statics = [...src.matchAll(/(?:^|\n)\s*(?:import|export)\b[^'"\n;]*?from\s*['"](\.[^'"]+)['"]/g), ...src.matchAll(/(?:^|\n)\s*import\s*['"](\.[^'"]+)['"]/g)]
    .map((m) => path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
  const lazies = [...src.matchAll(/(?:\bimport|\blazy)\(\s*['"](\.[^'"]+)['"]/g)].map((m) => path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
  mods.set(f, { tokens, prefixes, statics, lazies, src });
}
const closure = (start) => {
  const seen = new Set();
  const todo = [start];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f) || !mods.has(f)) continue;
    seen.add(f);
    todo.push(...mods.get(f).statics);
  }
  return seen;
};
const eager = closure('js/main.js');
// js/main.js names every route in its table of games, and a game's root class is often its route's id: an id there is not a class
for (const m of read('js/main.js').matchAll(/\bid:\s*'([^']+)'/g)) mods.get('js/main.js').tokens.delete(m[1]);
// each on-demand entry (a game's module) and the routes that open it
const entryRoutes = new Map();
for (const m of read('js/main.js').matchAll(/\{\s*id:\s*'([^']+)'[^\n]*?lazy\('(\.[^']+)'\)/g)) {
  const f = path.posix.normalize(path.posix.join('js', m[2]));
  if (!entryRoutes.has(f)) entryRoutes.set(f, []);
  entryRoutes.get(f).push(m[1]);
}
const lazyEntries = new Set();
for (const [, m] of mods) for (const l of m.lazies) lazyEntries.add(l);
// each entry with the classes its own modules (the ones not loaded at the start) write
const entries = new Map();
for (const f of lazyEntries) {
  if (!mods.has(f)) continue;
  const own = [...closure(f)].filter((x) => !eager.has(x)).map((x) => mods.get(x));
  const tokens = new Set();
  const prefixes = new Set();
  for (const m of own) { for (const t of m.tokens) tokens.add(t); for (const q of m.prefixes) prefixes.add(q); }
  const pre = [...prefixes];
  entries.set(f, { files: [...closure(f)].filter((x) => !eager.has(x)), writes: (c) => tokens.has(c) || pre.some((q) => c.startsWith(q)) });
}

const uses = (m, cls) => m.tokens.has(cls) || [...m.prefixes].some((p) => cls.startsWith(p));
// a class only modules loaded on demand write: a rule that needs it cannot match before one of them has run
const scopeCache = new Map();
const onDemandOnly = (cls) => {
  if (!scopeCache.has(cls)) {
    let lazyUse = false;
    let eagerUse = false;
    for (const [f, m] of mods) if (uses(m, cls)) { if (eager.has(f)) eagerUse = true; else lazyUse = true; }
    scopeCache.set(cls, lazyUse && !eagerUse);
  }
  return scopeCache.get(cls);
};

// ---- the sheets
const parsed = new Map(sheets.map((s) => [s, parseCss(read(s))]));
const mentionedBy = new Map(); // class -> the sheets whose selectors mention it
for (const [s, p] of parsed) for (const sel of p.selectors) for (const c of classesOf(sel)) {
  if (!mentionedBy.has(c)) mentionedBy.set(c, new Set());
  mentionedBy.get(c).add(s);
}

const rows = [];
for (const s of sheets) {
  if (BASE.has(s)) continue;
  const p = parsed.get(s);
  const own = new Set();
  for (const sel of p.selectors) for (const c of classesOf(sel)) if (!own.has(c) && onDemandOnly(c)) own.add(c);
  // a selector can match on an entry's screens when every class in it is written by the entry's modules or a start-up module;
  // the entry needs the sheet when one of those classes is the sheet's own and the entry's own modules write it
  const reach = new Map(); // entry module -> how many of the sheet's selectors can match on its screens
  const sels = p.selectors.map((sel) => classesOf(sel)).filter((cs) => cs.some((c) => own.has(c)));
  for (const [entry, e] of entries) {
    let n = 0;
    for (const cs of sels) if (cs.every((c) => !own.has(c) || e.writes(c)) && cs.some((c) => own.has(c))) n++;
    if (n) reach.set(entry, n);
  }
  // a wrapper (a Boost variant) reaches whatever the module it wraps reaches: keep the modules nothing else in the list imports
  const lazyUsers = [...reach.keys()].sort((x, y) => reach.get(y) - reach.get(x));
  const unscoped = p.selectors.filter((sel) => !classesOf(sel).some((c) => own.has(c)));
  const routes = new Set();
  for (const f of lazyUsers) for (const r of entryRoutes.get(f) || []) routes.add(r);
  const kfElsewhere = p.keyframes.filter((k) => [...parsed].some(([o, q]) => o !== s && new RegExp('[\\s:,]' + k.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + '[\\s;,}]').test(q.text)));
  const why = [];
  if (unscoped.length) why.push(`UNSCOPED ${unscoped.length} of ${p.selectors.length}`);
  if (kfElsewhere.length) why.push(`KEYFRAMES ${kfElsewhere.join(', ')}`);
  if (p.fontFace) why.push('FONT-FACE');
  if (!lazyUsers.length) why.push('NO ON-DEMAND MODULE');
  rows.push({ sheet: s, gzip: zlib.gzipSync(fs.readFileSync(path.join(root, s))).length, selectors: p.selectors.length, own: own.size, ready: !why.length, why, lazyUsers, reach: lazyUsers.map((f) => `${f.replace(/^js\//, '')} ${reach.get(f)}`), routes: [...routes], unscoped });
}
rows.sort((a, b) => b.gzip - a.gzip);

if (asJson) { console.log(JSON.stringify(only ? rows.filter((r) => r.sheet === only) : rows, null, 1)); process.exit(0); }
const kb = (n) => (n / 1024).toFixed(1).padStart(5);
if (only) {
  const r = rows.find((x) => x.sheet === only);
  if (!r) { console.error('not a linked game sheet: ' + only); process.exit(2); }
  console.log(`${r.sheet}: ${kb(r.gzip).trim()} KB gzip, ${r.selectors} selectors, ${r.own} classes of its own`);
  console.log(`  ${r.ready ? 'READY to load on demand' : r.why.join('; ')}`);
  console.log(`  entry modules, with how many of its selectors can match on each (${r.lazyUsers.length}): ${r.reach.join(', ') || 'none'}`);
  console.log(`  routes (${r.routes.length}): ${r.routes.join(', ')}`);
  if (r.unscoped.length) {
    console.log(`  selectors with no class of its own (${r.unscoped.length}), and the start-up modules that write their classes:`);
    for (const sel of [...new Set(r.unscoped)].slice(0, 40)) {
      const who = new Set();
      for (const c of classesOf(sel)) for (const [f, m] of mods) if (eager.has(f) && uses(m, c)) who.add(`${c}: ${f.replace(/^js\//, '')}`);
      console.log(`    ${sel}    [${[...who].slice(0, 6).join('; ') || 'no module writes them'}]`);
    }
  }
  process.exit(0);
}
let ready = 0;
let readyBytes = 0;
let total = 0;
for (const r of rows) {
  total += r.gzip;
  if (r.ready) { ready++; readyBytes += r.gzip; }
  console.log(`${kb(r.gzip)} KB  ${r.sheet.padEnd(26)} ${r.ready ? `READY  ${r.routes.length} route(s), ${r.lazyUsers.length} module(s)` : r.why.join('; ')}`.slice(0, 200));
}
console.log(`\n${rows.length} game sheets, ${kb(total).trim()} KB gzip on every route; ${ready} ready to load on demand (${kb(readyBytes).trim()} KB)`);
