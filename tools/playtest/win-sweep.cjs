// Win-copy sweep: runs win-draws.cjs at each size, collects every win copy drawn and its device px,
// and checks each copy's PSNR against its master (win-psnr.py). Exits 1 if any copy is under 39 dB.
// Env: SIZES (comma list of WxH@DPR, default '390x844@2,1024x768@1'), IDS (route ids, default 'slots'),
//      MAX_MS (time budget per size, default 150000). Art lane notes: docs/lanes/art.md.
// Example: SIZES=390x844@2,1024x768@1 node tools/playtest/win-sweep.cjs
const { execFileSync, spawnSync } = require('child_process');
const path = require('path');
const here = __dirname;
const SIZES = (process.env.SIZES || '390x844@2,1024x768@1').split(',').map((s) => {
  const m = /^(\d+)x(\d+)@(\d+(?:\.\d+)?)$/.exec(s.trim());
  if (!m) throw new Error('bad size ' + s);
  return { W: +m[1], H: +m[2], DPR: +m[3] };
});
const IDS = process.env.IDS || 'slots';
const MAX_MS = process.env.MAX_MS || '150000';
const DRAWN = /([\w-]+\.webp)@(\d+)/g;
let failed = false;
for (const { W, H, DPR } of SIZES) {
  // TARGET matches nothing, so the probe spins for its whole MAX_MS and logs every win it draws.
  const out = execFileSync('node', [path.join(here, 'win-draws.cjs')], {
    env: { ...process.env, IDS, W: String(W), H: String(H), DPR: String(DPR), TARGET: '^$', MAX_MS },
    encoding: 'utf8', maxBuffer: 1 << 24,
  });
  const byPx = new Map();
  for (const line of out.split('\n')) {
    const i = line.indexOf('drawn:');
    if (i < 0) continue;
    for (const m of line.slice(i).matchAll(DRAWN)) {
      const px = +m[2];
      if (!byPx.has(px)) byPx.set(px, new Set());
      byPx.get(px).add(m[1]);
    }
  }
  // The count is the wins the random spins drew within MAX_MS, so it varies between runs at one size (1366 by 768 at 1x: 28, then 15).
  // Every copy listed is checked, so the count reports coverage only; the pass or fail line below is the measure.
  console.log(`== ${W}x${H} at ${DPR}x: ${[...byPx.values()].reduce((n, s) => n + s.size, 0)} copies drawn (varies by run: the wins drawn within MAX_MS)`);
  if (!byPx.size) { console.log('   no win copies drawn in this window'); continue; }
  for (const [px, names] of [...byPx].sort((a, b) => a[0] - b[0])) {
    const r = spawnSync('python3', ['-I', path.join(here, 'win-psnr.py'), String(px), ...names], { encoding: 'utf8' });
    process.stdout.write(r.stdout.split('\n').map((l) => (l ? '   ' + l : l)).join('\n'));
    if (r.status !== 0) failed = true;
  }
}
console.log(failed ? 'RESULT: a copy is under 39 dB (or missing)' : 'RESULT: every copy at or above 39 dB');
process.exit(failed ? 1 : 0);
