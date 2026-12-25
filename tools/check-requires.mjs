// A script that requires a dependency by an absolute install path works on the one host that has that path and fails everywhere
// else: the hive sandbox has the package on NODE_PATH, not under /opt/node22. Two earlier playtests did this (the Plinko and art
// guard scripts), and the bug class is "hardcoded-absolute-require-path". Resolve by package name instead, so NODE_PATH finds it.
// This reads every script under tools/ and js/ and fails on a require or import whose path starts with a slash.
// Usage: node tools/check-requires.mjs   (exit 1 on a finding)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = /\.(m?js|cjs)$/;
const ABSOLUTE = /\brequire\s*\(\s*(['"`])\/[^'"`\n]*\1/g;

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (SCRIPT.test(entry.name)) out.push(full);
  }
  return out;
}

const findings = [];
let scanned = 0;
for (const top of ['tools', 'js']) {
  const dir = path.join(root, top);
  if (!fs.existsSync(dir)) continue;
  for (const file of walk(dir, [])) {
    scanned++;
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
      for (const m of line.matchAll(ABSOLUTE)) {
        findings.push(`${path.relative(root, file)}:${i + 1} requires "${m[0].replace(/^[^'"`]*/, "")}" by an absolute path; require it by package name`);
      }
    });
  }
}
for (const x of findings) console.log(x);
console.log(`check-requires: ${scanned} scripts; ${findings.length} finding(s)`);
process.exit(findings.length ? 1 : 0);
