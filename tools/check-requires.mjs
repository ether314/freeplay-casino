// A script that requires a dependency by an absolute install path works on the one host that has that path and fails everywhere
// else: the hive sandbox has the package on NODE_PATH, not under /opt/node22. Two earlier playtests did this (the Plinko and art
// guard scripts), and the bug class is "hardcoded-absolute-require-path". Resolve by package name instead, so NODE_PATH finds it.
// This reads every script under tools/ and js/ and fails on a require(...) or require.resolve(...) whose path starts with a slash,
// on one line or wrapped across lines. import(...) is not checked: tools/assets and tools/playtest use import('/js/...') as
// root-relative browser URLs inside page.evaluate, which is not a Node module path.
// A bare package name resolves through NODE_PATH; the hive sandbox sets it. On a host without it, set NODE_PATH yourself.
// The same shape holds for a browser: a launch with executablePath set to an absolute path (for example
// '/opt/pw-browsers/chromium') works on one host only. The bug class is "hardcoded-absolute-browser-path"; a script that sets a
// browser path launches through chromiumOptions() from tools/chromium.cjs, which takes PW_CHROMIUM or Playwright's own install. This flags an
// executablePath literal that starts with a slash, on one line or wrapped across lines.
// Usage: node tools/check-requires.mjs   (exit 1 on a finding)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = /\.(m?js|cjs)$/;
// Matched over the whole file text, so \s* also spans newlines inside the call.
const ABSOLUTE = /\brequire(?:\.resolve)?\s*\(\s*(['"`])\/[^'"`\n]*\1/g;
const ABSOLUTE_BROWSER = /\bexecutablePath\s*:\s*(['"`])\/[^'"`\n]*\1/g;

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
    const text = fs.readFileSync(file, 'utf8');
    for (const m of text.matchAll(ABSOLUTE)) {
      const line = text.slice(0, m.index).split('\n').length;
      findings.push(`${path.relative(root, file)}:${line} requires "${m[0].replace(/^[^'"`]*/, "").replace(/\s+/g, " ")}" by an absolute path; require it by package name`);
    }
    for (const m of text.matchAll(ABSOLUTE_BROWSER)) {
      const line = text.slice(0, m.index).split('\n').length;
      findings.push(`${path.relative(root, file)}:${line} sets "${m[0].replace(/\s+/g, " ")}" by an absolute path; launch with chromiumOptions() from tools/chromium.cjs`);
    }
  }
}
for (const x of findings) console.log(x);
console.log(`check-requires: ${scanned} scripts; ${findings.length} finding(s)`);
process.exit(findings.length ? 1 : 0);
