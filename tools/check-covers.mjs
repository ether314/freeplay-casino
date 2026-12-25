// The rendered lobby covers (tools/assets/lobby_covers.py) replaced snapshots of the games' panels: tiny text and a few small dice on a dark box.
// tools/assets/puzzle-covers.py once wrote those same files, so this fails when a scene has no recorded render, when a committed picture is not the
// recorded one (something else wrote over it), when it is not 510 by 312, or when the lobby no longer draws that file. It also fails when a tile on
// the board-photograph list of tools/assets/puzzle-covers.cjs has no scene (so a rendered cover cannot go back to a photograph). It takes a second.
// Usage: node tools/check-covers.mjs   (exit 1 on a finding)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f));
const assets = path.join(root, 'tools', 'assets');
const scenes = fs.readdirSync(assets).filter((f) => /^lobby_scenes_\w+\.py$/.test(f))
  .flatMap((f) => [...read(`tools/assets/${f}`).toString().matchAll(/^ {4}"(\w+)": \("#/gm)].map((m) => m[1]));
const manifest = JSON.parse(read('tools/assets/lobby-covers.json'));
const lobby = read('js/slot-covers.js').toString();

// a lossy WebP's size sits after the frame's start code; an extended one keeps it, less one, in its header
function size(b) {
  if (b.toString('latin1', 12, 16) === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (b.toString('latin1', 12, 16) === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  return [0, 0];
}

const findings = [];
if (!scenes.length) findings.push('no scene found in tools/assets/lobby_scenes_*.py');
for (const id of new Set([...scenes, ...Object.keys(manifest)])) {
  const file = `assets/tables/cover-${id}.webp`;
  if (!scenes.includes(id)) findings.push(`${id}: recorded, but no scene draws it`);
  if (!manifest[id]) { findings.push(`${id}: a scene with no recorded render (run lobby_covers.py --finish)`); continue; }
  if (!fs.existsSync(path.join(root, file))) { findings.push(`${id}: ${file} is missing`); continue; }
  const bytes = read(file);
  if (crypto.createHash('sha256').update(bytes).digest('hex') !== manifest[id]) findings.push(`${id}: ${file} is not the recorded render`);
  const [w, h] = size(bytes);
  if (w !== 510 || h !== 312) findings.push(`${id}: ${file} is ${w} by ${h}, not 510 by 312`);
  // TABLE_COVERS names a file outright, or lists the id in one of the loops that build the path
  if (!lobby.includes(`'${file}'`) && !lobby.includes(`'${id}'`)) findings.push(`${id}: js/slot-covers.js does not draw ${file}`);
}
// the tiles of puzzle-covers.cjs that no lobby scene draws: some have a render of their own (dice-covers.py, flagship-covers.py), the rest are
// photographs still. Take an id off this list when it gets a scene; never add one.
const OTHERWISE = ('pickthree tidepools bracket balancebeam dominochain threecolor twobag gemswap overunder rising alldiff bothbig eitherbig justonebig ' +
  'loneone allsame rps plus3 edgewalk dialspread luckyseven walk echo').split(' ');
const shooter = read('tools/assets/puzzle-covers.cjs').toString();
const photographed = ['IDS', 'EXTRA'].flatMap((n) => shooter.match(new RegExp(`^const ${n} = '([^']+)'`, 'm'))?.[1].split(' ') ?? []);
if (!photographed.length) findings.push('no board list found in tools/assets/puzzle-covers.cjs');
for (const id of photographed) {
  if (!scenes.includes(id) && !OTHERWISE.includes(id)) findings.push(`${id}: its cover is a board photograph; give it a scene in tools/assets/lobby_scenes_*.py`);
}
for (const id of OTHERWISE) if (scenes.includes(id)) findings.push(`${id}: has a scene now; take it off OTHERWISE`);
for (const f of findings) console.log(f);
console.log(`RESULT check-covers: ${findings.length} findings (${scenes.length} scenes)`);
process.exit(findings.length ? 1 : 0);
