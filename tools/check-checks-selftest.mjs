// Proves check-freeplay.mjs, check-blurbs.mjs, check-tracks.mjs, check-unique.mjs and check-sfx.mjs fail when they check nothing
// (an empty parse is a failure, never a pass). Each case writes a small fixture repo into a temporary directory (a copy of the
// check under tools/, plus js/main.js, README.md, any game modules and any extra files in `files`) and runs one check:
//   tracks-ok / tracks-none-parsed, unique-ok / unique-none-parsed, sfx-ok / sfx-none-used: the three checks above, in the same way
//   freeplay-ok          a free-play game that calls nothing on the balance: exit 0, one game checked
//   freeplay-bad         a free-play game that calls store.payout: exit 1
//   freeplay-unresolved  a lobby entry whose module file is not in js/: exit 1
//   freeplay-drift       lobby entries in a form the checker does not parse, so none is checked: exit 1
//   blurbs-ok            a blurb whose figure agrees with its README row: exit 0
//   blurbs-zero          a blurb with no README row to compare with, so none is compared: exit 1
//   blurbs-drift         no lobby entry in the form the checker parses: exit 1
//   sfx ternary cases    both branches of sfx(a ? 'x' : 'y') are checked: a typo in one branch exits 1; a comparison string is not a name
// The fixtures live in the OS temp directory and are removed afterwards; the repo is not touched.
// Usage: node tools/check-checks-selftest.mjs   (exit 1 when any case fails)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const honest = "{ class: 'honest', text: 'The usual return is 96%. Player-favored games return 102% as a category.' },\n";
const freeEntry = (id, name, mod) => `  { id: '${id}', name: '${name}', cat: 'arcade', blurb: 'Free play · call the balls', mod: lazy('./games/${mod}.js'), art: null },\n`;
const blurbEntry = (id, name, blurb) => `  { id: '${id}', name: '${name}', cat: 'arcade', blurb: '${blurb}', mod: lazy('./games/${id}.js'), art: null },\n`;
const mainWith = (entries) => `const lazy = (url) => ({ url });\nconst lobbyGames = [\n${honest}${entries}];\n`;

