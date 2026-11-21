// Checks Crash against the same crash-point formula as js/games/crash.js.
// For each cash-out target x, the return should be 96% of the stake, because P(crash >= x) = 96% / x.
const RTP = 0.96;
export const drawCrashPoint = (u) => {
  const raw = RTP / (1 - u);
  return Math.floor(raw * 100) / 100 < 1 ? 0 : Math.floor(raw * 100) / 100;
};
const N = 2_000_000;
const targets = [1.01, 1.5, 2, 5, 10, 100];
const back = new Map(targets.map((t) => [t, 0]));
const hits = new Map(targets.map((t) => [t, 0]));
// Exact check first: the chance of reaching x, from the formula's inverse.
for (const x of targets) {
  const exact = 0.96 / x; // P(RTP / (1-u) >= x) = P(u >= 1 - RTP/x)
  console.log(`P(reach ${x}×) exact ${(exact * 100).toFixed(3)}%`);
}
for (let i = 0; i < N; i++) {
  const c = drawCrashPoint(Math.random());
  for (const t of targets) if (c >= t) { hits.set(t, hits.get(t) + 1); back.set(t, back.get(t) + t); }
}
for (const t of targets) {
  console.log(`cash out at ${t}×: simulated return ${((back.get(t) / N) * 100).toFixed(2)}%  (reach ${((hits.get(t) / N) * 100).toFixed(2)}%)`);
}
