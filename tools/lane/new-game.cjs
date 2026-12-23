#!/usr/bin/env node
// Games-lane helper: the mechanical parts of adding a game, so they cannot be done wrong by hand.
//
//   node tools/lane/new-game.cjs check <id> --prefix <cssprefix> --art <ArtName> [--artclass <name>]
//       Exits 1 if the id, its files, the css class prefix, the art function or the art class are already used. Run it BEFORE writing a game.
//       (Item 190 reused another game's lobby id and overwrote that game; this is the check that would have stopped it.)
//   node tools/lane/new-game.cjs copy <fromId> <id> --prefix <cssprefix> --from-prefix <oldprefix> --name "Game Name" --from-name "Old Name"
//       Copies the template game's six files (screen, boost, math, css, simulator, playtest) to the new id, renaming the id, the Boost id, the css prefix,
//       the mount function suffix is left alone, and the display name. It runs `check` first. The math, simulator and playtest still need the game's own rules.
//   node tools/lane/new-game.cjs register <id> --name "Game Name" --art <ArtName> --artclass <name> --art-file <file.js> --blurb "..." --boost-blurb "..."
//        --readme-row "..." --readme-boost-row "..." --changelog "..." [--bg "#1a3a5a,#08121c"] [--after <previousGameId>]
//       Adds the game to the shared files in one go: the two GAMES entries and TRACK_FOR lines in js/main.js, the stylesheet link in index.html, the art function
//       (from --art-file) and its .art-ga-<artclass> rule, the id in tools/playtest/new-game-art.cjs (and its count word), the id in tools/playtest/new-games.sh,
//       the two README rows after the last Boost row of the previous game (--after), the front of the lobby's NEWEST list (js/lobby.js) and a CHANGELOG
//       heading. Then run tools/check-unique.mjs yourself.
//
// Exit 0: done / clean. Exit 1: a clash or a missing piece (nothing is written when check fails).
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = process.cwd();
const args = process.argv.slice(2);
const cmd = args.shift();
const opt = {};
const pos = [];
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else pos.push(args[i]); }
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const write = (p, t) => fs.writeFileSync(path.join(ROOT, p), t);
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const die = (m) => { console.error('new-game: ' + m); process.exit(1); };
die('refused: no new games (owner decision 2026-12-23, see CLAUDE.md "No new games"). Fix or polish an existing game instead.');

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const words = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''));

function problems(id, prefix, art, artclass) {
  const bad = [];
  const main = read('js/main.js');
  for (const g of [id, id + 'boost']) if (new RegExp(`id: '${g}'`).test(main)) bad.push(`lobby id '${g}' is already in js/main.js`);
  for (const f of fs.readdirSync(path.join(ROOT, 'js/games'))) if (f === `${id}.js` || f.startsWith(`${id}-`)) bad.push(`js/games/${f} exists`);
  for (const p of [`css/${id}.css`, `tools/simulate-${id}.mjs`, `tools/playtest/${id}.cjs`]) if (exists(p)) bad.push(`${p} exists`);
  if (prefix) {
    const re = new RegExp(`[.'" ]${prefix}-[a-z]`);
    for (const f of fs.readdirSync(path.join(ROOT, 'css'))) if (f.endsWith('.css') && re.test(read('css/' + f))) bad.push(`css prefix '${prefix}-' is used in css/${f}`);
    for (const f of fs.readdirSync(path.join(ROOT, 'js/games'))) if (f.endsWith('.js') && new RegExp(`class: '${prefix}-`).test(read('js/games/' + f))) bad.push(`css prefix '${prefix}-' is used in js/games/${f}`);
  }
  if (art) for (const f of ['js/games/new-game-art.js', 'js/lobby.js']) if (new RegExp(`export const art${art}\\b`).test(read(f))) bad.push(`art function art${art} exists in ${f}`);
  const cls = artclass || '';
  if (cls && read('css/newgameart.css').includes(`.art-ga-${cls} `)) bad.push(`art class .art-ga-${cls} exists in css/newgameart.css`);
  return bad;
}