const cases = [
  {
    name: 'free-play game that calls nothing on the balance',
    tool: 'check-freeplay.mjs',
    main: mainWith(freeEntry('bingo', 'Bingo', 'bingo')),
    games: { 'games/bingo.js': 'export function mount() { return 1; }\n' },
    expect: 0,
    out: 'free-play games checked: 1',
  },
  {
    name: 'free-play game that calls store.payout',
    tool: 'check-freeplay.mjs',
    main: mainWith(freeEntry('bingo', 'Bingo', 'bingo')),
    games: { 'games/bingo.js': 'import * as store from "../store.js";\nexport function win() { store.payout(5); }\n' },
    expect: 1,
    out: 'TOUCHES BALANCE  Bingo (bingo): payout',
  },
  {
    name: 'lobby entry whose module file is missing',
    tool: 'check-freeplay.mjs',
    main: mainWith(freeEntry('bingo', 'Bingo', 'missing')),
    games: {},
    expect: 1,
    out: 'Bingo (bingo): module file not found',
  },
  {
    name: 'lobby entries in a form the checker does not parse',
    tool: 'check-freeplay.mjs',
    main: mainWith("  { id: 'bingo', title: 'Bingo', kind: 'arcade', text: 'Free play', load: lazy('./games/bingo.js') },\n"),
    games: { 'games/bingo.js': 'export function mount() {}\n' },
    expect: 1,
    out: 'free-play games checked: 0',
  },
  {
    name: 'blurb with a figure and a README row that agrees',
    tool: 'check-blurbs.mjs',
    main: mainWith(blurbEntry('crash', 'Crash', 'Return 96% on every round')),
    readme: '| Name | Type | Return |\n| --- | --- | --- |\n| Crash | Arcade | 96% |\n',
    expect: 0,
    out: 'blurbs with a return figure and a README row: 1',
  },
  {
    name: 'blurb with no README row to compare with',
    tool: 'check-blurbs.mjs',
    main: mainWith(blurbEntry('crash', 'Crash', 'Return 96% on every round')),
    readme: '| Name | Type | Return |\n| --- | --- | --- |\n| Mines | Arcade | 96% |\n',
    expect: 1,
    out: 'blurbs with a return figure and a README row: 0',
  },
  {
    name: 'no lobby entry in the form the checker parses',
    tool: 'check-blurbs.mjs',
    main: mainWith("  { id: 'crash', title: 'Crash', kind: 'arcade', text: 'Return 96%' },\n"),
    readme: '| Name | Type | Return |\n| --- | --- | --- |\n| Crash | Arcade | 96% |\n',
    expect: 1,
    out: 'blurbs with a return figure and a README row: 0',
  },
  {
    name: 'boosted blurb (with a badge) whose figure disagrees with its README row',
    tool: 'check-blurbs.mjs',
    main: mainWith("  { id: 'boost', name: 'Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · 102% return', mod: lazy('./games/boost.js'), art: null },\n"),
    readme: '| Name | Type | Return |\n| --- | --- | --- |\n| Boost | Bonus | 96% |\n',
    expect: 1,
    out: 'MISMATCH  Boost: blurb 102%, README 96%',
  },
  {
    name: 'blurb with an escaped apostrophe whose figure disagrees with its README row',
    tool: 'check-blurbs.mjs',
    main: mainWith("  { id: 'dealer', name: 'Dealer\\'s Pick', cat: 'arcade', blurb: 'Dealer\\'s pick · 102% return', mod: lazy('./games/dealer.js'), art: null },\n"),
    readme: '| Name | Type | Return |\n| --- | --- | --- |\n| Dealer\'s Pick | Arcade | 96% |\n',
    expect: 1,
    out: 'MISMATCH',
  },
  {
    name: 'range blurb whose ends match the lowest and highest README figures',
    tool: 'check-blurbs.mjs',
    main: mainWith(blurbEntry('andar', 'Andar', 'Andar or Bahar · 96% to 98% return')),
    readme: '| Name | Type | Return |\n| --- | --- | --- |\n| Andar | Table | Andar 97.8511%, Bahar 95.9232% |\n',
    expect: 0,
    out: 'blurbs with a return figure and a README row: 1',
  },
  {
    name: 'range blurb whose upper end disagrees with the README figures',
    tool: 'check-blurbs.mjs',
    main: mainWith(blurbEntry('andar', 'Andar', 'Andar or Bahar · 96% to 90% return')),
    readme: '| Name | Type | Return |\n| --- | --- | --- |\n| Andar | Table | Andar 97.8511%, Bahar 95.9232% |\n',
    expect: 1,
    out: 'MISMATCH  Andar: blurb 90%, README highest',
  },
  {
    name: 'lobby line the checker cannot parse next to a parsed one',
    tool: 'check-blurbs.mjs',
    main: mainWith(blurbEntry('crash', 'Crash', 'Return 96% on every round') + "  { id: 'mines', title: 'Mines', kind: 'arcade', text: 'Return 96%' },\n"),
    readme: '| Name | Type | Return |\n| --- | --- | --- |\n| Crash | Arcade | 96% |\n',
    expect: 1,
    out: 'UNPARSED LOBBY ENTRY: parsed 1 of 2 lobby lines',
  },
  {
    name: 'free-play game with an escaped apostrophe in its blurb that calls payout',
    tool: 'check-freeplay.mjs',
    main: mainWith("  { id: 'bingo', name: 'Bingo', cat: 'arcade', blurb: 'It\\'s free play', mod: lazy('./games/bingo.js'), art: null },\n"),
    games: { 'games/bingo.js': 'import * as store from "../store.js";\nexport function win() { store.payout(5); }\n' },
    expect: 1,
    out: 'TOUCHES BALANCE  Bingo (bingo): payout',
  },
  {
    name: 'free-play game with a badge that calls payout',
    tool: 'check-freeplay.mjs',
    main: mainWith("  { id: 'bingo', name: 'Bingo', cat: 'arcade', badge: 'NEW', blurb: 'Free play', mod: lazy('./games/bingo.js'), art: null },\n"),
    games: { 'games/bingo.js': 'import * as store from "../store.js";\nexport function win() { store.payout(5); }\n' },
    expect: 1,
    out: 'TOUCHES BALANCE  Bingo (bingo): payout',
  },
  {
    name: 'free-play lobby line the checker cannot parse next to a parsed one',
    tool: 'check-freeplay.mjs',
    main: mainWith(freeEntry('bingo', 'Bingo', 'bingo') + "  { id: 'keno', title: 'Keno', kind: 'arcade', text: 'Free play', load: lazy('./games/keno.js') },\n"),
    games: { 'games/bingo.js': 'export function mount() {}\n' },
    expect: 1,
    out: 'UNPARSED LOBBY ENTRY: parsed 1 of 2 lobby lines',
  },
  {
    name: 'music-track check: a lobby game with a track, and the track listed',
    tool: 'check-tracks.mjs',
    main: "const TRACK_FOR = {\n  bingo: 'sunny',\n};\nconst lobbyGames = [\n  { id: 'bingo', name: 'Bingo', cat: 'arcade', blurb: 'Free play', mod: lazy('./games/bingo.js'), art: null },\n];\n",
    expect: 0,
    out: 'every lobby game has a music track',
  },
  {
    name: 'music-track check: no lobby game in the form it parses',
    tool: 'check-tracks.mjs',
    main: "const TRACK_FOR = {\n  bingo: 'sunny',\n};\nconst lobbyGames = [\n  { id: 'bingo', title: 'Bingo', kind: 'arcade', text: 'Free play' },\n];\n",
    expect: 1,
    out: 'NONE PARSED',
  },
  {
    name: 'id-unique check: one lobby game, listed once, and frozen',
    tool: 'check-unique.mjs',
    main: "const GAMES = [\n  { id: 'bingo', name: 'Bingo', cat: 'arcade' },\n];\n",
    files: {
      'js/lobby.js': 'const BADGE = {};\n',
      'js/games/sins.js': 'export const SINS = [\n];\n',
      'tools/lane/frozen-games.json': '{"ids":["bingo"]}\n',
    },
    readme: '| Game | Type |\n| --- | --- |\n| Bingo | Arcade |\n',
    expect: 0,
    out: 'every lobby id and README row is listed once',
  },
  {
    name: 'id-unique check: no lobby id in the form it parses',
    tool: 'check-unique.mjs',
    main: "const GAMES = [\n  { title: 'Bingo' },\n];\n",
    files: {
      'js/lobby.js': 'const BADGE = {};\n',
      'js/games/sins.js': 'export const SINS = [\n];\n',
      'tools/lane/frozen-games.json': '{"ids":["bingo"]}\n',
    },
    readme: '| Game | Type |\n| --- | --- |\n| Bingo | Arcade |\n',
    expect: 1,
    out: 'NONE PARSED',
  },
  {
    name: 'sound-name check: a game that calls a defined sound',
    tool: 'check-sfx.mjs',
    files: {
      'js/audio.js': "const SFX = {\n  boop(t) {},\n};\nexport function sfx(name) {}\n",
      'js/audio-extra.js': 'const SFX_EXTRA = {\n  pop(t) {},\n};\n',
      'js/games/bingo.js': "import { sfx } from '../audio.js';\nexport function win() { sfx('boop'); }\n",
    },
    expect: 0,
    out: 'every sound name used by the code is defined',
  },
  {
    name: 'sound-name check: no game calls a sound at all',
    tool: 'check-sfx.mjs',
    files: {
      'js/audio.js': "const SFX = {\n  boop(t) {},\n};\nexport function sfx(name) {}\n",
      'js/audio-extra.js': 'const SFX_EXTRA = {\n  pop(t) {},\n};\n',
      'js/games/bingo.js': 'export function win() { return 1; }\n',
    },
    expect: 1,
    out: 'NONE PARSED',
  },
  {
    name: 'sound-name check: both branches of a ternary name a defined sound',
    tool: 'check-sfx.mjs',
    files: {
      'js/audio.js': "const SFX = {\n  boop(t) {},\n  tier(t) {},\n};\nexport function sfx(name) {}\n",
      'js/audio-extra.js': 'const SFX_EXTRA = {\n  pop(t) {},\n};\n',
      'js/games/bingo.js': "import { sfx } from '../audio.js';\nexport function win(top) { sfx(top ? 'tier' : 'boop', 3); }\n",
    },
    expect: 0,
    out: 'every sound name used by the code is defined',
  },
  {
    name: 'sound-name check: a typo in one branch of a ternary',
    tool: 'check-sfx.mjs',
    files: {
      'js/audio.js': "const SFX = {\n  boop(t) {},\n  tier(t) {},\n};\nexport function sfx(name) {}\n",
      'js/audio-extra.js': 'const SFX_EXTRA = {\n  pop(t) {},\n};\n',
      'js/games/rundice.js': "import { sfx } from '../audio.js';\nexport function win(top) { sfx(top ? 'tier' : 'cashotu', 3); }\n",
    },
    expect: 1,
    out: "MISSING  sfx('cashotu') in js/games/rundice.js",
  },
  {
    name: 'sound-name check: a stinger queued by later() with a misspelt name',
    tool: 'check-sfx.mjs',
    files: {
      'js/audio.js': "const SFX = {\n  boop(t) {},\n};\nexport function sfx(name) {}\n",
      'js/audio-extra.js': 'const SFX_EXTRA = {\n  pop(t) {},\n};\n',
      'js/sound-modes.js': "import { sfx } from './audio.js';\nfunction later(name, ms) { setTimeout(() => sfx(name), ms); }\nexport const go = () => later('popp', 10);\n",
    },
    expect: 1,
    out: "MISSING  sfx('popp') in js/sound-modes.js",
  },
  {
    name: 'sound-name check: a comparison string in a ternary is not a sound name',
    tool: 'check-sfx.mjs',
    files: {
      'js/audio.js': "const SFX = {\n  boop(t) {},\n};\nexport function sfx(name) {}\n",
      'js/audio-extra.js': 'const SFX_EXTRA = {\n  pop(t) {},\n};\n',
      'js/games/gem.js': "import { sfx } from '../audio.js';\nexport function win(w) { sfx(w.every((x) => x.type === 'scatter') ? 'boop' : 'pop', w.length); }\n",
    },
    expect: 0,
    out: 'every sound name used by the code is defined',
  },
];

