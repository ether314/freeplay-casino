// Checks that what the player just did is still shown when the browser refuses to store it: the Pack Rip binder, the best pack and the
// "Jump back in" row. A refused setItem is kept in the page's memory and read back first, and a write that succeeds is read from storage again.
// Usage: node tools/check-unstored.mjs      (exits 1 when a check fails)
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const js = (p) => pathToFileURL(join(root, 'js', p)).href;

// In-memory storage that can be told to refuse every write, as a private window or a full quota does.
const mem = new Map();
let refuse = false;
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => {
    if (refuse) throw new Error('QuotaExceededError (check)');
    mem.set(k, String(v));
  },
  removeItem: (k) => void mem.delete(k),
};
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
// ui.js reads the DOM when it loads. This stub lets the modules load; nothing here draws.
const domStub = new Proxy(function () {}, {
  get: (t, p) => (p === Symbol.toPrimitive ? () => '' : p === 'then' ? undefined : domStub),
  apply: () => domStub,
  construct: () => domStub,
  set: () => true,
});
globalThis.document = domStub;
globalThis.MutationObserver = class { observe() {} disconnect() {} };
globalThis.Image = class { addEventListener() {} };
globalThis.addEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });

const lobby = await import(js('lobby.js'));
const packrip = await import(js('games/packrip.js'));

let failed = 0;
let count = 0;
function check(name, ok, detail = '') {
  count++;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n        ${detail}` : ''}`);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// "Jump back in": the row is built from recentIds(), so a refused write must still show in it.
refuse = true;
lobby.rememberGame('dice');
lobby.rememberGame('slots');
check('recent: a refused write still shows the games opened', same(lobby.recentIds(), ['slots', 'dice']), JSON.stringify(lobby.recentIds()));
lobby.rememberGame('dice');
check('recent: reopening a game moves it to the front, no duplicate', same(lobby.recentIds(), ['dice', 'slots']), JSON.stringify(lobby.recentIds()));
refuse = false;
lobby.rememberGame('keno');
check('recent: once storage works the list is saved and read back', same(lobby.recentIds(), ['keno', 'dice', 'slots']) && same(JSON.parse(mem.get('freeplay.recent')), ['keno', 'dice', 'slots']), JSON.stringify(lobby.recentIds()));

// Pack Rip binder: the pull path reads, adds and writes the binder of one set.
refuse = true;
const b = packrip.readBinder('glowfen');
b.creatureOne = 1;
packrip.writeBinder(b, 'glowfen');
check('binder: a refused write keeps the pulled card for the visit', packrip.readBinder('glowfen').creatureOne === 1, JSON.stringify(packrip.readBinder('glowfen')));
check('binder: another set is not touched', Object.keys(packrip.readBinder('otherset')).length === 0);
refuse = false;
const b2 = packrip.readBinder('glowfen');
b2.creatureTwo = 2;
packrip.writeBinder(b2, 'glowfen');
check('binder: once storage works the binder is saved', same(JSON.parse(mem.get('freeplay.packrip.binder.v1')), { creatureOne: 1, creatureTwo: 2 }), mem.get('freeplay.packrip.binder.v1'));
check('binder: after a saved write it reads back from storage', same(packrip.readBinder('glowfen'), { creatureOne: 1, creatureTwo: 2 }));

// Best pack: only goes up, and survives a refused write.
refuse = true;
packrip.rememberBest(1.5);
check('best: a refused write still shows the best pack', packrip.readBest() === 1.5, String(packrip.readBest()));
packrip.rememberBest(1.2);
check('best: a lower pack does not lower the best', packrip.readBest() === 1.5, String(packrip.readBest()));
refuse = false;
packrip.rememberBest(2);
check('best: a saved best is stored', mem.get('freeplay.packrip.best.v1') === '2' && packrip.readBest() === 2, String(packrip.readBest()));

console.log(`\n${count - failed} of ${count} checks passed`);
process.exit(failed ? 1 : 0);
