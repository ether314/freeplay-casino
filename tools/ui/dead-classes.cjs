// Lists the class names that css/app.css uses but no script or page under js/, tools/ or index.html mentions.
// A rule for such a class never applies: it is dead, and it misleads the next reader (set 1869: the Plinko band
// rules named .pl-screen after the board had become .plk-board). A measurement: it prints the names and exits 0.
// Usage: node tools/ui/dead-classes.cjs [--css css/app.css]
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const argv = process.argv.slice(2);
const cssFile = path.join(ROOT, argv.includes('--css') ? argv[argv.indexOf('--css') + 1] : 'css/app.css');
const css = fs.readFileSync(cssFile, 'utf8');
const names = [...new Set([...css.matchAll(/\.([a-z][a-z0-9-]*)/g)].map((m) => m[1]))];
const src = [];
const walk = (dir) => { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); const st = fs.statSync(p); if (st.isDirectory()) walk(p); else if (/\.(js|cjs|mjs|html)$/.test(f)) src.push(fs.readFileSync(p, 'utf8')); } };
for (const d of ['js', 'tools']) walk(path.join(ROOT, d));
src.push(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
const all = src.join('\n');
const dead = names.filter((n) => !all.includes(n)).sort();
console.log(`class names in ${path.relative(ROOT, cssFile)}: ${names.length}; mentioned by no script or page: ${dead.length}`);
for (const n of dead) console.log(`DEAD .${n}`);