let failed = 0;
for (const c of cases) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'checks-selftest-'));
  try {
    fs.mkdirSync(path.join(root, 'tools'));
    fs.mkdirSync(path.join(root, 'js', 'games'), { recursive: true });
    fs.copyFileSync(path.join(here, c.tool), path.join(root, 'tools', c.tool));
    if (c.main !== undefined) fs.writeFileSync(path.join(root, 'js', 'main.js'), c.main);
    fs.writeFileSync(path.join(root, 'README.md'), c.readme ?? '');
    for (const [rel, src] of Object.entries(c.games ?? {})) fs.writeFileSync(path.join(root, 'js', rel), src);
    for (const [rel, src] of Object.entries(c.files ?? {})) {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), src);
    }
    const run = spawnSync(process.execPath, [path.join(root, 'tools', c.tool)], { encoding: 'utf8' });
    const out = `${run.stdout}${run.stderr}`;
    const ok = run.status === c.expect && out.includes(c.out);
    if (ok) {
      console.log(`PASS  ${c.name}`);
    } else {
      failed++;
      console.log(`FAIL  ${c.name}: exit ${run.status}, wanted ${c.expect}; output: ${out.trim().split('\n').slice(-3).join(' | ')}`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
console.log(failed ? `checks selftest: ${failed} of ${cases.length} case(s) failed` : `checks selftest: ${cases.length} case(s) passed`);
process.exit(failed ? 1 : 0);
