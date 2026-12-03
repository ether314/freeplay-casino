#!/usr/bin/env node
// Resolve a lane-notes conflict by keeping main's file and re-adding this branch's own lines.
//
//   node tools/lane/keep-notes.cjs docs/lanes/ui.md          rewrite the file in place
//   node tools/lane/keep-notes.cjs docs/lanes/ui.md --print  print the result, change nothing
//
// Why it exists: notes files conflict on almost every ship, because each lane appends to them while the others do the
// same. A hunk-by-hunk resolver fails on overlapping conflicts. This takes origin/main's version of the file (the
// other lanes' work, kept whole) and appends only the lines this branch added since the merge base that main does not
// already have, in their original order. It never drops a line from main. Run it, read the diff, then commit.
//
// Exit 0: written (or printed). Exit 1: the file is not in origin/main or git failed.

const { execFileSync } = require('child_process');
const fs = require('fs');

const file = process.argv[2];
const printOnly = process.argv.includes('--print');
if (!file) {
  console.error('usage: node tools/lane/keep-notes.cjs <file> [--print]');
  process.exit(1);
}

const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

let main, base, ours;
try {
  git(['fetch', '-q', 'origin', 'main']);
  main = git(['show', `origin/main:${file}`]);
  const mergeBase = git(['merge-base', 'HEAD', 'origin/main']).trim();
  base = git(['show', `${mergeBase}:${file}`]).split('\n');
  ours = fs.readFileSync(file, 'utf8');
} catch (e) {
  console.error(`keep-notes: ${e.message.split('\n')[0]}`);
  process.exit(1);
}

// Lines this branch added since the merge base: any line in our file that the base did not have, and that main lacks.
// A plain set difference is enough for an append-only notes file; blank lines and "Next:" pointers are not carried over.
const inBase = new Set(base);
const inMain = new Set(main.split('\n'));
const added = [];
const seen = new Set();
for (const line of ours.split('\n')) {
  if (!line.trim() || inBase.has(line) || inMain.has(line) || line.startsWith('Next:') || seen.has(line)) continue;
  seen.add(line);
  added.push(line);
}

const result = main.replace(/\n*$/, '\n') + (added.length ? '\n' + added.join('\n') + '\n' : '');
if (printOnly) {
  process.stdout.write(result);
} else {
  fs.writeFileSync(file, result);
  console.log(`keep-notes: ${file}: main's ${main.split('\n').length} lines kept, ${added.length} of this branch's lines appended`);
}
