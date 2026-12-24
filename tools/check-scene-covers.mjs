// The dice and coin games' lobby covers are rendered table scenes (tools/assets/dice-cover-scenes.py and coin-cover-scenes.py). This fails when a game
// the lobby lists has no scene, when a committed picture is not the recorded render (an older composer or a hand edit wrote over it), when it is not
// 510 by 312, or when it weighs more than the 28 KB a cover may (the lobby's first load carries a screenful of them). It takes a second.
// Usage: node tools/check-scene-covers.mjs   (exit 1 on a finding)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f));
const lobby = read('js/slot-covers.js').toString();
const BUDGET = 28 * 1024;

// the ids of `export const NAME = [...]`, its line comments left out
const listed = (name) => {
  const body = lobby.match(new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\];`));
  return body ? [...body[1].replace(/\/\/.*$/gm, '').matchAll(/'(\w+)'/g)].map((m) => m[1]) : [];
};

// a lossy WebP's size sits after the frame's start code
const size = (b) => (b.toString('latin1', 12, 16) === 'VP8 ' ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : [0, 0]);

const findings = [];
let checked = 0;
for (const [list, script, folder] of [['DICE_COVERS', 'dice-cover-scenes', 'assets/dice'], ['COIN_COVERS', 'coin-cover-scenes', 'assets/coins']]) {
  const ids = listed(list);
  if (!ids.length) findings.push(`${list}: not found in js/slot-covers.js`);
  const source = `tools/assets/${script}.py`;
  const record = `tools/assets/${script}.json`;
  if (!fs.existsSync(path.join(root, source)) || !fs.existsSync(path.join(root, record))) {
    findings.push(`${list}: ${source} or its record ${record} is missing`);
    continue;
  }
  const scenes = [...read(source).toString().matchAll(/^ {4}"(\w+)": \("#/gm)].map((m) => m[1]);
  const manifest = JSON.parse(read(record));
  for (const id of new Set([...ids, ...scenes, ...Object.keys(manifest)])) {
    checked++;
    const file = `${folder}/cover-${id}.webp`;
    if (!ids.includes(id)) findings.push(`${id}: a scene or record for a game ${list} does not list`);
    if (!scenes.includes(id)) findings.push(`${id}: no scene in ${source}`);
    if (!manifest[id]) { findings.push(`${id}: no recorded render (${source} --record)`); continue; }
    if (!fs.existsSync(path.join(root, file))) { findings.push(`${id}: ${file} is missing`); continue; }
    const bytes = read(file);
    if (crypto.createHash('sha256').update(bytes).digest('hex') !== manifest[id]) findings.push(`${id}: ${file} is not the recorded render`);
    const [w, h] = size(bytes);
    if (w !== 510 || h !== 312) findings.push(`${id}: ${file} is ${w} by ${h}, not 510 by 312`);
    if (bytes.length > BUDGET) findings.push(`${id}: ${file} weighs ${bytes.length} bytes, over ${BUDGET}`);
  }
}
for (const f of findings) console.log(f);
console.log(`RESULT check-scene-covers: ${findings.length} findings (${checked} covers)`);
process.exit(findings.length ? 1 : 0);