if (cmd === 'check') {
  const id = pos[0];
  if (!id || !opt.prefix) die('usage: check <id> --prefix <cssprefix> [--art <ArtName>] [--artclass <name>]');
  const bad = problems(id, opt.prefix, opt.art, opt.artclass);
  if (bad.length) { console.error(bad.map((b) => 'CLASH  ' + b).join('\n')); process.exit(1); }
  console.log(`ok: '${id}', prefix '${opt.prefix}-' and the art names are free`);
} else if (cmd === 'copy') {
  const [from, id] = pos;
  if (!from || !id || !opt.prefix || !opt['from-prefix'] || !opt.name || !opt['from-name']) die('usage: copy <fromId> <id> --prefix p --from-prefix q --name "New" --from-name "Old"');
  const bad = problems(id, opt.prefix, null, null);
  if (bad.length) { console.error(bad.map((b) => 'CLASH  ' + b).join('\n')); process.exit(1); }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const rename = (s) => s.split(from + 'boost').join(id + 'boost').split(from).join(id).split(opt['from-name']).join(opt.name).split(opt['from-prefix'] + '-').join(opt.prefix + '-').split('.' + opt['from-prefix']).join('.' + opt.prefix);
  const files = [[`js/games/${from}.js`, `js/games/${id}.js`], [`js/games/${from}-boost.js`, `js/games/${id}-boost.js`], [`js/games/${from}-math.js`, `js/games/${id}-math.js`], [`css/${from}.css`, `css/${id}.css`], [`tools/simulate-${from}.mjs`, `tools/simulate-${id}.mjs`], [`tools/playtest/${from}.cjs`, `tools/playtest/${id}.cjs`]];
  for (const [a] of files) if (!exists(a)) die(`the template file ${a} does not exist`);
  for (const [a, b] of files) { write(b, rename(read(a))); console.log('wrote ' + b); }
  console.log(`next: rewrite js/games/${id}-math.js with the rules and exact pay tables, then fix the screen text, the simulator and the playtest (they still describe '${opt['from-name']}'), then run register.`);
  void cap;
} else if (cmd === 'register') {
  const id = pos[0];
  const need = ['name', 'art', 'artclass', 'art-file', 'blurb', 'boost-blurb', 'readme-row', 'readme-boost-row', 'changelog'];
  if (!id || need.some((k) => !opt[k])) die('usage: register <id> ' + need.map((k) => `--${k} ...`).join(' '));
  const clashArt = [`js/games/new-game-art.js`, 'js/lobby.js'].filter((f) => new RegExp(`export const art${opt.art}\\b`).test(read(f)));
  if (clashArt.length) die(`art function art${opt.art} already exists in ${clashArt.join(', ')}`);
  if (new RegExp(`id: '${id}'`).test(read('js/main.js'))) die(`'${id}' is already in js/main.js`);
  for (const f of [`js/games/${id}.js`, `js/games/${id}-boost.js`, `css/${id}.css`, `tools/simulate-${id}.mjs`, `tools/playtest/${id}.cjs`]) if (!exists(f)) die(`${f} does not exist yet`);
  // js/theme.js owns the data-band and data-isle attributes on dark boards and overwrites them: a game's own data attribute must not use those names
  for (const f of [`js/games/${id}.js`, `js/games/${id}-boost.js`]) if (/dataset\.(band|isle)\b/.test(read(f))) die(`${f} sets dataset.band or dataset.isle, which js/theme.js overwrites: use another name such as rank`);
  // main.js
  let main = read('js/main.js');
  const afterId = opt.after || (main.match(/id: '([a-z0-9]+)boost'[^\n]*\n(?=\];)/) || [])[1];
  const anchor = afterId ? main.indexOf(`id: '${afterId}boost'`) : -1;
  if (anchor < 0) die(`cannot find the entry to add after (--after <previousGameId>): '${afterId}'`);
  const at = main.indexOf('\n', anchor) + 1;
  const entry = `  { id: '${id}', name: '${opt.name}', cat: 'table', badge: 'NEW', blurb: '${opt.blurb}', mod: lazy('./games/${id}.js'), art: gameArt.art${opt.art} },\n  { id: '${id}boost', name: '${opt.name} Boost', cat: 'bonus', badge: 'BOOSTED', blurb: '${opt['boost-blurb']}', mod: lazy('./games/${id}-boost.js'), art: gameArt.art${opt.art} },\n`;
  main = main.slice(0, at) + entry + main.slice(at);
  const trackAnchor = `TRACK_FOR.${afterId}boost = 'lounge';\n`;
  if (!main.includes(trackAnchor)) die(`no TRACK_FOR line for ${afterId}boost to add after`);
  main = main.replace(trackAnchor, `${trackAnchor}TRACK_FOR.${id} = 'lounge';\nTRACK_FOR.${id}boost = 'lounge';\n`);
  // index.html
  let html = read('index.html');
  const linkAnchor = `    <link rel="stylesheet" href="css/${afterId}.css" />\n`;
  if (!html.includes(linkAnchor)) die(`no stylesheet link for ${afterId} in index.html to add after`);
  html = html.replace(linkAnchor, `${linkAnchor}    <link rel="stylesheet" href="css/${id}.css" />\n`);
  // art
  const art = fs.readFileSync(path.resolve(opt['art-file']), 'utf8');
  if (!new RegExp(`export const art${opt.art}\\b`).test(art)) die(`${opt['art-file']} does not define export const art${opt.art}`);
  const bg = (opt.bg || '#2a2a4a,#0a0a18').split(',');
  // art check
  let artCheck = read('tools/playtest/new-game-art.cjs');
  const idsMatch = artCheck.match(/const IDS = \[([^\]]*)\];/);
  if (!idsMatch) die('cannot find IDS in tools/playtest/new-game-art.cjs');
  const nIds = idsMatch[1].split(',').filter((s) => s.trim()).length + 1;
  artCheck = artCheck.replace(idsMatch[0], `const IDS = [${idsMatch[1]}, '${id}'];`);
  const countRe = /styles\.size === (\d+), `\$\{width\}px: ([a-z-]+)/;
  const cm = artCheck.match(countRe);
  if (!cm) die('cannot find the picture count in tools/playtest/new-game-art.cjs');
  artCheck = artCheck.replace(countRe, `styles.size === ${nIds}, \`\${width}px: ${words(nIds)}`);
  // new-games.sh
  let sh = read('tools/playtest/new-games.sh');
  if (!/GAMES="[^"]*"/.test(sh)) die('cannot find GAMES= in tools/playtest/new-games.sh');
  sh = sh.replace(/GAMES="([^"]*)"/, (m, g) => `GAMES="${g} ${id}"`);
  // the lobby's newest list (the NEW badge and the New games shelf): this game goes first
  let lobby = read('js/lobby.js');
  const newestRe = /const NEWEST = \[([^\]]*)\];/;
  const nm = lobby.match(newestRe);
  if (!nm) die('cannot find NEWEST in js/lobby.js');
  const newest = [`'${id}'`, ...nm[1].split(',').map((x) => x.trim()).filter(Boolean)].slice(0, 16);
  lobby = lobby.replace(newestRe, `const NEWEST = [${newest.join(', ')}];`);
  // README rows
  const readme = read('README.md').split('\n');
  const idx = readme.findIndex((l) => l.startsWith(`| ${opt['after-name'] || ''}`) && /Boost/.test(l) && opt['after-name']);
  let at2 = idx;
  if (at2 < 0) { const last = readme.map((l, i) => (/^\| .* Boost \(player-favored\)/.test(l) ? i : -1)).filter((i) => i >= 0); at2 = last[last.length - 1]; }
  readme.splice(at2 + 1, 0, opt['readme-row'], opt['readme-boost-row']);
  // changelog
  const log = read('CHANGELOG.md');
  // all checks passed: write
  write('js/main.js', main);
  write('index.html', html);
  write('js/lobby.js', lobby);
  fs.appendFileSync(path.join(ROOT, 'js/games/new-game-art.js'), '\n' + art.trimEnd() + '\n');
  fs.appendFileSync(path.join(ROOT, 'css/newgameart.css'), `.art-ga-${opt.artclass} { background: radial-gradient(circle at 50% 45%, ${bg[0]}, ${bg[1]} 72%); }\n`);
  write('tools/playtest/new-game-art.cjs', artCheck);
  write('tools/playtest/new-games.sh', sh);
  write('README.md', readme.join('\n'));
  write('CHANGELOG.md', `## Games lane: new game ${opt.name} and ${opt.name} Boost\n\n${opt.changelog}\n\n` + log);
  console.log(`registered ${id} and ${id}boost: ${nIds} pictures now (${words(nIds)}). Next: node tools/check-unique.mjs, the playtest, the audit, then ship.`);
} else {
  die('commands: check | copy | register (see the header of this file)');
}
