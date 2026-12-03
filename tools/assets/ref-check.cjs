// Checks that every literal art path the code names exists on disk (art lane, 2026-12-03). The rendered checks
// (broken-images.cjs, picture-sizes.cjs) only see the copies a route asks for at the widths they test; a copy that
// a rule names but no route requests at the tested sizes (the 96 px `seven-gem` was one) goes unseen. This reads the
// source text instead.
// Usage: node tools/assets/ref-check.cjs [--verbose]   (run from the repo root). Exit 1 on any missing file.
// Paths built at run time (a template with ${...}, or a string concatenation) cannot be resolved by reading the text;
// they are counted and listed with --verbose, so a reader can see what is not covered.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SOURCES = ['css', 'js', 'index.html'];
const EXT = /\.(webp|png|svg|glb|jpg|jpeg|mp3|ogg|wav|json)$/;

function walk(p, out) {
  const full = path.join(ROOT, p);
  if (!fs.existsSync(full)) return out;
  const st = fs.statSync(full);
  if (st.isFile()) { if (/\.(js|cjs|css|html)$/.test(full)) out.push(full); return out; }
  for (const f of fs.readdirSync(full)) walk(path.join(p, f), out);
  return out;
}

const files = SOURCES.flatMap(s => walk(s, []));
const verbose = process.argv.includes('--verbose');
const found = new Map();   // literal path -> first file that names it
const dynamic = [];        // runtime-built paths, not checked
const PATTERN = /assets\/[A-Za-z0-9_.\/${}()+-]+/g;

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = PATTERN.exec(text))) {
    let raw = m[0].replace(/[.,;:]+$/, '');
    if (!EXT.test(raw)) continue;
    const rel = path.relative(ROOT, file);
    // a template (${...}), a concatenation, or a comment's placeholder (`face-N.webp`, `die-N.png`) is not a literal path
    if (/[${}()+]/.test(raw) || /-N[.-]/.test(raw)) { dynamic.push(`${raw}  (${rel})`); continue; }
    if (!found.has(raw)) found.set(raw, rel);
  }
}

const missing = [];
for (const [p, src] of found) {
  if (!fs.existsSync(path.join(ROOT, p))) missing.push(`${p}  (named in ${src})`);
}

console.log(`ref-check: ${found.size} literal art paths named in ${files.length} source files; ${dynamic.length} built at run time (not checked)`);
if (verbose) for (const d of dynamic) console.log(`  dynamic: ${d}`);
if (missing.length) {
  console.log(`MISSING ${missing.length}:`);
  for (const m of missing) console.log(`  ${m}`);
  process.exit(1);
}
console.log('ok: every literal path exists');
