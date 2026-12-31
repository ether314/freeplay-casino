// Proves check-roll-flip-tick.mjs still catches the roll-or-flip-animation-plays-generic-tick shape. Each case writes a small fixture game
// into a temporary root and runs the checker on it:
//   tick-loop    a roll whose counted loop plays sfx('tick') per frame, in a game that also plays sfx('dice'): the checker must report it and exit 1
//   tick-flip    a flip whose counted loop plays sfx('tick') per step, with sfx('flip') for each coin: the checker must report it and exit 1
//   fixed        the same roll with one sfx('dice') for the throw, gated for reduced motion and turbo: the checker must exit 0
//   cue          a single sfx('tick') outside any loop in a flip game: the checker must exit 0
//   for-of       a tick in a for-of over events in a game with a coin effect (a collision cue): the checker must exit 0
//   comment      a tick loop that is only named in a line comment: the checker must exit 0
//   block        a tick loop inside a block comment: the checker must exit 0
//   closed       a loop that closed above a single tick cue, in a game with a dice effect: the checker must exit 0
//   braceless    a counted for loop whose body is a tick with no braces: the checker must report it and exit 1
//   listed       rollflip.js is in the fixture's own baseline with one tick: two ticks must exit 1, one tick must exit 0
//   no-effect    a counted loop that plays sfx('tick') in a game with no dice, coin or flip effect: the checker must exit 0
// The fixtures live in the OS temp directory and are removed afterwards; the repo is not touched.
// Usage: node tools/check-roll-flip-tick-selftest.mjs   (exit 1 when any case fails)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const checker = path.join(here, 'check-roll-flip-tick.mjs');

const head = "import { sfx } from '../audio.js';\nexport const game = {\n  async roll(die) {\n";
const cases = [
  {
    name: 'a dice roll ticks on each frame',
    file: 'badroll.js',
    body: `${head}    for (let t = 0; t < 2; t++) {\n      die.textContent = String(t);\n      sfx('tick');\n      await sleepHere(100, () => !dead);\n    }\n    sfx('dice');\n  },\n};\n`,
    expect: 'js/games/badroll.js:6: roll-or-flip-tick:',
    exit: 1,
  },
  {
    name: 'a coin flip ticks on each step',
    file: 'badflip.js',
    body: `${head}    for (let i = 0; i < n; i++) {\n      for (let t = 0; t < 3; t++) {\n        coins[i].textContent = 'H';\n        sfx('tick');\n        await sleepHere(50, () => !dead);\n      }\n      sfx('flip');\n    }\n  },\n};\n`,
    expect: 'js/games/badflip.js:7: roll-or-flip-tick:',
    exit: 1,
  },
  {
    name: 'the dice effect in place of the tick',
    file: 'fixed.js',
    body: `${head}    if (!reducedMotion() && !store.turboOn()) sfx('dice');\n    await sleepHere(300, () => !dead);\n  },\n};\n`,
    expect: null,
    exit: 0,
  },
  {
    name: 'a single tick outside any loop',
    file: 'cue.js',
    body: `${head}    sfx('tick');\n    sfx('flip');\n  },\n};\n`,
    expect: null,
    exit: 0,
  },
  {
    name: 'a tick in a for-of over events',
    file: 'events.js',
    body: `${head}    for (const pair of pairs) {\n      if (pair.hit) sfx('tick');\n    }\n    sfx('coin');\n  },\n};\n`,
    expect: null,
    exit: 0,
  },
  {
    name: 'a tick loop named only in a comment',
    file: 'comment.js',
    body: `${head}    // for (let t = 0; t < 2; t++) { sfx('tick'); }\n    sfx('dice');\n  },\n};\n`,
    expect: null,
    exit: 0,
  },
  {
    name: 'a counted tick loop with no roll or flip effect',
    file: 'noeffect.js',
    body: `${head}    for (let t = 0; t < 5; t++) {\n      sfx('tick');\n      await sleepHere(100, () => !dead);\n    }\n  },\n};\n`,
    expect: null,
    exit: 0,
  },
  {
    name: 'a tick loop inside a block comment',
    file: 'blockcomment.js',
    body: `${head}    /* for (let t = 0; t < 2; t++) {\n      sfx('tick');\n    } */\n    sfx('dice');\n  },\n};\n`,
    expect: null,
    exit: 0,
  },
  {
    name: 'a single tick cue after a loop that closed above it',
    file: 'closedloop.js',
    body: `${head}    for (let i = 0; i < 3; i++) {\n      die.textContent = String(i);\n    }\n    sfx('tick');\n    sfx('dice');\n  },\n};\n`,
    expect: null,
    exit: 0,
  },
  {
    name: 'a braceless counted loop whose body is a tick',
    file: 'braceless.js',
    body: `${head}    for (let t = 0; t < 3; t++) sfx('tick');\n    sfx('dice');\n  },\n};\n`,
    expect: 'js/games/braceless.js:4: roll-or-flip-tick:',
    exit: 1,
  },
  {
    name: 'a listed game that gains a second offending tick',
    file: 'rollflip.js',
    body: `${head}    for (let t = 0; t < 2; t++) {\n      sfx('tick');\n    }\n    for (let u = 0; u < 2; u++) {\n      sfx('tick');\n    }\n    sfx('dice');\n  },\n};\n`,
    baseline: { 'roll-or-flip-tick': { 'js/games/rollflip.js': 1 } },
    expect: 'js/games/rollflip.js:',
    exit: 1,
  },
  {
    name: 'a listed game at its baseline allowance',
    file: 'rollflip.js',
    body: `${head}    for (let t = 0; t < 2; t++) {\n      sfx('tick');\n    }\n    sfx('dice');\n  },\n};\n`,
    baseline: { 'roll-or-flip-tick': { 'js/games/rollflip.js': 1 } },
    expect: null,
    exit: 0,
  },
];

const fail = [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'roll-flip-tick-'));
try {
  for (const c of cases) {
    const root = path.join(tmp, c.name.replace(/\W+/g, '-'));
    fs.mkdirSync(path.join(root, 'js', 'games'), { recursive: true });
    fs.writeFileSync(path.join(root, 'js', 'games', c.file), c.body);
    // each fixture carries its own checker copy and baseline, so a case does not depend on the repo's baseline file
    fs.mkdirSync(path.join(root, 'tools'), { recursive: true });
    fs.copyFileSync(checker, path.join(root, 'tools', 'check-roll-flip-tick.mjs'));
    fs.writeFileSync(path.join(root, 'tools', 'check-roll-flip-tick.baseline.json'), JSON.stringify(c.baseline ?? {}));
    let out = '';
    let code = 0;
    try {
      out = execFileSync(process.execPath, [path.join(root, 'tools', 'check-roll-flip-tick.mjs'), root], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (err) {
      out = `${err.stdout || ''}`;
      code = err.status ?? 1;
    }
    if (code !== c.exit) fail.push(`${c.name}: exit ${code}, expected ${c.exit}`);
    if (c.expect && !out.includes(c.expect)) fail.push(`${c.name}: no finding "${c.expect}"`);
    if (!c.expect && out.includes('roll-or-flip-tick:')) fail.push(`${c.name}: reported a finding`);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

for (const f of fail) console.log(f);
console.log(`check-roll-flip-tick-selftest: ${cases.length - fail.length}/${cases.length} case(s) pass`);
process.exit(fail.length ? 1 : 0);
